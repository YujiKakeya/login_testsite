// Common API Response Types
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

// Authentication Types
export interface LoginCredentials {
  id: string;
  password: string;
}

export interface RegisterCredentials {
  id: string;
  password: string;
}

export interface AuthResponse {
  userId: string;
  sessionId: string;
  cookieCreationTime: number;
  message?: string;
}

// WebAuthn Types
export interface WebAuthnRegistrationRequest {
  userId: string;
}

export interface WebAuthnAuthenticationRequest {
  userId?: string;
  immediate?: boolean;
  conditional?: boolean;
}

export interface WebAuthnCredentialResponse {
  id: string;
  rawId: number[];
  response: {
    clientDataJSON: number[];
    authenticatorData: number[];
    signature: number[];
    userHandle?: number[] | null;
  };
  type: string;
}

export interface WebAuthnRegistrationResponse {
  id: string;
  rawId: number[];
  response: {
    clientDataJSON: number[];
    attestationObject: number[];
  };
  type: string;
}

// User Management Types
export interface UserInfo {
  id: string;
  hasPassword: boolean;
  hasPasskey: boolean;
  passkeyCount: number;
  sessions: SessionInfo[];
  hasActiveSessions: boolean;
}

export interface SessionInfo {
  sessionId: string;
  createdAt: number;
  expiresAt: number;
  isExpired: boolean;
  timeRemaining: number;
}

// Form State Types
export interface FormState<T = any> {
  data: T;
  loading: boolean;
  message: MessageType | null;
}

export type MessageType = {
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
} | null;

// UI Component Types
export interface MenuItemType {
  title: string;
  icon: React.ReactElement;
  href: string;
  color: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
  disabled?: boolean;
}

export interface NavigationProps {
  title: string;
  backHref?: string;
  showBackButton?: boolean;
}

// WebAuthn Configuration Types
export interface WebAuthnConfig {
  rpID: string;
  rpName: string;
  origin: string;
}

// Delete User Response
export interface DeleteUserResponse {
  message: string;
  credentialIds: string[];
  deletedCredentialCount: number;
  rpId: string;
}

// Session Configuration
export interface SessionConfig {
  timeoutMs: number;
  cookieName: string;
  sessionCookieName: string;
}

// Validation Types
export type ValidationSchema<T> = {
  [K in keyof T]?: Array<(value: T[K]) => string | null>;
};

// Error Types
export interface ValidationError {
  field: string;
  message: string;
}

export interface WebAuthnError {
  name: string;
  message: string;
  code?: string;
}

// Form Data Types
export interface LoginFormData {
  id: string;
  password: string;
}

export interface RegistrationFormData {
  id: string;
  password: string;
}

export interface PasswordFormData {
  id: string;
  password: string;
}

export interface PasskeyFormData {
  userId: string;
}

// Component Props Types
export interface FormContainerProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  showBackButton?: boolean;
  backHref?: string;
}

export interface MessageAlertProps {
  message: MessageType;
  onClose?: () => void;
}

export interface LoadingButtonProps {
  loading: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  variant?: 'contained' | 'outlined' | 'text';
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info';
  startIcon?: React.ReactElement;
  size?: 'small' | 'medium' | 'large';
  fullWidth?: boolean;
}