import { logger } from '@/app/lib/logger';
/**
 * Global application lock to prevent multiple simultaneous applications for the same job
 */

class ApplicationLock {
  private locks = new Map<string, boolean>();

  /**
   * Try to acquire a lock for a job application
   */
  acquire(jobId: number | string): boolean {
    const key = String(jobId);
    if (this.locks.has(key)) {
      logger.debug('🔒 ApplicationLock: Lock already exists for job:', jobId);
      return false;
    }
    
    logger.debug('🔓 ApplicationLock: Acquiring lock for job:', jobId);
    this.locks.set(key, true);
    return true;
  }

  /**
   * Release a lock for a job application
   */
  release(jobId: number | string): void {
    const key = String(jobId);
    logger.debug('🔓 ApplicationLock: Releasing lock for job:', jobId);
    this.locks.delete(key);
  }

  /**
   * Check if a lock exists for a job
   */
  isLocked(jobId: number | string): boolean {
    const key = String(jobId);
    return this.locks.has(key);
  }

  /**
   * Clear all locks
   */
  clear(): void {
    logger.debug('🧹 ApplicationLock: Clearing all locks');
    this.locks.clear();
  }
}

// Global instance
export const applicationLock = new ApplicationLock();
