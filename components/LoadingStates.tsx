/**
 * Loading State Components
 * 
 * Reusable loading indicators for various use cases:
 * - Spinner: General loading indicator
 * - SkeletonLoader: Content placeholder while loading
 * - ButtonLoading: Button with loading state
 * - FullPageLoading: Full page loading overlay
 * - InlineLoading: Small inline loading indicator
 * 
 * Usage:
 * ```tsx
 * // Spinner
 * <LoadingSpinner size="md" />
 * 
 * // Skeleton
 * <SkeletonLoader type="card" count={3} />
 * 
 * // Button
 * <LoadingButton isLoading={submitting} onClick={handleSubmit}>
 *   Submit
 * </LoadingButton>
 * 
 * // Full page
 * {isLoading && <FullPageLoading message="Loading..." />}
 * ```
 */

'use client';

import React from 'react';
import { FaSpinner } from 'react-icons/fa';

// ============================================================================
// Spinner Component
// ============================================================================

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: string;
  className?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  color = 'text-blue-600',
  className = ''
}) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
    xl: 'w-12 h-12'
  };

  return (
    <FaSpinner
      className={`animate-spin ${sizeClasses[size]} ${color} ${className}`}
      aria-label="Loading"
      role="status"
    />
  );
};

// ============================================================================
// Inline Loading Component
// ============================================================================

interface InlineLoadingProps {
  text?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export const InlineLoading: React.FC<InlineLoadingProps> = ({
  text = 'Loading...',
  size = 'sm',
  className = ''
}) => {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <LoadingSpinner size={size} />
      {text && (
        <span className="text-gray-600 text-sm">{text}</span>
      )}
    </div>
  );
};

// ============================================================================
// Skeleton Loader Component
// ============================================================================

interface SkeletonLoaderProps {
  type?: 'text' | 'card' | 'list' | 'avatar' | 'image';
  count?: number;
  className?: string;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  type = 'text',
  count = 1,
  className = ''
}) => {
  const renderSkeleton = () => {
    switch (type) {
      case 'text':
        return (
          <div className="space-y-2">
            {Array.from({ length: count }).map((_, index) => (
              <div
                key={index}
                className="h-4 bg-gray-200 rounded animate-pulse"
                style={{ width: `${Math.random() * 40 + 60}%` }}
              />
            ))}
          </div>
        );

      case 'card':
        return (
          <div className="space-y-4">
            {Array.from({ length: count }).map((_, index) => (
              <div
                key={index}
                className="border border-gray-200 rounded-lg p-4 space-y-3 animate-pulse"
              >
                <div className="h-6 bg-gray-200 rounded w-3/4" />
                <div className="h-4 bg-gray-200 rounded w-full" />
                <div className="h-4 bg-gray-200 rounded w-5/6" />
              </div>
            ))}
          </div>
        );

      case 'list':
        return (
          <div className="space-y-2">
            {Array.from({ length: count }).map((_, index) => (
              <div
                key={index}
                className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg animate-pulse"
              >
                <div className="w-10 h-10 bg-gray-200 rounded-full flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-200 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        );

      case 'avatar':
        return (
          <div className="flex items-center gap-2">
            {Array.from({ length: count }).map((_, index) => (
              <div
                key={index}
                className="w-10 h-10 bg-gray-200 rounded-full animate-pulse"
              />
            ))}
          </div>
        );

      case 'image':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: count }).map((_, index) => (
              <div
                key={index}
                className="aspect-video bg-gray-200 rounded-lg animate-pulse"
              />
            ))}
          </div>
        );

      default:
        return null;
    }
  };

  return <div className={className}>{renderSkeleton()}</div>;
};

// ============================================================================
// Button Loading Component
// ============================================================================

interface LoadingButtonProps {
  isLoading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  className?: string;
  loadingText?: string;
}

export const LoadingButton: React.FC<LoadingButtonProps> = ({
  isLoading = false,
  disabled = false,
  onClick,
  type = 'button',
  variant = 'primary',
  size = 'md',
  children,
  className = '',
  loadingText
}) => {
  const baseClasses = 'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
  
  const variantClasses = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500',
    secondary: 'bg-gray-200 text-gray-700 hover:bg-gray-300 focus:ring-gray-500',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500'
  };
  
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || isLoading}
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
    >
      {isLoading && <LoadingSpinner size="sm" color="currentColor" />}
      {isLoading && loadingText ? loadingText : children}
    </button>
  );
};

// ============================================================================
// Full Page Loading Component
// ============================================================================

interface FullPageLoadingProps {
  message?: string;
  showOverlay?: boolean;
}

export const FullPageLoading: React.FC<FullPageLoadingProps> = ({
  message = 'Loading...',
  showOverlay = true
}) => {
  return (
    <div className={`fixed inset-0 flex items-center justify-center z-50 ${showOverlay ? 'bg-white bg-opacity-90' : ''}`}>
      <div className="text-center">
        <LoadingSpinner size="xl" />
        {message && (
          <p className="mt-4 text-gray-600 font-medium">{message}</p>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// Section Loading Component
// ============================================================================

interface SectionLoadingProps {
  message?: string;
  minHeight?: string;
  className?: string;
}

export const SectionLoading: React.FC<SectionLoadingProps> = ({
  message = 'Loading...',
  minHeight = 'min-h-[200px]',
  className = ''
}) => {
  return (
    <div className={`flex items-center justify-center ${minHeight} ${className}`}>
      <div className="text-center">
        <LoadingSpinner size="lg" />
        {message && (
          <p className="mt-3 text-gray-600">{message}</p>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// Overlay Loading Component (for modals/dialogs)
// ============================================================================

interface OverlayLoadingProps {
  isLoading: boolean;
  message?: string;
}

export const OverlayLoading: React.FC<OverlayLoadingProps> = ({
  isLoading,
  message = 'Processing...'
}) => {
  if (!isLoading) return null;

  return (
    <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center z-10 rounded-lg">
      <div className="text-center">
        <LoadingSpinner size="lg" />
        {message && (
          <p className="mt-3 text-gray-700 font-medium">{message}</p>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// Pulse Loading Component (for smooth transitions)
// ============================================================================

export const PulseLoading: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div className={`flex gap-2 items-center justify-center ${className}`}>
      <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" style={{ animationDelay: '0ms' }} />
      <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" style={{ animationDelay: '150ms' }} />
      <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" style={{ animationDelay: '300ms' }} />
    </div>
  );
};
