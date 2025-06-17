import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySessionJWT, createDBSCResponse, generateRandomValue } from '@/lib/dbsc';

export async function POST(request: NextRequest) {
  console.log('[DBSC] === Received DBSC Registration Request ===');
  
  try {
    const url = new URL(request.url);
    const dbscToken = url.searchParams.get('dbsc');
    
    if (!dbscToken) {
      console.error('[DBSC] Missing dbsc parameter');
      return NextResponse.json({ error: 'Missing dbsc parameter' }, { status: 400 });
    }

    // Get the Sec-Session-Response JWT from the request headers
    const sessionResponseJWT = request.headers.get('sec-session-response');
    if (!sessionResponseJWT) {
      console.error('[DBSC] Missing Sec-Session-Response header');
      return NextResponse.json({ error: 'Missing Sec-Session-Response header' }, { status: 400 });
    }

    console.log('[DBSC] DBSC Token:', dbscToken);
    console.log('[DBSC] Sec-Session-Response JWT received');

    // Verify the JWT
    const verificationResult = verifySessionJWT(dbscToken, sessionResponseJWT);
    if (!verificationResult.success) {
      console.error('[DBSC] JWT verification failed:', verificationResult.error);
      return NextResponse.json({ error: verificationResult.error }, { status: 400 });
    }

    const userData = verificationResult.userData!;
    console.log('[DBSC] JWT Verification was Successful');

    // Generate user token
    const userToken = generateRandomValue();
    userData.setUserToken(userToken);
    
    console.log('[DBSC] Generated User Token:', userToken);

    // Create DBSC response
    const responsePayload = createDBSCResponse(userData, dbscToken);
    
    // Set cookie
    const cookieStore = await cookies();
    console.log(userToken);
    cookieStore.set('authorized_user', userToken, {
      maxAge: 30, // 30 seconds
      httpOnly: false,
      sameSite: 'lax',
      domain: 'localhost',
      path: '/',
    });

    console.log('[DBSC] Response Payload:', responsePayload);
    console.log('[DBSC] === Sent response ===');
    
    return NextResponse.json(responsePayload);
  } catch (error) {
    console.error('[DBSC] Error processing registration request:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}