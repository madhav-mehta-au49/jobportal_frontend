'use client';

import { useQuery } from '@tanstack/react-query';
import { getSession } from '@/app/services/resume-builder/resumeBuilderApi';

/**
 * Hook: Fetch a resume builder session by ID.
 *
 * Disabled when sessionId is null. Stale time of 30s to reduce
 * redundant fetches during form editing.
 */
export function useResumeSession(sessionId: string | null) {
  return useQuery({
    queryKey: ['resume-session', sessionId],
    queryFn: () => getSession(sessionId!),
    enabled: !!sessionId,
    staleTime: 30000,
    retry: 2,
  });
}
