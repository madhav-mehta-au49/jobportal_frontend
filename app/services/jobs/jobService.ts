import { createAxiosInstance } from '@/app/lib/authErrorHandler';
import { logger } from '@/app/lib/logger';
import { ApiErrorHandler } from '@/app/lib/errorHandler';
import { 
  JobListing, 
  JobSearchFilters, 
  JobSearchResult, 
  JobRecommendation,
  JobAnalytics,
  SavedJob
} from '../../user/types/jobs';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// Create axios instance using centralized factory (includes error handling interceptors)
const api = createAxiosInstance({
  baseURL: API_BASE,
  contextName: 'app/services/jobs/jobService.ts',
});

// Initialize centralized error handler
const errorHandler = new ApiErrorHandler('JobService');

export class JobService {
  /**
   * Get all job listings with optional filters
   */
  static async getJobs(filters?: JobSearchFilters): Promise<JobSearchResult> {
    const params = new URLSearchParams();
    
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          // Handle special cases for backend compatibility
          if (key === 'location_type') {
            // Backend expects location_type as single string, not array
            if (Array.isArray(value) && value.length > 0) {
              params.append(key, String(value[0])); // Take first value only
            } else if (typeof value === 'string') {
              params.append(key, value);
            }
          } else if (key === 'job_type') {
            // Convert job_type to type for backend
            if (Array.isArray(value)) {
              value.forEach(v => params.append('type[]', String(v)));
            } else {
              params.append('type', value.toString());
            }
          } else if (Array.isArray(value)) {
            // For other arrays like experience_level, skills
            value.forEach(v => params.append(`${key}[]`, String(v)));
          } else {
            params.append(key, value.toString());
          }
        }
      });
    }

    const response = await api.get(`/job-listings?${params.toString()}`);
    
    // Backend already returns has_applied and is_saved fields in JobListingResource
    // No need for N+1 frontend checks - backend handles this efficiently
    return response.data;
  }

  /**
   * Search jobs with advanced filtering
   */
  static async searchJobs(filters: JobSearchFilters): Promise<JobSearchResult> {
    logger.debug('🌐 JobService: Original filters received:', filters);
    logger.debug('🌐 JobService: API endpoint:', '/job-listings/search');
    logger.debug('🌐 JobService: Full URL will be:', `${API_BASE}/job-listings/search`);
    
    // Process filters to ensure arrays are sent correctly for backend compatibility
    const processedFilters = { ...filters };
    
    // Ensure job_type is an array if it exists and also send as 'type' for validation
    if (processedFilters.job_type) {
      if (!Array.isArray(processedFilters.job_type)) {
        processedFilters.job_type = [processedFilters.job_type];
      }
      // Also send as 'type' for JobSearchRequest validation
      processedFilters.type = processedFilters.job_type;
    }
    
    // Ensure experience_level is an array if it exists
    if (processedFilters.experience_level && !Array.isArray(processedFilters.experience_level)) {
      processedFilters.experience_level = [processedFilters.experience_level];
    }
    
    // Ensure location_type is handled correctly - backend expects it as either string or array
    if (processedFilters.location_type && typeof processedFilters.location_type === 'string') {
      // Keep as string since backend handles both
    }
    
    logger.debug('🌐 JobService: Processed filters for backend:', processedFilters);
    
    logger.debug('🌐 JobService: Processed filters for backend:', processedFilters);
    
    try {
      const response = await api.get('/job-listings/search', { params: processedFilters });
      logger.debug('🌐 JobService: Received response:', response.data);
      
      // Backend already returns has_applied and is_saved fields in JobListingResource
      // No need for N+1 frontend checks - backend handles this efficiently
      return response.data;
    } catch (apiError) {
      const handled = errorHandler.handle(apiError, 'searchJobs');
      throw handled;
    }
  }

  /**
   * Get a specific job listing by ID
   */
  static async getJob(id: number): Promise<JobListing> {
    const response = await api.get(`/job-listings/${id}`);
    return response.data.data;
  }

  /**
   * Get user's liked jobs
   */
  static async getUserLikedJobs(): Promise<number[]> {
    try {
      const response = await api.get('/user/liked-jobs');
      return response.data.data?.liked_job_ids || [];
    } catch (error) {
      const handled = errorHandler.handle(error, 'getUserLikedJobs');
      throw handled;
    }
  }

  /**
   * Like a job
   */
  static async likeJob(jobId: number): Promise<any> {
    try {
      const response = await api.post(`/jobs/${jobId}/like`);
      return response.data.data || response.data; // Handle both response formats
    } catch (error) {
      const handled = errorHandler.handle(error, 'likeJob');
      throw handled;
    }
  }

  /**
   * Unlike a job
   */
  static async unlikeJob(jobId: number): Promise<any> {
    try {
      const response = await api.delete(`/jobs/${jobId}/like`);
      return response.data.data || response.data; // Handle both response formats
    } catch (error) {
      const handled = errorHandler.handle(error, 'unlikeJob');
      throw handled;
    }
  }

  /**
   * Toggle like status for a job
   */
  static async toggleLikeJob(jobId: number): Promise<any> {
    try {
      const response = await api.post(`/jobs/${jobId}/toggle-like`);
      return response.data.data || response.data; // Handle both response formats
    } catch (error) {
      const handled = errorHandler.handle(error, 'toggleLikeJob');
      throw handled;
    }
  }

  /**
   * Get user's saved jobs
   */
  static async getSavedJobs(): Promise<SavedJob[]> {
    try {
      const candidateId = localStorage.getItem('candidateId') || localStorage.getItem('userId');
      
      if (!candidateId) {
        throw new Error('Authentication required. Please log in again.');
      }
      
      const response = await api.get(`/candidates/${candidateId}/saved-jobs`);
      return response.data.data || [];
    } catch (error: any) {
      const handled = errorHandler.handle(error, 'getSavedJobs');
      throw handled;
    }
  }

  /**
   * Save a job for later viewing
   */
  static async saveJob(jobId: number): Promise<any> {
    try {
      const response = await api.post(`/jobs/${jobId}/save`);
      this.clearSavedJobsCache();
      return response.data.data || response.data; // Handle both response formats
    } catch (error: any) {
      const handled = errorHandler.handle(error, 'saveJob');
      throw handled;
    }
  }

  /**
   * Remove a job from saved jobs
   */
  static async unsaveJob(jobId: number): Promise<any> {
    try {
      const response = await api.delete(`/jobs/${jobId}/save`);
      this.clearSavedJobsCache();
      return response.data.data || response.data; // Handle both response formats
    } catch (error: any) {
      const handled = errorHandler.handle(error, 'unsaveJob');
      throw handled;
    }
  }

  /**
   * Toggle save status for a job
   */
  static async toggleSaveJob(jobId: number): Promise<any> {
    try {
      const response = await api.post(`/jobs/${jobId}/toggle-save`);
      this.clearSavedJobsCache();
      return response.data.data; // Extract the nested data object
    } catch (error: any) {
      const handled = errorHandler.handle(error, 'toggleSaveJob');
      throw handled;
    }
  }

  /**
   * Get job categories
   */
  static async getCategories(): Promise<any[]> {
    const response = await api.get('/job-categories');
    return response.data.data;
  }

  /**
   * Search jobs by title or description
   */
  static async quickSearch(query: string, location?: string): Promise<JobListing[]> {
    const params: any = { 
      search: query,
      per_page: 10 
    };
    
    if (location && location.trim()) {
      const locationTerm = location.trim().toLowerCase();
      
      // Check if the location is a work type (remote, hybrid, onsite)
      const locationTypes = ['remote', 'hybrid', 'onsite'];
      if (locationTypes.includes(locationTerm)) {
        params.location_type = locationTerm;
      } else {
        // It's a regular location (city, state)
        params.location = location.trim();
      }
    }
    
    const response = await api.get('/job-listings/search', { params });
    return response.data.data;
  }

  /**
   * Track job view
   * @deprecated Backend automatically tracks views in JobListingController::show()
   * This method is no longer needed and will be removed in a future version.
   */
  static async trackJobView(jobId: number): Promise<void> {
    // No-op: Backend handles view tracking automatically
    // View count is incremented when GET /job-listings/{id} is called
    logger.debug('trackJobView called but no action taken - backend handles this automatically');
  }

  /**
   * Get trending jobs
   */
  static async getTrendingJobs(limit: number = 10): Promise<JobListing[]> {
    try {
      const response = await api.get('/job-listings/trending', { params: { limit } });
      return response.data.data || [];
    } catch (error) {
      const handled = errorHandler.handle(error, 'getTrendingJobs');
      return [];
    }
  }

  /**
   * Get featured jobs
   */
  static async getFeaturedJobs(limit: number = 10): Promise<JobListing[]> {
    try {
      const response = await api.get('/job-listings', { 
        params: { featured: true, limit } 
      });
      return response.data.data || [];
    } catch (error) {
      const handled = errorHandler.handle(error, 'getFeaturedJobs');
      return [];
    }
  }

  /**
   * Get urgent jobs
   */
  static async getUrgentJobs(limit: number = 10): Promise<JobListing[]> {
    try {
      const response = await api.get('/job-listings', { 
        params: { urgent: true, limit } 
      });
      return response.data.data || [];
    } catch (error) {
      const handled = errorHandler.handle(error, 'getUrgentJobs');
      return [];
    }
  }

  /**
   * Get job recommendations for the current user
   */
  static async getRecommendations(limit: number = 10): Promise<JobListing[]> {
    try {
      const response = await api.get('/job-listings/recommendations', {
        params: { limit }
      });
      return response.data.data || [];
    } catch (error) {
      const handled = errorHandler.handle(error, 'getRecommendations');
      return [];
    }
  }

  /**
   * Get similar jobs for a specific job listing
   */
  static async getSimilarJobs(id: number, limit: number = 5): Promise<JobListing[]> {
    try {
      const response = await api.get(`/job-listings/${id}/similar`, {
        params: { limit }
      });
      return response.data.data || [];
    } catch (error) {
      const handled = errorHandler.handle(error, 'getSimilarJobs');
      return [];
    }
  }

  /**
   * Get recent jobs
   */
  static async getRecentJobs(limit: number = 10): Promise<JobListing[]> {
    try {
      const response = await api.get('/job-listings', { 
        params: { sort: 'date', limit } 
      });
      return response.data.data || [];
    } catch (error) {
      const handled = errorHandler.handle(error, 'getRecentJobs');
      return [];
    }
  }

  /**
   * Create a new job listing
   */
  static async createJob(jobData: Partial<JobListing>): Promise<JobListing> {
    try {
      const response = await api.post('/job-listings', jobData);
      return response.data.data;
    } catch (error: any) {
      const handled = errorHandler.handle(error, 'createJob');
      throw handled;
    }
  }

  /**
   * Update an existing job listing
   */
  static async updateJob(id: number, jobData: Partial<JobListing>): Promise<JobListing> {
    try {
      const response = await api.put(`/job-listings/${id}`, jobData);
      return response.data.data;
    } catch (error: any) {
      const handled = errorHandler.handle(error, 'updateJob');
      throw handled;
    }
  }

  /**
   * Delete a job listing
   */
  static async deleteJob(id: number): Promise<void> {
    try {
      await api.delete(`/job-listings/${id}`);
    } catch (error: any) {
      const handled = errorHandler.handle(error, 'deleteJob');
      throw handled;
    }
  }

  /**
   * Create a job alert
   */
  static async createJobAlert(email: string, jobId?: number, filters?: any): Promise<void> {
    try {
      const data = { email, job_listing_id: jobId, ...filters };
      await api.post('/job-alerts', data);
    } catch (error: any) {
      const handled = errorHandler.handle(error, 'createJobAlert');
      throw handled;
    }
  }

  /**
   * Share a job
   */
  static async shareJob(jobId: number, jobTitle: string): Promise<boolean> {
    try {
      // For now, we'll just use the Web Share API if available
      if (navigator.share) {
        await navigator.share({
          title: jobTitle,
          text: `Check out this job: ${jobTitle}`,
          url: `${window.location.origin}/jobs/${jobId}`
        });
        return true;
      } else {
        // Fallback: copy to clipboard
        const url = `${window.location.origin}/jobs/${jobId}`;
        await navigator.clipboard.writeText(url);
        return true;
      }
    } catch (error: any) {
      const handled = errorHandler.handle(error, 'shareJob');
      throw handled;
    }
  }

  /**
   * Clear saved jobs cache
   */
  static clearSavedJobsCache(): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('savedJobsChanged', Date.now().toString());
      
      try {
        window.dispatchEvent(new CustomEvent('savedJobsChanged'));
      } catch (error) {
        logger.error('Failed to dispatch savedJobsChanged event:', error);
      }
    }
  }
}

export default JobService;
