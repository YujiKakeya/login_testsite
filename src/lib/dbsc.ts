import crypto from 'crypto';
import jwt from 'jsonwebtoken';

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

// In-memory storage for DBSC sessions (use proper database in production)
export const dbscDatabase: { [key: string]: DBSCUserData } = {};

export interface DBSCVerificationResult {
  success: boolean;
  userData?: DBSCUserData;
  error?: string;
}

export function verifySessionJWT(
  dbscToken: string,
  sessionResponseJWT: string
): DBSCVerificationResult {
  try {
    // Retrieve the userdata for this session
    const userData = dbscDatabase[dbscToken];
    if (!userData) {
      return { success: false, error: 'UserData not found for DBSC token' };
    }

    // Retrieve the stored challenge for this session
    const storedChallenge = userData.getChallenge();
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
    if (userData.getPublicKey() === null) {
      // Get the public key from the JWT payload (registration)
      const key = {
        key: payload.key,
        format: 'jwk' as const
      };

      publicKey = crypto.createPublicKey(key);
      userData.setPublicKey(key);
    } else {
      // Use the public key stored in the user database (refresh)
      publicKey = crypto.createPublicKey(userData.getPublicKey() as string);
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

export function createDBSCResponse(userData: DBSCUserData, dbscToken: string) {
  const COOKIE_MAX_AGE = 30; // 30 seconds
  const DOMAIN = 'localhost';
  const SCHEMA = 'http';

  return {
    session_identifier: dbscToken,
    refresh_url: `/api/dbsc/refresh?dbsc=${dbscToken}`,
    defer_requests: true,
    scope: {
      origin: `${SCHEMA}://${DOMAIN}:3000`,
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
    }]
  };
}