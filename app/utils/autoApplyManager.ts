import { logger } from '@/app/lib/logger';
/**
 * Global singleton to ensure only ONE AutoApplyHandler can run at a time across the entire app
 */

class AutoApplyManager {
  private static instance: AutoApplyManager;
  private currentJobId: string | null = null;
  private isProcessing: boolean = false;

  private constructor() {}

  static getInstance(): AutoApplyManager {
    if (!AutoApplyManager.instance) {
      AutoApplyManager.instance = new AutoApplyManager();
    }
    return AutoApplyManager.instance;
  }

  /**
   * Try to start processing a job application
   */
  startProcessing(jobId: number | string): boolean {
    const key = String(jobId);
    
    if (this.isProcessing && this.currentJobId === key) {
      logger.debug('🚫 AutoApplyManager: Already processing job:', jobId);
      return false;
    }
    
    if (this.isProcessing && this.currentJobId !== key) {
      logger.debug('🚫 AutoApplyManager: Currently processing different job:', this.currentJobId, 'requested:', jobId);
      return false;
    }
    
    logger.debug('✅ AutoApplyManager: Starting to process job:', jobId);
    this.isProcessing = true;
    this.currentJobId = key;
    return true;
  }

  /**
   * Stop processing the current job
   */
  stopProcessing(jobId: number | string): void {
    const key = String(jobId);
    
    if (this.currentJobId === key) {
      logger.debug('✅ AutoApplyManager: Stopping processing for job:', jobId);
      this.isProcessing = false;
      this.currentJobId = null;
    } else {
      logger.debug('⚠️ AutoApplyManager: Attempted to stop processing for wrong job:', jobId, 'current:', this.currentJobId);
    }
  }

  /**
   * Check if currently processing a job
   */
  isCurrentlyProcessing(jobId?: number | string): boolean {
    if (jobId) {
      return this.isProcessing && this.currentJobId === String(jobId);
    }
    return this.isProcessing;
  }

  /**
   * Force clear all processing (emergency reset)
   */
  forceReset(): void {
    logger.debug('🧹 AutoApplyManager: Force reset - clearing all processing');
    this.isProcessing = false;
    this.currentJobId = null;
  }
}

export const autoApplyManager = AutoApplyManager.getInstance();
