'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/app/lib/api';

interface PointPlan {
  id: number;
  points: number;
  price: number;
  currency: string;
  currency_symbol: string;
  is_popular: boolean;
  bonus_percentage?: number;
  description?: string;
  features?: string[];
}

interface PointPlansResponse {
  conversion_rate: {
    currency: string;
    symbol: string;
    rate: number;
  };
  plans: PointPlan[];
}

const API_BASE = '/wallet';

async function fetchPointPlans(): Promise<PointPlan[]> {
  const response = await api.get(`${API_BASE}/point-plans`);
  
  if (!response.ok) {
    throw new Error('Failed to fetch point plans');
  }
  
  const result: any = await response.json();
  return result.data.plans || [];
}

export function usePointPlans() {
  const query = useQuery({
    queryKey: ['point-plans'],
    queryFn: fetchPointPlans,
    staleTime: 300000, // 5 minutes
    gcTime: 600000, // 10 minutes (renamed from cacheTime)
  });

  return {
    data: query.data,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}