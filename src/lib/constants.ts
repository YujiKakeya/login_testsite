// Application Constants

// Session Configuration
export const SESSION_CONFIG = {
  DEFAULT_TIMEOUT_MS: 30000, // 30 seconds
  GRACE_PERIOD_MS: 1000,     // 1 second grace period for timing differences
  CLEANUP_INTERVAL_MS: 60000, // 1 minute cleanup interval
} as const;

// Cookie Configuration
export const COOKIE_CONFIG = {
  NAMES: {
    AUTHORIZED_USER: 'authorized_user',
    SESSION_ID: 'session_id'
  },
  OPTIONS: {
    HTTP_ONLY: false,     // Accessible from JavaScript as per requirements
    SECURE: false,        // Not required for localhost development
    SAME_SITE: 'lax' as const,
    PATH: '/'
  }
} as const;

// WebAuthn Configuration
export const WEBAUTHN_CONFIG = {
  TIMEOUTS: {
    REGISTRATION: 60000,    // 60 seconds for registration
    AUTHENTICATION: 60000,  // 60 seconds for authentication
    CONDITIONAL_UI: 300000, // 5 minutes for conditional UI
    IMMEDIATE: 60000        // 60 seconds for immediate mediation
  },
  USER_VERIFICATION: 'preferred' as const,
  CHALLENGE_TIMEOUT: 300000, // 5 minutes
} as const;

// UI Constants
export const UI_CONFIG = {
  REDIRECT_DELAY: 1500,     // 1.5 seconds delay before redirect
  SUCCESS_DISPLAY_TIME: 2000, // 2 seconds to show success message
  LOADING_SPINNER_SIZE: 20,
  FORM_SPACING: 3,
} as const;

// Validation Rules
export const VALIDATION_RULES = {
  USER_ID: {
    MIN_LENGTH: 3,
    EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  },
  PASSWORD: {
    MIN_LENGTH: 6
  }
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  // Authentication
  AUTH_REQUIRED: 'Authentication required',
  INVALID_CREDENTIALS: 'Invalid credentials',
  USER_NOT_FOUND: 'User not found',
  USER_ALREADY_EXISTS: 'User already exists',
  SESSION_EXPIRED: 'Session has expired',
  
  // Validation
  FIELD_REQUIRED: (field: string) => `${field} is required`,
  INVALID_EMAIL: 'Invalid email format',
  PASSWORD_TOO_SHORT: `Password must be at least ${VALIDATION_RULES.PASSWORD.MIN_LENGTH} characters long`,
  USER_ID_TOO_SHORT: `User ID must be at least ${VALIDATION_RULES.USER_ID.MIN_LENGTH} characters long`,
  
  // WebAuthn
  WEBAUTHN_NOT_SUPPORTED: 'WebAuthn is not supported on this device/browser',
  PASSKEY_NOT_SUPPORTED: 'Passkey is not supported on this device/browser',
  NO_PASSKEY_REGISTERED: 'No passkey registered for this user. Please register a passkey first.',
  PASSKEY_REGISTRATION_FAILED: 'Passkey registration failed',
  PASSKEY_AUTHENTICATION_FAILED: 'Passkey authentication failed',
  AUTHENTICATION_CANCELLED: 'Authentication was cancelled or not allowed',
  REGISTRATION_CANCELLED: 'Registration was cancelled or not allowed',
  
  // Network
  NETWORK_ERROR: 'Network error occurred',
  INVALID_JSON: 'Invalid JSON body',
  SERVER_ERROR: 'Internal server error',
  
  // General
  OPERATION_FAILED: 'Operation failed',
  UNEXPECTED_ERROR: 'An unexpected error occurred'
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  // Authentication
  LOGIN_SUCCESS: 'Login successful! Redirecting...',
  LOGOUT_SUCCESS: 'Logged out successfully',
  REGISTRATION_SUCCESS: 'Registration successful! Please login.',
  
  // Passkey
  PASSKEY_REGISTRATION_SUCCESS: 'Passkey registration successful!',
  PASSKEY_LOGIN_SUCCESS: 'Passkey login successful! Redirecting...',
  
  // User Management
  ACCOUNT_DELETED: 'Account deleted successfully',
  PASSWORD_CHANGED: 'Password changed successfully',
  
  // Session
  SESSION_REFRESHED: 'Session refreshed successfully'
} as const;

// API Endpoints
export const API_ENDPOINTS = {
  // Authentication
  LOGIN: '/api/login',
  REGISTER: '/api/register',
  LOGOUT: '/api/logout',
  
  // WebAuthn
  WEBAUTHN_REGISTER_BEGIN: '/api/webauthn/register/begin',
  WEBAUTHN_REGISTER_VERIFY: '/api/webauthn/register/verify',
  WEBAUTHN_AUTH_BEGIN: '/api/webauthn/authenticate/begin',
  WEBAUTHN_AUTH_VERIFY: '/api/webauthn/authenticate/verify',
  WEBAUTHN_CONFIG: '/api/webauthn/config',
  
  // User Management
  USERS: '/api/users',
  USER_DELETE: '/api/user/delete',
  VERIFY_SESSION: '/api/verify-session',
  
  // Configuration
  SESSION_CONFIG: '/api/session-config'
} as const;

// Routes
export const ROUTES = {
  HOME: '/',
  
  // Authentication
  LOGIN_PASSWORD: '/login/password',
  LOGIN_PASSKEY: '/login/passkey',
  LOGIN_IMMEDIATE: '/login/immediate',
  LOGIN_CONDITIONAL: '/login/conditional',
  LOGIN_DBSC: '/login/dbsc',
  
  // Registration
  REGISTER_PASSWORD: '/register/password',
  REGISTER_PASSKEY: '/register/passkey',
  
  // User
  USER: '/user',
  USERS_LIST: '/users',
  CHANGE_PASSWORD: '/change-password'
} as const;

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500
} as const;

// Local Storage Keys
export const LOCAL_STORAGE_KEYS = {
  COOKIE_CREATION_TIME: 'cookie_creation_time'
} as const;