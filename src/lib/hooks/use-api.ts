import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { MessageType } from '../types';
import { createSuccessMessage } from '../error-utils';

// Standardized API hook interface
export interface UseApiOptions {
  onSuccess?: (data: any) => void;
  onError?: (error: string) => void;
  successMessage?: string;
  redirectTo?: string;
  redirectDelay?: number;
}

// Standardized API hook return type
export interface UseApiReturn {
  loading: boolean;
  message: MessageType;
  setMessage: (message: MessageType) => void;
  setLoading: (loading: boolean) => void;
  callApi: (apiCall: () => Promise<any>, options?: UseApiOptions) => Promise<any>;
}

/**
 * Standardized API hook for all login pages
 * Provides consistent loading state, message handling, and API call patterns
 */
export function useApi(): UseApiReturn {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<MessageType>(null);
  const router = useRouter();

  const callApi = useCallback(async (
    apiCall: () => Promise<any>,
    options: UseApiOptions = {}
  ) => {
    const { 
      onSuccess, 
      onError, 
      successMessage, 
      redirectTo, 
      redirectDelay = 2000 
    } = options;

    try {
      setLoading(true);
      setMessage(null);

      const data = await apiCall();

      // Handle success
      const successMsg = successMessage || data.message || 'Operation successful';
      
      if (redirectTo) {
        const redirectMessage = createSuccessMessage(successMsg, redirectTo, redirectDelay);
        setMessage(redirectMessage);
        setTimeout(() => router.push(redirectTo), redirectDelay);
      } else {
        setMessage({ type: 'success', text: successMsg });
      }

      onSuccess?.(data);
      return data;
    } catch (error: any) {
      // Error handling is done in the API service layer
      onError?.(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [router]);

  return {
    loading,
    message,
    setMessage,
    setLoading,
    callApi,
  };
}

/**
 * Standardized success message setter
 * Creates consistent success messages with optional redirect
 */
export function useSuccessMessage() {
  const router = useRouter();

  const setSuccessMessage = useCallback((
    text: string,
    redirectTo?: string,
    redirectDelay: number = 2000,
    setMessage?: (message: MessageType) => void
  ) => {
    const successMessage = redirectTo 
      ? createSuccessMessage(text, redirectTo, redirectDelay)
      : { type: 'success' as const, text };
    
    setMessage?.(successMessage);
    
    if (redirectTo) {
      setTimeout(() => router.push(redirectTo), redirectDelay);
    }
  }, [router]);

  return { setSuccessMessage };
}

/**
 * Standardized loading state hook
 * Provides consistent loading state management
 */
export function useLoadingState(initialState: boolean = false) {
  const [loading, setLoading] = useState(initialState);

  const withLoading = useCallback(async <T>(
    asyncOperation: () => Promise<T>
  ): Promise<T> => {
    setLoading(true);
    try {
      const result = await asyncOperation();
      return result;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    setLoading,
    withLoading,
  };
}

/**
 * Standardized message state hook
 * Provides consistent message handling across all pages
 */
export function useMessageState() {
  const [message, setMessage] = useState<MessageType>(null);

  const clearMessage = useCallback(() => {
    setMessage(null);
  }, []);

  const setErrorMessage = useCallback((text: string) => {
    setMessage({ type: 'error', text });
  }, []);

  const setSuccessMessage = useCallback((text: string) => {
    setMessage({ type: 'success', text });
  }, []);

  const setInfoMessage = useCallback((text: string) => {
    setMessage({ type: 'info', text });
  }, []);

  const setWarningMessage = useCallback((text: string) => {
    setMessage({ type: 'warning', text });
  }, []);

  return {
    message,
    setMessage,
    clearMessage,
    setErrorMessage,
    setSuccessMessage,
    setInfoMessage,
    setWarningMessage,
  };
}