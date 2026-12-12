'use client';

import { useQuery } from '@tanstack/react-query';
import { getAnalysis } from '@/app/services/resume-builder/resumeBuilderApi';

/**
 * Hook: Fetch AI analysis for a resume session.
 *
 * Polls every 3 seconds while the analysis status is 'processing'.
 * Disabled when sessionId is null.
 */
export function useResumeAnalysis(sessionId: string | null) {
  return useQuery({
    queryKey: ['resume-analysis', sessionId],
    queryFn: () => getAnalysis(sessionId!),
    enabled: !!sessionId,
    staleTime: 30000,
    refetchInterval: (query) => {
      return query.state.data?.status === 'processing' ? 5000 : false;
    },
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
  });
}
