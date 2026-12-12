import { logger } from '@/app/lib/logger';
/**
 * Centralized Error Handling Utility
 * 
 * Provides consistent error handling, logging, and user-facing messages
 * across all services, hooks, and components.
 * 
 * Features:
 * - Standardized error logging with context
 * - User-friendly error messages
 * - Error categorization (network, validation, auth, server)
 * - Development vs production logging
 * - Optional error reporting integration
 * 
 * Usage:
 * ```typescript
 * import { handleApiError, ApiErrorHandler } from '@/app/lib/errorHandler';
 * 
 * try {
 *   const response = await api.get('/endpoint');
 * } catch (error) {
 *   const handled = handleApiError(error, {
 *     context: 'UserService.getProfile',
 *     showToUser: true
 *   });
 *   logger.error(handled.message);
 * }
 * ```
 */

export enum ErrorType {
  NETWORK = 'network',
  VALIDATION = 'validation',
  AUTHENTICATION = 'authentication',
  AUTHORIZATION = 'authorization',
  SERVER = 'server',
  UNKNOWN = 'unknown'
}

export interface ErrorContext {
  context?: string;  // Where the error occurred (e.g., 'JobService.getJobs')
  showToUser?: boolean;  // Whether to show user-facing message
  silent?: boolean;  // Whether to suppress console logging
  metadata?: Record<string, any>;  // Additional context
}

export interface HandledError {
  type: ErrorType;
  message: string;  // User-facing message
  technicalMessage: string;  // Technical message for logs
  statusCode?: number;
  context?: string;
  originalError: any;
}

/**
 * Categorize error based on response status or error type
 */
function categorizeError(error: any): ErrorType {
  if (!error) return ErrorType.UNKNOWN;

  const status = error.response?.status || error.status;

  if (status === 401) return ErrorType.AUTHENTICATION;
  if (status === 403) return ErrorType.AUTHORIZATION;
  if (status === 422 || status === 400) return ErrorType.VALIDATION;
  if (status >= 500) return ErrorType.SERVER;
  if (error.message?.includes('network') || error.message?.includes('fetch')) {
    return ErrorType.NETWORK;
  }

  return ErrorType.UNKNOWN;
}

/**
 * Generate user-friendly error message
 */
function getUserMessage(type: ErrorType, error: any): string {
  switch (type) {
    case ErrorType.NETWORK:
      return 'Network error. Please check your connection and try again.';
    
    case ErrorType.AUTHENTICATION:
      return 'Please log in to continue.';
    
    case ErrorType.AUTHORIZATION:
      return 'You don\'t have permission to perform this action.';
    
    case ErrorType.VALIDATION:
      // Try to extract validation message from response
      const validationMsg = error.response?.data?.message || error.response?.data?.error;
      return validationMsg || 'Please check your input and try again.';
    
    case ErrorType.SERVER:
      return 'Server error. Please try again later.';
    
    default:
      return 'An unexpected error occurred. Please try again.';
  }
}

/**
 * Generate technical error message for logging
 */
function getTechnicalMessage(error: any): string {
  if (error.response?.data) {
    const data = error.response.data;
    return data.message || data.error || JSON.stringify(data);
  }
  
  return error.message || String(error);
}

/**
 * Main error handler
 */
export function handleApiError(
  error: any,
  context: ErrorContext = {}
): HandledError {
  const type = categorizeError(error);
  const statusCode = error.response?.status || error.status;
  
  const handled: HandledError = {
    type,
    message: getUserMessage(type, error),
    technicalMessage: getTechnicalMessage(error),
    statusCode,
    context: context.context,
    originalError: error
  };

  // Log in development or if not silent
  if (!context.silent && process.env.NODE_ENV !== 'production') {
    const logPrefix = context.context ? `[${context.context}]` : '[Error]';
    logger.error(
      `${logPrefix} ${type.toUpperCase()}: ${handled.technicalMessage}`,
      context.metadata || {}
    );
    
    if (error.response) {
      logger.error('Response data:', error.response.data);
    }
  }

  // TODO: Integrate with error reporting service (Sentry, etc.)
  // if (process.env.NODE_ENV === 'production') {
  //   reportError(handled);
  // }

  return handled;
}

/**
 * Handle async operations with consistent error handling
 */
export async function handleAsyncOperation<T>(
  operation: () => Promise<T>,
  context: ErrorContext = {}
): Promise<{ data?: T; error?: HandledError }> {
  try {
    const data = await operation();
    return { data };
  } catch (error) {
    const handled = handleApiError(error, context);
    return { error: handled };
  }
}

/**
 * Class-based error handler for service classes
 */
export class ApiErrorHandler {
  constructor(private serviceName: string) {}

  handle(error: any, operation?: string, showToUser: boolean = false): HandledError {
    return handleApiError(error, {
      context: operation ? `${this.serviceName}.${operation}` : this.serviceName,
      showToUser
    });
  }

  async wrap<T>(
    operation: () => Promise<T>,
    operationName?: string
  ): Promise<{ data?: T; error?: HandledError }> {
    return handleAsyncOperation(operation, {
      context: operationName ? `${this.serviceName}.${operationName}` : this.serviceName
    });
  }
}

/**
 * Log error with consistent format
 */
export function logError(
  message: string,
  error?: any,
  context?: string
): void {
  const prefix = context ? `[${context}]` : '';
  
  if (process.env.NODE_ENV !== 'production') {
    logger.error(`${prefix} ${message}`, error || '');
  }
}

/**
 * Log warning with consistent format
 */
export function logWarning(
  message: string,
  context?: string
): void {
  const prefix = context ? `[${context}]` : '';
  
  if (process.env.NODE_ENV !== 'production') {
    logger.warn(`${prefix} ${message}`);
  }
}

/**
 * Log info with consistent format (only in development)
 */
export function logInfo(
  message: string,
  data?: any,
  context?: string
): void {
  const prefix = context ? `[${context}]` : '';
  
  if (process.env.NODE_ENV === 'development') {
    logger.debug(`${prefix} ${message}`, data || '');
  }
}

/**
 * Check if error is of specific type
 */
export function isErrorType(error: HandledError, type: ErrorType): boolean {
  return error.type === type;
}

/**
 * Check if error requires authentication
 */
export function requiresAuth(error: HandledError): boolean {
  return error.type === ErrorType.AUTHENTICATION;
}

/**
 * Check if error is retryable
 */
export function isRetryable(error: HandledError): boolean {
  return error.type === ErrorType.NETWORK || error.type === ErrorType.SERVER;
}
