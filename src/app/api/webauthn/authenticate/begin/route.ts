import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import { generateRandomChallenge, createCredentialRequestOptions } from '@/lib/webauthn-utils';
import { webAuthnConfig } from '@/lib/webauthn-config';
import { logger, createRequestContext, addUserContext } from '@/lib/logger';

export async function POST(request: NextRequest) {
  const context = createRequestContext(request);
  logger.webauthn.info('WebAuthn authentication begin request initiated', context);

  try {
    const { userId, immediate, conditional } = await request.json();

    if (!userId) {
      logger.webauthn.error('User ID is required', context);
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    const userContext = addUserContext(context, userId);
    logger.webauthn.debug('Authentication begin request processed', userContext, {
      immediate: !!immediate,
      conditional: !!conditional
    });

    // For immediate mediation, allow without specific user validation
    if (immediate) {
      // Generate challenge for immediate mediation
      const challenge = generateRandomChallenge();
      
      // Generate unique session ID for this immediate mediation attempt
      const immediateSessionId = `immediate-${Math.random().toString(36).substring(2)}-${Date.now()}`;
      
      // Create simple credential request options without user-specific restrictions
      const options = {
        challenge: Buffer.from(challenge, 'base64url'),
        rpId: webAuthnConfig.rpID,
        userVerification: 'preferred' as const,
        timeout: 60000,
        allowCredentials: [], // Empty for immediate mediation
        // Include session ID for client to send back
        immediateSessionId
      };

      // Store challenge with unique session ID
      storage.setChallenge(immediateSessionId, challenge);
      
      return NextResponse.json(options);
    }

    // For conditional UI, allow without specific user validation
    if (conditional) {
      // Generate challenge for conditional UI
      const challenge = generateRandomChallenge();
      
      // Generate unique session ID for this conditional UI attempt
      const conditionalSessionId = `conditional-${Math.random().toString(36).substring(2)}-${Date.now()}`;
      
      // Create simple credential request options without user-specific restrictions
      const options = {
        challenge: Buffer.from(challenge, 'base64url'),
        rpId: webAuthnConfig.rpID,
        userVerification: 'preferred' as const,
        timeout: 300000, // 5 minutes for conditional UI
        allowCredentials: [], // Empty for conditional UI
        // Include session ID for client to send back
        conditionalSessionId
      };

      // Store challenge with unique session ID
      storage.setChallenge(conditionalSessionId, challenge);
      
      return NextResponse.json(options);
    }

    // Regular authentication flow
    // Check if user exists
    const user = storage.getUser(userId);
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if user has passkey
    if (!user.passkey || user.passkey.length === 0) {
      return NextResponse.json(
        { error: 'No passkey registered for this user. Please register a passkey first.' },
        { status: 400 }
      );
    }

    // Generate challenge
    const challenge = generateRandomChallenge();

    // Create credential request options
    const options = createCredentialRequestOptions(challenge, user.passkey);

    // Store challenge temporarily
    storage.setChallenge('auth', challenge);

    return NextResponse.json(options);
  } catch (error) {
    console.error('WebAuthn authentication begin error:', error);
    return NextResponse.json(
      { error: 'Failed to generate authentication options' },
      { status: 500 }
    );
  }
}