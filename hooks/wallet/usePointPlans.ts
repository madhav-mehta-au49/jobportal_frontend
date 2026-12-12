import { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';

export interface PointPlan {
  id: number;
  title: string;
  points: number;
  price: number;
  currency: string;
  country_code: string;
  description?: string;
  bonus_points: number;
  total_points: number;
  formatted_price: string;
  bonus_percentage: number;
}

export interface ConversionRate {
  currency: string;
  conversion_rate: number;
  symbol: string;
  name: string;
}

interface ApiResponse {
  success: boolean;
  message: string;
  data?: {
    plans: PointPlan[];
    conversion_rate: ConversionRate;
    country_code: string;
  };
  error?: string;
}

export const usePointPlans = () => {
  const [plans, setPlans] = useState<PointPlan[]>([]);
  const [conversionRate, setConversionRate] = useState<ConversionRate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isAuthenticated = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('isAuthenticated') === 'true';
    }
    return false;
  };

  const fetchPointPlans = async () => {
    if (!isAuthenticated()) return;

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/wallet/point-plans`, {
        credentials: 'include', // Send httpOnly cookies for auth
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      const data = await response.json() as ApiResponse;

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch point plans');
      }

      if (data.success && data.data) {
        setPlans(data.data.plans);
        setConversionRate(data.data.conversion_rate);
      } else {
        throw new Error(data.message || 'Failed to fetch point plans');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      logger.error('Point plans fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const getPurchasePreview = async (points: number) => {
    const token = getAuthToken();
    if (!token) throw new Error('Authentication required');

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/wallet/purchase-preview`, {
        method: 'POST',
        credentials: 'include', // Send httpOnly cookies for auth
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ points }),
      });

      const data = await response.json() as ApiResponse;

      if (!response.ok) {
        throw new Error(data.message || 'Failed to get purchase preview');
      }

      if (data.success) {
        return data.data;
      } else {
        throw new Error(data.message || 'Failed to get purchase preview');
      }
    } catch (err) {
      logger.error('Purchase preview error:', err);
      throw err;
    }
  };

  useEffect(() => {
    const token = getAuthToken();
    if (token) {
      fetchPointPlans();
    }
  }, []);

  return {
    plans,
    conversionRate,
    loading,
    error,
    fetchPointPlans,
    getPurchasePreview,
    refresh: fetchPointPlans,
  };
};
