import { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import recommendationService, { TrendingSkill, TrendingSkillsResponse } from '@/app/services/recommendations';

export const useTrendingSkills = (limit = 10) => {
  const [skills, setSkills] = useState<TrendingSkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSkills = async () => {
    setLoading(true);
    setError(null);
    
    try {
      logger.debug('🔍 Fetching trending skills with limit:', limit);
      const response: TrendingSkillsResponse = await recommendationService.getTrendingSkills(limit);
      logger.debug('📊 Trending skills response:', response);
      
      if (response.status === 'success') {
        logger.debug('✅ Successfully loaded', response.data.length, 'trending skills');
        setSkills(response.data);
      } else {
        logger.debug('⚠️ API returned non-success status, using fallback data');
        // Use fallback data if API fails
        setSkills(response.data); // This will be the fallback data from the service
      }
    } catch (err: any) {
      logger.error('❌ Error fetching trending skills:', err);
      setError(err.message || 'Failed to load trending skills');
      
      // Set empty array on error
      logger.debug('🔄 No trending skills available');
      setSkills([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Clear cache on mount to ensure fresh data after our backend changes
    logger.debug('🗑️ Clearing trending skills cache on component mount');
    recommendationService.clearCache();
    fetchSkills();
  }, [limit]);

  const retry = () => {
    logger.debug('🔄 Clearing cache and retrying trending skills fetch...');
    recommendationService.clearCache();
    fetchSkills();
  };

  return {
    skills,
    loading,
    error,
    retry,
    refetch: fetchSkills
  };
};

export default useTrendingSkills;