/**
 * Candidate Unlock Service
 * Handles API calls for unlocking candidate contact information
 * Pricing endpoint is public, other endpoints require employer authentication
 */

import { authenticatedFetch } from '../lib/api';
import { api } from '../app/services/api';
import type {
  UnlockStatusResponse,
  UnlockPricingResponse,
  UnlockResponse,
  UnlockedCandidate,
  PaginatedResponse,
  ApiError
} from '../types/publicCandidate';

/**
 * Check if employer has unlocked a candidate's contact information
 * Requires authentication - employer only
 */
export const fetchUnlockStatus = async (candidateId: number): Promise<UnlockStatusResponse> => {
  try {
    const response = await authenticatedFetch(
      `/employer/candidates/${candidateId}/unlock-status`,
      {
        method: 'GET',
      }
    );

    if (!response.ok) {
      const errorData = await response.json() as ApiError;
      throw new Error(errorData.message || 'Failed to fetch unlock status');
    }

    return await response.json() as UnlockStatusResponse;
  } catch (error) {
    console.error('Error fetching unlock status:', error);
    throw error;
  }
};

/**
 * Get pricing information for unlocking a candidate
 * Based on candidate's experience level
 * Requires authentication - employer only
 */
export const fetchUnlockPricing = async (candidateId: number): Promise<UnlockPricingResponse> => {
  try {
    // Use public API endpoint (no authentication required)
    const response = await api.get(`/candidates/${candidateId}/unlock-pricing`);
    
    // Handle direct response format (not wrapped in status/data)
    if (response.data && response.data.unlock_cost !== undefined) {
      return {
        candidate_id: response.data.candidate_id,
        unlock_cost: response.data.unlock_cost,
        currency: response.data.currency || 'points',
      } as UnlockPricingResponse;
    }
    
    // Handle Laravel standard format if wrapped
    if (response.data.status === 'success' && response.data.data) {
      return response.data.data as UnlockPricingResponse;
    }
    
    throw new Error('Failed to fetch unlock pricing');
  } catch (error: any) {
    console.error('Error fetching unlock pricing:', error);
    throw error;
  }
};

/**
 * Unlock a candidate's contact information
 * Deducts points from employer's wallet and reveals full contact details
 * Requires authentication - employer only
 */
export const unlockCandidateContact = async (candidateId: number): Promise<UnlockResponse> => {
  try {
    const response = await authenticatedFetch(
      `/employer/candidates/${candidateId}/unlock`,
      {
        method: 'POST',
      }
    );

    if (!response.ok) {
      const errorData = await response.json() as ApiError;
      
      // Handle specific error cases
      if (response.status === 403) {
        throw new Error('Insufficient wallet balance. Please recharge your wallet.');
      }
      
      if (response.status === 409) {
        throw new Error('Candidate already unlocked');
      }
      
      throw new Error(errorData.message || 'Failed to unlock candidate contact');
    }

    return await response.json() as UnlockResponse;
  } catch (error) {
    console.error('Error unlocking candidate:', error);
    throw error;
  }
};

/**
 * Get list of all candidates unlocked by the authenticated employer
 * Paginated response with unlock metadata
 * Requires authentication - employer only
 */
export const fetchMyUnlocks = async (
  page: number = 1,
  perPage: number = 15
): Promise<PaginatedResponse<UnlockedCandidate>> => {
  try {
    const response = await authenticatedFetch(
      `/employer/candidates/my-unlocks?page=${page}&per_page=${perPage}`,
      {
        method: 'GET',
      }
    );

    if (!response.ok) {
      const errorData = await response.json() as ApiError;
      throw new Error(errorData.message || 'Failed to fetch unlocked candidates');
    }

    return await response.json() as PaginatedResponse<UnlockedCandidate>;
  } catch (error) {
    console.error('Error fetching my unlocks:', error);
    throw error;
  }
};

/**
 * Check if employer can afford to unlock a candidate
 * Compares wallet balance with unlock cost
 */
export const canAffordUnlock = async (
  candidateId: number,
  walletBalance: number
): Promise<{ canAfford: boolean; difference: number; cost: number }> => {
  try {
    const pricing = await fetchUnlockPricing(candidateId);
    const canAfford = walletBalance >= pricing.unlock_cost;
    const difference = canAfford ? 0 : pricing.unlock_cost - walletBalance;

    return {
      canAfford,
      difference,
      cost: pricing.unlock_cost,
    };
  } catch (error) {
    console.error('Error checking unlock affordability:', error);
    throw error;
  }
};
