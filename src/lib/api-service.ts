import { ROUTES } from './constants';
import { handleApiResponseError, handleWebAuthnError, handleNetworkError } from './error-utils';
import type { MessageType } from './types';

// Standardized API configuration interface
export interface ApiConfig {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
  isDBSC?: boolean;
}

// Standardized success/error handling options
export interface ApiHandlerOptions {
  onSuccess?: (data: any) => void;
  onError?: (error: string) => void;
  successMessage?: string;
  redirectTo?: string;
  redirectDelay?: number;
  setMessage?: (message: MessageType) => void;
  setLoading?: (loading: boolean) => void;
}

// API endpoint builders
export const ApiEndpoints = {
  // Password login endpoints
  passwordLogin: (isDBSC: boolean) => 
    isDBSC ? '/api/login?type=dbsc' : '/api/login',
  
  // WebAuthn authentication endpoints
  webauthnAuthBegin: () => '/api/webauthn/authenticate/begin',
  
  webauthnAuthVerify: (isDBSC: boolean) => 
    isDBSC ? '/api/webauthn/authenticate/verify?dbsc=true' : '/api/webauthn/authenticate/verify',
  
  // Registration endpoints
  passwordRegister: (isDBSC: boolean) => 
    isDBSC ? '/api/register?type=dbsc' : '/api/register',
  
  webauthnRegisterBegin: () => '/api/webauthn/register/begin',
  
  webauthnRegisterVerify: (isDBSC: boolean) => 
    isDBSC ? '/api/webauthn/register/verify?dbsc=true' : '/api/webauthn/register/verify',
};

// Standardized request headers builder
export function buildRequestHeaders(config: ApiConfig = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...config.headers,
  };
  
  return headers;
}

// Standardized request body builder
export function buildRequestBody(data: any): string {
  return JSON.stringify(data);
}

