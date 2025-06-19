import { NextResponse } from 'next/server';

// Standard API response types
export interface ApiSuccessResponse<T = any> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: string;
  details?: any;
}

export type ApiResponse<T = any> = ApiSuccessResponse<T> | ApiErrorResponse;

// Standard response creators
export function createSuccessResponse<T>(
  data: T, 
  message?: string, 
  status: number = 200
): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json({
    success: true,
    data,
    ...(message && { message })
  }, { status });
}

export function createErrorResponse(
  error: string, 
  status: number = 400, 
  details?: any
): NextResponse<ApiErrorResponse> {
  return NextResponse.json({
    success: false,
    error,
    ...(details && { details })
  }, { status });
}

// Common API error handler
export function handleApiError(error: unknown, context: string = 'API'): NextResponse<ApiErrorResponse> {
  console.error(`${context} error:`, error);
  
  if (error instanceof Error) {
    return createErrorResponse(error.message, 500);
  }
  
  return createErrorResponse('Internal server error', 500);
}

// Input validation utilities
export function validateRequired(fields: Record<string, any>): string | null {
  for (const [key, value] of Object.entries(fields)) {
    if (!value || (typeof value === 'string' && !value.trim())) {
      return `${key} is required`;
    }
  }
  return null;
}

export function validateUserId(userId: string): string | null {
  if (!userId || !userId.trim()) {
    return 'User ID is required';
  }
  
  if (userId.length < 3) {
    return 'User ID must be at least 3 characters long';
  }
  
  // Basic email validation if it contains @
  if (userId.includes('@')) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userId)) {
      return 'Invalid email format';
    }
  }
  
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) {
    return 'Password is required';
  }
  
  if (password.length < 6) {
    return 'Password must be at least 6 characters long';
  }
  
  return null;
}

// Request body parser with validation
export async function parseAndValidateBody<T>(
  request: Request,
  validator?: (body: any) => string | null
): Promise<{ data: T; error: string | null }> {
  try {
    const body = await request.json();
    
    if (validator) {
      const validationError = validator(body);
      if (validationError) {
        return { data: null as T, error: validationError };
      }
    }
    
    return { data: body as T, error: null };
  } catch {
    return { data: null as T, error: 'Invalid JSON body' };
  }
}