/**
 * Global Application Manager to prevent simultaneous job applications
 * and ensure only one toast per application action across all components
 */

import { globalToastHandler, toastDeduplicator } from './toastDeduplicator';
import { logger } from '@/app/lib/logger';

interface ApplicationAttempt {
  jobId: string;
  timestamp: number;
  source: string; // 'job-card', 'job-profile', 'modal'
  status: 'pending' | 'success' | 'failed';
}

class GlobalApplicationManager {
  private static instance: GlobalApplicationManager;
  private activeApplications = new Map<string, ApplicationAttempt>();
  private recentApplications = new Map<string, ApplicationAttempt>();
  private readonly RECENT_THRESHOLD = 5000; // 5 seconds

  private constructor() {
    // Clean up old entries periodically
    setInterval(() => {
      this.cleanupOldEntries();
    }, 10000); // Clean every 10 seconds
  }

  static getInstance(): GlobalApplicationManager {
    if (!GlobalApplicationManager.instance) {
      GlobalApplicationManager.instance = new GlobalApplicationManager();
    }
    return GlobalApplicationManager.instance;
  }

  /**
   * Try to start a job application
   * Returns false if an application is already in progress or recently completed
   */
  startApplication(jobId: number | string, source: string): boolean {
    const key = String(jobId);
    const now = Date.now();

    // Check if application is currently active
    const activeApp = this.activeApplications.get(key);
    if (activeApp) {
      logger.debug('🚫 GlobalApplicationManager: Application already in progress for job:', jobId, 'from:', activeApp.source);
      return false;
    }

    // Check if application was recently completed
    const recentApp = this.recentApplications.get(key);
    if (recentApp && (now - recentApp.timestamp) < this.RECENT_THRESHOLD) {
      logger.debug('🚫 GlobalApplicationManager: Application recently completed for job:', jobId, 'status:', recentApp.status);
      return false;
    }

    // Start new application
    logger.debug('✅ GlobalApplicationManager: Starting application for job:', jobId, 'from:', source);
    this.activeApplications.set(key, {
      jobId: key,
      timestamp: now,
      source,
      status: 'pending'
    });

    return true;
  }

  /**
   * Mark application as completed (success or failure)
   */
  completeApplication(jobId: number | string, status: 'success' | 'failed', addToast?: any, message?: string): void {
    const key = String(jobId);
    const activeApp = this.activeApplications.get(key);

    if (!activeApp) {
      logger.debug('⚠️ GlobalApplicationManager: No active application found for job:', jobId);
      return;
    }

    logger.debug('✅ GlobalApplicationManager: Completing application for job:', jobId, 'status:', status, 'source:', activeApp.source);

    // Move from active to recent
    const completedApp: ApplicationAttempt = {
      ...activeApp,
      status,
      timestamp: Date.now()
    };

    this.activeApplications.delete(key);
    this.recentApplications.set(key, completedApp);

    // Show appropriate toast based on status if addToast is provided
    if (addToast) {
      if (status === 'success') {
        globalToastHandler.showJobApplicationSuccess(
          jobId,
          '✅ Application submitted successfully!',
          addToast
        );
      } else if (status === 'failed') {
        globalToastHandler.showApplicationError(
          jobId,
          addToast,
          message || 'Application failed. Please try again.',
          'global-manager'
        );
      }
    }
  }

  /**
   * Check if application is currently in progress
   */
  isApplicationInProgress(jobId: number | string): boolean {
    return this.activeApplications.has(String(jobId));
  }

  /**
   * Check if application was recently completed
   */
  wasRecentlyCompleted(jobId: number | string): ApplicationAttempt | null {
    const key = String(jobId);
    const recent = this.recentApplications.get(key);
    
    if (recent && (Date.now() - recent.timestamp) < this.RECENT_THRESHOLD) {
      return recent;
    }
    
    return null;
  }

  /**
   * Clean up old entries
   */
  private cleanupOldEntries(): void {
    const now = Date.now();
    const expiredThreshold = this.RECENT_THRESHOLD * 2; // Keep for double the recent threshold

    for (const [key, app] of this.recentApplications) {
      if (now - app.timestamp > expiredThreshold) {
        this.recentApplications.delete(key);
        logger.debug('🧹 GlobalApplicationManager: Cleaned up old entry for job:', key);
      }
    }

    // Also clean up any stuck active applications (older than 30 seconds)
    for (const [key, app] of this.activeApplications) {
      if (now - app.timestamp > 30000) {
        this.activeApplications.delete(key);
        logger.debug('🧹 GlobalApplicationManager: Cleaned up stuck active application for job:', key);
      }
    }
  }
}

export const globalApplicationManager = GlobalApplicationManager.getInstance();

/**
 * Utility function to safely handle job applications with global coordination
 */
export const safeJobApplication = {
  /**
   * Attempt to start a job application with global coordination
   */
  attempt: (jobId: number | string, source: string, addToast?: any): boolean => {
    // First check if we should prevent due to recent activity
    const recent = globalApplicationManager.wasRecentlyCompleted(jobId);
    if (recent) {
      if (recent.status === 'success' && addToast) {
        globalToastHandler.showAlreadyApplied(jobId, addToast, `${source}-recent`);
      }
      return false;
    }

    // Try to start the application
    return globalApplicationManager.startApplication(jobId, source);
  },

  /**
   * Mark application as successful
   */
  success: (jobId: number | string, addToast?: any): void => {
    globalApplicationManager.completeApplication(jobId, 'success', addToast);
  },

  /**
   * Mark application as failed
   */
  failed: (jobId: number | string, addToast?: any, message?: string): void => {
    globalApplicationManager.completeApplication(jobId, 'failed', addToast, message);
  },

  /**
   * Check if application is in progress
   */
  isInProgress: (jobId: number | string): boolean => {
    return globalApplicationManager.isApplicationInProgress(jobId);
  }
};
