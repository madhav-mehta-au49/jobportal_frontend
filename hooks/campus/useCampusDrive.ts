'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchCampusDrive } from '@/app/services/campus/campusApi';

export function useCampusDrive(id: number | null) {
  return useQuery({
    queryKey: ['campus-drive', id],
    queryFn: () => fetchCampusDrive(id!),
    enabled: !!id,
    staleTime: 60000,
    retry: 2,
  });
}
