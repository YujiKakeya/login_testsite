import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySessionJWT, createDBSCResponse, generateRandomValue, dbscDatabase } from '@/lib/dbsc';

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
      const userData = dbscDatabase[dbscToken];
      if (!userData) {
        console.error('[DBSC] UserData not found for dbsc token');
        return NextResponse.json({ error: 'UserData not found' }, { status: 400 });
      }

      // Generate a new challenge and set it in the response header
      const newChallenge = generateRandomValue();
      userData.setChallenge(newChallenge);
      
      const response = NextResponse.json({ error: 'Authentication required' }, { status: 401 });
      response.headers.set('Sec-Session-Challenge', `"${newChallenge}";id="${dbscToken}"`);
      
      return response;
    } else {
      // JWT provided - verify and refresh session

      // Verify the JWT
      const verificationResult = verifySessionJWT(dbscToken, sessionResponseJWT);
      if (!verificationResult.success) {
        console.error('[DBSC] JWT verification failed:', verificationResult.error);
        return NextResponse.json({ error: verificationResult.error }, { status: 400 });
      }

      const userData = verificationResult.userData!;

      // Generate new user token
      const userToken = generateRandomValue();
      userData.setUserToken(userToken);

      // Create DBSC response
      const responsePayload = createDBSCResponse(userData, dbscToken);
      
      // Set cookie
      const cookieStore = await cookies();
      cookieStore.set('authorized_user', userToken, {
        maxAge: 30, // 30 seconds
        httpOnly: false,
        sameSite: 'lax',
        domain: 'localhost',
        path: '/',
      });

      return NextResponse.json(responsePayload);
    }
  } catch (error) {
    console.error('[DBSC] Error processing refresh request:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}