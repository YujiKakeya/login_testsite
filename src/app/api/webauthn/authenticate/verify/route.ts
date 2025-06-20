import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import { verifyChallenge, verifyOrigin, verifyType } from '@/lib/webauthn-utils';
import { webAuthnConfig } from '@/lib/webauthn-config';
import { createAuthenticatedResponse } from '@/lib/session-utils';
import { handleApiError } from '@/lib/api-utils';
import { handleDbscFlow } from '@/lib/dbsc';

export async function POST(request: NextRequest) {
  try {
    // Check if this is a DBSC request via query parameter
    const url = new URL(request.url);
    const isDbsc = url.searchParams.has('dbsc') || url.searchParams.get('type') === 'dbsc';

    const { authenticationResponse, immediateSessionId, conditionalSessionId } = await request.json();

    if (!authenticationResponse) {
      return NextResponse.json(
        { error: 'Missing authentication response' },
        { status: 400 }
      );
    }

    // Try to get challenge from regular auth, immediate auth, or conditional UI
    let expectedChallenge = storage.getChallenge('auth');
    let challengeKey = 'auth';
    
    if (!expectedChallenge && immediateSessionId) {
      expectedChallenge = storage.getChallenge(immediateSessionId);
      challengeKey = immediateSessionId;
    }
    
    if (!expectedChallenge && conditionalSessionId) {
      expectedChallenge = storage.getChallenge(conditionalSessionId);
      challengeKey = conditionalSessionId;
    }
    
    if (!expectedChallenge) {
      return NextResponse.json(
        { error: 'No challenge found or challenge expired' },
        { status: 400 }
      );
    }

    // Basic verification of the authentication response
    const { response: authResponse } = authenticationResponse;
    
    // Verify challenge, origin, and type
    if (!verifyChallenge(authResponse.clientDataJSON, expectedChallenge)) {
      return NextResponse.json(
        { error: 'Challenge verification failed' },
        { status: 400 }
      );
    }

    if (!verifyOrigin(authResponse.clientDataJSON, webAuthnConfig.origin)) {
      return NextResponse.json(
        { error: 'Origin verification failed' },
        { status: 400 }
      );
    }

    if (!verifyType(authResponse.clientDataJSON, 'webauthn.get')) {
      return NextResponse.json(
        { error: 'Type verification failed' },
        { status: 400 }
      );
    }

    // Find user by credential ID
    const credentialID = authenticationResponse.id;
    let foundUser: { id: string; passkey?: { credentialID: string }[] } | null = null;

    // Search through all users to find matching credential
    const allUsers = storage.getAllUsers();
    for (const user of allUsers) {
      if (user.passkey) {
        for (const passkey of user.passkey) {
          if (passkey.credentialID === credentialID) {
            foundUser = user;
            break;
          }
        }
        if (foundUser) break;
      }
    }

    if (!foundUser) {
      return NextResponse.json(
        { error: 'Credential not found' },
        { status: 404 }
      );
    }

    // Clear the specific challenge that was used
    storage.clearChallenge(challengeKey);

    if (isDbsc) {
      // DBSC flow: use common handler
      const { sessionRegistration } = handleDbscFlow(foundUser.id, 'webauthn');

      // Return DBSC response with Sec-Session-Registration header
      const response = NextResponse.json({ 
        success: true, 
        message: 'WebAuthn DBSC authentication initiated',
        redirect: '/'
      });
      response.headers.set('Sec-Session-Registration', sessionRegistration);
      return response;
    } else {
      // Normal WebAuthn login flow: create session and cookies
      return createAuthenticatedResponse(
        {
          verified: true,
          userId: foundUser.id,
          message: 'Authentication successful',
        },
        foundUser.id
      );
    }
  } catch (error) {
    return handleApiError(error, 'WebAuthn authentication verify');
  }
}