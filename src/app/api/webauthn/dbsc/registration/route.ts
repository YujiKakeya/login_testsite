import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySessionJWT, createDBSCResponse, generateRandomValue } from '@/lib/dbsc';
import { storage } from '@/lib/storage';
import { getSessionTimeoutSeconds } from '@/lib/session-config';
import { webAuthnConfig } from '@/lib/webauthn-config';

export async function POST(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const dbscToken = url.searchParams.get('dbsc');

    if (!dbscToken) {
      console.error('[WebAuthn DBSC] Missing dbsc parameter');
      return NextResponse.json({ error: 'Missing dbsc parameter' }, { status: 400 });
    }

    // Get the Sec-Session-Response JWT from the request headers
    const sessionResponseJWT = request.headers.get('sec-session-response');
    if (!sessionResponseJWT) {
      console.error('[WebAuthn DBSC] Missing Sec-Session-Response header');
      return NextResponse.json({ error: 'Missing Sec-Session-Response header' }, { status: 400 });
    }

    // Verify the JWT
    const verificationResult = verifySessionJWT(dbscToken, sessionResponseJWT);
    if (!verificationResult.success) {
      console.error('[WebAuthn DBSC] JWT verification failed:', verificationResult.error);
      return NextResponse.json({ error: verificationResult.error }, { status: 400 });
    }

    const userData = verificationResult.userData!;

    // Generate user token
    const userToken = generateRandomValue();
    storage.setDbscUserToken(dbscToken, userToken);

    // Create session in storage like other login methods
    const sessionId = storage.createSession(userData.userid);

    // Create DBSC response
    const responsePayload = createDBSCResponse(userData, dbscToken);

    // Set cookie with user ID and session ID like other login methods
    const cookieStore = await cookies();
    const originUrl = new URL(webAuthnConfig.origin);
    cookieStore.set('authorized_user', userData.userid, {
      maxAge: getSessionTimeoutSeconds(),
      httpOnly: false,
      sameSite: 'lax',
      domain: originUrl.hostname,
      path: '/',
    });
    cookieStore.set('session_id', sessionId, {
      maxAge: getSessionTimeoutSeconds(),
      httpOnly: false,
      sameSite: 'lax',
      domain: originUrl.hostname,
      path: '/',
    });

    return NextResponse.json(responsePayload);
  } catch (error) {
    console.error('[WebAuthn DBSC] Error processing registration request:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}