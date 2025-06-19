import { NextResponse } from 'next/server';
import { webAuthnConfig } from '@/lib/webauthn-config';

export async function GET() {
  try {
    return NextResponse.json({
      rpID: webAuthnConfig.rpID,
      rpName: webAuthnConfig.rpName,
      origin: webAuthnConfig.origin
    });
  } catch (error) {
    console.error('WebAuthn config error:', error);
    return NextResponse.json(
      { error: 'Failed to get WebAuthn configuration' },
      { status: 500 }
    );
  }
}