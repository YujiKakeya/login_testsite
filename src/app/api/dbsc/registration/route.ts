import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySessionJWT, createDBSCResponse } from '@/lib/dbsc';
import { storage } from '@/lib/storage';
import { getSessionTimeoutSeconds } from '@/lib/session-config';
import { webAuthnConfig } from '@/lib/webauthn-config';
import { logger, createRequestContext, addUserContext } from '@/lib/logger';

export async function POST(request: NextRequest) {
  const context = createRequestContext(request);
  logger.dbsc.info('DBSC registration request initiated', context);

  try {
    const url = new URL(request.url);
    const dbscToken = url.searchParams.get('dbsc');

    if (!dbscToken) {
      console.error('[DBSC] Missing dbsc parameter');
      logger.dbsc.error('Missing dbsc parameter', context);
      return NextResponse.json({ error: 'Missing dbsc parameter' }, { status: 400 });
    }

    const enhancedContext = { ...context, dbscToken };
    logger.dbsc.debug('DBSC token extracted from registration request', enhancedContext);

    // Get the Sec-Session-Response JWT from the request headers
    const sessionResponseJWT = request.headers.get('sec-session-response');
    if (!sessionResponseJWT) {
      console.error('[DBSC] Missing Sec-Session-Response header');
      logger.dbsc.error('Missing Sec-Session-Response header', enhancedContext);
      return NextResponse.json({ error: 'Missing Sec-Session-Response header' }, { status: 400 });
    }

    logger.dbsc.debug('JWT found in Sec-Session-Response header', enhancedContext, {
      jwtLength: sessionResponseJWT.length
    });

    // Verify the JWT
    const verificationResult = verifySessionJWT(dbscToken, sessionResponseJWT);
    if (!verificationResult.success) {
      console.error('[DBSC] JWT verification failed:', verificationResult.error);
      logger.dbsc.error('JWT verification failed during registration', enhancedContext, {
        error: verificationResult.error
      });
      return NextResponse.json({ error: verificationResult.error }, { status: 400 });
    }

    const userData = verificationResult.userData!;
    const userContext = addUserContext(enhancedContext, userData.userid);
    
    logger.dbsc.info('JWT verification successful for registration', userContext, {
      hasDbscToken: !!userData.dbscToken,
      hasPublicKey: !!userData.publicKey
    });

    // Create session in storage like other login methods
    const sessionId = storage.createSession(userData.userid);
    const sessionContext = { ...userContext, sessionId };
    
    logger.dbsc.debug('Session created for DBSC registration', sessionContext, {
      sessionTimeout: getSessionTimeoutSeconds()
    });

    // Create DBSC response
    const responsePayload = createDBSCResponse(userData, dbscToken);
    logger.dbsc.debug('DBSC registration response created', sessionContext, {
      responsePayloadKeys: Object.keys(responsePayload)
    });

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

    logger.dbsc.info('DBSC registration successful, cookies set', sessionContext, {
      cookieDomain: originUrl.hostname,
      cookieMaxAge: getSessionTimeoutSeconds()
    });

    return NextResponse.json(responsePayload);
  } catch (error) {
    console.error('[DBSC] Error processing registration request:', error);
    logger.dbsc.error('Error processing registration request', context, {}, error as Error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}