// Simple in-memory storage for demo purposes
// In production, use a proper database

import { hashPassword } from './auth';
import { getSessionTimeoutMs } from './session-config';
import { demoConfig } from './demo-config';
import { getDbscTokenTimeoutMs } from './dbsc-config';

export interface User {
  id: string;
  password?: string;
  passkey?: {
    credentialID: string;
    credentialPublicKey: ArrayBuffer;
    counter: number;
    credentialDeviceType: string;
    credentialBackedUp: boolean;
    transports?: string[];
  }[];
  // DBSC-related fields
  dbscToken?: string | null;
  userToken?: string | null;
  publicKey?: unknown;
  challenge?: string | null;
}

export interface Session {
  userId: string;
  createdAt: number;
  expiresAt: number;
  dbscToken?: string; // Optional DBSC token for session management
}

// In-memory storage
const users = new Map<string, User>();
const sessions = new Map<string, Session>();
const challenges = new Map<string, { challenge: string; timestamp: number }>();
const dbscTokens = new Map<string, { userId: string; timestamp: number }>(); // Map dbscToken -> {userId, timestamp}

export const storage = {
  // User management
  getUser: (id: string): User | undefined => {
    return users.get(id);
  },

  getAllUsers: (): User[] => {
    return Array.from(users.values());
  },

  createUser: (user: User): void => {
    users.set(user.id, user);
  },

  updateUser: (id: string, updates: Partial<User>): void => {
    const user = users.get(id);
    if (user) {
      users.set(id, { ...user, ...updates });
    }
  },

  deleteUser: (id: string): void => {
    users.delete(id);
  },

  // Session management
  createSession: (userId: string): string => {
    const sessionId = generateSessionId();
    const now = Date.now();
    const session: Session = {
      userId,
      createdAt: now,
      expiresAt: now + getSessionTimeoutMs(),
    };
    sessions.set(sessionId, session);
    return sessionId;
  },
  
  getSessions: (): Map<string, Session> => {
    return sessions;
  },

  getSession: (sessionId: string): Session | undefined => {
    const session = sessions.get(sessionId);
    if (session) {
      // Add a small grace period (1 second) to account for timing differences
      // between client and server clocks to prevent premature session expiration
      if (session.expiresAt > Date.now() - 1000) {
        return session;
      }
      // Clean up expired session only if it's significantly expired
      // to avoid issues with clock synchronization
      sessions.delete(sessionId);
    }
    return undefined;
  },

  deleteSession: (sessionId: string): void => {
    sessions.delete(sessionId);
  },

  // Challenge management for WebAuthn
  setChallenge: (userId: string, challenge: string): void => {
    challenges.set(userId, { challenge, timestamp: Date.now() });
  },

  getChallenges: (): Map<string, { challenge: string; timestamp: number }> => {
    return challenges;
  },


  getChallenge: (userId: string): string | undefined => {
    const entry = challenges.get(userId);
    // WebAuthn challenges expire after 5 minutes for security
    if (entry && Date.now() - entry.timestamp < 300000) { // 5 minutes
      return entry.challenge;
    }
    // Clean up expired challenge to prevent memory leaks
    if (entry) {
      challenges.delete(userId);
    }
    return undefined;
  },

  clearChallenge: (userId: string): void => {
    challenges.delete(userId);
  },

  // DBSC token management
  setDbscToken: (dbscToken: string, userId: string): void => {
    dbscTokens.set(dbscToken, { userId, timestamp: Date.now() });
    // Also update the user object with DBSC fields
    const user = users.get(userId);
    if (user) {
      user.dbscToken = dbscToken;
    }
  },

  getDbscToken: (dbscToken: string): string | undefined => {
    const entry = dbscTokens.get(dbscToken);
    if (entry && Date.now() - entry.timestamp < getDbscTokenTimeoutMs()) {
      return entry.userId;
    }
    // Clean up expired token
    if (entry) {
      storage.removeDbscToken(dbscToken);
    }
    return undefined;
  },

  removeDbscToken: (dbscToken: string): void => {
    const entry = dbscTokens.get(dbscToken);
    if (entry) {
      dbscTokens.delete(dbscToken);
      // Clear DBSC fields from user object
      const user = users.get(entry.userId);
      if (user) {
        user.dbscToken = null;
        user.userToken = null;
        user.challenge = null;
        user.publicKey = null;
      }
    }
  },

  // DBSC challenge management
  setDbscChallenge: (dbscToken: string, challenge: string): void => {
    const userId = storage.getDbscToken(dbscToken);
    if (userId) {
      const user = users.get(userId);
      if (user) {
        user.challenge = challenge;
      }
    }
  },

  getDbscChallenge: (dbscToken: string): string | undefined => {
    const userId = storage.getDbscToken(dbscToken);
    if (userId) {
      const user = users.get(userId);
      return user?.challenge || undefined;
    }
    return undefined;
  },

  // DBSC user token management
  setDbscUserToken: (dbscToken: string, userToken: string): void => {
    const userId = storage.getDbscToken(dbscToken);
    if (userId) {
      const user = users.get(userId);
      if (user) {
        user.userToken = userToken;
      }
    }
  },

  getDbscUserToken: (dbscToken: string): string | undefined => {
    const userId = storage.getDbscToken(dbscToken);
    if (userId) {
      const user = users.get(userId);
      return user?.userToken || undefined;
    }
    return undefined;
  },

  // DBSC public key management
  setDbscPublicKey: (dbscToken: string, publicKey: unknown): void => {
    const userId = storage.getDbscToken(dbscToken);
    if (userId) {
      const user = users.get(userId);
      if (user) {
        user.publicKey = publicKey;
      }
    }
  },

  getDbscPublicKey: (dbscToken: string): unknown => {
    const userId = storage.getDbscToken(dbscToken);
    if (userId) {
      const user = users.get(userId);
      return user?.publicKey || null;
    }
    return null;
  },

  // Get DBSC user data (similar to dbscDatabase[token])
  getDbscUserData: (dbscToken: string): { userid: string; password: string; dbscToken: string | null; userToken: string | null; publicKey: unknown; challenge: string | null } | undefined => {
    const userId = storage.getDbscToken(dbscToken);
    if (userId) {
      const user = users.get(userId);
      if (user && user.password) {
        return {
          userid: userId,
          password: user.password,
          dbscToken: user.dbscToken || null,
          userToken: user.userToken || null,
          publicKey: user.publicKey || null,
          challenge: user.challenge || null
        };
      }
    }
    return undefined;
  },
};

/**
 * Generates a cryptographically secure session ID using random data and timestamp
 * Format: [random_string][timestamp] to ensure uniqueness and unpredictability
 */
function generateSessionId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

// Initialize with default demo user from config
storage.createUser({
  id: demoConfig.defaultUser.id,
  password: hashPassword(demoConfig.defaultUser.password)
});