import { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';

export interface WalletTransaction {
  id: number;
  type: 'earn' | 'spend' | 'purchase';
  source: string;
  points: number;
  currency?: string;
  amount?: number;
  context?: any;
  created_at: string;
  description: string;
  formatted_amount?: string;
}

export interface WalletData {
  balance: number;
  transactions: WalletTransaction[];
  user: {
    id: number;
    name: string;
    role: string;
    country_code: string;
  };
}

export interface WalletStats {
  current_balance: number;
  total_earned: number;
  total_spent: number;
  total_purchased: number;
  transaction_count: number;
  last_transaction_date?: string;
}

interface ApiResponse {
  success: boolean;
  message: string;
  data?: any;
  error?: string;
}

export const useWallet = () => {
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isAuthenticated = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('isAuthenticated') === 'true';
    }
    return false;
  };

  const fetchWallet = async (limit = 10) => {
    if (!isAuthenticated()) return;

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/wallet?limit=${limit}`, {
        credentials: 'include', // Send httpOnly cookies for auth
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      const data = await response.json() as ApiResponse;

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch wallet data');
      }

      if (data.success) {
        setWallet(data.data);
      } else {
        throw new Error(data.message || 'Failed to fetch wallet data');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      logger.error('Wallet fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const earnPoints = async (event: string, context: any = {}) => {
    const token = getAuthToken();
    if (!token) throw new Error('Authentication required');

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/wallet/earn`, {
        method: 'POST',
        credentials: 'include', // Send httpOnly cookies for auth
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ event, context }),
      });

      const data = await response.json() as ApiResponse;

      if (!response.ok) {
        throw new Error(data.message || 'Failed to earn points');
      }

      if (data.success) {
        // Refresh wallet data
        await fetchWallet();
        return data.data;
      } else {
        throw new Error(data.message || 'Failed to earn points');
      }
    } catch (err) {
      logger.error('Earn points error:', err);
      throw err;
    }
  };

  const spendPoints = async (event: string, context: any = {}) => {
    const token = getAuthToken();
    if (!token) throw new Error('Authentication required');

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/wallet/spend`, {
        method: 'POST',
        credentials: 'include', // Send httpOnly cookies for auth
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ event, context }),
      });

      const data = await response.json() as ApiResponse;

      if (!response.ok) {
        throw new Error(data.message || 'Failed to spend points');
      }

      if (data.success) {
        // Refresh wallet data
        await fetchWallet();
        return data.data;
      } else {
        throw new Error(data.message || 'Failed to spend points');
      }
    } catch (err) {
      logger.error('Spend points error:', err);
      throw err;
    }
  };

  const purchasePoints = async (
    points: number, 
    paymentMethod: string, 
    paymentData: any = {}, 
    billingAddressId?: number
  ) => {
    const token = getAuthToken();
    if (!token) throw new Error('Authentication required');

    try {
      const requestBody: any = {
        points,
        payment_method: paymentMethod,
        payment_data: paymentData,
      };

      if (billingAddressId) {
        requestBody.billing_address_id = billingAddressId;
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/wallet/purchase`, {
        method: 'POST',
        credentials: 'include', // Send httpOnly cookies for auth
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json() as ApiResponse;

      if (!response.ok) {
        throw new Error(data.message || 'Failed to purchase points');
      }

      if (data.success) {
        // Refresh wallet data
        await fetchWallet();
        return data.data;
      } else {
        throw new Error(data.message || 'Failed to purchase points');
      }
    } catch (err) {
      logger.error('Purchase points error:', err);
      throw err;
    }
  };

  const getBalance = () => wallet?.balance || 0;

  const canAfford = (points: number) => getBalance() >= points;

  useEffect(() => {
    const token = getAuthToken();
    if (token) {
      fetchWallet();
    }
  }, []);

  return {
    wallet,
    loading,
    error,
    fetchWallet,
    earnPoints,
    spendPoints,
    purchasePoints,
    getBalance,
    canAfford,
    refresh: fetchWallet,
  };
};
