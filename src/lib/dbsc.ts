import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { getSessionTimeoutSeconds } from './session-config';
import { webAuthnConfig } from './webauthn-config';

export interface UserData {
  dbscToken: string | null;
  userToken: string | null;
  publicKey: unknown;
  challenge: string | null;
  userid: string;
  password: string;
}

export class DBSCUserData implements UserData {
  dbscToken: string | null;
  userToken: string | null;
  publicKey: unknown;
  challenge: string | null;
  userid: string;
  password: string;

  constructor(userid: string, password: string, dbscToken: string | null = null, challenge: string | null = null) {
    this.userid = userid;
    this.password = password;
    this.dbscToken = dbscToken;
    this.challenge = challenge;
    this.userToken = null;
    this.publicKey = null;
  }

  setChallenge(challenge: string) {
    this.challenge = challenge;
  }

  getChallenge() {
    return this.challenge;
  }

  setUserToken(userToken: string) {
    this.userToken = userToken;
  }

  getUserToken() {
    return this.userToken;
  }

  setPublicKey(publicKey: unknown) {
    this.publicKey = publicKey;
  }

  getPublicKey() {
    return this.publicKey;
  }
}

// Generate a random string using crypto
export function generateRandomValue(length: number = 8): string {
  return crypto.randomBytes(length).toString('base64url').replaceAll('-', '1').replaceAll('_', '2');
}

// DBSC database is now integrated into storage.ts

export interface DBSCVerificationResult {
  success: boolean;
  userData?: { userid: string; password: string; dbscToken: string | null; userToken: string | null; publicKey: unknown; challenge: string | null };
  error?: string;
}

export function verifySessionJWT(
  dbscToken: string,
  sessionResponseJWT: string
): DBSCVerificationResult {
  try {
    // Import storage dynamically to avoid circular dependencies
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { storage } = require('./storage');

    // Retrieve the userdata for this session
    const userData = storage.getDbscUserData(dbscToken);
    if (!userData) {
      return { success: false, error: 'UserData not found for DBSC token' };
    }

    // Retrieve the stored challenge for this session
    const storedChallenge = userData.challenge;
    if (!storedChallenge) {
      return { success: false, error: 'No challenge found for this session' };
    }

    // Decode the JWT without verification to extract the header and payload
    const decodedJWT = jwt.decode(sessionResponseJWT, { complete: true });
    if (!decodedJWT || !decodedJWT.payload || typeof decodedJWT.payload === 'string') {
      return { success: false, error: 'Failed to decode JWT' };
    }

    const payload = decodedJWT.payload as jwt.JwtPayload;
    if (!payload.key || !payload.jti) {
      return { success: false, error: 'JWT missing required fields (key or jti)' };
    }

    let publicKey;
    if (userData.publicKey === null) {
      // Get the public key from the JWT payload (registration)
      const key = {
        key: payload.key,
        format: 'jwk' as const
      };

      publicKey = crypto.createPublicKey(key);
      storage.setDbscPublicKey(dbscToken, key);
    } else {
      // Use the public key stored in the user database (refresh)
      publicKey = crypto.createPublicKey(userData.publicKey as string);
    }

    // Verify the JWT using the public key
    const verifiedJWT = jwt.verify(sessionResponseJWT, publicKey, {
      algorithms: ['RS256'],
    }) as jwt.JwtPayload;

    // Verify the challenge (jti) in the JWT against the stored challenge
    if (verifiedJWT.jti !== storedChallenge) {
      return { success: false, error: `Challenge mismatch: ${verifiedJWT.jti} vs ${storedChallenge}` };
    }

    return { success: true, userData };
  } catch (error) {
    return { success: false, error: `JWT verification failed: ${error}` };
  }
}

export function createDBSCResponse(_userData: { userid: string; password: string; dbscToken: string | null; userToken: string | null; publicKey: unknown; challenge: string | null }, dbscToken: string) {
  const COOKIE_MAX_AGE = getSessionTimeoutSeconds();
  const originUrl = new URL(webAuthnConfig.origin);
  const DOMAIN = originUrl.hostname;

  return {
    session_identifier: dbscToken,
    refresh_url: `/api/dbsc/refresh?dbsc=${dbscToken}`,
    defer_requests: true,
    scope: {
      origin: webAuthnConfig.origin,
      scope_specification: [
        {
          type: 'include',
          domain: DOMAIN,
          path: '/'
        }
      ]
    },
    credentials: [{
      type: 'cookie',
      name: 'authorized_user',
      attributes: `Domain=${DOMAIN}; Path=/; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE};`,
    },
    {
      type: 'cookie',
      name: 'session_id',
      attributes: `Domain=${DOMAIN}; Path=/; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE};`,
    }]
  };
}

// Common DBSC handler function
export function handleDbscFlow(userId: string, authType: 'password' | 'webauthn') {
  // Generate DBSC token and challenge
  const dbscToken = generateRandomValue();
  const challenge = generateRandomValue();
  
  // Determine the correct registration path based on auth type
  const registrationPath = authType === 'webauthn' 
    ? `/api/webauthn/dbsc/registration?dbsc=${dbscToken}`
    : `/api/dbsc/registration?dbsc=${dbscToken}`;
  
  const sessionRegistration = `(RS256);challenge="${challenge}";path="${registrationPath}";authorization="test"`;

  // Import storage dynamically to avoid circular dependencies
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { storage } = require('./storage');
  
  // Save the DBSC data in storage
  storage.setDbscToken(dbscToken, userId);
  storage.setDbscChallenge(dbscToken, challenge);

  return {
    dbscToken,
    challenge,
    sessionRegistration
  };
}