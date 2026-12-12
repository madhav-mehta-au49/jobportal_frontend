import { logger } from '@/app/lib/logger';
/**
 * Request Deduplication Utility
 * 
 * Prevents duplicate API requests from being sent simultaneously.
 * If multiple components request the same endpoint within the TTL window,
 * they will all receive the same Promise result.
 * 
 * Features:
 * - Automatic request coalescing for identical requests
 * - Configurable TTL per request
 * - Automatic cleanup after completion
 * - Cache key generation from URL and params
 * - Memory-efficient Map-based storage
 * 
 * Usage:
 * ```typescript
 * import { dedupedRequest } from '@/app/lib/requestDeduplication';
 * 
 * // Multiple components call this simultaneously
 * const data = await dedupedRequest(
 *   'GET:/api/jobs?page=1',
 *   () => fetch('/api/jobs?page=1')
 * );
 * // Only 1 actual network request is made
 * ```
 */

interface RequestEntry {
  promise: Promise<any>;
  timestamp: number;
  ttl: number;
}

class RequestDeduplicationService {
  private requests = new Map<string, RequestEntry>();
  private readonly DEFAULT_TTL = 5000; // 5 seconds

  /**
   * Execute a request with deduplication
   * @param key - Unique identifier for the request (e.g., 'GET:/api/jobs?page=1')
   * @param fetcher - Function that performs the actual request
   * @param ttl - Time to live for deduplication in milliseconds (default: 5000ms)
   * @returns Promise with the request result
   */
  async execute<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl: number = this.DEFAULT_TTL
  ): Promise<T> {
    const now = Date.now();
    const entry = this.requests.get(key);

    // Return existing promise if still within TTL window
    if (entry && (now - entry.timestamp) < entry.ttl) {
      if (process.env.NODE_ENV === 'development') {
        logger.debug(`🔄 Deduped request: ${key}`);
      }
      return entry.promise;
    }

    // Create new request
    if (process.env.NODE_ENV === 'development') {
      logger.debug(`🆕 New request: ${key}`);
    }

    const promise = fetcher()
      .finally(() => {
        // Clean up after TTL expires
        setTimeout(() => {
          const current = this.requests.get(key);
          if (current?.timestamp === now) {
            this.requests.delete(key);
            if (process.env.NODE_ENV === 'development') {
              logger.debug(`🧹 Cleaned up request: ${key}`);
            }
          }
        }, ttl);
      });

    this.requests.set(key, {
      promise,
      timestamp: now,
      ttl
    });

    return promise;
  }

  /**
   * Generate cache key from URL and optional params
   * @param method - HTTP method (GET, POST, etc.)
   * @param url - Request URL
   * @param params - Optional query parameters or request body
   * @returns Unique cache key
   */
  generateKey(method: string, url: string, params?: any): string {
    const baseKey = `${method.toUpperCase()}:${url}`;
    
    if (!params || Object.keys(params).length === 0) {
      return baseKey;
    }

    // Sort params for consistent key generation
    const sortedParams = JSON.stringify(params, Object.keys(params).sort());
    return `${baseKey}?${sortedParams}`;
  }

  /**
   * Clear all pending requests (useful for testing or logout)
   */
  clear(): void {
    this.requests.clear();
    if (process.env.NODE_ENV === 'development') {
      logger.debug('🧹 Cleared all deduped requests');
    }
  }

  /**
   * Get statistics about current requests (for debugging)
   */
  getStats() {
    return {
      activeRequests: this.requests.size,
      keys: Array.from(this.requests.keys()),
      details: Array.from(this.requests.entries()).map(([key, entry]) => ({
        key,
        age: Date.now() - entry.timestamp,
        ttl: entry.ttl,
        remaining: entry.ttl - (Date.now() - entry.timestamp)
      }))
    };
  }
}

// Singleton instance
const requestDeduplicationService = new RequestDeduplicationService();

/**
 * Execute a request with automatic deduplication
 * @param key - Unique request identifier
 * @param fetcher - Function that performs the request
 * @param ttl - Deduplication window in milliseconds
 */
export function dedupedRequest<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl?: number
): Promise<T> {
  return requestDeduplicationService.execute(key, fetcher, ttl);
}

/**
 * Generate a cache key for a request
 */
export function generateRequestKey(method: string, url: string, params?: any): string {
  return requestDeduplicationService.generateKey(method, url, params);
}

/**
 * Clear all deduped requests
 */
export function clearDedupedRequests(): void {
  requestDeduplicationService.clear();
}

/**
 * Get deduplication statistics
 */
export function getDedupStats() {
  return requestDeduplicationService.getStats();
}

// Export the service for advanced use cases
export { requestDeduplicationService };
