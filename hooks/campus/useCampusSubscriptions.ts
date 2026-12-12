'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchMySubscriptions } from '@/app/services/campus/campusApi';

export function useCampusSubscriptions(page = 1) {
  const isAuthenticated =
    typeof window !== 'undefined' && !!localStorage.getItem('auth_token');

  return useQuery({
    queryKey: ['campus-subscriptions', page],
    queryFn: () => fetchMySubscriptions(page),
    enabled: isAuthenticated,
    staleTime: 30000,
  });
}
