import { useState, useEffect, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { 
  JobService, 
  JobListing, 
  JobSearchFilters, 
  JobSearchResult
} from '@/app/services/jobs';
import { 
  JobSaveResponse,
  JobLikeResponse
} from '@/app/user/types/jobs';
import { useAuth } from '@/app/contexts/AuthContext';
import { requestCache } from './utils/requestCache';

export interface UseJobSearchReturn {
  jobs: JobListing[];
  loading: boolean;
  error: string | null;
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  } | null;
  searchJobs: (filters: JobSearchFilters) => Promise<void>;
  loadMore: () => Promise<void>;
  clearResults: () => void;
  hasMore: boolean;
}

export const useJobSearch = (initialFilters?: JobSearchFilters): UseJobSearchReturn => {
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<UseJobSearchReturn['meta']>(null);
  const [currentFilters, setCurrentFilters] = useState<JobSearchFilters>(initialFilters || {});
  const searchJobs = useCallback(async (filters: JobSearchFilters) => {
    setLoading(true);
    setError(null);
    
    try {
      // Create cache key from filters (stable serialization)
      const cacheKey = `jobs_search_${JSON.stringify(filters, Object.keys(filters).sort())}`;
      const cached = requestCache.get<JobSearchResult>(cacheKey);
      
      if (cached) {
        logger.debug('✨ Using cached job search results');
        setJobs(cached.data);
        setMeta(cached.meta);
        setCurrentFilters(filters);
        setLoading(false);
        return;
      }
      
      const result: JobSearchResult = await JobService.searchJobs(filters);
      
      // Cache the search results (2 minutes for search results)
      requestCache.set(cacheKey, result, 120000);
      
      setJobs(result.data);
      setMeta(result.meta);
      setCurrentFilters(filters);
    } catch (err) {
      if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') {
        logger.error('Job search error:', err);
      }
      setError(err instanceof Error ? err.message : 'Failed to search jobs');
      setJobs([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (!meta || meta.current_page >= meta.last_page || loading) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const nextPage = meta.current_page + 1;
      const result: JobSearchResult = await JobService.searchJobs({
        ...currentFilters,
        page: nextPage
      });

      setJobs(prevJobs => [...prevJobs, ...result.data]);
      setMeta(result.meta);
      setCurrentFilters((prev: JobSearchFilters) => ({ ...prev, page: nextPage }));
    } catch (err) {
      if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') {
        logger.error('Load more jobs error:', err);
      }
      setError(err instanceof Error ? err.message : 'Failed to load more jobs');
    } finally {
      setLoading(false);
    }
  }, [meta, currentFilters, loading]);

  const clearResults = useCallback(() => {
    setJobs([]);
    setMeta(null);
    setError(null);
    setCurrentFilters({});
  }, []);

  const hasMore = meta ? meta.current_page < meta.last_page : false;

  // Initial search if filters are provided
  useEffect(() => {
    if (initialFilters && Object.keys(initialFilters).length > 0) {
      searchJobs(initialFilters);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    jobs,
    loading,
    error,
    meta,
    searchJobs,
    loadMore,
    clearResults,
    hasMore
  };
};

export interface UseJobReturn {
  job: JobListing | null;
  loading: boolean;
  error: string | null;
  fetchJob: (id: number) => Promise<void>;
  clearJob: () => void;
}

export const useJob = (jobId?: number): UseJobReturn => {
  const [job, setJob] = useState<JobListing | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchJob = useCallback(async (id: number) => {
    setLoading(true);
    setError(null);

    try {
      const jobData = await JobService.getJob(id);
      setJob(jobData);
      
      // Note: View tracking is handled by backend's show() method
      // which automatically increments views_count when job is fetched
    } catch (err) {
      if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') {
        logger.error('Fetch job error:', err);
      }
      setError(err instanceof Error ? err.message : 'Failed to fetch job');
      setJob(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const clearJob = useCallback(() => {
    setJob(null);
    setError(null);
  }, []);

  // Fetch job if ID is provided
  useEffect(() => {
    if (jobId) {
      fetchJob(jobId);
    }
  }, [jobId, fetchJob]);

  return {
    job,
    loading,
    error,
    fetchJob,
    clearJob
  };
};

export interface UseJobRecommendationsReturn {
  recommendations: JobListing[];
  loading: boolean;
  error: string | null;
  fetchRecommendations: (limit?: number) => Promise<void>;
  refresh: () => Promise<void>;
}

export const useJobRecommendations = (initialLimit: number = 10): UseJobRecommendationsReturn => {
  const [recommendations, setRecommendations] = useState<JobListing[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(initialLimit);

  const fetchRecommendations = useCallback(async (newLimit?: number) => {
    const targetLimit = newLimit || limit;
    setLoading(true);
    setError(null);

    try {
      const recs = await JobService.getRecommendations(targetLimit);
      setRecommendations(recs.map(rec => rec.job));
      setLimit(targetLimit);
    } catch (err) {
      if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') {
        logger.error('Fetch recommendations error:', err);
      }
      setError(err instanceof Error ? err.message : 'Failed to fetch recommendations');
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  const refresh = useCallback(() => {
    return fetchRecommendations(limit);
  }, [fetchRecommendations, limit]);

  // Initial fetch
  useEffect(() => {
    fetchRecommendations();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    recommendations,
    loading,
    error,
    fetchRecommendations,
    refresh
  };
};

export interface UseSavedJobsReturn {
  savedJobs: JobListing[];
  loading: boolean;
  error: string | null;
  saveJob: (jobId: number) => Promise<void>;
  unsaveJob: (jobId: number) => Promise<void>;
  toggleSaveJob: (jobId: number) => Promise<void>;
  isJobSaved: (jobId: number) => boolean;
  fetchSavedJobs: () => Promise<void>;
}

export const useSavedJobs = (): UseSavedJobsReturn => {
  const [savedJobs, setSavedJobs] = useState<JobListing[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isAuthenticated } = useAuth();

  const fetchSavedJobs = useCallback(async () => {
    // Only proceed if user is authenticated
    if (!isAuthenticated) {
      logger.debug('User not authenticated, skipping saved jobs fetch');
      setSavedJobs([]);
      return;
    }
    
    setLoading(true);
    setError(null);

    try {
      const saved = await JobService.getSavedJobs();
      setSavedJobs(saved);
    } catch (err) {
      if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') {
        logger.error('Fetch saved jobs error:', err);
      }
      setError(err instanceof Error ? err.message : 'Failed to fetch saved jobs');
      setSavedJobs([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const saveJob = useCallback(async (jobId: number) => {
    try {
      const response = await JobService.saveJob(jobId);
      // Update local state based on response
      if (response && response.saved) {
        // Add to saved jobs if not already there
        const exists = savedJobs.some(job => job.id === jobId);
        if (!exists) {
          await fetchSavedJobs(); // Refresh the list to get full job data
        }
        // Invalidate job search cache since saved state changed
        requestCache.invalidate('jobs_search_');
      }
    } catch (err) {
      if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') {
        logger.error('Save job error:', err);
      }
      setError(err instanceof Error ? err.message : 'Failed to save job');
      throw err;
    }
  }, [savedJobs, fetchSavedJobs]);

  const unsaveJob = useCallback(async (jobId: number) => {
    try {
      const response = await JobService.unsaveJob(jobId);
      // Update local state based on response
      if (response && !response.saved) {
        setSavedJobs(prev => prev.filter(job => job.id !== jobId));
        // Invalidate job search cache since saved state changed
        requestCache.invalidate('jobs_search_');
      }
    } catch (err) {
      if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') {
        logger.error('Unsave job error:', err);
      }
      setError(err instanceof Error ? err.message : 'Failed to unsave job');
      throw err;
    }
  }, []);

  const toggleSaveJob = useCallback(async (jobId: number) => {
    try {
      const response = await JobService.toggleSaveJob(jobId);
      // Handle nested response data structure
      const data = response?.data || response;
      
      // Update local state based on response
      if (data && data.saved !== undefined) {
        if (data.saved) {
          // Job was saved - refresh list to get full job data
          await fetchSavedJobs();
        } else {
          // Job was unsaved - remove from local state
          setSavedJobs(prev => prev.filter(job => job.id !== jobId));
        }
        // Invalidate job search cache since saved state changed
        requestCache.invalidate('jobs_search_');
      }
    } catch (err) {
      if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') {
        logger.error('Toggle save job error:', err);
      }
      setError(err instanceof Error ? err.message : 'Failed to toggle save job');
      throw err;
    }
  }, [fetchSavedJobs]);

  const isJobSaved = useCallback((jobId: number) => {
    return savedJobs.some(job => job.id === jobId);
  }, [savedJobs]);

  // Initial fetch
  useEffect(() => {
    fetchSavedJobs();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    savedJobs,
    loading,
    error,
    saveJob,
    unsaveJob,
    toggleSaveJob,
    isJobSaved,
    fetchSavedJobs
  };
};

export interface UseJobLikesReturn {
  likedJobs: Set<number>;
  loading: boolean;
  error: string | null;
  likeJob: (jobId: number) => Promise<void>;
  unlikeJob: (jobId: number) => Promise<void>;
  toggleLikeJob: (jobId: number) => Promise<void>;
  isJobLiked: (jobId: number) => boolean;
  getLikesCount: (jobId: number) => number | undefined;
  initializeLikeCounts: (jobs: JobListing[]) => void;
}

export const useJobLikes = (): UseJobLikesReturn => {
  const [likedJobs, setLikedJobs] = useState<Set<number>>(new Set());
  const [likesCount, setLikesCount] = useState<Map<number, number>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  const { isAuthenticated } = useAuth();

  // Initialize liked jobs on mount - only if user is authenticated
  useEffect(() => {
    const initializeLikedJobs = async () => {
      // Only proceed if user is authenticated
      if (!isAuthenticated) {
        logger.debug('User not authenticated, skipping liked jobs initialization');
        setInitialized(true);
        return;
      }
      
      try {
        const likedJobIds = await JobService.getUserLikedJobs();
        setLikedJobs(new Set(likedJobIds));
        setInitialized(true);
      } catch (err) {
        // If user is not authenticated, just set as initialized
        if ((err as any)?.response?.status === 401) {
          logger.debug('401 response, user not authenticated');
          setInitialized(true);
          // Note: We don't call handle401Error here as this is initialization, not a user action
        } else {
          logger.error('Failed to load liked jobs:', err);
          setInitialized(true); // Set as initialized even on error to prevent infinite retry
        }
      }
    };

    if (!initialized) {
      initializeLikedJobs();
    }
  }, [initialized, isAuthenticated]);

  // Method to initialize like counts for a list of jobs
  const initializeLikeCounts = useCallback((jobs: JobListing[]) => {
    setLikesCount(prev => {
      const newLikesCount = new Map(prev);
      jobs.forEach(job => {
        if (job.likes_count !== undefined) {
          newLikesCount.set(job.id, job.likes_count);
        }
      });
      return newLikesCount;
    });
  }, []); // Empty dependency array since we're using setState with function

  const likeJob = useCallback(async (jobId: number) => {
    try {
      await JobService.likeJob(jobId);
      // Refresh liked jobs to get updated state
      const likedJobIds = await JobService.getUserLikedJobs();
      setLikedJobs(new Set(likedJobIds));
      // Invalidate job search cache since liked state changed
      requestCache.invalidate('jobs_search_');
    } catch (err) {
      if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') {
        logger.error('Like job error:', err);
      }
      setError(err instanceof Error ? err.message : 'Failed to like job');
      throw err;
    }
  }, []);

  const unlikeJob = useCallback(async (jobId: number) => {
    try {
      const response = await JobService.unlikeJob(jobId);
      if (response && !response.liked) {
        setLikedJobs(prev => {
          const newSet = new Set(prev);
          newSet.delete(jobId);
          return newSet;
        });
        if (response.likes_count !== undefined) {
          setLikesCount(prev => new Map(prev).set(jobId, response.likes_count));
        }
        // Invalidate job search cache since liked state changed
        requestCache.invalidate('jobs_search_');
      }
    } catch (err) {
      if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') {
        logger.error('Unlike job error:', err);
      }
      setError(err instanceof Error ? err.message : 'Failed to unlike job');
      throw err;
    }
  }, []);

  const toggleLikeJob = useCallback(async (jobId: number) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await JobService.toggleLikeJob(jobId);
      
      // Handle nested response data structure
      const data = response?.data || response;
      
      if (data && data.liked !== undefined) {
        if (data.liked) {
          setLikedJobs(prev => new Set(prev).add(jobId));
        } else {
          setLikedJobs(prev => {
            const newSet = new Set(prev);
            newSet.delete(jobId);
            return newSet;
          });
        }
        
        if (data.likes_count !== undefined) {
          setLikesCount(prev => new Map(prev).set(jobId, data.likes_count));
        }
        
        // Invalidate job search cache since liked state changed
        requestCache.invalidate('jobs_search_');
      }
    } catch (err) {
      if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') {
        logger.error('Toggle like job error:', err);
      }
      setError(err instanceof Error ? err.message : 'Failed to toggle like job');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const isJobLiked = useCallback((jobId: number) => {
    return likedJobs.has(jobId);
  }, [likedJobs]);

  const getLikesCount = useCallback((jobId: number) => {
    // Return the actual count from the map, or undefined if not found
    // This allows components to distinguish between "no data" and "0 likes"
    return likesCount.has(jobId) ? likesCount.get(jobId)! : undefined;
  }, [likesCount]);

  return {
    likedJobs,
    loading,
    error,
    likeJob,
    unlikeJob,
    toggleLikeJob,
    isJobLiked,
    getLikesCount,
    initializeLikeCounts
  };
};

export interface UseJobActionsReturn {
  // Save functionality
  saveJob: (jobId: number) => Promise<void>;
  unsaveJob: (jobId: number) => Promise<void>;
  toggleSaveJob: (jobId: number) => Promise<void>;
  isJobSaved: (jobId: number) => boolean;
  
  // Like functionality
  likeJob: (jobId: number) => Promise<void>;
  unlikeJob: (jobId: number) => Promise<void>;
  toggleLikeJob: (jobId: number) => Promise<void>;
  isJobLiked: (jobId: number) => boolean;
  getLikesCount: (jobId: number) => number | undefined;
  
  // Share functionality
  shareJob: (jobId: number, jobTitle: string) => Promise<boolean>;
  
  // Initialization
  initializeJobData: (jobs: JobListing[]) => void;
  
  // State
  loading: boolean;
  error: string | null;
}

/**
 * Combined hook for all job actions (save, like, share)
 * This is the main hook that components should use for job card actions
 */
export const useJobActions = (): UseJobActionsReturn => {
  const savedJobsHook = useSavedJobs();
  const likesHook = useJobLikes();
  const [shareLoading, setShareLoading] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  const shareJob = useCallback(async (jobId: number, jobTitle: string): Promise<boolean> => {
    setShareLoading(true);
    setShareError(null);
    
    try {
      const success = await JobService.shareJob(jobId, jobTitle);
      return success;
    } catch (err) {
      if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') {
        logger.error('Share job error:', err);
      }
      setShareError(err instanceof Error ? err.message : 'Failed to share job');
      throw err;
    } finally {
      setShareLoading(false);
    }
  }, []);

  // Combine loading and error states
  const loading = savedJobsHook.loading || likesHook.loading || shareLoading;
  const error = savedJobsHook.error || likesHook.error || shareError;

  // Method to initialize job data (like counts and saved status)
  const initializeJobData = useCallback((jobs: JobListing[]) => {
    likesHook.initializeLikeCounts(jobs);
    // Initialize saved jobs if needed
    // savedJobsHook.initializeSavedJobs(jobs); // We can add this later if needed
  }, [likesHook.initializeLikeCounts]);

  return {
    // Save functionality
    saveJob: savedJobsHook.saveJob,
    unsaveJob: savedJobsHook.unsaveJob,
    toggleSaveJob: savedJobsHook.toggleSaveJob,
    isJobSaved: savedJobsHook.isJobSaved,
    
    // Like functionality
    likeJob: likesHook.likeJob,
    unlikeJob: likesHook.unlikeJob,
    toggleLikeJob: likesHook.toggleLikeJob,
    isJobLiked: likesHook.isJobLiked,
    getLikesCount: likesHook.getLikesCount,
    
    // Share functionality
    shareJob,
    
    // Initialization
    initializeJobData,
    
    // State
    loading,
    error
  };
};
