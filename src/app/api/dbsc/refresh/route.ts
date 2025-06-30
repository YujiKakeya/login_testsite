import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySessionJWT, createDBSCResponse, generateRandomValue } from '@/lib/dbsc';
import { storage } from '@/lib/storage';
import { getSessionTimeoutSeconds } from '@/lib/session-config';
import { webAuthnConfig } from '@/lib/webauthn-config';
import { logger, createRequestContext, addUserContext } from '@/lib/logger';

export async function POST(request: NextRequest) {
  const context = createRequestContext(request);
  logger.dbsc.info('DBSC refresh request initiated', context);

  try {
    const url = new URL(request.url);
    const dbscToken = url.searchParams.get('dbsc');

    if (!dbscToken) {
      console.error('[DBSC] Missing dbsc parameter');
      logger.dbsc.error('Missing dbsc parameter', context);
      return NextResponse.json({ error: 'Missing dbsc parameter' }, { status: 400 });
    }

    const enhancedContext = { ...context, dbscToken };
    logger.dbsc.debug('DBSC token extracted from request', enhancedContext);

    const sessionResponseJWT = request.headers.get('sec-session-response');

    if (!sessionResponseJWT) {
      // No JWT provided - send new challenge
      logger.dbsc.debug('No JWT provided, initiating challenge flow', enhancedContext);
      
      const userData = storage.getDbscUserData(dbscToken);

      if (!userData) {
        console.error('[DBSC] UserData not found for dbsc token - terminating session');
        logger.dbsc.warn('UserData not found for dbsc token - terminating session', enhancedContext);
        // According to DBSC spec, return continue: false to terminate the session
        return NextResponse.json({
          session_identifier: dbscToken,
          continue: false
        });
      }

      const userContext = addUserContext(enhancedContext, userData.userid);
      logger.dbsc.debug('UserData found, generating challenge', userContext, { 
        hasDbscToken: !!userData.dbscToken,
        hasPublicKey: !!userData.publicKey 
      });

      // Generate a new challenge and set it in the response header
      const newChallenge = generateRandomValue();
      storage.setDbscChallenge(dbscToken, newChallenge);

      const challengeContext = { ...userContext, challenge: newChallenge };
      logger.dbsc.info('Challenge generated and stored', challengeContext);

      const response = NextResponse.json({ error: 'Authentication required' }, { status: 403 });
      response.headers.set('Sec-Session-Challenge', `"${newChallenge}";id="${dbscToken}"`);

      logger.dbsc.debug('Challenge response sent', challengeContext, {
        statusCode: 403,
        hasSecSessionChallengeHeader: true
      });

      return response;
    } else {
      // JWT provided - verify and refresh session
      logger.dbsc.debug('JWT provided, starting verification', enhancedContext, {
        jwtLength: sessionResponseJWT.length
      });

      // Verify the JWT
      const verificationResult = verifySessionJWT(dbscToken, sessionResponseJWT);
      if (!verificationResult.success) {
        console.error('[DBSC] JWT verification failed:', verificationResult.error);
        logger.dbsc.error('JWT verification failed', enhancedContext, {
          error: verificationResult.error
        });

        // If user data not found, terminate session according to DBSC spec
        if (verificationResult.error?.includes('UserData not found')) {
          console.error('[DBSC] UserData not found during JWT verification - terminating session');
          logger.dbsc.warn('UserData not found during JWT verification - terminating session', enhancedContext);
          return NextResponse.json({
            session_identifier: dbscToken,
            continue: false
          });
        }

        return NextResponse.json({ error: verificationResult.error }, { status: 400 });
      }

      const userData = verificationResult.userData!;
      const userContext = addUserContext(enhancedContext, userData.userid);
      
      logger.dbsc.info('JWT verification successful', userContext, {
        hasDbscToken: !!userData.dbscToken,
        hasPublicKey: !!userData.publicKey
      });

      // Create DBSC response
      const responsePayload = createDBSCResponse(userData, dbscToken);
      logger.dbsc.debug('DBSC response created', userContext, {
        responsePayloadKeys: Object.keys(responsePayload)
      });

      // Set cookie with user ID and session ID like other login methods
      const sessionId = storage.createSession(userData.userid);
      const sessionContext = { ...userContext, sessionId };
      
      logger.dbsc.debug('Session created', sessionContext, {
        sessionTimeout: getSessionTimeoutSeconds()
      });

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

      logger.dbsc.info('DBSC refresh successful, cookies set', sessionContext, {
        cookieDomain: originUrl.hostname,
        cookieMaxAge: getSessionTimeoutSeconds()
      });

      return NextResponse.json(responsePayload);
    }
  } catch (error) {
    console.error('[DBSC] Error processing refresh request:', error);
    logger.dbsc.error('Error processing refresh request', context, {}, error as Error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}