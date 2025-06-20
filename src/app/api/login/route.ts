import { NextRequest, NextResponse } from 'next/server';
import { authenticateUser } from '@/lib/auth';
import { 
  parseAndValidateBody, 
  createErrorResponse, 
  handleApiError 
} from '@/lib/api-utils';
import { createAuthenticatedResponse } from '@/lib/session-utils';
import { validateLoginRequest } from '@/lib/validation-schemas';
import { SUCCESS_MESSAGES, HTTP_STATUS } from '@/lib/constants';
import { handleDbscFlow } from '@/lib/dbsc';
import type { LoginFormData } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    // Determine if this is a DBSC (Device-Bound Session Credentials) login
    // DBSC requires different session handling and response headers
    const url = new URL(request.url);
    const isDbsc = url.searchParams.has('dbsc') || url.searchParams.get('type') === 'dbsc';

    // Parse and validate request body using centralized utilities
    const { data: loginData, error: parseError } = await parseAndValidateBody<LoginFormData>(
      request,
      validateLoginRequest
    );

    if (parseError) {
      return createErrorResponse(parseError, HTTP_STATUS.BAD_REQUEST);
    }

    const { id, password } = loginData;

    // Authenticate user (common for both)
    const authResult = authenticateUser(id, password);
    if (!authResult.success) {
      return createErrorResponse(authResult.error!, HTTP_STATUS.UNAUTHORIZED);
    }

    if (isDbsc) {
      // DBSC flow: Device-Bound Session Credentials for enhanced security
      // Generate DBSC token and set appropriate header for client registration
      const { sessionRegistration } = handleDbscFlow(id);

      // Return DBSC response with required Sec-Session-Registration header
      // This header tells the browser to register the session for DBSC
      const response = NextResponse.json({ 
        success: true, 
        message: 'DBSC authentication initiated',
        redirect: '/'
      });
      response.headers.set('Sec-Session-Registration', sessionRegistration);
      return response;
    } else {
      // Standard login flow: create traditional session with cookies
      // Sets both authorized_user and session_id cookies for session management
      return createAuthenticatedResponse(
        { userId: id },
        id,
        SUCCESS_MESSAGES.LOGIN_SUCCESS
      );
    }

  } catch (error) {
    return handleApiError(error, 'Login');
  }
}