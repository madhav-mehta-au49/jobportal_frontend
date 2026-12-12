import { logger } from '@/app/lib/logger';
/**
 * Job Cache Service
 * Caches job categories and jobs data with hourly refresh
 * Reduces server load and improves performance
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

const CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds

class JobCacheService {
  private cache: Map<string, CacheEntry<any>> = new Map();

  /**
   * Get data from cache if valid, otherwise return null
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }

    // Check if cache is expired
    if (Date.now() > entry.expiresAt) {
      logger.debug(`🗑️ Cache expired for key: ${key}`);
      this.cache.delete(key);
      return null;
    }

    logger.debug(`✅ Cache hit for key: ${key}`);
    return entry.data as T;
  }

  /**
   * Set data in cache with expiration
   */
  set<T>(key: string, data: T, customDuration?: number): void {
    const duration = customDuration || CACHE_DURATION;
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      expiresAt: Date.now() + duration
    };

    this.cache.set(key, entry);
    logger.debug(`💾 Cached data for key: ${key} (expires in ${duration / 1000}s)`);
  }

  /**
   * Clear specific cache key
   */
  clear(key: string): void {
    this.cache.delete(key);
    logger.debug(`🗑️ Cleared cache for key: ${key}`);
  }

  /**
   * Clear all cache
   */
  clearAll(): void {
    this.cache.clear();
    logger.debug('🗑️ Cleared all cache');
  }

  /**
   * Get cache statistics
   */
  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}

// Singleton instance
export const jobCacheService = new JobCacheService();

// Cache key generators
export const CacheKeys = {
  categories: (limit?: number) => `categories_${limit || 'all'}`,
  categoryJobs: (categoryId: number, limit?: number) => `category_jobs_${categoryId}_${limit || 'all'}`,
  featuredJobs: (categoryId?: number, limit?: number) => 
    `featured_jobs_${categoryId || 'all'}_${limit || 'all'}`,
};
