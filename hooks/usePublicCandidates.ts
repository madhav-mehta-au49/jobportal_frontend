/**
 * Custom Hook: usePublicCandidates
 * Manages fetching and filtering public candidate listings
 */

'use client';

import { useState, useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  fetchPublicCandidates,
  quickSearchCandidates,
} from '@/services/candidatePublicService';
import type {
  PublicCandidate,
  PaginatedResponse,
  PublicCandidateFilters,
  QuickSearchResult,
} from '@/types/publicCandidate';

export interface UsePublicCandidatesOptions {
  initialFilters?: PublicCandidateFilters;
  enabled?: boolean;
  staleTime?: number;
}

export interface UsePublicCandidatesReturn {
  // Data
  candidates: PublicCandidate[];
  pagination: PaginatedResponse<PublicCandidate>['meta'] | null;
  
  // Filters
  filters: PublicCandidateFilters;
  setFilters: (filters: PublicCandidateFilters) => void;
  updateFilter: (key: keyof PublicCandidateFilters, value: any) => void;
  clearFilters: () => void;
  
  // Pagination
  currentPage: number;
  totalPages: number;
  goToPage: (page: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  
  // Loading & Error states
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  
  // Actions
  refetch: () => Promise<void>;
}

const DEFAULT_FILTERS: PublicCandidateFilters = {
  per_page: 12,
  page: 1,
};

/**
 * Hook to fetch and manage public candidate listings with filters
 */
export function usePublicCandidates({
  initialFilters = DEFAULT_FILTERS,
  enabled = true,
  staleTime = 5 * 60 * 1000, // 5 minutes
}: UsePublicCandidatesOptions = {}): UsePublicCandidatesReturn {
  const [filters, setFilters] = useState<PublicCandidateFilters>({
    ...DEFAULT_FILTERS,
    ...initialFilters,
  });

  // Fetch candidates with current filters
  const {
    data,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery<PaginatedResponse<PublicCandidate>>({
    queryKey: ['publicCandidates', filters],
    queryFn: () => fetchPublicCandidates(filters),
    enabled,
    staleTime,
    retry: 2,
  });

  // Update single filter
  const updateFilter = useCallback((key: keyof PublicCandidateFilters, value: any) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? value : 1, // Reset to page 1 when other filters change
    }));
  }, []);

  // Clear all filters
  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  // Pagination helpers
  const currentPage = filters.page ?? 1;
  const totalPages = data?.meta?.last_page ?? 1;

  const goToPage = useCallback((page: number) => {
    if (page >= 1 && page <= totalPages) {
      updateFilter('page', page);
    }
  }, [totalPages, updateFilter]);

  const nextPage = useCallback(() => {
    if (currentPage < totalPages) {
      goToPage(currentPage + 1);
    }
  }, [currentPage, totalPages, goToPage]);

  const previousPage = useCallback(() => {
    if (currentPage > 1) {
      goToPage(currentPage - 1);
    }
  }, [currentPage, goToPage]);

  return {
    // Data
    candidates: data?.data ?? [],
    pagination: data?.meta ?? null,
    
    // Filters
    filters,
    setFilters,
    updateFilter,
    clearFilters,
    
    // Pagination
    currentPage,
    totalPages,
    goToPage,
    nextPage,
    previousPage,
    
    // Loading & Error states
    isLoading,
    isFetching,
    error: error as Error | null,
    
    // Actions
    refetch: async () => { await refetch(); },
  };
}

/**
 * Hook for quick search / autocomplete
 */
export interface UseQuickSearchOptions {
  debounceMs?: number;
  minQueryLength?: number;
  limit?: number;
}

export interface UseQuickSearchReturn {
  results: QuickSearchResult[];
  search: (query: string) => Promise<void>;
  isSearching: boolean;
  error: Error | null;
  clearResults: () => void;
}

export function useQuickSearch({
  debounceMs = 300,
  minQueryLength = 2,
  limit = 10,
}: UseQuickSearchOptions = {}): UseQuickSearchReturn {
  const [results, setResults] = useState<QuickSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<NodeJS.Timeout | null>(null);

  const search = useCallback(async (query: string) => {
    // Clear previous timer
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    // Clear results if query is too short
    if (query.length < minQueryLength) {
      setResults([]);
      setError(null);
      return;
    }

    // Set new debounce timer
    const timer = setTimeout(async () => {
      setIsSearching(true);
      setError(null);

      try {
        const searchResults = await quickSearchCandidates(query, limit);
        setResults(searchResults);
      } catch (err) {
        setError(err as Error);
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, debounceMs);

    setDebounceTimer(timer);
  }, [debounceTimer, debounceMs, minQueryLength, limit]);

  const clearResults = useCallback(() => {
    setResults([]);
    setError(null);
  }, []);

  return {
    results,
    search,
    isSearching,
    error,
    clearResults,
  };
}
