/**
 * Recommendation Service
 * Handles API calls for job recommendations and trending skills
 */

import { apiClient } from './api';
import { logger } from '@/app/lib/logger';

export interface TrendingSkill {
  id: string;
  title: string;
  name: string;
  job_count: number;
  status?: boolean;
  link?: string;
}

export interface SimilarJob {
  id: string;
  title: string;
  company: {
    name: string;
    logo?: string;
  };
  location: string;
  salary_min?: number;
  salary_max?: number;
  currency?: string;
  created_at: string;
  job_type?: string;
  experience_level?: string;
}

export interface SimilarJobsResponse {
  status: string;
  data: SimilarJob[];
  meta: {
    similarity_factors: string[];
    total_found: number;
  };
}

export interface TrendingSkillsResponse {
  status: string;
  data: TrendingSkill[];
}

class RecommendationService {
  private cache = new Map<string, { data: any; expiry: number }>();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  /**
   * Get from cache if available and not expired
   */
  private getFromCache<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() < cached.expiry) {
      return cached.data;
    }
    return null;
  }

  /**
   * Store in cache with expiry
   */
  private setCache(key: string, data: any): void {
    this.cache.set(key, {
      data,
      expiry: Date.now() + this.CACHE_DURATION
    });
  }

  /**
   * Get similar jobs for a specific job
   */
  async getSimilarJobs(jobId: string | number, limit = 5): Promise<SimilarJobsResponse> {
    const cacheKey = `similar_jobs_${jobId}_${limit}`;
    const cached = this.getFromCache<SimilarJobsResponse>(cacheKey);
    
    if (cached) {
      return cached;
    }

    try {
      const response = await apiClient.get(`/job-listings/${jobId}/similar?limit=${limit}`);
      
      if (response.data.status === 'success') {
        this.setCache(cacheKey, response.data);
        return response.data;
      }
      
      throw new Error(response.data.message || 'Failed to fetch similar jobs');
    } catch (error: any) {
      logger.error('Error fetching similar jobs:', error);
      
      // Return fallback data structure
      return {
        status: 'error',
        data: [],
        meta: {
          similarity_factors: [],
          total_found: 0
        }
      };
    }
  }

  /**
   * Get trending skills
   */
  async getTrendingSkills(limit = 10): Promise<TrendingSkillsResponse> {
    const cacheKey = `trending_skills_${limit}`;
    const cached = this.getFromCache<TrendingSkillsResponse>(cacheKey);
    
    logger.debug('🚀 RecommendationService.getTrendingSkills called with limit:', limit);
    logger.debug('🗄️ Cache key:', cacheKey);
    logger.debug('📦 Cached data exists:', !!cached);
    
    if (cached) {
      logger.debug('💾 Found cached data, but bypassing cache for debugging:', cached);
      // Temporarily bypass cache for debugging
      // return cached;
    }

    try {
      const apiUrl = `/skills/trending?limit=${limit}&min_count=1`;
      logger.debug('🌐 Making API request to:', apiUrl);
      const response = await apiClient.get(apiUrl);
      logger.debug('📥 Raw API response:', response);
      logger.debug('📊 API response data:', response.data);
      
      if (response.data.status === 'success') {
        this.setCache(cacheKey, response.data);
        return response.data;
      }
      
      throw new Error(response.data.message || 'Failed to fetch trending skills');
    } catch (error: any) {
      logger.error('Error fetching trending skills:', error);
      
      // Return empty data on error instead of dummy data
      return {
        status: 'error',
        data: []
      };
    }
  }

  /**
   * Format salary for display
   */
  formatSalary(min?: number, max?: number, currency = 'USD'): string {
    if (!min && !max) return 'Salary not specified';
    
    const formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    });
    
    if (min && max) {
      return `${formatter.format(min)} - ${formatter.format(max)}`;
    } else if (min) {
      return `From ${formatter.format(min)}`;
    } else if (max) {
      return `Up to ${formatter.format(max)}`;
    }
    
    return 'Salary not specified';
  }

  /**
   * Format relative time
   */
  formatRelativeTime(dateString: string): string {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffInMs = now.getTime() - date.getTime();
      const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
      
      if (diffInDays === 0) {
        return 'Today';
      } else if (diffInDays === 1) {
        return 'Yesterday';
      } else if (diffInDays < 7) {
        return `${diffInDays} days ago`;
      } else if (diffInDays < 30) {
        const weeks = Math.floor(diffInDays / 7);
        return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
      } else {
        const months = Math.floor(diffInDays / 30);
        return `${months} month${months > 1 ? 's' : ''} ago`;
      }
    } catch (error) {
      return 'Recently posted';
    }
  }

  /**
   * Transform similar job data for component use
   */
  transformSimilarJob(job: SimilarJob): {
    id: string;
    title: string;
    company: string;
    location: string;
    logoUrl: string;
    jobUrl: string;
    salary: string;
    postedDate: string;
  } {
    return {
      id: job.id.toString(),
      title: job.title,
      company: job.company.name,
      location: job.location,
      logoUrl: job.company.logo || "https://via.placeholder.com/150",
      jobUrl: `/jobs/${job.id}/${job.title.toLowerCase().replace(/\s+/g, '-')}`,
      salary: this.formatSalary(job.salary_min, job.salary_max, job.currency),
      postedDate: this.formatRelativeTime(job.posted_date || job.created_at)
    };
  }

  /**
   * Clear cache (useful for testing or forced refresh)
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache size (for debugging)
   */
  getCacheSize(): number {
    return this.cache.size;
  }
}

// Export singleton instance
export const recommendationService = new RecommendationService();
export default recommendationService;