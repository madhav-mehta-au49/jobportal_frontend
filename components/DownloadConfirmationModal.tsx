import React from 'react';
import { FiDownload, FiX, FiAlertCircle, FiZap } from 'react-icons/fi';

interface DownloadConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  candidateName: string;
  downloadType: 'free' | 'paid' | 'already_downloaded';
  pointsCost?: number;
  remainingFreeDownloads?: number;
  experienceLevel?: string;
  isAlreadyDownloaded?: boolean;
  toastMessage?: string;
  insufficientBalance?: boolean;
  currentBalance?: number;
  onRechargeClick?: () => void;
}

export default function DownloadConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  candidateName,
  downloadType,
  pointsCost,
  remainingFreeDownloads,
  experienceLevel,
  isAlreadyDownloaded,
  toastMessage,
  insufficientBalance = false,
  currentBalance = 0,
  onRechargeClick
}: DownloadConfirmationModalProps) {
  if (!isOpen) return null;

  const getExperienceBadge = () => {
    if (!experienceLevel) return null;
    
    const level = experienceLevel.toLowerCase();
    if (level.includes('0') || level.includes('fresher') || level.includes('entry')) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          🌱 Fresher
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
          💼 Experienced
        </span>
      );
    }
  };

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

    if (isAlreadyDownloaded) {
      return {
        title: "Resume Already Downloaded",
        message: toastMessage || "You have already downloaded this resume. You can re-access it without additional charges.",
        confirmText: "Re-Access Resume",
        confirmClass: "bg-green-600 hover:bg-green-700",
        icon: "✅",
        showRechargeButton: false
      };
    }

    if (downloadType === 'free') {
      return {
        title: "Free Download Available",
        message: `Use one of your ${remainingFreeDownloads} remaining free downloads for today?`,
        confirmText: "Download for Free",
        confirmClass: "bg-green-600 hover:bg-green-700",
        icon: "🆓",
        showRechargeButton: false
      };
    }

    return {
      title: "Premium Download",
      message: `This resume will cost ${pointsCost} points. Your free downloads for today have been used.`,
      confirmText: `Download for ${pointsCost} Points`,
      confirmClass: "bg-blue-600 hover:bg-blue-700",
      icon: "💎",
      showRechargeButton: false
    };
  };

  const content = getModalContent();

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={onClose}></div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6">
          <div className="absolute top-0 right-0 pt-4 pr-4">
            <button
              type="button"
              className="bg-white rounded-md text-gray-400 hover:text-gray-600 focus:outline-none"
              onClick={onClose}
            >
              <span className="sr-only">Close</span>
              <FiX className="h-6 w-6" />
            </button>
          </div>

          <div className="sm:flex sm:items-start">
            <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 sm:mx-0 sm:h-10 sm:w-10">
              <FiDownload className="h-6 w-6 text-blue-600" />
            </div>
            <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
              <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                {content.icon} {content.title}
              </h3>
              <div className="mt-2">
                <div className="mb-3 p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-900">{candidateName}</span>
                    {getExperienceBadge()}
                  </div>
                </div>
                <p className="text-sm text-gray-500">
                  {content.message}
                </p>
                {downloadType === 'paid' && !insufficientBalance && (
                  <div className="mt-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                    <div className="flex">
                      <FiAlertCircle className="h-5 w-5 text-yellow-400" />
                      <div className="ml-3">
                        <p className="text-sm text-yellow-700">
                          Make sure you have sufficient points in your wallet before proceeding.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                {insufficientBalance && (
                  <div className="mt-3 p-3 bg-red-50 rounded-lg border border-red-200">
                    <div className="flex">
                      <FiAlertCircle className="h-5 w-5 text-red-400" />
                      <div className="ml-3">
                        <p className="text-sm text-red-700">
                          You need to recharge your wallet to download this resume.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
            <button
              type="button"
              className={`w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 text-base font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm ${content.confirmClass}`}
              onClick={content.showRechargeButton && onRechargeClick ? onRechargeClick : onConfirm}
            >
              {content.showRechargeButton && (
                <FiZap className="mr-2 h-4 w-4" />
              )}
              {content.confirmText}
            </button>
            <button
              type="button"
              className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:w-auto sm:text-sm"
              onClick={onClose}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