// Standardized fetch with timeout and error handling
export async function fetchWithTimeout(
  url: string, 
  config: ApiConfig = {},
  timeout: number = 10000
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  try {
    const headers = buildRequestHeaders(config);
    const body = config.body ? buildRequestBody(config.body) : undefined;
    
    const response = await fetch(url, {
      method: config.method || 'POST',
      headers,
      body,
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

// Standardized API call handler
export async function handleApiCall(
  apiCall: () => Promise<Response>,
  options: ApiHandlerOptions = {}
): Promise<any> {
  const { 
    onSuccess, 
    onError, 
    successMessage, 
    redirectTo, 
    redirectDelay = 2000,
    setMessage,
    setLoading 
  } = options;
  
  try {
    setLoading?.(true);
    setMessage?.(null);
    
    const response = await apiCall();
    const data = await response.json();
    
    if (response.ok) {
      const successMsg = successMessage || data.message || 'Operation successful';
      setMessage?.({ type: 'success', text: successMsg });
      
      onSuccess?.(data);
      
      if (redirectTo) {
        setTimeout(() => {
          window.location.href = redirectTo;
        }, redirectDelay);
      }
      
      return data;
    } else {
      const errorMessage = await handleApiResponseError(response);
      setMessage?.(errorMessage);
      onError?.(errorMessage!.text);
      throw new Error(errorMessage!.text);
    }
  } catch (error: any) {
    let errorMessage: MessageType;
    
    if (error.name && ['NotAllowedError', 'NotSupportedError', 'SecurityError'].includes(error.name)) {
      errorMessage = handleWebAuthnError(error);
    } else if (error instanceof TypeError) {
      errorMessage = handleNetworkError(error);
    } else {
      errorMessage = { type: 'error', text: error.message || 'An unexpected error occurred' };
    }
    
    setMessage?.(errorMessage);
    onError?.(errorMessage!.text);
    throw error;
  } finally {
    setLoading?.(false);
  }
}

// Password login API call
export async function passwordLoginApi(
  credentials: { id: string; password: string },
  isDBSC: boolean = false,
  options: ApiHandlerOptions = {}
) {
  const url = ApiEndpoints.passwordLogin(isDBSC);
  
  return handleApiCall(
    () => fetchWithTimeout(url, { body: credentials }),
    {
      successMessage: isDBSC ? 'DBSC login initiated...' : 'Login successful! Redirecting...',
      redirectTo: ROUTES.HOME,
      redirectDelay: isDBSC ? 500 : 2000,
      ...options,
    }
  );
}

// WebAuthn authentication begin API call
export async function webauthnAuthBeginApi(
  payload: { userId?: string; conditional?: boolean; immediate?: boolean },
  options: ApiHandlerOptions = {}
) {
  const url = ApiEndpoints.webauthnAuthBegin();
  
  return handleApiCall(
    () => fetchWithTimeout(url, { body: payload }),
    options
  );
}

// WebAuthn authentication verify API call
export async function webauthnAuthVerifyApi(
  authData: {
    authenticationResponse: any;
    conditionalSessionId?: string;
    immediateSessionId?: string;
  },
  isDBSC: boolean = false,
  options: ApiHandlerOptions = {}
) {
  const url = ApiEndpoints.webauthnAuthVerify(isDBSC);
  
  return handleApiCall(
    () => fetchWithTimeout(url, { body: authData }),
    {
      successMessage: isDBSC 
        ? 'DBSC Passkey login successful! Redirecting...' 
        : 'Passkey login successful! Redirecting...',
      redirectTo: ROUTES.HOME,
      redirectDelay: isDBSC ? 2000 : 1000,
      ...options,
    }
  );
}

// WebAuthn credential processing utilities
export function processWebAuthnOptions(serverOptions: any): any {
  return {
    ...serverOptions,
    challenge: new Uint8Array(serverOptions.challenge.data || serverOptions.challenge),
    allowCredentials: serverOptions.allowCredentials?.map((cred: any) => ({
      ...cred,
      id: new Uint8Array(Array.isArray(cred.id) ? cred.id : (cred.id.data || []))
    })) || []
  };
}

export function processWebAuthnCredential(credential: PublicKeyCredential): any {
  const response = credential.response as AuthenticatorAssertionResponse;
  
  return {
    id: credential.id,
    rawId: Array.from(new Uint8Array(credential.rawId)),
    response: {
      clientDataJSON: Array.from(new Uint8Array(response.clientDataJSON)),
      authenticatorData: Array.from(new Uint8Array(response.authenticatorData)),
      signature: Array.from(new Uint8Array(response.signature)),
      userHandle: response.userHandle ? Array.from(new Uint8Array(response.userHandle)) : null,
    },
    type: credential.type,
  };
}

// Immediate mediation login API call
export async function immediateLoginApi(
  credential: any,
  sessionId: string,
  isDBSC: boolean = false,
  options: ApiHandlerOptions = {}
) {
  if (credential.type === 'password') {
    // Handle password credential
    return passwordLoginApi(
      { id: credential.id, password: credential.password },
      isDBSC,
      {
        successMessage: isDBSC 
          ? `DBSC Password login successful for: ${credential.id}! Redirecting...`
          : `Password login successful for: ${credential.id}! Redirecting...`,
        redirectDelay: isDBSC ? 2000 : 1000,
        ...options,
      }
    );
  } else if (credential.type === 'public-key') {
    // Handle passkey credential
    const authenticationResponse = processWebAuthnCredential(credential);
    
    return webauthnAuthVerifyApi(
      { authenticationResponse, immediateSessionId: sessionId },
      isDBSC,
      {
        successMessage: isDBSC 
          ? 'DBSC Passkey login successful! Redirecting...'
          : 'Passkey login successful! Redirecting...',
        redirectDelay: isDBSC ? 2000 : 1000,
        ...options,
      }
    );
  }
  
  throw new Error('Unknown credential type');
}