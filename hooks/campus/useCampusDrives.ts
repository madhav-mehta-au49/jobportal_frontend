'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchCampusDrives,
  subscribeToDrive,
  unsubscribeFromDrive,
} from '@/app/services/campus/campusApi';
import type { CampusFilters } from '@/types/campus';

export function useCampusDrives(filters: CampusFilters = {}) {
  return useQuery({
    queryKey: ['campus-drives', filters],
    queryFn: () => fetchCampusDrives(filters),
    staleTime: 30000,
    retry: 2,
  });
}

export function useSubscribeToDrive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (driveId: number) => subscribeToDrive(driveId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campus-drives'] });
      queryClient.invalidateQueries({ queryKey: ['campus-subscriptions'] });
    },
  });
}

export function useUnsubscribeFromDrive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (driveId: number) => unsubscribeFromDrive(driveId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campus-drives'] });
      queryClient.invalidateQueries({ queryKey: ['campus-subscriptions'] });
    },
  });
}
