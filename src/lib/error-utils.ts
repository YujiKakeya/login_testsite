import { ERROR_MESSAGES } from './constants';
import type { MessageType } from './types';

/**
 * WebAuthn-specific error handler
 * Maps WebAuthn DOMException errors to user-friendly messages
 */
export function handleWebAuthnError(error: any): MessageType {
  console.error('WebAuthn error:', error);
  
  // Map common WebAuthn error names to user-friendly messages
  switch (error.name) {
    case 'NotAllowedError':
      return { 
        type: 'error', 
        text: ERROR_MESSAGES.AUTHENTICATION_CANCELLED 
      };
    case 'NotSupportedError':
      return { 
        type: 'error', 
        text: ERROR_MESSAGES.PASSKEY_NOT_SUPPORTED 
      };
    case 'SecurityError':
      return { 
        type: 'error', 
        text: 'Security error occurred. Please try again.' 
      };
    case 'InvalidStateError':
      return { 
        type: 'error', 
        text: 'Invalid authentication state. Please refresh and try again.' 
      };
    case 'ConstraintError':
      return { 
        type: 'error', 
        text: 'Authentication constraints not met.' 
      };
    case 'NetworkError':
      return { 
        type: 'error', 
        text: ERROR_MESSAGES.NETWORK_ERROR 
      };
    default:
      return { 
        type: 'error', 
        text: error.message || ERROR_MESSAGES.UNEXPECTED_ERROR 
      };
  }
}

/**
 * API response error handler
 * Processes fetch response errors and returns user-friendly messages
 */
export async function handleApiResponseError(response: Response): Promise<MessageType> {
  try {
    const errorData = await response.json();
    
    // Handle specific HTTP status codes
    switch (response.status) {
      case 400:
        return { 
          type: 'error', 
          text: errorData.error || 'Invalid request data' 
        };
      case 401:
        return { 
          type: 'error', 
          text: errorData.error || ERROR_MESSAGES.INVALID_CREDENTIALS 
        };
      case 404:
        return { 
          type: 'error', 
          text: errorData.error || ERROR_MESSAGES.USER_NOT_FOUND 
        };
      case 409:
        return { 
          type: 'error', 
          text: errorData.error || ERROR_MESSAGES.USER_ALREADY_EXISTS 
        };
      case 500:
        return { 
          type: 'error', 
          text: ERROR_MESSAGES.SERVER_ERROR 
        };
      default:
        return { 
          type: 'error', 
          text: errorData.error || ERROR_MESSAGES.OPERATION_FAILED 
        };
    }
  } catch {
    // If we can't parse the error response, return a generic message
    return { 
      type: 'error', 
      text: ERROR_MESSAGES.UNEXPECTED_ERROR 
    };
  }
}

/**
 * Network error handler
 * Handles fetch network errors and timeouts
 */
export function handleNetworkError(error: any): MessageType {
  console.error('Network error:', error);
  
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return { 
      type: 'error', 
      text: ERROR_MESSAGES.NETWORK_ERROR 
    };
  }
  
  return { 
    type: 'error', 
    text: error.message || ERROR_MESSAGES.NETWORK_ERROR 
  };
}

/**
 * Generic error handler for form submissions
 * Determines error type and returns appropriate message
 */
export function handleFormError(error: any): MessageType {
  // Check if it's a WebAuthn error
  if (error.name && ['NotAllowedError', 'NotSupportedError', 'SecurityError'].includes(error.name)) {
    return handleWebAuthnError(error);
  }
  
  // Check if it's a network/fetch error
  if (error instanceof TypeError) {
    return handleNetworkError(error);
  }
  
  // Default generic error
  return { 
    type: 'error', 
    text: error.message || ERROR_MESSAGES.UNEXPECTED_ERROR 
  };
}

/**
 * Success message creator
 * Creates success message with optional redirect information
 */
export function createSuccessMessage(
  text: string, 
  redirectUrl?: string, 
  redirectDelay?: number
): MessageType {
  return { 
    type: 'success', 
    text: redirectUrl 
      ? `${text} Redirecting in ${Math.ceil((redirectDelay || 1500) / 1000)} seconds...`
      : text
  };
}