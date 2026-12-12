/**
 * Custom Hook: useMyUnlocks
 * Manages employer's list of unlocked candidates
 */

'use client';

import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchMyUnlocks } from '@/services/candidateUnlockService';
import type { UnlockedCandidate, PaginatedResponse } from '@/types/publicCandidate';

export interface UseMyUnlocksOptions {
  initialPage?: number;
  perPage?: number;
  enabled?: boolean;
  staleTime?: number;
}

export interface UseMyUnlocksReturn {
  // Data
  unlocks: UnlockedCandidate[];
  pagination: PaginatedResponse<UnlockedCandidate>['meta'] | null;
  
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
  
  // Helper methods
  isUnlocked: (candidateId: number) => boolean;
  getUnlockData: (candidateId: number) => UnlockedCandidate | null;
}

/**
 * Hook to fetch and manage employer's unlocked candidates
 */
export function useMyUnlocks({
  initialPage = 1,
  perPage = 15,
  enabled = true,
  staleTime = 5 * 60 * 1000, // 5 minutes
}: UseMyUnlocksOptions = {}): UseMyUnlocksReturn {
  const [currentPage, setCurrentPage] = useState(initialPage);

  // Fetch unlocked candidates
  const {
    data,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery<PaginatedResponse<UnlockedCandidate>>({
    queryKey: ['myUnlocks', currentPage, perPage],
    queryFn: () => fetchMyUnlocks(currentPage, perPage),
    enabled,
    staleTime,
    retry: 2,
  });

  // Pagination helpers
  const totalPages = data?.meta?.last_page ?? 1;

  const goToPage = useCallback((page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  }, [totalPages]);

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

  // Helper to check if candidate is unlocked
  const isUnlocked = useCallback((candidateId: number): boolean => {
    return data?.data?.some((unlock: UnlockedCandidate) => unlock.candidate_id === candidateId) ?? false;
  }, [data]);

  // Helper to get unlock data for a candidate
  const getUnlockData = useCallback((candidateId: number): UnlockedCandidate | null => {
    return data?.data?.find((unlock: UnlockedCandidate) => unlock.candidate_id === candidateId) ?? null;
  }, [data]);

  return {
    // Data
    unlocks: data?.data ?? [],
    pagination: data?.meta ?? null,
    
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
    
    // Helper methods
    isUnlocked,
    getUnlockData,
  };
}
