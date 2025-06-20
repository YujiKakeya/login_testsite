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
import { generateRandomValue } from '@/lib/dbsc';
import { storage } from '@/lib/storage';
import type { LoginFormData } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    // Check if this is a DBSC request via query parameter
    const url = new URL(request.url);
    const isDbsc = url.searchParams.has('dbsc') || url.searchParams.get('type') === 'dbsc';

    // Handle JSON for both normal and DBSC login requests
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
      // DBSC flow: generate session registration
      const dbscToken = generateRandomValue();
      const challenge = generateRandomValue();
      const sessionRegistration = `(RS256);challenge="${challenge}";path="/api/dbsc/registration?dbsc=${dbscToken}";authorization="test"`;

      // Save the DBSC data in storage
      storage.setDbscToken(dbscToken, id);
      storage.setDbscChallenge(dbscToken, challenge);

      // Return DBSC response with Sec-Session-Registration header
      const response = NextResponse.json({ 
        success: true, 
        message: 'DBSC authentication initiated',
        redirect: '/'
      });
      response.headers.set('Sec-Session-Registration', sessionRegistration);
      return response;
    } else {
      // Normal login flow: create session and cookies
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