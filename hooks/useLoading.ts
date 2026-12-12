/**
 * Loading State Hook
 * 
 * Consistent loading state management for async operations
 * 
 * Features:
 * - Simple boolean loading state
 * - Loading state with operation tracking
 * - Multiple concurrent operations tracking
 * - Automatic cleanup
 * 
 * Usage:
 * ```tsx
 * // Simple loading
 * const { isLoading, startLoading, stopLoading } = useLoading();
 * 
 * // With async wrapper
 * const { isLoading, withLoading } = useLoading();
 * await withLoading(async () => {
 *   await fetchData();
 * });
 * 
 * // Multiple operations
 * const { isLoading, startOperation, stopOperation } = useLoadingOperations();
 * startOperation('fetchUsers');
 * // ... later
 * stopOperation('fetchUsers');
 * ```
 */

'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

// ============================================================================
// Simple Loading State Hook
// ============================================================================

export interface UseLoadingReturn {
  isLoading: boolean;
  startLoading: () => void;
  stopLoading: () => void;
  withLoading: <T>(operation: () => Promise<T>) => Promise<T>;
}

export function useLoading(initialState = false): UseLoadingReturn {
  const [isLoading, setIsLoading] = useState(initialState);

  const startLoading = useCallback(() => {
    setIsLoading(true);
  }, []);

  const stopLoading = useCallback(() => {
    setIsLoading(false);
  }, []);

  const withLoading = useCallback(async <T,>(operation: () => Promise<T>): Promise<T> => {
    try {
      setIsLoading(true);
      return await operation();
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    startLoading,
    stopLoading,
    withLoading
  };
}

// ============================================================================
// Multiple Operations Loading State Hook
// ============================================================================

export interface UseLoadingOperationsReturn {
  isLoading: boolean;
  operations: Set<string>;
  startOperation: (operationId: string) => void;
  stopOperation: (operationId: string) => void;
  stopAllOperations: () => void;
  isOperationLoading: (operationId: string) => boolean;
}

export function useLoadingOperations(): UseLoadingOperationsReturn {
  const [operations, setOperations] = useState<Set<string>>(new Set());
  const operationsRef = useRef(operations);

  // Keep ref in sync with state
  useEffect(() => {
    operationsRef.current = operations;
  }, [operations]);

  const startOperation = useCallback((operationId: string) => {
    setOperations(prev => new Set(prev).add(operationId));
  }, []);

  const stopOperation = useCallback((operationId: string) => {
    setOperations(prev => {
      const newSet = new Set(prev);
      newSet.delete(operationId);
      return newSet;
    });
  }, []);

  const stopAllOperations = useCallback(() => {
    setOperations(new Set());
  }, []);

  const isOperationLoading = useCallback((operationId: string) => {
    return operationsRef.current.has(operationId);
  }, []);

  return {
    isLoading: operations.size > 0,
    operations,
    startOperation,
    stopOperation,
    stopAllOperations,
    isOperationLoading
  };
}

// ============================================================================
// Form Submit Loading State Hook
// ============================================================================

export interface UseFormLoadingReturn {
  isSubmitting: boolean;
  isSuccess: boolean;
  isError: boolean;
  startSubmit: () => void;
  submitSuccess: () => void;
  submitError: () => void;
  reset: () => void;
  withSubmit: <T>(operation: () => Promise<T>) => Promise<T | null>;
}

export function useFormLoading(): UseFormLoadingReturn {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isError, setIsError] = useState(false);

  const startSubmit = useCallback(() => {
    setIsSubmitting(true);
    setIsSuccess(false);
    setIsError(false);
  }, []);

  const submitSuccess = useCallback(() => {
    setIsSubmitting(false);
    setIsSuccess(true);
    setIsError(false);
  }, []);

  const submitError = useCallback(() => {
    setIsSubmitting(false);
    setIsSuccess(false);
    setIsError(true);
  }, []);

  const reset = useCallback(() => {
    setIsSubmitting(false);
    setIsSuccess(false);
    setIsError(false);
  }, []);

  const withSubmit = useCallback(async <T,>(operation: () => Promise<T>): Promise<T | null> => {
    try {
      startSubmit();
      const result = await operation();
      submitSuccess();
      return result;
    } catch (error) {
      submitError();
      throw error;
    }
  }, [startSubmit, submitSuccess, submitError]);

  return {
    isSubmitting,
    isSuccess,
    isError,
    startSubmit,
    submitSuccess,
    submitError,
    reset,
    withSubmit
  };
}

// ============================================================================
// Debounced Loading State Hook (for search/filter inputs)
// ============================================================================

export interface UseDebouncedLoadingReturn {
  isLoading: boolean;
  debouncedLoading: boolean;
  startLoading: () => void;
  stopLoading: () => void;
}

export function useDebouncedLoading(delay = 300): UseDebouncedLoadingReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [debouncedLoading, setDebouncedLoading] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const startLoading = useCallback(() => {
    setIsLoading(true);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setDebouncedLoading(true);
    }, delay);
  }, [delay]);

  const stopLoading = useCallback(() => {
    setIsLoading(false);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setDebouncedLoading(false);
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    isLoading,
    debouncedLoading,
    startLoading,
    stopLoading
  };
}

// ============================================================================
// Timeout Loading Hook (shows loading state after delay)
// ============================================================================

export interface UseTimeoutLoadingReturn {
  showLoading: boolean;
  isLoading: boolean;
  startLoading: () => void;
  stopLoading: () => void;
}

export function useTimeoutLoading(timeout = 500): UseTimeoutLoadingReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [showLoading, setShowLoading] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const startLoading = useCallback(() => {
    setIsLoading(true);
    timeoutRef.current = setTimeout(() => {
      setShowLoading(true);
    }, timeout);
  }, [timeout]);

  const stopLoading = useCallback(() => {
    setIsLoading(false);
    setShowLoading(false);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    showLoading,
    isLoading,
    startLoading,
    stopLoading
  };
}
