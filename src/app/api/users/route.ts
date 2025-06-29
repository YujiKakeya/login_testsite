import { storage } from '@/lib/storage';
import { createSuccessResponse, handleApiError } from '@/lib/api-utils';

export async function GET() {
  try {
    // No authentication required for this endpoint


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