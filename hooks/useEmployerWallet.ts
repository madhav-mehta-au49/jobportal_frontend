'use client';

import { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { getUserAuth } from '@/app/utils/auth';
import { useWallet } from '@/hooks/useWallet';
import { getAuthToken } from '@/lib/authHelpers';
import api from '@/app/lib/api';

export interface EmployerSpendingOption {
  id: string;
  event: string;
  title: string;
  description: string;
  points: number;
  icon: React.ComponentType;
  actionText: string;
  color: string;
  context?: any;
}

export interface EmployerWalletStats {
  total_spent: number;
  candidates_contacted: number;
  jobs_boosted: number;
  profiles_featured: number;
  resumes_downloaded: number;
  jobs_posted: {
    regular: number;
    premium: number;
    urgent: number;
    featured: number;
  };
}

export const useEmployerWallet = () => {
  const [userRole, setUserRole] = useState<string>('');
  const [isEmployer, setIsEmployer] = useState(false);
  const [employerStats, setEmployerStats] = useState<EmployerWalletStats | null>(null);
  const { data: walletData, isLoading, error, refetch } = useWallet();

  useEffect(() => {
    const auth = getUserAuth();
    setUserRole(auth.userRole || '');
    setIsEmployer(auth.userRole === 'employer');
  }, []);

  // Employer-specific spending options
  const getEmployerSpendingOptions = (): EmployerSpendingOption[] => {
    return [
      {
        id: 'download_resume',
        event: 'download_resume',
        title: 'Download Resume',
        description: 'Download detailed candidate resume with complete work history',
        points: 20,
        icon: require('lucide-react').Download,
        actionText: 'Download',
        color: 'bg-gradient-to-r from-green-500 to-green-600',
        context: { candidate_id: null } // To be set when used
      },
      {
        id: 'post_urgent_job',
        event: 'post_urgent_job',
        title: 'Post Urgent Job',
        description: 'Post a priority job listing that appears at the top of search results',
        points: 50,
        icon: require('lucide-react').Zap,
        actionText: 'Post Urgent',
        color: 'bg-gradient-to-r from-orange-500 to-orange-600',
        context: { job_id: null } // To be set when used
      },
      {
        id: 'make_job_featured',
        event: 'make_job_featured',
        title: 'Make Job Featured',
        description: 'Feature your job posting to increase visibility and attract top candidates',
        points: 100,
        icon: require('lucide-react').Star,
        actionText: 'Feature Job',
        color: 'bg-gradient-to-r from-purple-500 to-purple-600',
        context: { job_id: null } // To be set when used
      }
    ];
  };

  // Spend points for employer actions
  const spendPoints = async (option: EmployerSpendingOption, customContext?: any) => {
    try {
      const isAuth = localStorage.getItem('isAuthenticated') === 'true';
      if (!isAuth) throw new Error('Authentication required');

      const token = getAuthToken();
      if (!token) throw new Error('No authentication token found');

      const context = { ...option.context, ...customContext };
      
      // Use specific endpoint based on action event
      let endpoint = '';
      switch (option.event) {
        case 'download_resume':
          endpoint = '/api/wallet/employer/download-resume';
          break;
        case 'post_urgent_job':
          endpoint = '/api/wallet/employer/post-urgent-job';
          break;
        case 'make_job_featured':
          endpoint = '/api/wallet/employer/make-job-featured';
          break;
        default:
          endpoint = '/api/wallet/spend';
      }
      
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${endpoint}`, {
        method: 'POST',
        credentials: 'include', // Send httpOnly cookies for auth
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(context),
      });

      const responseData = await response.json() as { success: boolean; message: string; data?: any };
      
      if (!response.ok) {
        throw new Error(responseData.message || 'Failed to spend points');
      }
      
      if (responseData.success) {
        // Refresh wallet data
        await refetch();
        return {
          success: true,
          message: responseData.message,
          transaction: responseData.data?.transaction
        };
      } else {
        throw new Error(responseData.message);
      }
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Failed to spend points'
      };
    }
  };

  // Get cost for a specific action
  const getActionCost = (event: string, context?: any): number => {
    const options = getEmployerSpendingOptions();
    const option = options.find(opt => opt.event === event);
    
    if (!option) return 0;
    
    // Special handling for job boost (cost per day)
    if (event === 'job_boost' && context?.boost_duration_days) {
      return option.points * context.boost_duration_days;
    }
    
    return option.points;
  };

  // Check if employer can afford an action
  const canAfford = (event: string, context?: any): boolean => {
    const cost = getActionCost(event, context);
    const balance = walletData?.balance || 0;
    return balance >= cost;
  };

  // Fetch employer-specific statistics
  const fetchEmployerStats = async () => {
    try {
      // Mock implementation - replace with actual API call
      const mockStats: EmployerWalletStats = {
        total_spent: Math.floor(Math.random() * 1000),
        candidates_contacted: Math.floor(Math.random() * 50),
        jobs_boosted: Math.floor(Math.random() * 10),
        profiles_featured: Math.floor(Math.random() * 3),
        resumes_downloaded: Math.floor(Math.random() * 30),
        jobs_posted: {
          regular: Math.floor(Math.random() * 20),
          premium: Math.floor(Math.random() * 10),
          urgent: Math.floor(Math.random() * 5),
          featured: Math.floor(Math.random() * 3)
        }
      };
      
      setEmployerStats(mockStats);
      return mockStats;
    } catch (error) {
      logger.error('Error fetching employer stats:', error);
      return null;
    }
  };

  return {
    isEmployer,
    userRole,
    walletData,
    isLoading,
    error,
    refetch,
    employerStats,
    getEmployerSpendingOptions,
    spendPoints,
    getActionCost,
    canAfford,
    fetchEmployerStats
  };
};
