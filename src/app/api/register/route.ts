import { NextRequest } from 'next/server';
import { storage } from '@/lib/storage';
import { hashPassword } from '@/lib/auth';
import { 
  parseAndValidateBody, 
  createErrorResponse, 
  createSuccessResponse,
  handleApiError 
} from '@/lib/api-utils';
import { validateRegistrationRequest } from '@/lib/validation-schemas';
import { ERROR_MESSAGES, SUCCESS_MESSAGES, HTTP_STATUS } from '@/lib/constants';
import type { RegistrationFormData } from '@/lib/types';

interface RegistrationRequestData extends RegistrationFormData {
  type: string;
}

export async function POST(request: NextRequest) {
  try {
    // Parse and validate request body
    const { data: requestData, error: parseError } = await parseAndValidateBody<RegistrationRequestData>(
      request,
      (body) => {
        // Check type field
        if (!body.type || body.type !== 'password') {
          return 'Invalid request data';
        }
        
        // Validate registration data
        return validateRegistrationRequest(body);
      }
    );

    if (parseError) {
      return createErrorResponse(parseError, HTTP_STATUS.BAD_REQUEST);
    }

    const { id, password } = requestData;

    // Check if user already exists
    if (storage.getUser(id)) {
      return createErrorResponse(ERROR_MESSAGES.USER_ALREADY_EXISTS, HTTP_STATUS.CONFLICT);
    }

    // Create new user
    const hashedPassword = hashPassword(password);
    storage.createUser({
      id,
      password: {
        hash: hashedPassword,
        createdAt: Date.now()
      },
    });

    return createSuccessResponse(
      { userId: id },
      SUCCESS_MESSAGES.REGISTRATION_SUCCESS,
      HTTP_STATUS.CREATED
    );

  } catch (error) {
    return handleApiError(error, 'Registration');
  }
}