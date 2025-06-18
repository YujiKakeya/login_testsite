import { NextRequest, NextResponse } from 'next/server';
import { storage } from '@/lib/storage';
import { generateRandomChallenge, createCredentialRequestOptions } from '@/lib/webauthn-utils';

export async function POST(request: NextRequest) {
  try {
    const { userId, immediate } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    // For immediate mediation, allow without specific user validation
    if (immediate) {
      // Generate challenge for immediate mediation
      const challenge = generateRandomChallenge();
      
      // Generate unique session ID for this immediate mediation attempt
      const immediateSessionId = `immediate-${Math.random().toString(36).substring(2)}-${Date.now()}`;
      
      // Create simple credential request options without user-specific restrictions
      const options = {
        challenge: Buffer.from(challenge, 'base64url'),
        rpId: 'localhost',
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

    // Regular authentication flow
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

    // Generate challenge
    const challenge = generateRandomChallenge();

    // Create credential request options
    const options = createCredentialRequestOptions(challenge, user.passkeys);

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