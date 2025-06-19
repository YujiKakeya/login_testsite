import { NextResponse } from 'next/server';
import { getSessionTimeoutMs } from './session-config';

// Cookie configuration constants
export const COOKIE_NAMES = {
  AUTHORIZED_USER: 'authorized_user',
  SESSION_ID: 'session_id'
} as const;

// Cookie options
export const COOKIE_OPTIONS = {
  httpOnly: false, // Accessible from JavaScript as per requirements
  secure: false,   // Not required for localhost development
  sameSite: 'lax' as const,
  path: '/'
} as const;

// Create cookie string with expiration
export function createCookieString(name: string, value: string, maxAgeMs?: number): string {
  const maxAge = maxAgeMs || getSessionTimeoutMs();
  const expires = new Date(Date.now() + maxAge).toUTCString();
  
  return [
    `${name}=${value}`,
    `Max-Age=${Math.floor(maxAge / 1000)}`,
    `Expires=${expires}`,
    `Path=${COOKIE_OPTIONS.path}`,
    `SameSite=${COOKIE_OPTIONS.sameSite}`
  ].join('; ');
}

// Set authentication cookies on response
export function setAuthCookies(
  response: NextResponse, 
  userId: string, 
  sessionId: string
): NextResponse {
  const maxAgeMs = getSessionTimeoutMs();
  
  // Set authorized_user cookie
  response.cookies.set(COOKIE_NAMES.AUTHORIZED_USER, userId, {
    ...COOKIE_OPTIONS,
    maxAge: Math.floor(maxAgeMs / 1000)
  });
  
  // Set session_id cookie
  response.cookies.set(COOKIE_NAMES.SESSION_ID, sessionId, {
    ...COOKIE_OPTIONS,
    maxAge: Math.floor(maxAgeMs / 1000)
  });
  
  return response;
}

// Clear authentication cookies
export function clearAuthCookies(response: NextResponse): NextResponse {
  response.cookies.set(COOKIE_NAMES.AUTHORIZED_USER, '', {
    ...COOKIE_OPTIONS,
    maxAge: 0
  });
  
  response.cookies.set(COOKIE_NAMES.SESSION_ID, '', {
    ...COOKIE_OPTIONS,
    maxAge: 0
  });
  
  return response;
}

// Get cookie value from NextRequest
export function getCookieValue(request: any, cookieName: string): string | null {
  // Handle NextRequest with cookies() method
  if (request.cookies && typeof request.cookies.get === 'function') {
    return request.cookies.get(cookieName)?.value || null;
  }
  
  // Fallback: Parse cookie header manually
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;
  
  const cookies = cookieHeader.split(';');
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === cookieName) {
      return value || null;
    }
  }
  
  return null;
}

// Validate session from cookies
export function validateSessionFromCookies(request: any): {
  userId: string | null;
  sessionId: string | null;
  isValid: boolean;
} {
  const userId = getCookieValue(request, COOKIE_NAMES.AUTHORIZED_USER);
  const sessionId = getCookieValue(request, COOKIE_NAMES.SESSION_ID);
  
  
  return {
    userId,
    sessionId,
    isValid: !!(userId && sessionId)
  };
}