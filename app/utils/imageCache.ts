/**
 * Image loading cache to prevent repeated attempts to load failed images
 */

class ImageCache {
  private failedUrls = new Set<string>();
  private successUrls = new Set<string>();
  private timeouts = new Map<string, NodeJS.Timeout>();

  /**
   * Check if an image URL has previously failed to load
   */
  hasFailedBefore(url: string): boolean {
    return this.failedUrls.has(url);
  }

  /**
   * Check if an image URL has previously loaded successfully
   */
  hasSucceededBefore(url: string): boolean {
    return this.successUrls.has(url);
  }

  /**
   * Mark an image URL as failed
   */
  markFailed(url: string, retryAfter: number = 30000): void {
    this.failedUrls.add(url);
    this.successUrls.delete(url);

    // Clear any existing timeout
    const existingTimeout = this.timeouts.get(url);
    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }

    // Set up retry after specified time
    const timeout = setTimeout(() => {
      this.failedUrls.delete(url);
      this.timeouts.delete(url);
    }, retryAfter);

    this.timeouts.set(url, timeout);
  }

  /**
   * Mark an image URL as successfully loaded
   */
  markSuccess(url: string): void {
    this.successUrls.add(url);
    this.failedUrls.delete(url);

    // Clear any retry timeout
    const timeout = this.timeouts.get(url);
    if (timeout) {
      clearTimeout(timeout);
      this.timeouts.delete(url);
    }
  }

  /**
   * Clear all cached entries
   */
  clear(): void {
    this.failedUrls.clear();
    this.successUrls.clear();
    this.timeouts.forEach(timeout => clearTimeout(timeout));
    this.timeouts.clear();
  }

  /**
   * Get cache statistics
   */
  getStats() {
    return {
      failedCount: this.failedUrls.size,
      successCount: this.successUrls.size,
      pendingRetries: this.timeouts.size
    };
  }
}

// Global instance
export const imageCache = new ImageCache();

/**
 * Smart image URL handler that respects cache
 */
export function getImageUrlWithCache(url: string | null | undefined, fallback: string = '/fallback-logo.svg'): string {
  if (!url) return fallback;
  
  // If this URL has failed before, return fallback immediately
  if (imageCache.hasFailedBefore(url)) {
    return fallback;
  }
  
  return url;
}
