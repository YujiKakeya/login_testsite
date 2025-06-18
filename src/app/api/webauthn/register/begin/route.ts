import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import { generateRandomChallenge, createCredentialCreationOptions } from '@/lib/webauthn-utils';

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

    // Generate challenge
    const challenge = generateRandomChallenge();

    // Create credential creation options
    const options = createCredentialCreationOptions(
      userId, 
      challenge, 
      existingUser?.passkeys
    );

    // Store challenge for verification
    storage.setChallenge(userId, challenge);

    return NextResponse.json(options);
  } catch (error) {
    console.error('WebAuthn registration begin error:', error);
    return NextResponse.json(
      { error: 'Failed to generate registration options' },
      { status: 500 }
    );
  }
}