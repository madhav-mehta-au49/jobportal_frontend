import React from 'react';
import { FiX, FiChevronRight } from 'react-icons/fi';
import { useRouter } from 'next/navigation';
import { ValidationErrorGroup } from '@/app/utils/profileValidationFormatter';

interface ProfileCompletionModalProps {
  isOpen: boolean;
  onClose: () => void;
  errorGroups: ValidationErrorGroup[];
  completionPercentage: number;
  profileSlug: string;
  totalErrors: number;
  criticalErrors: number;
}

export default function ProfileCompletionModal({
  isOpen,
  onClose,
  errorGroups,
  completionPercentage,
  profileSlug,
  totalErrors,
  criticalErrors,
}: ProfileCompletionModalProps) {
  const router = useRouter();

  if (!isOpen) return null;

  const handleSectionClick = (redirectHash: string) => {
    const editUrl = `/user/candidate/${profileSlug}/edit${redirectHash}`;
    router.push(editUrl);
    onClose();
  };

  const handleCompleteLater = () => {
    onClose();
  };

  const handleStartNow = () => {
    // Navigate to the first section with errors
    const firstGroup = errorGroups[0];
    if (firstGroup) {
      handleSectionClick(firstGroup.redirectHash);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[9999]">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between p-6 pb-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900 flex items-center justify-center text-2xl">
                🚫
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  Complete Your Profile
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  To apply for this job, please complete the following sections
                </p>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors ml-4"
            aria-label="Close"
          >
            <FiX className="w-6 h-6" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="px-6 py-4 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Profile Completion
            </span>
            <span className="text-sm font-bold text-gray-900 dark:text-white">
              {completionPercentage}%
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                completionPercentage >= 80
                  ? 'bg-green-500'
                  : completionPercentage >= 50
                  ? 'bg-yellow-500'
                  : 'bg-red-500'
              }`}
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
          <div className="flex items-center justify-between mt-2 text-xs text-gray-600 dark:text-gray-400">
            <span>
              {totalErrors} issue{totalErrors !== 1 ? 's' : ''} found
            </span>
            {criticalErrors > 0 && (
              <span className="text-red-600 dark:text-red-400 font-medium">
                {criticalErrors} critical
              </span>
            )}
          </div>
        </div>

        {/* Error Groups */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {errorGroups.map((group) => (
            <div
              key={group.section}
              className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
            >
              {/* Section Header */}
              <div className="bg-gray-50 dark:bg-gray-900 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{group.icon}</span>
                    <h4 className="font-semibold text-gray-900 dark:text-white">
                      {group.sectionTitle}
                    </h4>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      ({group.errors.length} issue{group.errors.length !== 1 ? 's' : ''})
                    </span>
                  </div>
                </div>
              </div>

              {/* Error List */}
              <div className="p-4 space-y-2">
                {group.errors.slice(0, 5).map((error, index) => (
                  <div
                    key={`${error.field}-${index}`}
                    className="flex items-start gap-2 text-sm"
                  >
                    <span className={`mt-0.5 ${error.isCritical ? 'text-red-500' : 'text-yellow-500'}`}>
                      {error.isCritical ? '•' : '◦'}
                    </span>
                    <span className="text-gray-700 dark:text-gray-300 flex-1">
                      {error.message}
                    </span>
                  </div>
                ))}
                {group.errors.length > 5 && (
                  <div className="text-xs text-gray-500 dark:text-gray-400 pl-4">
                    + {group.errors.length - 5} more issue{group.errors.length - 5 !== 1 ? 's' : ''}
                  </div>
                )}
              </div>

              {/* Action Button */}
              <div className="px-4 pb-4">
                <button
                  onClick={() => handleSectionClick(group.redirectHash)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
                >
                  <span>Complete {group.sectionTitle}</span>
                  <FiChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-4 p-6 pt-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
          <button
            onClick={handleCompleteLater}
            className="flex-1 px-6 py-3 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors font-medium"
          >
            Complete Later
          </button>
          <button
            onClick={handleStartNow}
            className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium flex items-center justify-center gap-2"
          >
            <span>Start Now</span>
            <FiChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
