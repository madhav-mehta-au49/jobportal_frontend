import { logger } from '@/app/lib/logger';
/**
 * Toast deduplication utility to prevent duplicate toast messages
 */

class ToastDeduplicator {
  private activeToasts = new Set<string>();
  private timers = new Map<string, NodeJS.Timeout>();
  private lastToastTime = new Map<string, number>();

  /**
   * Check if a toast with the same ID is already active
   */
  isActive(id: string): boolean {
    const active = this.activeToasts.has(id);
    logger.debug('🔍 ToastDeduplicator.isActive:', { 
      id, 
      active, 
      activeToasts: Array.from(this.activeToasts),
      timestamp: new Date().toISOString(),
      stackTrace: new Error().stack?.split('\n').slice(1, 4).join('\n')
    });
    return active;
  }

  /**
   * Check if we should prevent a toast based on timing (prevents rapid-fire duplicates)
   */
  shouldPreventByTiming(id: string, cooldownMs: number = 1000): boolean {
    const now = Date.now();
    const lastTime = this.lastToastTime.get(id);
    
    if (lastTime && (now - lastTime) < cooldownMs) {
      logger.debug('🚫 ToastDeduplicator.shouldPreventByTiming: Preventing due to cooldown:', {
        id,
        timeSinceLastToast: now - lastTime,
        cooldownMs,
        timestamp: new Date().toISOString()
      });
      return true;
    }
    
    this.lastToastTime.set(id, now);
    return false;
  }

  /**
   * Mark a toast as active and set up auto-cleanup
   */
  markActive(id: string, duration: number = 5000): void {
    logger.debug('✅ ToastDeduplicator.markActive:', { 
      id, 
      duration,
      timestamp: new Date().toISOString(),
      previouslyActive: this.activeToasts.has(id),
      stackTrace: new Error().stack?.split('\n').slice(1, 4).join('\n')
    });
    
    // Clear any existing timer for this ID
    const existingTimer = this.timers.get(id);
    if (existingTimer) {
      logger.debug('🔄 ToastDeduplicator: Clearing existing timer for:', id);
      clearTimeout(existingTimer);
    }

    // Mark as active
    this.activeToasts.add(id);

    // Set up auto-cleanup after duration
    const timer = setTimeout(() => {
      logger.debug('⏰ ToastDeduplicator: Cleaning up toast ID:', id);
      this.activeToasts.delete(id);
      this.timers.delete(id);
    }, duration);

    this.timers.set(id, timer);
  }

  /**
   * Manually remove a toast from active tracking
   */
  remove(id: string): void {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this.activeToasts.delete(id);
    this.lastToastTime.delete(id);
  }

  /**
   * Clear all active toasts
   */
  clear(): void {
    // Clear all timers
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers.clear();
    this.activeToasts.clear();
    this.lastToastTime.clear();
  }

  /**
   * Enhanced check that considers both active state and timing
   */
  shouldPrevent(id: string, cooldownMs: number = 1000): boolean {
    return this.isActive(id) || this.shouldPreventByTiming(id, cooldownMs);
  }
}

// Global instance
export const toastDeduplicator = new ToastDeduplicator();

/**
 * Helper function to create unique toast IDs with component context
 */
export const createToastId = (type: string, jobId: number | string, context?: string): string => {
  const parts = [type, String(jobId)];
  if (context) {
    parts.push(context);
  }
  return parts.join('-');
};

/**
 * Predefined toast ID creators for common scenarios
 */
export const toastIds = {
  jobApplicationSuccess: (jobId: number | string) => createToastId('job-application-success', jobId),
  alreadyApplied: (jobId: number | string, context = 'default') => createToastId('already-applied', jobId, context),
  applicationError: (jobId: number | string, context = 'general') => createToastId('application-error', jobId, context),
  profileValidationError: (jobId: number | string, errorType: string) => createToastId('profile-validation-error', jobId, errorType),
  resumeRequired: (jobId: number | string) => createToastId('resume-required', jobId),
  profileRequired: (jobId: number | string) => createToastId('profile-required', jobId),
  authenticationRequired: (jobId: number | string) => createToastId('auth-required', jobId),
  imageLoadError: (imageUrl: string) => createToastId('image-error', imageUrl.replace(/[^a-zA-Z0-9]/g, '-')),
  submissionError: (jobId: number | string) => createToastId('submission-error', jobId),
};

/**
 * Global toast handler that ensures deduplication across all components
 */
export const globalToastHandler = {
  /**
   * Show a job application success toast with deduplication
   */
  showJobApplicationSuccess: (jobId: number | string, message: string, addToast: any, companyName?: string) => {
    const toastId = toastIds.jobApplicationSuccess(jobId);
    
    if (!toastDeduplicator.shouldPrevent(toastId, 2000)) {
      toastDeduplicator.markActive(toastId, 6000);
      addToast({
        type: 'success',
        title: 'Application Submitted',
        message: message || `✅ Application submitted successfully${companyName ? ` to ${companyName}` : ''}!`,
        duration: 6000
      });
      return true;
    }
    return false;
  },

  /**
   * Show an already applied toast with deduplication
   */
  showAlreadyApplied: (jobId: number | string, addToast: any, context: string = 'default', status?: string) => {
    const toastId = toastIds.alreadyApplied(jobId, context);
    
    if (!toastDeduplicator.shouldPrevent(toastId, 2000)) {
      toastDeduplicator.markActive(toastId, 4000);
      
      const statusText = status ? ` (Status: ${status})` : '';
      addToast({
        type: 'info',
        title: 'Already Applied',
        message: `You have already applied for this job position${statusText}.`,
        duration: 4000
      });
      return true;
    }
    return false;
  },

  /**
   * Show an application error toast with deduplication
   */
  showApplicationError: (jobId: number | string, addToast: any, message: string, context: string = 'general') => {
    const toastId = toastIds.applicationError(jobId, context);
    
    if (!toastDeduplicator.shouldPrevent(toastId, 2000)) {
      toastDeduplicator.markActive(toastId, 5000);
      addToast({
        type: 'error',
        title: 'Application Failed',
        message: message || 'Something went wrong with the application process. Please try again in a few moments.',
        duration: 5000
      });
      return true;
    }
    return false;
  }
};
