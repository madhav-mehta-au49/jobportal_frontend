"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import { logger } from '@/app/lib/logger';

export interface UseSearchOptions {
  /** Initial search query */
  initialQuery?: string;
  /** Debounce delay in milliseconds */
  debounceDelay?: number;
  /** Minimum characters required before triggering search */
  minSearchLength?: number;
  /** Whether to search automatically on query change */
  autoSearch?: boolean;
  /** Whether to clear results when query is cleared */
  clearResultsOnEmpty?: boolean;
}

export interface UseSearchReturn<T> {
  /** Current search query */
  query: string;
  /** Set the search query */
  setQuery: (query: string) => void;
  /** Search results */
  results: T[];
  /** Set search results */
  setResults: (results: T[]) => void;
  /** Loading state */
  isLoading: boolean;
  /** Set loading state */
  setIsLoading: (loading: boolean) => void;
  /** Error state */
  error: string | null;
  /** Set error state */
  setError: (error: string | null) => void;
  /** Trigger search manually */
  search: (searchQuery?: string) => void;
  /** Clear search results and query */
  clear: () => void;
  /** Search history */
  searchHistory: string[];
  /** Add to search history */
  addToHistory: (query: string) => void;
  /** Clear search history */
  clearHistory: () => void;
  /** Performance metrics */
  metrics: {
    searchCount: number;
    lastSearchTime: number | null;
    averageSearchTime: number;
  };
}

/**
 * useSearch - A comprehensive hook for managing search functionality
 * 
 * Features:
 * - Debounced search execution
 * - Search history management
 * - Performance metrics tracking
 * - Loading and error state management
 * - Memory leak prevention
 * - Type-safe results handling
 */
export function useSearch<T = any>(
  searchFunction: (query: string) => Promise<T[]>,
  options: UseSearchOptions = {}
): UseSearchReturn<T> {
  const {
    initialQuery = '',
    debounceDelay = 500,
    minSearchLength = 3,
    autoSearch = true,
    clearResultsOnEmpty = true
  } = options;

  // State
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);

  // Performance metrics
  const [metrics, setMetrics] = useState({
    searchCount: 0,
    lastSearchTime: null as number | null,
    averageSearchTime: 0
  });

  // Refs for cleanup and debouncing
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const searchTimesRef = useRef<number[]>([]);

  // Add to search history
  const addToHistory = useCallback((searchQuery: string) => {
    const trimmedQuery = searchQuery.trim();
    if (trimmedQuery && !searchHistory.includes(trimmedQuery)) {
      setSearchHistory(prev => [trimmedQuery, ...prev.slice(0, 9)]); // Keep last 10 searches
    }
  }, [searchHistory]);

  // Clear search history
  const clearHistory = useCallback(() => {
    setSearchHistory([]);
  }, []);

  // Execute search function
  const executeSearch = useCallback(async (searchQuery: string) => {
    const trimmedQuery = searchQuery.trim();
    
    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Clear results for empty query if configured
    if (!trimmedQuery && clearResultsOnEmpty) {
      setResults([]);
      setError(null);
      return;
    }

    // Check minimum length requirement
    if (trimmedQuery && trimmedQuery.length < minSearchLength) {
      return;
    }

    // Set up new abort controller
    abortControllerRef.current = new AbortController();
    
    // Start search
    setIsLoading(true);
    setError(null);
    const startTime = Date.now();

    try {
      const searchResults = await searchFunction(trimmedQuery);
      
      // Check if request was aborted
      if (abortControllerRef.current?.signal.aborted) {
        return;
      }

      setResults(searchResults);
      
      // Add to history if successful and not empty
      if (trimmedQuery) {
        addToHistory(trimmedQuery);
      }

      // Update performance metrics
      const searchTime = Date.now() - startTime;
      searchTimesRef.current.push(searchTime);
      
      setMetrics(prev => ({
        searchCount: prev.searchCount + 1,
        lastSearchTime: searchTime,
        averageSearchTime: searchTimesRef.current.reduce((a, b) => a + b, 0) / searchTimesRef.current.length
      }));

      if (process.env.NODE_ENV === 'development') {
        logger.debug(`useSearch: Search completed in ${searchTime}ms - "${trimmedQuery}" (${searchResults.length} results)`);
      }

    } catch (err: any) {
      // Don't set error if request was aborted
      if (!abortControllerRef.current?.signal.aborted) {
        const errorMessage = err.message || 'Search failed';
        setError(errorMessage);
        logger.error('useSearch: Search error:', err);
      }
    } finally {
      setIsLoading(false);
    }
  }, [searchFunction, minSearchLength, clearResultsOnEmpty, addToHistory]);

  // Debounced search
  const debouncedSearch = useCallback((searchQuery: string) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      executeSearch(searchQuery);
    }, debounceDelay);
  }, [executeSearch, debounceDelay]);

  // Manual search trigger
  const search = useCallback((searchQuery?: string) => {
    const queryToSearch = searchQuery !== undefined ? searchQuery : query;
    
    // Clear debounce timer for immediate search
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    
    executeSearch(queryToSearch);
  }, [query, executeSearch]);

  // Clear search state
  const clear = useCallback(() => {
    // Cancel any ongoing search
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    // Clear debounce timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setQuery('');
    setResults([]);
    setError(null);
    setIsLoading(false);
  }, []);

  // Auto search effect
  useEffect(() => {
    if (autoSearch) {
      debouncedSearch(query);
    }
  }, [query, autoSearch, debouncedSearch]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    query,
    setQuery,
    results,
    setResults,
    isLoading,
    setIsLoading,
    error,
    setError,
    search,
    clear,
    searchHistory,
    addToHistory,
    clearHistory,
    metrics
  };
}

export default useSearch;
