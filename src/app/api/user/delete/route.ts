import { NextRequest } from 'next/server';
import { storage } from '@/lib/storage';
import { webAuthnConfig } from '@/lib/webauthn-config';
import { createErrorResponse, createSuccessResponse, handleApiError } from '@/lib/api-utils';
import { clearAuthCookies } from '@/lib/cookie-utils';
import { ERROR_MESSAGES, HTTP_STATUS } from '@/lib/constants';
import type { DeleteUserResponse } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    // Get session from cookies (using NextRequest.cookies directly)
    const sessionId = request.cookies.get('session_id')?.value;
    
    if (!sessionId) {
      return createErrorResponse(ERROR_MESSAGES.AUTH_REQUIRED, HTTP_STATUS.UNAUTHORIZED);
    }

    // Verify session
    const session = storage.getSession(sessionId);
    if (!session) {
      return createErrorResponse('Invalid or expired session', HTTP_STATUS.UNAUTHORIZED);
    }

    const userId = session.userId;

    // Get user from storage
    const user = storage.getUser(userId);
    if (!user) {
      return createErrorResponse(ERROR_MESSAGES.USER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    // Collect credential IDs before deletion
    const credentialIds = user.passkey ? user.passkey.map(passkey => passkey.credentialID) : [];

    // Delete user from storage
    storage.deleteUser(userId);

    // Delete all sessions for this user
    const sessions = storage.getSessions();
    const sessionsToDelete: string[] = [];
    
    sessions.forEach((session, sessionId) => {
      if (session.userId === userId) {
        sessionsToDelete.push(sessionId);
      }
    });
    
    sessionsToDelete.forEach(sessionId => {
      storage.deleteSession(sessionId);
    });

    const responseData: DeleteUserResponse = {
      message: 'User account deleted successfully',
      credentialIds,
      deletedCredentialCount: credentialIds.length,
      rpId: webAuthnConfig.rpID
    };

    // Create response and clear cookies
    const response = createSuccessResponse(responseData);
    return clearAuthCookies(response);

  } catch (error) {
    return handleApiError(error, 'User deletion');
  }
}
