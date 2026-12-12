import React from 'react';
import { logger } from '@/app/lib/logger';
import { FiAlertCircle, FiZap } from 'react-icons/fi';

interface InsufficientBalanceToastProps {
  onRechargeClick: () => void;
  pointsNeeded?: number;
  currentBalance?: number;
}

export const InsufficientBalanceToast: React.FC<InsufficientBalanceToastProps> = ({
  onRechargeClick,
  pointsNeeded,
  currentBalance = 0
}) => (
  <div className="flex items-start space-x-3 p-2">
    <FiAlertCircle className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
    <div className="flex-1">
      <div className="font-medium text-gray-900">Insufficient Wallet Balance</div>
      <div className="text-sm text-gray-600 mt-1">
        {pointsNeeded ? (
          <>You need {pointsNeeded} points but only have {currentBalance} points.</>
        ) : (
          <>You don't have enough points in your wallet for this action.</>
        )}
      </div>
      <button
        onClick={() => {
          onRechargeClick();
          toast.dismiss(); // Dismiss the current toast
        }}
        className="mt-2 inline-flex items-center px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors"
      >
        <FiZap className="mr-1.5 h-4 w-4" />
        Recharge Wallet
      </button>
    </div>
  </div>
);

// Utility function to show insufficient balance toast with recharge button
// Note: This should be used with the custom toast system, not react-hot-toast
export const showInsufficientBalanceToast = (
  onRechargeClick: () => void,
  options?: {
    pointsNeeded?: number;
    currentBalance?: number;
    duration?: number;
  }
) => {
  logger.debug('🍞 showInsufficientBalanceToast called with:', { options });
  
  // Return toast configuration instead of calling toast directly
  // This should be called from a component that has access to useToast
  return {
    type: 'error' as const,
    title: 'Insufficient Wallet Balance',
    message: options?.pointsNeeded 
      ? `You need ${options.pointsNeeded} points but only have ${options.currentBalance || 0} points.`
      : `You don't have enough points in your wallet for this action.`,
    duration: options?.duration || 8000,
    action: {
      label: 'Recharge Wallet',
      onClick: () => {
        logger.debug('🎯 Recharge button clicked from insufficient balance toast');
        onRechargeClick();
      }
    }
  };
};
