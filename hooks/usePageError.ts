/**
 * Page Error State Hook
 * 
 * Consistent error state management for pages
 * Works with ErrorBoundary and errorHandler utilities
 * 
 * Features:
 * - Unified error state management
 * - Automatic error logging
 * - User-friendly error messages
 * - Retry functionality
 * - Loading state integration
 * 
 * Usage:
 * ```tsx
 * const { error, setError, clearError, handleError, isError } = usePageError();
 * 
 * try {
 *   await fetchData();
 * } catch (err) {
 *   handleError(err, { context: 'fetchData' });
 * }
 * 
 * if (isError) {
 *   return <ErrorDisplay error={error} onRetry={clearError} />;
 * }
 * ```
 */

'use client';

import { useState, useCallback } from 'react';
import { handleApiError, HandledError, ErrorContext } from '@/app/lib/errorHandler';

export interface PageError {
  message: string;
  type: string;
  canRetry: boolean;
  statusCode?: number;
}

export interface UsePageErrorReturn {
  error: PageError | null;
  setError: (error: PageError | null) => void;
  clearError: () => void;
  handleError: (error: any, context?: ErrorContext) => HandledError;
  isError: boolean;
  errorMessage: string;
}

/**
 * Hook for managing page-level errors
 */
export function usePageError(): UsePageErrorReturn {
  const [error, setError] = useState<PageError | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const handleError = useCallback((error: any, context?: ErrorContext): HandledError => {
    const handled = handleApiError(error, context);
    
    // Set page error state
    setError({
      message: handled.message,
      type: handled.type,
      canRetry: handled.type === 'network' || handled.type === 'server',
      statusCode: handled.statusCode
    });

    return handled;
  }, []);

  return {
    error,
    setError,
    clearError,
    handleError,
    isError: error !== null,
    errorMessage: error?.message || ''
  };
}

/**
 * Async operation wrapper with error handling
 */
export function useAsyncError() {
  const { handleError, clearError } = usePageError();

  const executeAsync = useCallback(async <T,>(
    operation: () => Promise<T>,
    context?: string
  ): Promise<T | null> => {
    try {
      clearError();
      return await operation();
    } catch (err) {
      handleError(err, { context });
      return null;
    }
  }, [handleError, clearError]);

  return { executeAsync };
}
