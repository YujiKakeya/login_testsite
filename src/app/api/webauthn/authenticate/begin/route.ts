import { NextRequest, NextResponse } from 'next/server';
import { generateAuthenticationOptions } from '@simplewebauthn/server';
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

    // Check if user exists
    const user = storage.getUser(userId);
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if user has passkeys
    if (!user.passkeys || user.passkeys.length === 0) {
      return NextResponse.json(
        { error: 'No passkeys registered for this user. Please register a passkey first.' },
        { status: 400 }
      );
    }

    // Build allowCredentials for this specific user
    const allowCredentials: {
      id: string;
      transports?: ('ble' | 'hybrid' | 'internal' | 'nfc' | 'usb')[];
    }[] = [];

    for (const passkey of user.passkeys) {
      allowCredentials.push({
        id: passkey.credentialID,
        transports: ['hybrid', 'usb', 'ble', 'nfc', 'internal'] as ('ble' | 'hybrid' | 'internal' | 'nfc' | 'usb')[],
      });
    }

    const options = await generateAuthenticationOptions({
      rpID: webAuthnConfig.rpID,
      userVerification: 'preferred',
      allowCredentials: allowCredentials.length > 0 ? allowCredentials : undefined,
    });

    // Store challenge temporarily
    storage.setChallenge('auth', options.challenge);

    return NextResponse.json(options);
  } catch (error) {
    console.error('WebAuthn authentication begin error:', error);
    return NextResponse.json(
      { error: 'Failed to generate authentication options' },
      { status: 500 }
    );
  }
}