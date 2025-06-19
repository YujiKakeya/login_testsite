// Simple in-memory storage for demo purposes
// In production, use a proper database

import { hashPassword } from './auth';
import { getSessionTimeoutMs } from './session-config';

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
      if (session.expiresAt > Date.now() - 1000) {
        return session;
      }
      // Clean up expired session only if it's significantly expired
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
    if (entry && Date.now() - entry.timestamp < 300000) { // 5 minutes
      return entry.challenge;
    }
    // Clean up expired challenge
    if (entry) {
      challenges.delete(userId);
    }
    return undefined;
  },

  clearChallenge: (userId: string): void => {
    challenges.delete(userId);
  },
};

function generateSessionId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

// Initialize with default admin user
storage.createUser({
  id: 'admin@macnica.co.jp',
  password: hashPassword('password')
});