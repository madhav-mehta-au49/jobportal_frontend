// CandidateUnlockModal Component - Modal for unlock confirmation with wallet integration
'use client';

import React from 'react';
import { PublicCandidate } from '@/types/publicCandidate';
import { useCandidateUnlock } from '@/hooks/publicCandidate';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { UnlockStateBadge } from './UnlockStateBadge';
import {
  Wallet,
  AlertCircle,
  CheckCircle,
  Loader2,
  Unlock,
  CreditCard,
} from 'lucide-react';
import Link from 'next/link';

interface CandidateUnlockModalProps {
  candidate: PublicCandidate;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  walletBalance?: number;
}

export const CandidateUnlockModal: React.FC<CandidateUnlockModalProps> = ({
  candidate,
  isOpen,
  onClose,
  onSuccess,
  walletBalance,
}) => {
  const {
    isUnlocked,
    unlockCost,
    canAfford,
    balanceDifference,
    isCheckingStatus,
    isCheckingPricing,
    isUnlocking,
    unlockError,
    unlock,
  } = useCandidateUnlock(candidate.id);

  const handleUnlock = async () => {
    const result = await unlock();
    if (result && onSuccess) {
      onSuccess();
      setTimeout(() => {
        onClose();
      }, 1500);
    }
  };

  // Get unlock state for badge
  const getUnlockState = () => {
    if (isUnlocked) return 'unlocked';
    if (!canAfford) return 'insufficient-points';
    return 'locked';
  };

  // Calculate balance after unlock
  const balanceAfterUnlock = walletBalance && unlockCost 
    ? walletBalance - unlockCost 
    : null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Unlock Candidate Contact</DialogTitle>
            <UnlockStateBadge state={getUnlockState()} />
          </div>
          <DialogDescription>
            Get full access to {candidate.first_name} {candidate.last_name}'s contact
            information
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Candidate Info */}
          <div className="rounded-lg bg-gray-50 p-4">
            <h4 className="font-semibold text-gray-900">
              {candidate.first_name} {candidate.last_name}
            </h4>
            {candidate.current_job_title && (
              <p className="text-sm text-gray-600">{candidate.current_job_title}</p>
            )}
            {candidate.location && (
              <p className="text-xs text-gray-500 mt-1">{candidate.location}</p>
            )}
          </div>

          {/* Loading State */}
          {(isCheckingStatus || isCheckingPricing) && (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
              <span className="ml-2 text-sm text-gray-600">
                Checking unlock status...
              </span>
            </div>
          )}

          {/* Already Unlocked */}
          {isUnlocked && (
            <div className="rounded-lg bg-green-50 border border-green-200 p-4">
              <div className="flex items-start">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div className="ml-3">
                  <h4 className="text-sm font-medium text-green-900">
                    Contact Already Unlocked
                  </h4>
                  <p className="text-sm text-green-700 mt-1">
                    You have already unlocked this candidate's contact information.
                    You can view their full details on the profile page.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Pricing & Wallet Info */}
          {!isUnlocked && unlockCost !== null && (
            <>
              <div className="space-y-3">
                {/* Cost Breakdown */}
                <div className="flex justify-between items-center py-2 border-b">
                  <span className="text-sm text-gray-600">Unlock Cost</span>
                  <Badge variant="default" className="text-sm">
                    {unlockCost} points
                  </Badge>
                </div>

                {/* Wallet Balance */}
                {walletBalance !== undefined && (
                  <>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-sm text-gray-600 flex items-center">
                        <Wallet className="h-4 w-4 mr-2" />
                        Your Balance
                      </span>
                      <span className="text-sm font-medium">{walletBalance} points</span>
                    </div>

                    {/* Balance After */}
                    {balanceAfterUnlock !== null && canAfford && (
                      <div className="flex justify-between items-center py-2 border-t">
                        <span className="text-sm font-semibold text-gray-900">
                          Balance After Unlock
                        </span>
                        <span className="text-sm font-semibold text-green-600">
                          {balanceAfterUnlock} points
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Insufficient Balance Warning */}
              {!canAfford && (
                <div className="rounded-lg bg-red-50 border border-red-200 p-4">
                  <div className="flex items-start">
                    <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
                    <div className="ml-3">
                      <h4 className="text-sm font-medium text-red-900">
                        Insufficient Points
                      </h4>
                      <p className="text-sm text-red-700 mt-1">
                        You need {Math.abs(balanceDifference || 0)} more points to unlock
                        this candidate. Please recharge your wallet to continue.
                      </p>
                      <Link href="/employer/wallet">
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-3 border-red-300 text-red-700 hover:bg-red-100"
                        >
                          <CreditCard className="h-4 w-4 mr-2" />
                          Recharge Wallet
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {/* Error Message */}
              {unlockError && (
                <div className="rounded-lg bg-red-50 border border-red-200 p-3">
                  <p className="text-sm text-red-700 flex items-center">
                    <AlertCircle className="h-4 w-4 mr-2" />
                    {unlockError.message || 'Failed to unlock candidate. Please try again.'}
                  </p>
                </div>
              )}

              {/* Success Message */}
              {isUnlocking && (
                <div className="rounded-lg bg-blue-50 border border-blue-200 p-3">
                  <p className="text-sm text-blue-700 flex items-center">
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processing unlock...
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isUnlocking}>
            Cancel
          </Button>
          {!isUnlocked && canAfford && (
            <Button
              onClick={handleUnlock}
              disabled={isUnlocking || isCheckingStatus || isCheckingPricing}
            >
              {isUnlocking ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Unlocking...
                </>
              ) : (
                <>
                  <Unlock className="h-4 w-4 mr-2" />
                  Unlock for {unlockCost} points
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CandidateUnlockModal;
