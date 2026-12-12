'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { logger } from '@/app/lib/logger';
import api from '@/app/lib/api';
import { getUserAuth } from '@/app/utils/auth';

interface WalletData {
  balance: number;
  transactions: WalletTransaction[];
  user: {
    id: number;
    name: string;
    role: string;
    country_code: string;
  };
}

interface WalletTransaction {
  id: number;
  type: 'earn' | 'spend' | 'purchase';
  source: string;
  points: number;
  currency?: string;
  amount?: number;
  context: any;
  created_at: string;
}

interface EarnPointsData {
  event: string;
  context: Record<string, any>;
}

interface SpendPointsData {
  event: string;
  context: Record<string, any>;
}

interface PurchasePointsData {
  points: number;
  payment_method: string;
  payment_data?: Record<string, any>;
}

const API_BASE = '/wallet';

// API Functions
async function fetchWalletData(limit = 10): Promise<WalletData> {
  const response = await api.get(`${API_BASE}?limit=${limit}`);
  
  logger.debug('Wallet API Response:', {
    ok: response.ok,
    status: response.status,
    url: response.url,
    headers: Object.fromEntries(response.headers.entries())
  });
  
  if (!response.ok) {
    const errorText = await response.text();
    logger.error('Wallet API Error:', errorText);
    
    // Check if we got HTML instead of JSON (common in 404/500 errors)
    if (errorText.includes('<!DOCTYPE') || errorText.includes('<html')) {
      throw new Error(`API endpoint not found or server error. Status: ${response.status}`);
    }
    
    throw new Error(`Failed to fetch wallet data: ${response.status} - ${errorText.substring(0, 200)}`);
  }
  
  const contentType = response.headers.get('content-type');
  if (!contentType || !contentType.includes('application/json')) {
    const errorText = await response.text();
    logger.error('Non-JSON response:', errorText.substring(0, 200));
    throw new Error('Server returned non-JSON response. Please check if you are logged in.');
  }
  
  const result: any = await response.json();
  logger.debug('Wallet API Result:', result);
  
  if (!result.success) {
    throw new Error(result.message || 'API request failed');
  }
  
  return result.data;
}

async function earnPoints(data: EarnPointsData) {
  const response = await api.post(`${API_BASE}/earn`, data);
  
  if (!response.ok) {
    throw new Error('Failed to earn points');
  }
  
  return response.json();
}

async function spendPoints(data: SpendPointsData) {
  const response = await api.post(`${API_BASE}/spend`, data);
  
  if (!response.ok) {
    throw new Error('Failed to spend points');
  }
  
  return response.json();
}

async function purchasePoints(data: PurchasePointsData) {
  const response = await api.post(`${API_BASE}/purchase`, data);
  
  if (!response.ok) {
    throw new Error('Failed to purchase points');
  }
  
  return response.json();
}

async function getTransactions(limit = 20, offset = 0) {
  const response = await api.get(`${API_BASE}/transactions?limit=${limit}&offset=${offset}`);
  
  if (!response.ok) {
    throw new Error('Failed to fetch transactions');
  }
  
  return response.json();
}

async function getPurchasePreview(points: number) {
  const response = await api.post(`${API_BASE}/purchase-preview`, { points });
  
  if (!response.ok) {
    throw new Error('Failed to get purchase preview');
  }
  
  return response.json();
}

async function getWalletStatistics() {
  const response = await api.get(`${API_BASE}/statistics`);
  
  if (!response.ok) {
    throw new Error('Failed to fetch wallet statistics');
  }
  
  return response.json();
}

// Hook
export function useWallet(limit = 10) {
  const queryClient = useQueryClient();
  const { isAuthenticated } = getUserAuth();

  const walletQuery = useQuery({
    queryKey: ['wallet', limit],
    queryFn: () => fetchWalletData(limit),
    enabled: isAuthenticated, // Only fetch when user is authenticated
    staleTime: 30000, // 30 seconds
  });

  const earnMutation = useMutation({
    mutationFn: earnPoints,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
    },
  });

  const spendMutation = useMutation({
    mutationFn: spendPoints,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
    },
  });

  const purchaseMutation = useMutation({
    mutationFn: purchasePoints,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
    },
  });

  const transactionsQuery = useQuery({
    queryKey: ['wallet-transactions'],
    queryFn: () => getTransactions(),
    enabled: false, // Only fetch when explicitly called
  });

  const statisticsQuery = useQuery({
    queryKey: ['wallet-statistics'],
    queryFn: getWalletStatistics,
    enabled: false, // Only fetch when explicitly called
  });

  return {
    // Main wallet data
    data: walletQuery.data,
    isLoading: walletQuery.isLoading,
    error: walletQuery.error,
    refetch: walletQuery.refetch,

    // Actions
    earnPoints: earnMutation.mutateAsync,
    spendPoints: spendMutation.mutateAsync,
    purchasePoints: purchaseMutation.mutateAsync,

    // Additional queries
    transactions: transactionsQuery,
    statistics: statisticsQuery,
    fetchTransactions: transactionsQuery.refetch,
    fetchStatistics: statisticsQuery.refetch,

    // Utility functions
    getPreviewForPoints: async (points: number) => {
      try {
        const result: any = await getPurchasePreview(points);
        return result.data;
      } catch (error) {
        logger.error('Failed to get preview:', error);
        return null;
      }
    },

    // Loading states
    isEarning: earnMutation.isPending,
    isSpending: spendMutation.isPending,
    isPurchasing: purchaseMutation.isPending,
  };
}