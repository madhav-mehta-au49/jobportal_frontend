import React from 'react';
import { FiX, FiAlertCircle, FiUnlock } from 'react-icons/fi';

interface CandidateContactUnlockModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  candidateName: string;
  pointsCost: number;
  currentBalance: number;
  isAlreadyUnlocked?: boolean;
  insufficientBalance?: boolean;
  onRechargeClick?: () => void;
}

export default function CandidateContactUnlockModal({
  isOpen,
  onClose,
  onConfirm,
  candidateName,
  pointsCost,
  currentBalance,
  isAlreadyUnlocked = false,
  insufficientBalance = false,
  onRechargeClick
}: CandidateContactUnlockModalProps) {
  if (!isOpen) return null;

  const getModalContent = () => {
    if (insufficientBalance) {
      return {
        title: "Insufficient Wallet Balance",
        message: `You need ${pointsCost} points but only have ${currentBalance} points in your wallet.`,
        confirmText: "Recharge Wallet",
        confirmClass: "bg-yellow-600 hover:bg-yellow-700",
        icon: "⚠️",
        showRechargeButton: true
      };
    }

    if (isAlreadyUnlocked) {
      return {
        title: "Contact Already Unlocked",
        message: "You have already unlocked this candidate's contact information.",
        confirmText: "View Contact Details",
        confirmClass: "bg-green-600 hover:bg-green-700",
        icon: "✅",
        showRechargeButton: false
      };
    }

    return {
      title: "Unlock Contact Information",
      message: `Unlock contact details for ${candidateName}. This will cost ${pointsCost} points.`,
      confirmText: `Unlock for ${pointsCost} Points`,
      confirmClass: "bg-blue-600 hover:bg-blue-700",
      icon: "🔓",
      showRechargeButton: false
    };
  };

  const content = getModalContent();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6 relative">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          aria-label="Close"
        >
          <FiX className="w-6 h-6" />
        </button>

        {/* Icon */}
        <div className="flex justify-center mb-4">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl ${
            insufficientBalance 
              ? 'bg-yellow-100 dark:bg-yellow-900' 
              : isAlreadyUnlocked 
              ? 'bg-green-100 dark:bg-green-900' 
              : 'bg-blue-100 dark:bg-blue-900'
          }`}>
            {content.icon}
          </div>
        </div>

        {/* Title */}
        <h3 className="text-xl font-bold text-center mb-2 text-gray-900 dark:text-white">
          {content.title}
        </h3>

        {/* Candidate Name */}
        <div className="text-center mb-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">Candidate</p>
          <p className="text-lg font-semibold text-gray-900 dark:text-white">{candidateName}</p>
        </div>

        {/* Message */}
        <p className="text-center text-gray-600 dark:text-gray-400 mb-6">
          {content.message}
        </p>

        {/* Wallet Balance Info (if not insufficient balance) */}
        {!insufficientBalance && (
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-6">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Current Balance:
              </span>
              <span className="text-lg font-bold text-gray-900 dark:text-white">
                {currentBalance} points
              </span>
            </div>
            {!isAlreadyUnlocked && (
              <>
                <div className="flex justify-between items-center mt-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Unlock Cost:
                  </span>
                  <span className="text-lg font-bold text-red-600 dark:text-red-400">
                    -{pointsCost} points
                  </span>
                </div>
                <div className="border-t border-gray-300 dark:border-gray-600 mt-2 pt-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      After Unlock:
                    </span>
                    <span className="text-lg font-bold text-green-600 dark:text-green-400">
                      {currentBalance - pointsCost} points
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Insufficient Balance Warning */}
        {insufficientBalance && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 mb-6">
            <div className="flex items-start">
              <FiAlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 mt-0.5 mr-2" />
              <div>
                <p className="text-sm font-medium text-yellow-800 dark:text-yellow-400">
                  You need {pointsCost - currentBalance} more points to unlock this contact.
                </p>
                <p className="text-xs text-yellow-700 dark:text-yellow-500 mt-1">
                  Recharge your wallet to continue.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            onClick={content.showRechargeButton && onRechargeClick ? onRechargeClick : onConfirm}
            className={`flex-1 px-4 py-2 text-white rounded-lg transition-colors font-medium ${content.confirmClass}`}
          >
            {content.confirmText}
          </button>
        </div>

        {/* What will be unlocked info */}
        {!insufficientBalance && !isAlreadyUnlocked && (
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
              You will gain access to:
            </p>
            <div className="flex justify-center gap-4 mt-2">
              <span className="text-xs text-gray-600 dark:text-gray-400">📧 Email</span>
              <span className="text-xs text-gray-600 dark:text-gray-400">📞 Phone</span>
              <span className="text-xs text-gray-600 dark:text-gray-400">📄 Resume</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
