/**
 * Custom Hook: usePublicCandidateProfile
 * Manages fetching single public candidate profile
 */

'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchPublicCandidate, fetchCandidateWithAuth } from '@/services/candidatePublicService';
import type { PublicCandidate } from '@/types/publicCandidate';

export interface UsePublicCandidateProfileOptions {
  slug: string;
  authenticated?: boolean; // Whether to fetch with authentication (shows unlocked contact if available)
  enabled?: boolean;
  staleTime?: number;
  onSuccess?: (data: PublicCandidate) => void;
  onError?: (error: Error) => void;
}

export interface UsePublicCandidateProfileReturn {
  candidate: PublicCandidate | null;
  isLoading: boolean;
  isFetching: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  
  // Helper flags
  isContactUnlocked: boolean;
  hasProfile: boolean;
}

/**
 * Hook to fetch single public candidate profile by slug
 * Automatically handles authenticated vs unauthenticated requests
 */
export function usePublicCandidateProfile({
  slug,
  authenticated = false,
  enabled = true,
  staleTime = 10 * 60 * 1000, // 10 minutes
  onSuccess,
  onError,
}: UsePublicCandidateProfileOptions): UsePublicCandidateProfileReturn {
  const {
    data,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery<PublicCandidate>({
    queryKey: ['candidateProfile', slug, authenticated],
    queryFn: async () => {
      const result = authenticated ? await fetchCandidateWithAuth(slug) : await fetchPublicCandidate(slug);
      if (onSuccess) {
        onSuccess(result);
      }
      return result;
    },
    enabled: enabled && !!slug,
    staleTime,
    retry: 1,
  });

  // Handle errors
  if (error && onError) {
    onError(error as Error);
  }

  const candidate = data as PublicCandidate | undefined;

  return {
    candidate: candidate ?? null,
    isLoading,
    isFetching,
    error: error as Error | null,
    refetch: async () => { await refetch(); },
    
    // Helper flags
    isContactUnlocked: candidate?.is_contact_unlocked ?? false,
    hasProfile: !!candidate,
  };
}
