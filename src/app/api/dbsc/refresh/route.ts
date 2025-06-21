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
      console.error('[DBSC] Missing dbsc parameter');
      return NextResponse.json({ error: 'Missing dbsc parameter' }, { status: 400 });
    }

    const sessionResponseJWT = request.headers.get('sec-session-response');
    
    if (!sessionResponseJWT) {
      // No JWT provided - send new challenge
      const userData = storage.getDbscUserData(dbscToken);
      if (!userData) {
        console.error('[DBSC] UserData not found for dbsc token - terminating session');
        // According to DBSC spec, return continue: false to terminate the session
        return NextResponse.json({
          session_identifier: dbscToken,
          continue: false
        });
      }

      // Generate a new challenge and set it in the response header
      const newChallenge = generateRandomValue();
      storage.setDbscChallenge(dbscToken, newChallenge);
      
      const response = NextResponse.json({ error: 'Authentication required' }, { status: 401 });
      response.headers.set('Sec-Session-Challenge', `"${newChallenge}";id="${dbscToken}"`);
      
      return response;
    } else {
      // JWT provided - verify and refresh session

      // Verify the JWT
      const verificationResult = verifySessionJWT(dbscToken, sessionResponseJWT);
      if (!verificationResult.success) {
        console.error('[DBSC] JWT verification failed:', verificationResult.error);
        
        // If user data not found, terminate session according to DBSC spec
        if (verificationResult.error?.includes('UserData not found')) {
          console.error('[DBSC] UserData not found during JWT verification - terminating session');
          return NextResponse.json({
            session_identifier: dbscToken,
            continue: false
          });
        }
        
        return NextResponse.json({ error: verificationResult.error }, { status: 400 });
      }

      const userData = verificationResult.userData!;

      // Generate new user token
      const userToken = generateRandomValue();
      storage.setDbscUserToken(dbscToken, userToken);

      // Create DBSC response
      const responsePayload = createDBSCResponse(userData, dbscToken);
      
      // Set cookie with user ID and session ID like other login methods
      const sessionId = storage.createSession(userData.userid);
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
    }
  } catch (error) {
    console.error('[DBSC] Error processing refresh request:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}