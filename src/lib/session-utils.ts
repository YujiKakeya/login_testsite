import { storage } from './storage';
import { validateSessionFromCookies, setAuthCookies, clearAuthCookies } from './cookie-utils';
import { createErrorResponse, createSuccessResponse } from './api-utils';
import { NextRequest, NextResponse } from 'next/server';

// Session creation with automatic cookie setting
export function createUserSession(userId: string): {
  sessionId: string;
  createdAt: number;
  expiresAt: number;
} {
  const sessionId = storage.createSession(userId);
  const session = storage.getSession(sessionId);
  
  if (!session) {
    throw new Error('Failed to create session');
  }
  
  return {
    sessionId,
    createdAt: session.createdAt,
    expiresAt: session.expiresAt
  };
}

// Validate session from request and return user info
export function validateUserSession(request: NextRequest): {
  isValid: boolean;
  userId: string | null;
  sessionId: string | null;
  session: any | null;
} {
  const { userId, sessionId, isValid: cookiesValid } = validateSessionFromCookies(request);
  
  if (!cookiesValid || !sessionId) {
    return {
      isValid: false,
      userId: null,
      sessionId: null,
      session: null
    };
  }
  
  // Validate session exists and is not expired
  const session = storage.getSession(sessionId);
  if (!session) {
    return {
      isValid: false,
      userId,
      sessionId,
      session: null
    };
  }
  
  // Double-check userId matches
  if (session.userId !== userId) {
    return {
      isValid: false,
      userId,
      sessionId,
      session: null
    };
  }
  
  return {
    isValid: true,
    userId,
    sessionId,
    session
  };
}

// Middleware-like function for protected routes
export function requireAuth(request: NextRequest): {
  response: NextResponse | null;
  userId: string;
  sessionId: string;
} {
  const validation = validateUserSession(request);
  
  
  if (!validation.isValid) {
    return {
      response: createErrorResponse('Authentication required', 401),
      userId: '',
      sessionId: ''
    };
  }
  
  return {
    response: null,
    userId: validation.userId!,
    sessionId: validation.sessionId!
  };
}

// Create authenticated response with fresh cookies
export function createAuthenticatedResponse<T>(
  data: T,
  userId: string,
  message?: string
): NextResponse {
  const { sessionId } = createUserSession(userId);
  
  // Store cookie creation time for client-side countdown
  const response = createSuccessResponse({
    ...data,
    cookieCreationTime: Date.now()
  }, message);
  
  return setAuthCookies(response, userId, sessionId);
}

// Logout and clear session
export function logoutUser(
  sessionId: string | null,
  response?: NextResponse
): NextResponse {
  if (sessionId) {
    storage.deleteSession(sessionId);
  }
  
  const logoutResponse = response || createSuccessResponse(
    { message: 'Logged out successfully' }
  );
  
  return clearAuthCookies(logoutResponse);
}

// Cleanup expired sessions (utility function)
export function cleanupExpiredSessions(): number {
  const sessions = storage.getSessions();
  const now = Date.now();
  let cleanedCount = 0;
  
  for (const [sessionId, session] of sessions.entries()) {
    if (session.expiresAt <= now) {
      storage.deleteSession(sessionId);
      cleanedCount++;
    }
  }
  
  return cleanedCount;
}