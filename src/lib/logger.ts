// Enhanced structured logging for debug purposes
// Maintains existing console behavior while adding structured logging

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3
}

export enum LogCategory {
  DBSC = 'DBSC',
  WEBAUTHN = 'WEBAUTHN',
  AUTH = 'AUTH',
  SESSION = 'SESSION',
  STORAGE = 'STORAGE',
  API = 'API'
}

interface LogContext {
  requestId?: string;
  userId?: string;
  sessionId?: string;
  dbscToken?: string;
  credentialId?: string;
  challenge?: string;
  [key: string]: any;
}

interface LogEntry {
  timestamp: string;
  level: string;
  category: string;
  message: string;
  context?: LogContext;
  data?: any;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

class Logger {
  private currentLevel: LogLevel;
  private enableStructuredLogging: boolean;

  constructor() {
    // Get log level from environment (default to INFO for production safety)
    const envLevel = process.env.LOG_LEVEL?.toUpperCase();
    this.currentLevel = envLevel ? LogLevel[envLevel as keyof typeof LogLevel] ?? LogLevel.INFO : LogLevel.INFO;
    
    // Enable structured logging in development or when explicitly enabled
    this.enableStructuredLogging = process.env.NODE_ENV === 'development' || 
                                    process.env.ENABLE_STRUCTURED_LOGGING === 'true';
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.currentLevel;
  }

  private formatMessage(category: LogCategory, message: string): string {
    return `[${category}] ${message}`;
  }

  private createLogEntry(
    level: LogLevel, 
    category: LogCategory, 
    message: string, 
    context?: LogContext, 
    data?: any, 
    error?: Error
  ): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level: LogLevel[level],
      category,
      message,
      context: context ? { ...context } : undefined,
      data: data ? (typeof data === 'object' ? { ...data } : data) : undefined,
      error: error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : undefined
    };
  }

  private output(level: LogLevel, entry: LogEntry, consoleMessage: string) {
    // Always maintain existing console behavior for compatibility
    switch (level) {
      case LogLevel.DEBUG:
        console.log(consoleMessage);
        break;
      case LogLevel.INFO:
        console.log(consoleMessage);
        break;
      case LogLevel.WARN:
        console.warn(consoleMessage);
        break;
      case LogLevel.ERROR:
        console.error(consoleMessage);
        break;
    }

    // Add structured logging if enabled
    if (this.enableStructuredLogging && this.shouldLog(level)) {
      console.log('STRUCTURED_LOG:', JSON.stringify(entry, null, 2));
    }
  }

  debug(category: LogCategory, message: string, context?: LogContext, data?: any) {
    if (!this.shouldLog(LogLevel.DEBUG)) return;
    
    const formattedMessage = this.formatMessage(category, message);
    const entry = this.createLogEntry(LogLevel.DEBUG, category, message, context, data);
    this.output(LogLevel.DEBUG, entry, formattedMessage);
  }

  info(category: LogCategory, message: string, context?: LogContext, data?: any) {
    if (!this.shouldLog(LogLevel.INFO)) return;
    
    const formattedMessage = this.formatMessage(category, message);
    const entry = this.createLogEntry(LogLevel.INFO, category, message, context, data);
    this.output(LogLevel.INFO, entry, formattedMessage);
  }

  warn(category: LogCategory, message: string, context?: LogContext, data?: any) {
    if (!this.shouldLog(LogLevel.WARN)) return;
    
    const formattedMessage = this.formatMessage(category, message);
    const entry = this.createLogEntry(LogLevel.WARN, category, message, context, data);
    this.output(LogLevel.WARN, entry, formattedMessage);
  }

  error(category: LogCategory, message: string, context?: LogContext, data?: any, error?: Error) {
    if (!this.shouldLog(LogLevel.ERROR)) return;
    
    const formattedMessage = this.formatMessage(category, message);
    const entry = this.createLogEntry(LogLevel.ERROR, category, message, context, data, error);
    this.output(LogLevel.ERROR, entry, formattedMessage);
  }

  // Convenience methods for specific categories
  dbsc = {
    debug: (message: string, context?: LogContext, data?: any) => 
      this.debug(LogCategory.DBSC, message, context, data),
    info: (message: string, context?: LogContext, data?: any) => 
      this.info(LogCategory.DBSC, message, context, data),
    warn: (message: string, context?: LogContext, data?: any) => 
      this.warn(LogCategory.DBSC, message, context, data),
    error: (message: string, context?: LogContext, data?: any, error?: Error) => 
      this.error(LogCategory.DBSC, message, context, data, error)
  };

  webauthn = {
    debug: (message: string, context?: LogContext, data?: any) => 
      this.debug(LogCategory.WEBAUTHN, message, context, data),
    info: (message: string, context?: LogContext, data?: any) => 
      this.info(LogCategory.WEBAUTHN, message, context, data),
    warn: (message: string, context?: LogContext, data?: any) => 
      this.warn(LogCategory.WEBAUTHN, message, context, data),
    error: (message: string, context?: LogContext, data?: any, error?: Error) => 
      this.error(LogCategory.WEBAUTHN, message, context, data, error)
  };

  auth = {
    debug: (message: string, context?: LogContext, data?: any) => 
      this.debug(LogCategory.AUTH, message, context, data),
    info: (message: string, context?: LogContext, data?: any) => 
      this.info(LogCategory.AUTH, message, context, data),
    warn: (message: string, context?: LogContext, data?: any) => 
      this.warn(LogCategory.AUTH, message, context, data),
    error: (message: string, context?: LogContext, data?: any, error?: Error) => 
      this.error(LogCategory.AUTH, message, context, data, error)
  };

  session = {
    debug: (message: string, context?: LogContext, data?: any) => 
      this.debug(LogCategory.SESSION, message, context, data),
    info: (message: string, context?: LogContext, data?: any) => 
      this.info(LogCategory.SESSION, message, context, data),
    warn: (message: string, context?: LogContext, data?: any) => 
      this.warn(LogCategory.SESSION, message, context, data),
    error: (message: string, context?: LogContext, data?: any, error?: Error) => 
      this.error(LogCategory.SESSION, message, context, data, error)
  };
}

// Singleton logger instance
export const logger = new Logger();

// Utility function to extract request context
export function createRequestContext(request?: any, additionalContext?: LogContext): LogContext {
  const context: LogContext = {
    requestId: request?.headers?.get('x-request-id') || generateRequestId(),
    timestamp: new Date().toISOString(),
    ...additionalContext
  };

  // Extract common context from URL
  if (request?.url) {
    const url = new URL(request.url);
    if (url.searchParams.get('dbsc')) {
      context.dbscToken = url.searchParams.get('dbsc')!;
    }
  }

  return context;
}

// Simple request ID generator
function generateRequestId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

// Helper for extracting user context from sessions
export function addUserContext(context: LogContext, userId?: string, sessionId?: string): LogContext {
  return {
    ...context,
    userId: userId || context.userId,
    sessionId: sessionId || context.sessionId
  };
}

// Helper for WebAuthn specific context
export function addWebAuthnContext(
  context: LogContext, 
  credentialId?: string, 
  challenge?: string,
  origin?: string
): LogContext {
  return {
    ...context,
    credentialId: credentialId || context.credentialId,
    challenge: challenge || context.challenge,
    origin: origin || context.origin
  };
}