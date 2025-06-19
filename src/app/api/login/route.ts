import { NextRequest } from 'next/server';
import { storage } from '@/lib/storage';
import { verifyPassword } from '@/lib/auth';
import { 
  parseAndValidateBody, 
  createErrorResponse, 
  handleApiError 
} from '@/lib/api-utils';
import { createAuthenticatedResponse } from '@/lib/session-utils';
import { validateLoginRequest } from '@/lib/validation-schemas';
import { ERROR_MESSAGES, SUCCESS_MESSAGES, HTTP_STATUS } from '@/lib/constants';
import type { LoginFormData } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    // Parse and validate request body
    const { data: loginData, error: parseError } = await parseAndValidateBody<LoginFormData>(
      request,
      validateLoginRequest
    );

    if (parseError) {
      return createErrorResponse(parseError, HTTP_STATUS.BAD_REQUEST);
    }

    const { id, password } = loginData;

    // Get user
    const user = storage.getUser(id);
    if (!user || !user.password) {
      return createErrorResponse(ERROR_MESSAGES.INVALID_CREDENTIALS, HTTP_STATUS.UNAUTHORIZED);
    }

    // Verify password
    if (!verifyPassword(password, user.password)) {
      return createErrorResponse(ERROR_MESSAGES.INVALID_CREDENTIALS, HTTP_STATUS.UNAUTHORIZED);
    }

    // Create authenticated response with session and cookies
    return createAuthenticatedResponse(
      { userId: id },
      id,
      SUCCESS_MESSAGES.LOGIN_SUCCESS
    );

  } catch (error) {
    return handleApiError(error, 'Login');
  }
}