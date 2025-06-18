import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import { verifyChallenge, verifyOrigin, verifyType } from '@/lib/webauthn-utils';
import { webAuthnConfig } from '@/lib/webauthn-config';
import { getSessionTimeoutMs } from '@/lib/session-config';

export async function POST(request: NextRequest) {
  try {
    const { authenticationResponse, immediateSessionId } = await request.json();

    if (!authenticationResponse) {
      return NextResponse.json(
        { error: 'Missing authentication response' },
        { status: 400 }
      );
    }

    // Try to get challenge from either regular auth or immediate auth with session ID
    let expectedChallenge = storage.getChallenge('auth');
    let challengeKey = 'auth';
    
    if (!expectedChallenge && immediateSessionId) {
      expectedChallenge = storage.getChallenge(immediateSessionId);
      challengeKey = immediateSessionId;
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
    let foundUser: { id: string; passkeys?: { credentialID: string }[] } | null = null;

    // Search through all users to find matching credential
    const allUsers = storage.getAllUsers();
    for (const user of allUsers) {
      if (user.passkeys) {
        for (const passkey of user.passkeys) {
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

    // Create session
    const sessionId = storage.createSession(foundUser.id);

    // Clear the specific challenge that was used
    storage.clearChallenge(challengeKey);

    // Get session timeout from config
    const timeoutMs = getSessionTimeoutMs();
    const expires = new Date();
    expires.setTime(expires.getTime() + timeoutMs);

    const response = NextResponse.json({
      verified: true,
      userId: foundUser.id,
      message: 'Authentication successful',
    });

    response.cookies.set('authorized_user', foundUser.id, {
      expires,
      httpOnly: false,
      secure: false,
      sameSite: 'lax',
    });

    response.cookies.set('session_id', sessionId, {
      expires,
      httpOnly: false, // Disabled for test site to allow JS access
      secure: false,
      sameSite: 'lax',
    });

    return response;
  } catch (error) {
    console.error('WebAuthn authentication verify error:', error);
    return NextResponse.json(
      { error: 'Authentication verification failed' },
      { status: 500 }
    );
  }
}