/**
 * Custom Hook: useRechargeModal
 * Manages wallet recharge modal state and operations
 */

'use client';

import { useState, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { toast } from 'react-hot-toast';
import { useRouter } from 'next/navigation';

export interface UseRechargeModalOptions {
  candidateSlug?: string;
  onRechargeSuccess?: () => void;
  onRefetchWallet?: () => Promise<void>;
}

export interface UseRechargeModalReturn {
  // Modal state
  isOpen: boolean;
  requiredPoints: number;
  selectedPlan: any | null;
  isPendingUnlock: boolean;

  // Actions
  open: (pointsRequired: number, isPendingUnlock?: boolean) => void;
  close: () => void;
  handleRechargeComplete: () => Promise<void>;
  handlePaymentRedirect: (plan: { id: number; title: string; points: number; price: number; bonus_points: number }) => void;
  getPreviewForPoints: (amount: number) => Promise<{ cost: number; bonus: number }>;
  setIsPendingUnlock: (pending: boolean) => void;
}

/**
 * Hook to manage wallet recharge modal
 * Handles recharge flow, payment redirect, and pricing preview
 */
export function useRechargeModal({
  candidateSlug,
  onRechargeSuccess,
  onRefetchWallet,
}: UseRechargeModalOptions): UseRechargeModalReturn {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [requiredPoints, setRequiredPoints] = useState(0);
  const [selectedPlan, setSelectedPlan] = useState<any | null>(null);
  const [isPendingUnlock, setIsPendingUnlock] = useState(false);

  /**
   * Open modal with required points
   */
  const open = useCallback((pointsRequired: number, pendingUnlock = false) => {
    setRequiredPoints(pointsRequired);
    setIsPendingUnlock(pendingUnlock);
    setIsOpen(true);
  }, []);

  /**
   * Close modal
   */
  const close = useCallback(() => {
    setIsOpen(false);
    setRequiredPoints(0);
    setSelectedPlan(null);
  }, []);

  /**
   * Handle recharge completion
   */
  const handleRechargeComplete = useCallback(async () => {
    // Close the recharge modal
    setIsOpen(false);

    // Refresh wallet data
    if (onRefetchWallet) {
      await onRefetchWallet();
    }

    // Show success message
    toast.success('Wallet recharged successfully! You can now proceed with the download.', {
      duration: 4000,
      icon: '⚡',
    });

    // Reset the insufficient balance state
    setRequiredPoints(0);
    setSelectedPlan(null);

    // Call success callback if provided
    if (onRechargeSuccess) {
      onRechargeSuccess();
    }

  }, [onRefetchWallet, onRechargeSuccess]);

  /**
   * Handle payment redirect with return URL
   */
  const handlePaymentRedirect = useCallback((plan: { id: number; title: string; points: number; price: number; bonus_points: number }) => {
    logger.debug('💳 Redirecting to payment with plan:', plan);
    
    // Store the current profile URL and pending unlock flag in localStorage
    if (candidateSlug) {
      const currentUrl = window.location.pathname;
      localStorage.setItem('payment_return_url', currentUrl);
      localStorage.setItem('pending_contact_unlock', isPendingUnlock ? 'true' : 'false');
      localStorage.setItem('unlock_candidate_slug', candidateSlug);
    }
    
    // Redirect to payment page with plan details
    const params = new URLSearchParams({
      planId: plan.id.toString(),
      title: plan.title,
      points: plan.points.toString(),
      price: plan.price.toString(),
      bonus: plan.bonus_points.toString()
    });
    
    router.push(`/payment?${params.toString()}`);
  }, [candidateSlug, isPendingUnlock, router]);

  /**
   * Get pricing preview for points
   */
  const getPreviewForPoints = useCallback(async (amount: number): Promise<{ cost: number; bonus: number }> => {
    try {
      // Simulate API call for pricing preview (same as wallet page)
      await new Promise(resolve => setTimeout(resolve, 500));

      logger.debug('=== getPreviewForPoints DEBUG ===');
      logger.debug('Getting preview for amount:', amount);

      // Use tiered pricing strategy (matching wallet page logic)
      let baseRate = 10; // Default rate (₹10/point)
      let bonus = 0;

      // Tiered pricing strategy (matching exact plan pricing from wallet page)
      if (amount >= 5000) {
        baseRate = 8; // Match Enterprise Pack rate (₹40000/5000)
        bonus = Math.floor(amount * 0.20); // 20% bonus (match Enterprise Pack)
      } else if (amount >= 2500) {
        baseRate = 8.5; // Match Professional Pack rate (₹21250/2500)
        bonus = Math.floor(amount * 0.20); // 20% bonus (match Professional Pack)
      } else if (amount >= 1000) {
        baseRate = 9; // Match Premium Pack rate (₹9000/1000)
        bonus = Math.floor(amount * 0.15); // 15% bonus (match Premium Pack)
      } else if (amount >= 500) {
        baseRate = 9.5; // Match Popular Pack rate (₹4750/500)
        bonus = Math.floor(amount * 0.1); // 10% bonus (match Popular Pack)
      } else if (amount >= 100) {
        baseRate = 10; // Match Starter Pack rate (₹1000/100)
        bonus = 0; // No bonus for small amounts (match Starter Pack)
      } else {
        // For amounts less than 100, use standard ₹10/point rate with no bonus
        baseRate = 10;
        bonus = 0;
      }

      const finalCost = amount * baseRate;

      logger.debug('candidate page custom calculation:', { amount, baseRate, bonus, cost: finalCost });

      return {
        cost: finalCost,
        bonus
      };
    } catch (error) {
      logger.error('Error getting preview:', error);
      throw new Error('Unable to get pricing preview');
    }
  }, []);

  return {
    isOpen,
    requiredPoints,
    selectedPlan,
    isPendingUnlock,
    open,
    close,
    handleRechargeComplete,
    handlePaymentRedirect,
    getPreviewForPoints,
    setIsPendingUnlock,
  };
}
