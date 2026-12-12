'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateSession } from '@/app/services/resume-builder/resumeBuilderApi';

/**
 * Hook: Update a resume builder session (partial update).
 *
 * Automatically invalidates the session query on success so
 * `useResumeSession` consumers get the freshest data.
 */
export function useUpdateSession(sessionId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      updateSession(sessionId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resume-session', sessionId] });
    },
  });
}
