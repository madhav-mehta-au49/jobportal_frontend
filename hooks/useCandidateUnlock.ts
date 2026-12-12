/**
 * Custom Hook: useCandidateUnlock
 * Manages candidate contact unlock state and operations
 */

'use client';

import { useState, useCallback, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchUnlockStatus,
  fetchUnlockPricing,
  unlockCandidateContact,
  canAffordUnlock,
} from '@/services/candidateUnlockService';
import type { UnlockStatusResponse, UnlockPricingResponse, UnlockResponse } from '@/types/publicCandidate';

export interface UseCandidateUnlockOptions {
  candidateId: number;
  walletBalance?: number;
  onUnlockSuccess?: (data: UnlockResponse) => void;
  onUnlockError?: (error: Error) => void;
  enabled?: boolean; // Whether to fetch data automatically
  isAuthenticated?: boolean; // Whether user is authenticated (controls status API call)
}

export interface UseCandidateUnlockReturn {
  // Status data
  isUnlocked: boolean;
  unlockCost: number;
  canAfford: boolean;
  balanceDifference: number;
  
  // Loading states
  isLoadingStatus: boolean;
  isLoadingPricing: boolean;
  isUnlocking: boolean;
  
  // Error states
  statusError: Error | null;
  pricingError: Error | null;
  unlockError: Error | null;
  
  // Unlock metadata
  unlockData: {
    points_spent: number;
    unlocked_at: string;
  } | null;
  
  // Actions
  unlock: () => Promise<void>;
  refetchStatus: () => Promise<void>;
  refetchPricing: () => Promise<void>;
}

/**
 * Hook to manage candidate unlock operations
 * Handles checking unlock status, pricing, and performing unlock
 */
export function useCandidateUnlock({
  candidateId,
  walletBalance = 0,
  onUnlockSuccess,
  onUnlockError,
  enabled = true,
  isAuthenticated = false,
}: UseCandidateUnlockOptions): UseCandidateUnlockReturn {
  const queryClient = useQueryClient();
  const [canAfford, setCanAfford] = useState(false);
  const [balanceDifference, setBalanceDifference] = useState(0);

  // Fetch unlock status (only for authenticated users)
  const {
    data: statusData,
    isLoading: isLoadingStatus,
    error: statusError,
    refetch: refetchStatus,
  } = useQuery<UnlockStatusResponse>({
    queryKey: ['candidateUnlockStatus', candidateId],
    queryFn: () => fetchUnlockStatus(candidateId),
    enabled: enabled && candidateId > 0 && isAuthenticated, // Only fetch status if authenticated
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
  });

  // Fetch unlock pricing (public endpoint - works for everyone)
  const {
    data: pricingData,
    isLoading: isLoadingPricing,
    error: pricingError,
    refetch: refetchPricing,
  } = useQuery<UnlockPricingResponse>({
    queryKey: ['candidateUnlockPricing', candidateId],
    queryFn: () => fetchUnlockPricing(candidateId),
    enabled: enabled && candidateId > 0 && (isAuthenticated ? !statusData?.is_unlocked : true), // Always fetch for guests, skip if authenticated and already unlocked
    staleTime: 10 * 60 * 1000, // 10 minutes (pricing doesn't change often)
    retry: 1,
  });

  // Calculate affordability when wallet balance or pricing changes
  useEffect(() => {
    if (pricingData && walletBalance !== undefined) {
      const affordable = walletBalance >= pricingData.unlock_cost;
      const difference = affordable ? 0 : pricingData.unlock_cost - walletBalance;
      
      setCanAfford(affordable);
      setBalanceDifference(difference);
    }
  }, [pricingData, walletBalance]);

  // Unlock mutation
  const unlockMutation = useMutation({
    mutationFn: () => unlockCandidateContact(candidateId),
    onSuccess: (data) => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['candidateUnlockStatus', candidateId] });
      queryClient.invalidateQueries({ queryKey: ['candidateProfile', candidateId] });
      queryClient.invalidateQueries({ queryKey: ['myUnlocks'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      
      // Call success callback
      onUnlockSuccess?.(data);
    },
    onError: (error: Error) => {
      // Call error callback
      onUnlockError?.(error);
    },
  });

  // Unlock action
  const unlock = useCallback(async () => {
    if (!canAfford) {
      const error = new Error(`Insufficient balance. You need ${balanceDifference} more points.`);
      onUnlockError?.(error);
      return;
    }

    try {
      await unlockMutation.mutateAsync();
    } catch (error) {
      // Error already handled in onError callback
      logger.error('Unlock failed:', error);
    }
  }, [canAfford, balanceDifference, unlockMutation, onUnlockError]);

  return {
    // Status data
    isUnlocked: statusData?.is_unlocked ?? false,
    unlockCost: pricingData?.unlock_cost ?? statusData?.unlock_cost ?? 0,
    canAfford,
    balanceDifference,
    
    // Loading states
    isLoadingStatus,
    isLoadingPricing,
    isUnlocking: unlockMutation.isPending,
    
    // Error states
    statusError: statusError as Error | null,
    pricingError: pricingError as Error | null,
    unlockError: unlockMutation.error as Error | null,
    
    // Unlock metadata
    unlockData: statusData?.unlock_data ?? null,
    
    // Actions
    unlock,
    refetchStatus: async () => { await refetchStatus(); },
    refetchPricing: async () => { await refetchPricing(); },
  };
}
