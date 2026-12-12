import { ApiErrorHandler, logError } from '@/app/lib/errorHandler';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const errorHandler = new ApiErrorHandler('StatsService');

export interface HomepageStats {
  total_jobs: number;
  total_companies: number;
  total_candidates: number;
  success_rate: number;
  featured_jobs_count: number;
  applications_this_month: number;
  new_jobs_this_week: number;
  active_employers: number;
}

export interface DetailedStats {
  overview: {
    total_jobs: number;
    active_jobs: number;
    total_companies: number;
    active_companies: number;
    total_candidates: number;
    total_applications: number;
    success_rate: number;
  };
  breakdowns: {
    jobs_by_status: Record<string, number>;
    applications_by_status: Record<string, number>;
  };
  trends: {
    monthly_jobs: Array<{ month: string; count: number }>;
    monthly_applications: Array<{ month: string; count: number }>;
  };
}

export const StatsService = {
  /**
   * Get homepage statistics
   */
  async getHomepageStats(): Promise<HomepageStats> {
    try {
      const response = await fetch(`${API_URL}/stats/homepage`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        next: { revalidate: 300 } // ISR: Revalidate every 5 minutes
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json() as any;
      
      if (data.status === 'success') {
        return data.data;
      } else {
        throw new Error(data.message || 'Failed to fetch homepage stats');
      }
    } catch (error) {
      const handled = errorHandler.handle(error, 'getHomepageStats');
      logError(handled.message, handled.originalError, 'StatsService');
      
      // Return fallback stats
      return {
        total_jobs: 0,
        total_companies: 0,
        total_candidates: 0,
        success_rate: 0,
        featured_jobs_count: 0,
        applications_this_month: 0,
        new_jobs_this_week: 0,
        active_employers: 0,
      };
    }
  },

  /**
   * Get detailed statistics
   */
  async getDetailedStats(): Promise<DetailedStats> {
    try {
      const response = await fetch(`${API_URL}/stats/detailed`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json() as any;
      
      if (data.status === 'success') {
        return data.data;
      } else {
        throw new Error(data.message || 'Failed to fetch detailed stats');
      }
    } catch (error) {
      const handled = errorHandler.handle(error, 'getDetailedStats');
      logError(handled.message, handled.originalError, 'StatsService');
      throw error;
    }
  },

  /**
   * Format numbers for display (e.g., 1200 -> "1.2k")
   */
  formatNumber(num: number): string {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  },

  /**
   * Format percentage for display
   */
  formatPercentage(num: number): string {
    return Math.round(num) + '%';
  }
};

export default StatsService;
