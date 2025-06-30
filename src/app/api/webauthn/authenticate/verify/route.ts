import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import { verifyChallenge, verifyOrigin, verifyType, verifyAuthenticatorSignature } from '@/lib/webauthn-utils';
import { webAuthnConfig } from '@/lib/webauthn-config';
import { createAuthenticatedResponse } from '@/lib/session-utils';
import { handleApiError } from '@/lib/api-utils';
import { handleDbscFlow } from '@/lib/dbsc';
import { logger, createRequestContext, addUserContext, addWebAuthnContext } from '@/lib/logger';

export async function POST(request: NextRequest) {
  const context = createRequestContext(request);
  logger.webauthn.info('WebAuthn authentication verify request initiated', context);

  try {
    // Check if this is a DBSC request via query parameter
    const url = new URL(request.url);
    const isDbsc = url.searchParams.has('dbsc') || url.searchParams.get('type') === 'dbsc';

    const enhancedContext = { ...context, isDbsc, dbscToken: url.searchParams.get('dbsc') || undefined };
    logger.webauthn.debug('Request type determined', enhancedContext);

    const { authenticationResponse, immediateSessionId, conditionalSessionId } = await request.json();

    if (!authenticationResponse) {
      logger.webauthn.error('Missing authentication response', enhancedContext);
      return NextResponse.json(
        { error: 'Missing authentication response' },
        { status: 400 }
      );
    }

    const credentialId = authenticationResponse.id;
    const webauthnContext = addWebAuthnContext(enhancedContext, credentialId);
    logger.webauthn.debug('Authentication response received', webauthnContext, {
      hasImmediateSessionId: !!immediateSessionId,
      hasConditionalSessionId: !!conditionalSessionId,
      credentialIdLength: credentialId?.length
    });

    // Try to get challenge from regular auth, immediate auth, or conditional UI
    let expectedChallenge = storage.getChallenge('auth');
    let challengeKey = 'auth';
    
    logger.webauthn.debug('Searching for challenges', webauthnContext, {
      regularChallenge: !!expectedChallenge,
      immediateSessionId,
      conditionalSessionId
    });
    
    if (!expectedChallenge && immediateSessionId) {
      expectedChallenge = storage.getChallenge(immediateSessionId);
      challengeKey = immediateSessionId;
      logger.webauthn.debug('Using immediate session challenge', webauthnContext, { challengeKey });
    }
    
    if (!expectedChallenge && conditionalSessionId) {
      expectedChallenge = storage.getChallenge(conditionalSessionId);
      challengeKey = conditionalSessionId;
      logger.webauthn.debug('Using conditional session challenge', webauthnContext, { challengeKey });
    }
    
    if (!expectedChallenge) {
      logger.webauthn.warn('No challenge found or challenge expired', webauthnContext);
      return NextResponse.json(
        { error: 'No challenge found or challenge expired' },
        { status: 400 }
      );
    }

    const challengeContext = addWebAuthnContext(webauthnContext, credentialId, expectedChallenge);
    logger.webauthn.debug('Challenge found', challengeContext, { challengeKey });

    // Basic verification of the authentication response
    const { response: authResponse } = authenticationResponse;
    
    logger.webauthn.debug('Starting basic verification steps', challengeContext);
    
    // Verify challenge, origin, and type
    if (!verifyChallenge(authResponse.clientDataJSON, expectedChallenge)) {
      logger.webauthn.error('Challenge verification failed', challengeContext);
      return NextResponse.json(
        { error: 'Challenge verification failed' },
        { status: 400 }
      );
    }
    logger.webauthn.debug('Challenge verification passed', challengeContext);

    if (!verifyOrigin(authResponse.clientDataJSON, webAuthnConfig.origin)) {
      logger.webauthn.error('Origin verification failed', challengeContext, {
        expectedOrigin: webAuthnConfig.origin
      });
      return NextResponse.json(
        { error: 'Origin verification failed' },
        { status: 400 }
      );
    }
    logger.webauthn.debug('Origin verification passed', challengeContext);

    if (!verifyType(authResponse.clientDataJSON, 'webauthn.get')) {
      logger.webauthn.error('Type verification failed', challengeContext);
      return NextResponse.json(
        { error: 'Type verification failed' },
        { status: 400 }
      );
    }
    logger.webauthn.debug('Type verification passed', challengeContext);

    // Find user by credential ID
    const credentialID = authenticationResponse.id;
    let foundUser: { id: string; passkey?: { credentialID: string }[] } | null = null;

    logger.webauthn.debug('Starting user lookup by credential ID', challengeContext);

    // Search through all users to find matching credential
    const allUsers = storage.getAllUsers();
    logger.webauthn.debug('Searching through users', challengeContext, {
      totalUsers: allUsers.length
    });

    for (const user of allUsers) {
      if (user.passkey) {
        for (const passkey of user.passkey) {
          if (passkey.credentialID === credentialID) {
            foundUser = user;
            logger.webauthn.debug('User found by credential ID', challengeContext, {
              userId: user.id,
              userHasPasskeys: user.passkey?.length || 0
            });
            break;
          }
        }
        if (foundUser) break;
      }
    }

    if (!foundUser) {
      logger.webauthn.warn('Credential not found', challengeContext);
      return NextResponse.json(
        { error: 'Credential not found' },
        { status: 404 }
      );
    }

    const userContext = addUserContext(challengeContext, foundUser.id);
    logger.webauthn.info('User authentication context established', userContext);

    // Verify signature using the stored passkey
    const storedPasskey = foundUser.passkey?.find(p => p.credentialID === credentialID);
    if (!storedPasskey) {
      logger.webauthn.error('Stored passkey not found', userContext);
      return NextResponse.json(
        { error: 'Stored passkey not found' },
        { status: 404 }
      );
    }

    logger.webauthn.debug('Starting signature verification', userContext, {
      storedCounter: (storedPasskey as any).counter,
      credentialDeviceType: (storedPasskey as any).credentialDeviceType
    });

    const signatureVerification = await verifyAuthenticatorSignature(
      authenticationResponse,
      storedPasskey as any, // Type assertion for compatibility with existing types
      expectedChallenge,
      webAuthnConfig.origin,
      webAuthnConfig.rpID
    );

    if (!signatureVerification.verified) {
      logger.webauthn.error('Signature verification failed', userContext);
      return NextResponse.json(
        { error: 'Signature verification failed' },
        { status: 401 }
      );
    }

    logger.webauthn.info('Signature verification successful', userContext, {
      newCounter: signatureVerification.newCounter,
      counterUpdated: signatureVerification.newCounter !== undefined
    });

    // Update counter if provided (optional)
    if (signatureVerification.newCounter !== undefined && foundUser.passkey) {
      const updatedPasskeys = foundUser.passkey.map(p => 
        p.credentialID === credentialID 
          ? { ...p, counter: signatureVerification.newCounter! }
          : p
      );
      storage.updateUser(foundUser.id, { passkey: updatedPasskeys as any });
      logger.webauthn.debug('Passkey counter updated', userContext, {
        oldCounter: (storedPasskey as any).counter,
        newCounter: signatureVerification.newCounter
      });
    }

    // Clear the specific challenge that was used
    storage.clearChallenge(challengeKey);
    logger.webauthn.debug('Challenge cleared', userContext, { challengeKey });

    if (isDbsc) {
      // DBSC flow: use common handler
      logger.webauthn.info('Initiating DBSC flow', userContext);
      const { sessionRegistration } = handleDbscFlow(foundUser.id);

      logger.webauthn.debug('DBSC session registration created', userContext, {
        sessionRegistrationLength: sessionRegistration.length
      });

      // Return DBSC response with Sec-Session-Registration header
      const response = NextResponse.json({ 
        success: true, 
        message: 'WebAuthn DBSC authentication initiated',
        redirect: '/'
      });
      response.headers.set('Sec-Session-Registration', sessionRegistration);
      
      logger.webauthn.info('WebAuthn DBSC authentication successful', userContext);
      return response;
    } else {
      // Normal WebAuthn login flow: create session and cookies
      logger.webauthn.info('Initiating normal WebAuthn login flow', userContext);
      
      const response = createAuthenticatedResponse(
        {
          verified: true,
          userId: foundUser.id,
          message: 'Authentication successful',
        },
        foundUser.id
      );

      logger.webauthn.info('WebAuthn authentication successful, session created', userContext);
      return response;
    }
  } catch (error) {
    logger.webauthn.error('WebAuthn authentication verify error', context, {}, error as Error);
    return handleApiError(error, 'WebAuthn authentication verify');
  }
}