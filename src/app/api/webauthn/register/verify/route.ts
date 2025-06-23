import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import { verifyChallenge, verifyOrigin, verifyType } from '@/lib/webauthn-utils';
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

    // Basic verification of the attestation response
    const { response } = attestationResponse;
    
    // Verify challenge, origin, and type
    if (!verifyChallenge(response.clientDataJSON, expectedChallenge)) {
      return NextResponse.json(
        { error: 'Challenge verification failed' },
        { status: 400 }
      );
    }

    if (!verifyOrigin(response.clientDataJSON, webAuthnConfig.origin)) {
      return NextResponse.json(
        { error: 'Origin verification failed' },
        { status: 400 }
      );
    }

    if (!verifyType(response.clientDataJSON, 'webauthn.create')) {
      return NextResponse.json(
        { error: 'Type verification failed' },
        { status: 400 }
      );
    }

    // Create new passkey object (simplified - in production you'd do full attestation verification)
    const newPasskey = {
      credentialID: attestationResponse.id,
      credentialPublicKey: new ArrayBuffer(0), // Simplified - would extract from attestationObject
      counter: 0,
      credentialDeviceType: 'singleDevice',
      credentialBackedUp: false,
      transports: ['hybrid', 'usb', 'ble', 'nfc', 'internal'],
      createdAt: Date.now(),
    };

    // Check if user already exists
    const existingUser = storage.getUser(userId);
    if (existingUser) {
      // Add passkey to existing user
      const updatedPasskey = [...(existingUser.passkey || []), newPasskey];
      storage.updateUser(userId, { passkey: updatedPasskey });
    } else {
      // Create new user with passkey
      storage.createUser({
        id: userId,
        passkey: [newPasskey],
      });
    }

    // Clear challenge
    storage.clearChallenge(userId);

    return NextResponse.json({
      verified: true,
      message: 'Passkey registration successful',
    });
  } catch (error) {
    console.error('WebAuthn registration verify error:', error);
    return NextResponse.json(
      { error: 'Registration verification failed' },
      { status: 500 }
    );
  }
}