/**
 * Request Cache Utility
 * 
 * Provides TTL-based caching for API requests to prevent redundant calls.
 * Used by hooks to cache frequently accessed data like companies, jobs, applications.
 * 
 * Features:
 * - TTL-based expiration (default 5 minutes)
 * - Key-based invalidation (prefix matching)
 * - TypeScript generic support
 * - Memory-efficient Map-based storage
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

class RequestCache {
  private cache = new Map<string, CacheEntry<any>>();

  /**
   * Get cached data if exists and not expired
   * @param key - Unique cache key
   * @returns Cached data or null if not found/expired
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    // Check if expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  /**
   * Set cache entry with TTL
   * @param key - Unique cache key
   * @param data - Data to cache
   * @param ttlMs - Time to live in milliseconds (default 5 minutes)
   */
  set<T>(key: string, data: T, ttlMs: number = 300000): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttlMs
    });
  }

  /**
   * Invalidate all cache entries matching key prefix
   * @param keyPrefix - Prefix to match (e.g., 'companies_', 'jobs_')
   */
  invalidate(keyPrefix: string): void {
    for (const key of this.cache.keys()) {
      if (key.startsWith(keyPrefix)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Invalidate specific cache key
   * @param key - Exact cache key to invalidate
   */
  invalidateKey(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics for debugging
   */
  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
      entries: Array.from(this.cache.entries()).map(([key, entry]) => ({
        key,
        age: Date.now() - entry.timestamp,
        ttl: entry.ttl,
        expired: Date.now() - entry.timestamp > entry.ttl
      }))
    };
  }
}

// Singleton instance
export const requestCache = new RequestCache();
