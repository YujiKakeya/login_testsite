import { NextRequest } from 'next/server'
import { storage } from '@/lib/storage'
import { hashPassword, verifyPassword } from '@/lib/auth'
import { createErrorResponse, createSuccessResponse, handleApiError } from '@/lib/api-utils'
import { ERROR_MESSAGES, HTTP_STATUS } from '@/lib/constants'

export async function POST(request: NextRequest) {
  try {
    // Require authentication first
    const sessionId = request.cookies.get('session_id')?.value;
    
    if (!sessionId) {
      return createErrorResponse(ERROR_MESSAGES.AUTH_REQUIRED, HTTP_STATUS.UNAUTHORIZED);
    }

    // Verify session
    const session = storage.getSession(sessionId);
    if (!session) {
      return createErrorResponse('Invalid or expired session', HTTP_STATUS.UNAUTHORIZED);
    }

    // Get current user from session
    const authenticatedUserId = session.userId;

    const { username, currentPassword, newPassword } = await request.json()

    if (!username || !currentPassword || !newPassword) {
      return createErrorResponse(
        'Username, current password, and new password are required',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    // Security check: only allow users to change their own password
    if (username !== authenticatedUserId) {
      return createErrorResponse(
        'You can only change your own password',
        HTTP_STATUS.FORBIDDEN
      );
    }

    // Get user by username
    const user = storage.getUser(username)
    if (!user || !user.password) {
      return createErrorResponse(
        'User not found or no password set',
        HTTP_STATUS.NOT_FOUND
      );
    }

    // Verify current password
    if (!verifyPassword(currentPassword, user.password.hash)) {
      return createErrorResponse(
        'Current password is incorrect',
        HTTP_STATUS.BAD_REQUEST
      );
    }

    // Update password
    storage.updateUser(username, {
      password: {
        hash: hashPassword(newPassword),
        createdAt: Date.now()
      }
    })

    return createSuccessResponse(
      { success: true },
      'Password changed successfully'
    );

  } catch (error) {
    return handleApiError(error, 'Change password');
  }
}