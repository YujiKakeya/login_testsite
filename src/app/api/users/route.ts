import { NextRequest } from 'next/server';
import { storage } from '@/lib/storage';
import { createErrorResponse, createSuccessResponse, handleApiError } from '@/lib/api-utils';
import { ERROR_MESSAGES, HTTP_STATUS } from '@/lib/constants';

export async function GET(request: NextRequest) {
  try {
    // Require authentication to view user list
    const sessionId = request.cookies.get('session_id')?.value;
    
    if (!sessionId) {
      return createErrorResponse(ERROR_MESSAGES.AUTH_REQUIRED, HTTP_STATUS.UNAUTHORIZED);
    }

    // Verify session
    const session = storage.getSession(sessionId);
    if (!session) {
      return createErrorResponse('Invalid or expired session', HTTP_STATUS.UNAUTHORIZED);
    }

    const allUsers = storage.getAllUsers();
    const allSessions = storage.getSessions();
    
    // Return user info with session data
    const userList = allUsers.map(user => {
      // Find active sessions for this user
      const userSessions = Array.from(allSessions.entries())
        .filter(([, session]) => session.userId === user.id)
        .map(([sessionId, session]) => ({
          sessionId,
          createdAt: session.createdAt,
          expiresAt: session.expiresAt,
          isExpired: session.expiresAt < Date.now()
        }));

      return {
        id: user.id,
        hasPassword: !!user.password,
        hasPasskey: !!(user.passkey && user.passkey.length > 0),
        passkeyCount: user.passkey?.length || 0,
        sessions: userSessions,
        hasActiveSessions: userSessions.some(s => !s.isExpired)
      };
    });

    return createSuccessResponse({ users: userList });
  } catch (error) {
    return handleApiError(error, 'Get users');
  }
}