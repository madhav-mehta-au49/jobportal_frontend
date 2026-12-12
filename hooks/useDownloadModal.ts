/**
 * Custom Hook: useDownloadModal
 * Manages resume download modal state and operations
 */

'use client';

import { useState, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { toast } from 'react-hot-toast';
import resumeDownloadService from '@/services/resumeDownloadService';
import { showInsufficientBalanceToast } from '@/components/InsufficientBalanceToast';

export interface UseDownloadModalOptions {
  candidateId?: number;
  candidateName?: string;
  resumeUrl?: string;
  walletBalance?: number;
  onRechargeNeeded?: (pointsRequired: number) => void;
  onDownloadSuccess?: () => void;
}

export interface UseDownloadModalReturn {
  // Modal state
  isOpen: boolean;
  downloadOptions: any | null;
  insufficientBalance: boolean;
  isDownloading: boolean;

  // Actions
  open: () => Promise<void>;
  close: () => void;
  confirm: () => Promise<void>;
  handleRechargeClick: () => void;
}

/**
 * Hook to manage resume download modal
 * Handles download options, balance checks, and download execution
 */
export function useDownloadModal({
  candidateId,
  candidateName,
  resumeUrl,
  walletBalance = 0,
  onRechargeNeeded,
  onDownloadSuccess,
}: UseDownloadModalOptions): UseDownloadModalReturn {
  const [isOpen, setIsOpen] = useState(false);
  const [downloadOptions, setDownloadOptions] = useState<any>(null);
  const [insufficientBalance, setInsufficientBalance] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  /**
   * Open modal and fetch download options
   */
  const open = useCallback(async () => {
    if (!candidateId || !resumeUrl) {
      logger.error('Missing candidate data or resume URL');
      toast.error('Resume not available for download');
      return;
    }

    try {
      logger.debug('🔽 Starting wallet-integrated resume download for candidate:', candidateId);

      // First check download options (this handles free downloads vs paid logic correctly)
      const options = await resumeDownloadService.getDownloadOptions(candidateId);

      // Show toast message if already downloaded
      if (options.data.already_downloaded && options.data.toast_message) {
        toast.success(options.data.toast_message, { duration: 4000, icon: 'ℹ️' });
      }

      // Store options and show modal
      setDownloadOptions(options.data);
      setIsOpen(true);
      setInsufficientBalance(false);

    } catch (error: any) {
      logger.error('💥 Resume download options failed:', error);

      // Check if this is an insufficient balance error
      if (error.message && error.message.toLowerCase().includes('insufficient')) {
        const pointsNeeded = 20; // Default for experienced candidates
        const currentBalance = walletBalance;

        logger.debug('🚫 Insufficient balance detected in options:', { pointsNeeded, currentBalance });

        showInsufficientBalanceToast(
          () => {
            if (onRechargeNeeded) {
              onRechargeNeeded(pointsNeeded);
            }
          },
          {
            pointsNeeded,
            currentBalance,
            duration: 8000,
          }
        );
      } else {
        toast.error(error.message || 'Failed to load download options. Please try again.');
      }
    }
  }, [candidateId, resumeUrl, walletBalance, onRechargeNeeded]);

  /**
   * Close modal
   */
  const close = useCallback(() => {
    setIsOpen(false);
    setInsufficientBalance(false);
    setDownloadOptions(null);
  }, []);

  /**
   * Confirm and execute download
   */
  const confirm = useCallback(async () => {
    if (!candidateId) return;

    try {
      setIsDownloading(true);

      // Proceed with download
      const result = await resumeDownloadService.downloadResume(candidateId, 'profile');

      if (result.success && result.data) {
        // Close modal and proceed with download
        setIsOpen(false);
        setInsufficientBalance(false);

        // Show success message with appropriate icon
        if (result.data.is_free_reaccess) {
          toast.success(`Resume re-accessed - No additional charges`, {
            duration: 4000,
            icon: '🔄',
          });
        } else if (result.data.download_type === 'free') {
          toast.success(`Free download used (${result.data.remaining_free_downloads} remaining)`, {
            duration: 4000,
            icon: '🆓',
          });
        } else {
          toast.success(`Resume downloaded for ${result.data.points_deducted} points`, {
            duration: 4000,
            icon: '💎',
          });
        }

        // Download the actual file
        await resumeDownloadService.downloadFile(result.data.resume_url, candidateName || 'Resume');

        logger.debug('✅ Resume download completed successfully');

        if (onDownloadSuccess) {
          onDownloadSuccess();
        }

      } else {
        logger.error('💥 Resume download failed:', result.message);

        // Check if this is an insufficient balance error (in the result.message)
        if (result.message && result.message.toLowerCase().includes('insufficient')) {
          // Update the modal to show insufficient balance state
          logger.debug('🚫 Insufficient balance detected, updating modal');
          setInsufficientBalance(true);
          
          if (onRechargeNeeded) {
            onRechargeNeeded(downloadOptions?.points_required || 20);
          }
          // Keep modal open but change its state - don't close it
        } else {
          // For other errors, close modal and show toast
          setIsOpen(false);
          toast.error(result.message || 'Failed to download resume');
        }
      }

    } catch (error: any) {
      logger.error('💥 Resume download exception:', error);

      // Check if this is an insufficient balance error (in the exception)
      if (error.message && error.message.toLowerCase().includes('insufficient')) {
        // Update the modal to show insufficient balance state
        logger.debug('🚫 Insufficient balance exception detected, updating modal');
        setInsufficientBalance(true);
        
        if (onRechargeNeeded) {
          onRechargeNeeded(downloadOptions?.points_required || 20);
        }
        // Keep modal open but change its state - don't close it
      } else {
        // For other errors, close modal and show toast
        setIsOpen(false);
        toast.error(error.message || 'Failed to download resume. Please try again.');
      }
    } finally {
      setIsDownloading(false);
    }
  }, [candidateId, candidateName, downloadOptions, onRechargeNeeded, onDownloadSuccess]);

  /**
   * Handle recharge button click from download modal
   */
  const handleRechargeClick = useCallback(() => {
    logger.debug('🎯 Recharge button clicked from download modal');
    if (onRechargeNeeded) {
      onRechargeNeeded(downloadOptions?.points_required || 20);
    }
  }, [downloadOptions, onRechargeNeeded]);

  return {
    isOpen,
    downloadOptions,
    insufficientBalance,
    isDownloading,
    open,
    close,
    confirm,
    handleRechargeClick,
  };
}
