import { NextRequest, NextResponse } from 'next/server';
import { verifyAuthenticationResponse } from '@simplewebauthn/server';
import { storage } from '@/lib/storage';
import { webAuthnConfig } from '@/lib/webauthn-config';

export async function POST(request: NextRequest) {
  try {
    const { authenticationResponse } = await request.json();

    if (!authenticationResponse) {
      return NextResponse.json(
        { error: 'Missing authentication response' },
        { status: 400 }
      );
    }

    const expectedChallenge = storage.getChallenge('auth');
    if (!expectedChallenge) {
      return NextResponse.json(
        { error: 'No challenge found or challenge expired' },
        { status: 400 }
      );
    }

    // Find user by credential ID
    const credentialID = authenticationResponse.id;
    let foundUser: { id: string; passkeys?: { credentialID: string; credentialPublicKey: ArrayBuffer; counter: number; credentialDeviceType: string; credentialBackedUp: boolean; transports?: string[] }[] } | null = null;
    let foundCredential: { credentialID: string; credentialPublicKey: ArrayBuffer; counter: number; credentialDeviceType: string; credentialBackedUp: boolean; transports?: string[] } | null = null;

    // Search through all users to find matching credential
    const allUsers = storage.getAllUsers();
    for (const user of allUsers) {
      if (user.passkeys) {
        for (const passkey of user.passkeys) {
          if (passkey.credentialID === credentialID) {
            foundUser = user;
            foundCredential = passkey;
            break;
          }
        }
        if (foundUser) break;
      }
    }

    if (!foundUser || !foundCredential) {
      return NextResponse.json(
        { error: 'Credential not found' },
        { status: 404 }
      );
    }

    const verification = await verifyAuthenticationResponse({
      response: authenticationResponse,
      expectedChallenge,
      expectedOrigin: webAuthnConfig.origin,
      expectedRPID: webAuthnConfig.rpID,
      credential: {
        id: foundCredential.credentialID,
        publicKey: new Uint8Array(foundCredential.credentialPublicKey),
        counter: foundCredential.counter,
      },
      requireUserVerification: false,
    });

    if (verification.verified) {
      // Update counter
      foundCredential.counter = verification.authenticationInfo.newCounter;
      storage.updateUser(foundUser.id, foundUser);

      // Create session
      const sessionId = storage.createSession(foundUser.id);

      // Clear challenge
      storage.clearChallenge('auth');

      // Set cookies with 30-second expiration
      const expires = new Date();
      expires.setSeconds(expires.getSeconds() + 30);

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
    } else {
      return NextResponse.json(
        { error: 'Authentication verification failed' },
        { status: 401 }
      );
    }
  } catch (error) {
    console.error('WebAuthn authentication verify error:', error);
    return NextResponse.json(
      { error: 'Authentication verification failed' },
      { status: 500 }
    );
  }
}