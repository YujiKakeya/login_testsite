import { VALIDATION_RULES, ERROR_MESSAGES } from './constants';
import type { LoginFormData, RegistrationFormData, ValidationSchema } from './types';

// Base validation functions
export function validateRequired(value: string, fieldName: string = 'Field'): string | null {
  if (!value || !value.trim()) {
    return ERROR_MESSAGES.FIELD_REQUIRED(fieldName);
  }
  return null;
}

export function validateEmail(email: string): string | null {
  if (!email) return null; // Let required validator handle empty values
  
  if (!VALIDATION_RULES.USER_ID.EMAIL_REGEX.test(email)) {
    return ERROR_MESSAGES.INVALID_EMAIL;
  }
  return null;
}

export function validateUserId(userId: string): string | null {
  if (!userId || !userId.trim()) {
    return ERROR_MESSAGES.FIELD_REQUIRED('User ID');
  }
  
  if (userId.length < VALIDATION_RULES.USER_ID.MIN_LENGTH) {
    return ERROR_MESSAGES.USER_ID_TOO_SHORT;
  }
  
  // If it looks like an email, validate email format
  if (userId.includes('@')) {
    return validateEmail(userId);
  }
  
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) {
    return ERROR_MESSAGES.FIELD_REQUIRED('Password');
  }
  
  if (password.length < VALIDATION_RULES.PASSWORD.MIN_LENGTH) {
    return ERROR_MESSAGES.PASSWORD_TOO_SHORT;
  }
  
  return null;
}

// Composite validation schemas

// Login validation schema
export const loginValidationSchema: ValidationSchema<LoginFormData> = {
  id: [
    (value) => validateRequired(value, 'User ID'),
    validateUserId
  ],
  password: [
    (value) => validateRequired(value, 'Password')
  ]
};

// Registration validation schema
export const registrationValidationSchema: ValidationSchema<RegistrationFormData> = {
  id: [
    (value) => validateRequired(value, 'User ID'),
    validateUserId
  ],
  password: [
    (value) => validateRequired(value, 'Password'),
    validatePassword
  ]
};

// Passkey registration validation schema
interface PasskeyRegistrationFormData {
  userId: string;
}

export const passkeyRegistrationValidationSchema: ValidationSchema<PasskeyRegistrationFormData> = {
  userId: [
    (value) => validateRequired(value, 'User ID'),
    validateUserId
  ]
};

// Passkey authentication validation schema
interface PasskeyAuthFormData {
  userId: string;
}

export const passkeyAuthValidationSchema: ValidationSchema<PasskeyAuthFormData> = {
  userId: [
    (value) => validateRequired(value, 'User ID'),
    validateUserId
  ]
};

// Generic validation function
export function validateForm<T extends Record<string, any>>(
  data: T,
  schema: ValidationSchema<T>
): string | null {
  for (const [field, validators] of Object.entries(schema)) {
    const value = data[field];
    
    if (validators) {
      for (const validator of validators) {
        const error = validator(value);
        if (error) {
          return error;
        }
      }
    }
  }
  return null;
}

// API request body validators
export function validateLoginRequest(body: any): string | null {
  if (!body || typeof body !== 'object') {
    return ERROR_MESSAGES.INVALID_JSON;
  }
  
  return validateForm(body, loginValidationSchema);
}

export function validateRegistrationRequest(body: any): string | null {
  if (!body || typeof body !== 'object') {
    return ERROR_MESSAGES.INVALID_JSON;
  }
  
  return validateForm(body, registrationValidationSchema);
}

export function validatePasskeyRegistrationRequest(body: any): string | null {
  if (!body || typeof body !== 'object') {
    return ERROR_MESSAGES.INVALID_JSON;
  }
  
  return validateForm(body, passkeyRegistrationValidationSchema);
}

export function validatePasskeyAuthRequest(body: any): string | null {
  if (!body || typeof body !== 'object') {
    return ERROR_MESSAGES.INVALID_JSON;
  }
  
  // For conditional and immediate auth, userId might be optional
  if (body.conditional || body.immediate) {
    return null;
  }
  
  return validateForm(body, passkeyAuthValidationSchema);
}

// WebAuthn validation utilities
export function validateWebAuthnCredential(credential: any): string | null {
  if (!credential || typeof credential !== 'object') {
    return 'Invalid credential object';
  }
  
  if (!credential.id || typeof credential.id !== 'string') {
    return 'Missing or invalid credential ID';
  }
  
  if (!credential.rawId || !Array.isArray(credential.rawId)) {
    return 'Missing or invalid credential rawId';
  }
  
  if (!credential.response || typeof credential.response !== 'object') {
    return 'Missing or invalid credential response';
  }
  
  return null;
}