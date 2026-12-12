/**
 * Custom Hook: useContactUnlockModal
 * Manages candidate contact unlock modal state and operations
 */

'use client';

import { useState, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { toast } from 'react-hot-toast';
import { unlockCandidateContact } from '@/services/candidateUnlockService';
import { trackMetaContact } from '@/app/lib/analytics';

export interface UseContactUnlockModalOptions {
  candidateId?: number;
  unlockCost: number;
  walletBalance?: number;
  isAuthenticated?: boolean;
  onUnlockSuccess?: (unlockedData: any) => void;
  onRechargeNeeded?: (pointsRequired: number, isPendingUnlock: boolean) => void;
  onAuthRequired?: () => void;
  onRefetchStatus?: () => Promise<void>;
  onRefetchWallet?: () => Promise<void>;
}

export interface UseContactUnlockModalReturn {
  // Modal state
  isOpen: boolean;
  isContactUnlocked: boolean;
  isPendingUnlock: boolean;
  isUnlocking: boolean;

  // Actions
  openModal: () => void;
  closeModal: () => void;
  confirmUnlock: () => Promise<void>;
  handleRechargeClick: () => void;
  handleViewDetails: () => void;
  setIsContactUnlocked: (unlocked: boolean) => void;
  setIsPendingUnlock: (pending: boolean) => void;
}

/**
 * Hook to manage candidate contact unlock modal
 * Handles authentication checks, unlock confirmation, and balance validation
 */
export function useContactUnlockModal({
  candidateId,
  unlockCost,
  walletBalance = 0,
  isAuthenticated = false,
  onUnlockSuccess,
  onRechargeNeeded,
  onAuthRequired,
  onRefetchStatus,
  onRefetchWallet,
}: UseContactUnlockModalOptions): UseContactUnlockModalReturn {
  const [isOpen, setIsOpen] = useState(false);
  const [isContactUnlocked, setIsContactUnlocked] = useState(false);
  const [isPendingUnlock, setIsPendingUnlock] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);

  /**
   * Open modal
   */
  const openModal = useCallback(() => {
    setIsOpen(true);
  }, []);

  /**
   * Close modal
   */
  const closeModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  /**
   * Handle "View Details" button click
   */
  const handleViewDetails = useCallback(() => {
    logger.debug('👁️ View Details button clicked');
    
    // Check if user is authenticated
    if (!isAuthenticated) {
      // Show auth modal for non-authenticated users
      logger.debug('🔐 User not authenticated - showing auth modal');
      if (onAuthRequired) {
        onAuthRequired();
      }
      return;
    }

    // Always show unlock modal first (even if insufficient balance)
    // Modal will show "Recharge Wallet" button if balance is low
    setIsOpen(true);
  }, [isAuthenticated, onAuthRequired]);

  /**
   * Confirm and execute contact unlock
   */
  const confirmUnlock = useCallback(async () => {
    if (!candidateId) return;

    setIsUnlocking(true);
    try {
      logger.debug('🔓 Unlocking contact for candidate:', candidateId);
      
      const response = await unlockCandidateContact(candidateId);
      
      // Call success callback with unlocked data
      if (onUnlockSuccess && response.data && 'candidate' in response.data) {
        onUnlockSuccess((response.data as any).candidate);
      }
      
      setIsContactUnlocked(true);
      setIsOpen(false);
      
      // Refetch wallet to update balance
      if (onRefetchWallet) {
        await onRefetchWallet();
      }
      
      // Refetch unlock status to get updated state
      if (onRefetchStatus) {
        await onRefetchStatus();
      }
      
      // Show success message
      toast.success(`Contact unlocked! ${unlockCost} points deducted.`);
      
      trackMetaContact({ content_name: 'Candidate Contact Unlock', content_category: 'candidate_contact_unlock' });
      
      logger.debug('✅ Contact unlock successful:', response);
    } catch (error: any) {
      logger.error('❌ Contact unlock failed:', error);
      
      // Handle specific errors
      if (error.message?.includes('Insufficient wallet balance')) {
        setIsOpen(false);
        const pointsRequired = unlockCost - walletBalance;
        if (onRechargeNeeded) {
          onRechargeNeeded(pointsRequired, false);
        }
      } else if (error.message?.includes('already unlocked')) {
        setIsContactUnlocked(true);
        setIsOpen(false);
        toast.success('Contact already unlocked');
      } else {
        toast.error(error.message || 'Failed to unlock contact');
      }
    } finally {
      setIsUnlocking(false);
    }
  }, [candidateId, unlockCost, walletBalance, onUnlockSuccess, onRechargeNeeded, onRefetchStatus, onRefetchWallet]);

  /**
   * Handle recharge button click from contact unlock modal
   */
  const handleRechargeClick = useCallback(() => {
    logger.debug('🎯 Recharge button clicked from contact unlock modal');
    setIsOpen(false);
    const pointsRequired = unlockCost - walletBalance;
    setIsPendingUnlock(true); // Set flag to auto-unlock after recharge
    if (onRechargeNeeded) {
      onRechargeNeeded(pointsRequired, true);
    }
  }, [unlockCost, walletBalance, onRechargeNeeded]);

  return {
    isOpen,
    isContactUnlocked,
    isPendingUnlock,
    isUnlocking,
    openModal,
    closeModal,
    confirmUnlock,
    handleRechargeClick,
    handleViewDetails,
    setIsContactUnlocked,
    setIsPendingUnlock,
  };
}
