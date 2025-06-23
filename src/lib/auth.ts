import crypto from 'crypto';
import { storage } from './storage';
import { ERROR_MESSAGES } from './constants';

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export function verifyPassword(password: string, hash: string): boolean {
  const passwordHash = hashPassword(password);
  return passwordHash === hash;
}

export function generateChallenge(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export interface AuthResult {
  success: boolean;
  user?: { id: string; password: string };
  error?: string;
}

export function authenticateUser(id: string, password: string): AuthResult {
  if (!id || !password) {
    return { success: false, error: 'Missing id or password' };
  }

  // Get user
  const user = storage.getUser(id);
  if (!user || !user.password) {
    return { success: false, error: ERROR_MESSAGES.INVALID_CREDENTIALS };
  }

  // Verify password
  if (!verifyPassword(password, user.password.hash)) {
    return { success: false, error: ERROR_MESSAGES.INVALID_CREDENTIALS };
  }

  return { success: true, user: { id, password: user.password.hash } };
}