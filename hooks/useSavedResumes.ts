'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getSavedResumes,
  deleteSavedResume,
  setPrimaryResume,
} from '@/app/services/resume-builder/resumeBuilderApi';

/**
 * Hook: Fetch all saved resumes for the authenticated user.
 *
 * Stale time of 60s — saved resumes are relatively static.
 */
export function useSavedResumes() {
  return useQuery({
    queryKey: ['saved-resumes'],
    queryFn: getSavedResumes,
    staleTime: 60000,
  });
}

/**
 * Hook: Delete a saved resume by ID.
 *
 * Invalidates the saved-resumes list on success.
 */
export function useDeleteSavedResume() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => deleteSavedResume(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-resumes'] });
    },
  });
}

/**
 * Hook: Set a saved resume as the user's primary resume.
 *
 * Invalidates the saved-resumes list on success.
 */
export function useSetPrimaryResume() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => setPrimaryResume(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-resumes'] });
    },
  });
}
