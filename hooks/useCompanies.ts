import { useState, useEffect, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { companyService } from '../app/services/companies/companyService';
import { generateJobUrl } from '../app/utils/share';
import { useAuth } from '@/app/contexts/AuthContext';
import { requestCache } from './utils/requestCache';

export interface UseCompanyActionsReturn {
  // Follow functionality (similar to like)
  followCompany: (companySlug: string) => Promise<any>;
  unfollowCompany: (companySlug: string) => Promise<any>;
  toggleFollowCompany: (companySlug: string) => Promise<any>;
  isCompanyFollowed: (companySlug: string) => boolean;
  
  // Save functionality
  saveCompany: (companySlug: string) => Promise<any>;
  unsaveCompany: (companySlug: string) => Promise<any>;
  toggleSaveCompany: (companySlug: string) => Promise<any>;
  isCompanySaved: (companySlug: string) => boolean;
  
  // Share functionality
  shareCompany: (companySlug: string, companyName: string) => Promise<boolean>;
  
  // State management
  updateCompanyState: (slug: string, isFollowing?: boolean, isSaved?: boolean) => void;
  
  // State
  loading: boolean;
  error: string | null;
}

/**
 * Hook for all company actions (follow, save, share)
 */
export const useCompanyActions = (): UseCompanyActionsReturn => {
  const { isAuthenticated } = useAuth();
  const [followedCompanies, setFollowedCompanies] = useState<Set<string>>(new Set());
  const [savedCompanies, setSavedCompanies] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  // Initialize followed and saved companies on mount
  useEffect(() => {
    const initializeCompanies = async () => {
      // ✅ FIX: Only call APIs if user is authenticated
      if (!isAuthenticated) {
        logger.debug('🔒 User not authenticated, skipping company initialization');
        setInitialized(true);
        return;
      }

      try {
        setLoading(true);
        logger.debug('🔄 Initializing companies for authenticated user...');
        
        // Check cache first
        const cacheKey = `companies_${isAuthenticated}`;
        const cached = requestCache.get<{followedSlugs: string[], savedSlugs: string[]}>(cacheKey);
        
        if (cached) {
          logger.debug('✨ Using cached company data');
          setFollowedCompanies(new Set(cached.followedSlugs));
          setSavedCompanies(new Set(cached.savedSlugs));
          setInitialized(true);
          setLoading(false);
          return;
        }
        
        const [followedResponse, savedResponse] = await Promise.all([
          companyService.getFollowedCompanies().catch((err) => {
            logger.debug('❌ Failed to fetch followed companies:', err);
            return { data: [] };
          }),
          companyService.getSavedCompanies().catch((err) => {
            logger.debug('❌ Failed to fetch saved companies:', err);
            return { data: [] };
          })
        ]);
        
        logger.debug('📥 Followed companies response:', followedResponse);
        logger.debug('📥 Saved companies response:', savedResponse);
        
        // Handle different response formats
        let followedSlugs: string[] = [];
        let savedSlugs: string[] = [];
        
        if (followedResponse && (followedResponse as any).data) {
          const followedData = (followedResponse as any).data;
          if (Array.isArray(followedData)) {
            followedSlugs = followedData.map((company: any) => company.slug || company.id).filter(Boolean);
          } else if (followedData.data && Array.isArray(followedData.data)) {
            followedSlugs = followedData.data.map((company: any) => company.slug || company.id).filter(Boolean);
          }
        }
        
        if (savedResponse && (savedResponse as any).data) {
          const savedData = (savedResponse as any).data;
          if (Array.isArray(savedData)) {
            savedSlugs = savedData.map((company: any) => company.slug || company.id).filter(Boolean);
          } else if (savedData.data && Array.isArray(savedData.data)) {
            savedSlugs = savedData.data.map((company: any) => company.slug || company.id).filter(Boolean);
          }
        }
        
        logger.debug('📋 Followed slugs:', followedSlugs);
        logger.debug('📋 Saved slugs:', savedSlugs);
        
        // Cache the results
        requestCache.set(cacheKey, { followedSlugs, savedSlugs }, 300000); // 5 minutes
        
        setFollowedCompanies(new Set(followedSlugs));
        setSavedCompanies(new Set(savedSlugs));
        setInitialized(true);
        
        logger.debug('✅ Companies initialized successfully');
      } catch (err) {
        logger.error('❌ Error in initializeCompanies:', err);
        // If user is not authenticated, use centralized handler
        if ((err as any)?.response?.status === 401) {
          logger.debug('🔒 User not authenticated, skipping initialization');
          setInitialized(true);
          // Note: We don't call handle401Error here as this is initialization, not a user action
        } else {
          logger.error('Failed to load company data:', err);
          setError('Failed to load company data');
          setInitialized(true); // Set as initialized anyway to prevent infinite retry
        }
      } finally {
        setLoading(false);
      }
    };

    if (!initialized) {
      initializeCompanies();
    }
  }, [initialized, isAuthenticated]);

  const followCompany = useCallback(async (companySlug: string) => {
    try {
      logger.debug(`💙 followCompany called for: ${companySlug}`);
      const result = await companyService.followCompany(companySlug);
      logger.debug(`💙 followCompany API result:`, result);
      
      // Only update state if API confirms the follow
      if (result.is_following) {
        logger.debug(`✅ Adding ${companySlug} to followed companies`);
        setFollowedCompanies(prev => {
          const newSet = new Set(prev).add(companySlug);
          logger.debug(`📋 New followed set:`, Array.from(newSet));
          return newSet;
        });
        // Invalidate cache on mutation
        requestCache.invalidate('companies_');
      } else {
        logger.debug(`❌ API did not confirm follow: is_following = ${result.is_following}`);
      }
      return result;
    } catch (err: any) {
      logger.error('Failed to follow company:', err);
      if (err?.response?.status === 401) {
        handle401Error('hooks/useCompanies.ts - followCompany');
        setError('Please log in to follow companies');
      } else {
        setError('Failed to follow company');
      }
      throw err;
    }
  }, []);

  const unfollowCompany = useCallback(async (companySlug: string) => {
    try {
      logger.debug(`💔 unfollowCompany called for: ${companySlug}`);
      const result = await companyService.unfollowCompany(companySlug);
      logger.debug(`💔 unfollowCompany API result:`, result);
      
      // Only update state if API confirms the unfollow
      if (!result.is_following) {
        logger.debug(`✅ Removing ${companySlug} from followed companies`);
        setFollowedCompanies(prev => {
          const newSet = new Set(prev);
          newSet.delete(companySlug);
          logger.debug(`📋 New followed set:`, Array.from(newSet));
          return newSet;
        });
        // Invalidate cache on mutation
        requestCache.invalidate('companies_');
      } else {
        logger.debug(`❌ API did not confirm unfollow: is_following = ${result.is_following}`);
      }
      return result;
    } catch (err: any) {
      logger.error('Failed to unfollow company:', err);
      if (err?.response?.status === 401) {
        handle401Error('hooks/useCompanies.ts - unfollowCompany');
        setError('Please log in to unfollow companies');
      } else {
        setError('Failed to unfollow company');
      }
      throw err;
    }
  }, []);

  const toggleFollowCompany = useCallback(async (companySlug: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const isCurrentlyFollowed = followedCompanies.has(companySlug);
      let result;
      
      if (isCurrentlyFollowed) {
        result = await unfollowCompany(companySlug);
      } else {
        result = await followCompany(companySlug);
      }
      
      return result;
    } catch (err) {
      logger.error('Failed to toggle follow company:', err);
      setError('Failed to toggle follow company');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [followedCompanies, followCompany, unfollowCompany]);

  const saveCompany = useCallback(async (companySlug: string) => {
    try {
      const result = await companyService.saveCompany(companySlug);
      
      // Only update state if API confirms the save
      if (result.is_saved) {
        setSavedCompanies(prev => {
          const newSet = new Set(prev).add(companySlug);
          return newSet;
        });
        // Invalidate cache on mutation
        requestCache.invalidate('companies_');
      }
      return result;
    } catch (err: any) {
      logger.error('Failed to save company:', err);
      if (err?.response?.status === 401) {
        handle401Error('hooks/useCompanies.ts - saveCompany');
        setError('Please log in to save companies');
      } else {
        setError('Failed to save company');
      }
      throw err;
    }
  }, []);

  const unsaveCompany = useCallback(async (companySlug: string) => {
    try {
      const result = await companyService.unsaveCompany(companySlug);
      
      // Only update state if API confirms the unsave
      if (!result.is_saved) {
        setSavedCompanies(prev => {
          const newSet = new Set(prev);
          newSet.delete(companySlug);
          return newSet;
        });
        // Invalidate cache on mutation
        requestCache.invalidate('companies_');
      }
      return result;
    } catch (err: any) {
      logger.error('Failed to unsave company:', err);
      if (err?.response?.status === 401) {
        handle401Error('hooks/useCompanies.ts - unsaveCompany');
        setError('Please log in to unsave companies');
      } else {
        setError('Failed to unsave company');
      }
      throw err;
    }
  }, []);

  const toggleSaveCompany = useCallback(async (companySlug: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const isCurrentlySaved = savedCompanies.has(companySlug);
      logger.debug(`🔄 Toggle Save Company: ${companySlug}`);
      logger.debug(`📊 Current state - isSaved: ${isCurrentlySaved}`);
      logger.debug(`📋 All saved companies:`, Array.from(savedCompanies));
      
      let result;
      
      if (isCurrentlySaved) {
        logger.debug(`🗑️ Calling unsaveCompany...`);
        result = await unsaveCompany(companySlug);
      } else {
        logger.debug(`💾 Calling saveCompany...`);
        result = await saveCompany(companySlug);
      }
      
      logger.debug(`✅ API Result:`, result);
      logger.debug(`📋 New saved companies state:`, Array.from(savedCompanies));
      
      return result;
    } catch (err) {
      logger.error('Failed to toggle save company:', err);
      setError('Failed to toggle save company');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [savedCompanies, saveCompany, unsaveCompany]);

  const shareCompany = useCallback(async (companySlug: string, companyName: string): Promise<boolean> => {
    try {
      // Create a URL-friendly slug
      const slug = companyName
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
        .replace(/\s+/g, '-') // Replace spaces with hyphens
        .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
        .trim();
      
      const companyUrl = `${window.location.origin}/companies/${companySlug}`;
      
      // Try native Web Share API first (mobile/modern browsers)
      if (navigator.share) {
        try {
          await navigator.share({
            title: companyName,
            text: `Check out ${companyName} - Find great job opportunities and learn more about this company`,
            url: companyUrl
          });
          return true;
        } catch (error: any) {
          // User cancelled or share failed, fall back to clipboard
          if (error.name !== 'AbortError') {
            logger.debug('Share failed, falling back to clipboard:', error);
          } else {
            // User cancelled sharing
            return false;
          }
        }
      }
      
      // Fallback to clipboard
      await navigator.clipboard.writeText(companyUrl);
      return true;
    } catch (error) {
      logger.error('Failed to share company:', error);
      return false;
    }
  }, []);

  const isCompanyFollowed = useCallback((companySlug: string) => {
    return followedCompanies.has(companySlug);
  }, [followedCompanies]);

  const isCompanySaved = useCallback((companySlug: string) => {
    return savedCompanies.has(companySlug);
  }, [savedCompanies]);

  const updateCompanyState = useCallback((slug: string, isFollowing?: boolean, isSaved?: boolean) => {
    if (isFollowing !== undefined) {
      setFollowedCompanies(prev => {
        const newSet = new Set(prev);
        if (isFollowing) {
          newSet.add(slug);
        } else {
          newSet.delete(slug);
        }
        return newSet;
      });
    }
    
    if (isSaved !== undefined) {
      setSavedCompanies(prev => {
        const newSet = new Set(prev);
        if (isSaved) {
          newSet.add(slug);
        } else {
          newSet.delete(slug);
        }
        return newSet;
      });
    }
  }, []);

  return {
    // Follow functionality
    followCompany,
    unfollowCompany,
    toggleFollowCompany,
    isCompanyFollowed,
    
    // Save functionality
    saveCompany,
    unsaveCompany,
    toggleSaveCompany,
    isCompanySaved,
    
    // Share functionality
    shareCompany,
    
    // State management
    updateCompanyState,
    
    // State
    loading,
    error
  };
};
