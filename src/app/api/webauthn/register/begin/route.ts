import { NextRequest, NextResponse } from 'next/server';
import { generateRegistrationOptions } from '@simplewebauthn/server';
import { storage } from '@/lib/storage';
import { webAuthnConfig } from '@/lib/webauthn-config';

export async function POST(request: NextRequest) {
  try {
    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    // Allow adding passkeys to existing users
    const existingUser = storage.getUser(userId);
    console.log('Existing user check:', existingUser ? 'Found' : 'Not found');

    // Build exclude credentials list if user already has passkeys
    const excludeCredentials = existingUser?.passkeys?.map(passkey => ({
      id: passkey.credentialID,
      transports: (passkey.transports || ['hybrid', 'usb', 'ble', 'nfc', 'internal']) as ('ble' | 'hybrid' | 'internal' | 'nfc' | 'usb')[],
    })) || [];

    const options = await generateRegistrationOptions({
      rpName: webAuthnConfig.rpName,
      rpID: webAuthnConfig.rpID,
      userID: new TextEncoder().encode(userId),
      userName: userId,
      userDisplayName: `User ${userId}`,
      attestationType: 'none',
      excludeCredentials,
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'preferred',
      },
    });

    // Store challenge for verification
    storage.setChallenge(userId, options.challenge);;

    return NextResponse.json(options);
  } catch (error) {
    console.error('WebAuthn registration begin error:', error);
    return NextResponse.json(
      { error: 'Failed to generate registration options' },
      { status: 500 }
    );
  }
}