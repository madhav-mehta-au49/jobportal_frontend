'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createSession } from '@/app/services/resume-builder/resumeBuilderApi';

/**
 * Hook: Create a new resume builder session.
 *
 * On success, stores the session_id in localStorage so it can be resumed
 * after a refresh. The session query cache is intentionally NOT seeded here
 * (a partial `{ session_id }` would mask the real session data); the wizard
 * always fetches the full session via `useResumeSession`.
 */
export function useCreateSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (mode: 'scratch' | 'upload') => createSession(mode),
    onSuccess: (data) => {
      localStorage.setItem('resume_builder_session_id', data.session_id);
      queryClient.invalidateQueries({ queryKey: ['resume-session', data.session_id] });
    },
  });
}
