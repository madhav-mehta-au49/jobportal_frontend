/**
 * Error Display Component
 * 
 * Reusable UI component for displaying errors consistently across the app.
 * Works with PageError from usePageError hook.
 * 
 * Usage:
 * ```tsx
 * <ErrorDisplay 
 *   error={error} 
 *   onRetry={handleRetry}
 *   onDismiss={clearError}
 * />
 * ```
 */

'use client';

import React from 'react';
import { 
  FaExclamationCircle, 
  FaExclamationTriangle,
  FaInfoCircle,
  FaRedo,
  FaTimes,
  FaHome 
} from 'react-icons/fa';
import Link from 'next/link';
import { PageError } from '@/hooks/usePageError';

interface ErrorDisplayProps {
  error: PageError | null;
  onRetry?: () => void;
  onDismiss?: () => void;
  showHomeLink?: boolean;
  compact?: boolean;
  className?: string;
}

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({
  error,
  onRetry,
  onDismiss,
  showHomeLink = false,
  compact = false,
  className = ''
}) => {
  if (!error) return null;

  // Determine icon and colors based on error type
  const getErrorStyle = () => {
    switch (error.type) {
      case 'network':
        return {
          icon: FaExclamationTriangle,
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200',
          textColor: 'text-yellow-900',
          iconColor: 'text-yellow-600'
        };
      case 'authentication':
      case 'authorization':
        return {
          icon: FaExclamationCircle,
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          textColor: 'text-red-900',
          iconColor: 'text-red-600'
        };
      case 'validation':
        return {
          icon: FaInfoCircle,
          bgColor: 'bg-blue-50',
          borderColor: 'border-blue-200',
          textColor: 'text-blue-900',
          iconColor: 'text-blue-600'
        };
      default:
        return {
          icon: FaExclamationCircle,
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          textColor: 'text-gray-900',
          iconColor: 'text-gray-600'
        };
    }
  };

  const style = getErrorStyle();
  const Icon = style.icon;

  // Compact version for inline errors
  if (compact) {
    return (
      <div className={`flex items-center gap-2 p-3 ${style.bgColor} ${style.borderColor} border rounded-lg ${className}`}>
        <Icon className={`w-4 h-4 ${style.iconColor} flex-shrink-0`} />
        <span className={`text-sm ${style.textColor} flex-1`}>{error.message}</span>
        {onRetry && error.canRetry && (
          <button
            onClick={onRetry}
            className={`p-1 hover:bg-opacity-80 rounded transition-colors ${style.iconColor}`}
            aria-label="Retry"
          >
            <FaRedo className="w-3 h-3" />
          </button>
        )}
        {onDismiss && (
          <button
            onClick={onDismiss}
            className={`p-1 hover:bg-opacity-80 rounded transition-colors ${style.iconColor}`}
            aria-label="Dismiss"
          >
            <FaTimes className="w-3 h-3" />
          </button>
        )}
      </div>
    );
  }

  // Full error display
  return (
    <div className={`${style.bgColor} ${style.borderColor} border rounded-lg p-6 ${className}`}>
      <div className="flex items-start gap-4">
        <div className={`flex-shrink-0 w-12 h-12 ${style.bgColor} rounded-full flex items-center justify-center`}>
          <Icon className={`w-6 h-6 ${style.iconColor}`} />
        </div>
        
        <div className="flex-1">
          <h3 className={`font-semibold ${style.textColor} mb-2`}>
            {error.type === 'authentication' ? 'Authentication Required' :
             error.type === 'authorization' ? 'Access Denied' :
             error.type === 'network' ? 'Connection Error' :
             error.type === 'validation' ? 'Invalid Input' :
             'Error'}
          </h3>
          
          <p className={`text-sm ${style.textColor} mb-4`}>
            {error.message}
          </p>

          <div className="flex gap-3 flex-wrap">
            {onRetry && error.canRetry && (
              <button
                onClick={onRetry}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
              >
                <FaRedo className="w-4 h-4" />
                Try Again
              </button>
            )}
            
            {onDismiss && (
              <button
                onClick={onDismiss}
                className={`px-4 py-2 border ${style.borderColor} ${style.textColor} rounded-lg hover:bg-opacity-80 transition-colors text-sm font-medium`}
              >
                Dismiss
              </button>
            )}
            
            {showHomeLink && (
              <Link
                href="/"
                className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
              >
                <FaHome className="w-4 h-4" />
                Go Home
              </Link>
            )}
          </div>
        </div>

        {onDismiss && (
          <button
            onClick={onDismiss}
            className={`flex-shrink-0 p-1 hover:bg-opacity-80 rounded transition-colors ${style.iconColor}`}
            aria-label="Close"
          >
            <FaTimes className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
};

/**
 * Full-page error display for critical errors
 */
export const FullPageError: React.FC<ErrorDisplayProps> = ({
  error,
  onRetry,
  showHomeLink = true
}) => {
  if (!error) return null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full">
        <ErrorDisplay
          error={error}
          onRetry={onRetry}
          showHomeLink={showHomeLink}
        />
      </div>
    </div>
  );
};

export default ErrorDisplay;
