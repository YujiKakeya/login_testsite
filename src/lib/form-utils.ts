import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

// Common message type
export type MessageType = {
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
} | null;

// Form state hook
export function useFormState<T extends Record<string, any>>(initialData: T) {
  const [formData, setFormData] = useState<T>(initialData);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<MessageType>(null);

  const handleInputChange = useCallback((field: keyof T) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
  }, []);

  const updateField = useCallback((field: keyof T, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  }, []);

  const resetForm = useCallback(() => {
    setFormData(initialData);
    setMessage(null);
    setLoading(false);
  }, [initialData]);

  return {
    formData,
    setFormData,
    loading,
    setLoading,
    message,
    setMessage,
    handleInputChange,
    updateField,
    resetForm
  };
}

// API submission hook
export function useApiSubmission() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<MessageType>(null);

  const submitApi = useCallback(async <T = any>(
    apiCall: () => Promise<Response>,
    options: {
      onSuccess?: (data: T) => void;
      onError?: (error: string) => void;
      successMessage?: string;
      redirectTo?: string;
      redirectDelay?: number;
    } = {}
  ) => {
    setLoading(true);
    setMessage(null);

    try {
      const response = await apiCall();
      const data = await response.json();

      if (response.ok) {
        const successMsg = options.successMessage || data.message || 'Operation successful';
        setMessage({ type: 'success', text: successMsg });
        
        options.onSuccess?.(data);
        
        if (options.redirectTo) {
          setTimeout(() => {
            window.location.href = options.redirectTo!;
          }, options.redirectDelay || 1500);
        }
      } else {
        const errorMsg = data.error || 'Operation failed';
        setMessage({ type: 'error', text: errorMsg });
        options.onError?.(errorMsg);
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Network error occurred';
      setMessage({ type: 'error', text: errorMsg });
      options.onError?.(errorMsg);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    message,
    setMessage,
    submitApi
  };
}

// Common form validation functions
export const validators = {
  required: (value: string, fieldName: string = 'Field') => {
    if (!value || !value.trim()) {
      return `${fieldName} is required`;
    }
    return null;
  },

  email: (value: string) => {
    if (!value) return null; // Let required validator handle empty values
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return 'Invalid email format';
    }
    return null;
  },

  minLength: (value: string, minLength: number, fieldName: string = 'Field') => {
    if (!value) return null; // Let required validator handle empty values
    if (value.length < minLength) {
      return `${fieldName} must be at least ${minLength} characters long`;
    }
    return null;
  },

  password: (value: string) => {
    if (!value) return null; // Let required validator handle empty values
    if (value.length < 6) {
      return 'Password must be at least 6 characters long';
    }
    return null;
  }
};

// Form validation utility
export function validateForm<T extends Record<string, any>>(
  data: T,
  rules: Partial<Record<keyof T, Array<(value: any) => string | null>>>
): string | null {
  for (const [field, validators] of Object.entries(rules)) {
    const value = data[field];
    for (const validator of validators as Array<(value: any) => string | null>) {
      const error = validator(value);
      if (error) {
        return error;
      }
    }
  }
  return null;
}

// Navigation utilities
export function useFormNavigation() {
  const router = useRouter();

  const goHome = useCallback(() => {
    router.push('/');
  }, [router]);

  const goBack = useCallback(() => {
    router.back();
  }, [router]);

  const navigateTo = useCallback((path: string) => {
    router.push(path);
  }, [router]);

  return {
    goHome,
    goBack,
    navigateTo
  };
}