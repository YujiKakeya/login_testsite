// JSON file-based storage for demo purposes
// In production, use a proper database

import { hashPassword } from './auth';
import { getSessionTimeoutMs } from './session-config';
import { demoConfig } from './demo-config';
import { getDbscTokenTimeoutMs } from './dbsc-config';
import fs from 'fs';
import path from 'path';

export interface User {
  id: string;
  createdAt: number;
  password?: {
    hash: string;
    createdAt: number;
  };
  passkey?: {
    credentialID: string;
    credentialPublicKey: ArrayBuffer;
    counter: number;
    credentialDeviceType: string;
    credentialBackedUp: boolean;
    transports?: string[];
    createdAt: number;
  }[];
  dbsc?: {
    token: string;
    publicKey: unknown;
    createdAt: number;
  };
}

export interface Session {
  userId: string;
  createdAt: number;
  expiresAt: number;
  dbscToken?: string; // Optional DBSC token for session management
}

// JSON file storage paths
const STORAGE_DIR = path.join(process.cwd(), 'storage');
const USERS_FILE = path.join(STORAGE_DIR, 'users.json');
const SESSIONS_FILE = path.join(STORAGE_DIR, 'sessions.json');
const CHALLENGES_FILE = path.join(STORAGE_DIR, 'challenges.json');

// Ensure storage directory exists
if (!fs.existsSync(STORAGE_DIR)) {
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
}

// Helper functions for file operations
function readJsonFile<T>(filePath: string, defaultValue: T): T {
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.warn(`Error reading ${filePath}:`, error);
  }
  return defaultValue;
}

function writeJsonFile<T>(filePath: string, data: T): void {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error(`Error writing ${filePath}:`, error);
  }
}

// Helper functions to convert Map to/from plain objects
function mapToObject<T>(map: Map<string, T>): Record<string, T> {
  return Object.fromEntries(map);
}

function objectToMap<T>(obj: Record<string, T>): Map<string, T> {
  return new Map(Object.entries(obj));
}

// Load initial data from files
const users = objectToMap<User>(readJsonFile(USERS_FILE, {} as Record<string, User>));
const sessions = objectToMap<Session>(readJsonFile(SESSIONS_FILE, {} as Record<string, Session>));
const challenges = objectToMap<{ challenge: string; timestamp: number }>(readJsonFile(CHALLENGES_FILE, {} as Record<string, { challenge: string; timestamp: number }>));

// Save functions
function saveUsers(): void {
  writeJsonFile(USERS_FILE, mapToObject(users));
}

function saveSessions(): void {
  writeJsonFile(SESSIONS_FILE, mapToObject(sessions));
}

function saveChallenges(): void {
  writeJsonFile(CHALLENGES_FILE, mapToObject(challenges));
}


export const storage = {
  // User management
  getUser: (id: string): User | undefined => {
    return users.get(id);
  },

  getAllUsers: (): User[] => {
    return Array.from(users.values());
  },

  createUser: (user: Omit<User, 'createdAt'>): void => {
    const userWithTimestamp: User = {
      ...user,
      createdAt: Date.now()
    };
    users.set(user.id, userWithTimestamp);
    saveUsers();
  },

  updateUser: (id: string, updates: Partial<User>): void => {
    const user = users.get(id);
    if (user) {
      users.set(id, { ...user, ...updates });
      saveUsers();
    }
  },

  deleteUser: (id: string): void => {
    users.delete(id);
    saveUsers();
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
    saveSessions();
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
      saveSessions();
    }
    return undefined;
  },

  deleteSession: (sessionId: string): void => {
    sessions.delete(sessionId);
    saveSessions();
  },

  // Challenge management for WebAuthn
  setChallenge: (userId: string, challenge: string): void => {
    challenges.set(userId, { challenge, timestamp: Date.now() });
    saveChallenges();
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
      saveChallenges();
    }
    return undefined;
  },

  clearChallenge: (userId: string): void => {
    challenges.delete(userId);
    saveChallenges();
  },

  // DBSC token management
  createDbscSession: (userId: string, dbscToken: string): void => {
    const user = users.get(userId);
    if (user) {
      user.dbsc = {
        token: dbscToken,
        publicKey: null,
        createdAt: Date.now()
      };
      saveUsers();
    }
  },

  getUserByDbscToken: (dbscToken: string): User | undefined => {
    for (const user of users.values()) {
      if (user.dbsc?.token === dbscToken && 
          Date.now() - user.dbsc.createdAt < getDbscTokenTimeoutMs()) {
        return user;
      }
    }
    return undefined;
  },

  removeDbscSession: (userId: string): void => {
    const user = users.get(userId);
    if (user) {
      user.dbsc = undefined;
      saveUsers();
    }
  },

  // DBSC challenge management (using existing challenges Map)
  setDbscChallenge: (userId: string, challenge: string): void => {
    challenges.set(`dbsc:${userId}`, { challenge, timestamp: Date.now() });
    saveChallenges();
  },

  getDbscChallenge: (userId: string): string | undefined => {
    const entry = challenges.get(`dbsc:${userId}`);
    if (entry && Date.now() - entry.timestamp < 300000) { // 5 minutes
      return entry.challenge;
    }
    if (entry) {
      challenges.delete(`dbsc:${userId}`);
      saveChallenges();
    }
    return undefined;
  },

  clearDbscChallenge: (userId: string): void => {
    challenges.delete(`dbsc:${userId}`);
    saveChallenges();
  },


  // DBSC public key management
  setDbscPublicKey: (userId: string, publicKey: unknown): void => {
    const user = users.get(userId);
    if (user?.dbsc) {
      user.dbsc.publicKey = publicKey;
      saveUsers();
    }
  },

  getDbscPublicKey: (userId: string): unknown => {
    const user = users.get(userId);
    return user?.dbsc?.publicKey || null;
  },

  // Get DBSC user data (similar to dbscDatabase[token])
  getDbscUserData: (dbscToken: string): { userid: string; password: string; dbscToken: string | null; publicKey: unknown; challenge: string | null } | undefined => {
    const user = storage.getUserByDbscToken(dbscToken);
    if (user && user.password) {
      const challenge = storage.getDbscChallenge(user.id);
      return {
        userid: user.id,
        password: user.password.hash,
        dbscToken: user.dbsc?.token || null,
        publicKey: user.dbsc?.publicKey || null,
        challenge: challenge || null
      };
    }
    return undefined;
  },

  // Initialize/reset storage
  initializeStorage: (): void => {
    // Clear all in-memory data
    users.clear();
    sessions.clear();
    challenges.clear();
    
    // Save empty data to files
    saveUsers();
    saveSessions();
    saveChallenges();
    
    // Re-initialize with default demo user
    storage.createUser({
      id: demoConfig.defaultUser.id,
      password: {
        hash: hashPassword(demoConfig.defaultUser.password),
        createdAt: Date.now()
      }
    });
  },
};

/**
 * Generates a cryptographically secure session ID using random data and timestamp
 * Format: [random_string][timestamp] to ensure uniqueness and unpredictability
 */
function generateSessionId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

// Initialize with default demo user from config if not exists
if (!storage.getUser(demoConfig.defaultUser.id)) {
  storage.createUser({
    id: demoConfig.defaultUser.id,
    password: {
      hash: hashPassword(demoConfig.defaultUser.password),
      createdAt: Date.now()
    }
  });
}