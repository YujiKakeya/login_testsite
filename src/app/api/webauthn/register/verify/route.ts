import { NextRequest, NextResponse } from 'next/server';
import { verifyRegistrationResponse } from '@simplewebauthn/server';
import { storage } from '@/lib/storage';
import { webAuthnConfig } from '@/lib/webauthn-config';

export async function POST(request: NextRequest) {
  try {
    const { userId, attestationResponse } = await request.json();

    if (!userId || !attestationResponse) {
      return NextResponse.json(
        { error: 'Missing required data' },
        { status: 400 }
      );
    }

    const expectedChallenge = storage.getChallenge(userId);
    if (!expectedChallenge) {
      return NextResponse.json(
        { error: 'No challenge found or challenge expired' },
        { status: 400 }
      );
    }

    const verification = await verifyRegistrationResponse({
      response: attestationResponse,
      expectedChallenge,
      expectedOrigin: webAuthnConfig.origin,
      expectedRPID: webAuthnConfig.rpID,
      requireUserVerification: false,
    });

    if (verification.verified && verification.registrationInfo) {
      const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
      const { id: credentialID, publicKey: credentialPublicKey, counter } = credential;

      // Create new passkey object
      const newPasskey = {
        credentialID: typeof credentialID === 'string' ? credentialID : Buffer.from(credentialID).toString('base64url'),
        credentialPublicKey: credentialPublicKey.buffer.slice(credentialPublicKey.byteOffset, credentialPublicKey.byteOffset + credentialPublicKey.byteLength) as ArrayBuffer,
        counter,
        credentialDeviceType,
        credentialBackedUp,
        transports: ['hybrid', 'usb', 'ble', 'nfc', 'internal'],
      };

      // Check if user already exists
      const existingUser = storage.getUser(userId);
      if (existingUser) {
        // Add passkey to existing user
        const updatedPasskeys = [...(existingUser.passkeys || []), newPasskey];
        storage.updateUser(userId, { passkeys: updatedPasskeys });
      } else {
        // Create new user with passkey
        storage.createUser({
          id: userId,
          passkeys: [newPasskey],
        });
      }

      // Clear challenge
      storage.clearChallenge(userId);

      return NextResponse.json({
        verified: true,
        message: 'Passkey registration successful',
      });
    } else {
      return NextResponse.json(
        { error: 'Registration verification failed' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('WebAuthn registration verify error:', error);
    return NextResponse.json(
      { error: 'Registration verification failed' },
      { status: 500 }
    );
  }
}