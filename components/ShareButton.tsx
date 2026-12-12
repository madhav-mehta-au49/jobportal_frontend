'use client';

import React, { useState } from 'react';
import { logger } from '@/app/lib/logger';
import { Share2, Link2, Copy, Check } from 'lucide-react';

interface ShareButtonProps {
  entityType: 'job' | 'company' | 'candidate';
  entityId: number;
  variant?: 'icon' | 'button' | 'minimal';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  onShare?: (shortUrl: string) => void;
}

const ShareButton: React.FC<ShareButtonProps> = ({
  entityType,
  entityId,
  variant = 'button',
  size = 'md',
  className = '',
  onShare,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [shortUrl, setShortUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleShare = async () => {
    if (shortUrl) {
      setIsOpen(true);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/share/shortlink', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include', // Include httpOnly cookies
        body: JSON.stringify({
          entity_type: entityType,
          entity_id: entityId,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to create short link');
      }

      const shortUrl = data.data.short_url;
      setShortUrl(shortUrl);
      setIsOpen(true);

      if (onShare) {
        onShare(shortUrl);
      }

      // Track analytics
      if (window.gtag) {
        window.gtag('event', 'shortlink_created', {
          entity_type: entityType,
          entity_id: entityId,
          short_url: shortUrl,
        });
      }

    } catch (err: any) {
      logger.error('Failed to create short link:', err);
      setError(err.message || 'Failed to create share link');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!shortUrl) return;

    try {
      await navigator.clipboard.writeText(shortUrl);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);

      // Track analytics
      if (window.gtag) {
        window.gtag('event', 'shortlink_copied', {
          entity_type: entityType,
          entity_id: entityId,
          short_url: shortUrl,
        });
      }
    } catch (err) {
      logger.error('Failed to copy:', err);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setError(null);
  };

  // Size classes
  const sizeClasses = {
    sm: 'text-sm px-2 py-1',
    md: 'text-base px-3 py-2',
    lg: 'text-lg px-4 py-3',
  };

  // Icon size
  const iconSize = {
    sm: 14,
    md: 16,
    lg: 20,
  }[size];

  // Render button based on variant
  const renderButton = () => {
    switch (variant) {
      case 'icon':
        return (
          <button
            onClick={handleShare}
            disabled={isLoading}
            className={`p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors ${className}`}
            title="Share"
            aria-label="Share"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-300 border-t-blue-600"></div>
            ) : (
              <Share2 size={iconSize} className="text-gray-600 dark:text-gray-400" />
            )}
          </button>
        );

      case 'minimal':
        return (
          <button
            onClick={handleShare}
            disabled={isLoading}
            className={`flex items-center gap-1 text-gray-600 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 transition-colors ${className}`}
            aria-label="Share"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-300 border-t-blue-600"></div>
            ) : (
              <>
                <Share2 size={iconSize} />
                <span className="text-sm">Share</span>
              </>
            )}
          </button>
        );

      default: // 'button'
        return (
          <button
            onClick={handleShare}
            disabled={isLoading}
            className={`flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses[size]} ${className}`}
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                <span>Loading...</span>
              </>
            ) : (
              <>
                <Share2 size={iconSize} />
                <span>Share</span>
              </>
            )}
          </button>
        );
    }
  };

  return (
    <>
      {renderButton()}

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Link2 size={20} className="text-blue-600" />
                Share Link
              </h3>
              <button
                onClick={handleClose}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                ✕
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
                {error}
              </div>
            )}

            {shortUrl && (
              <>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  Share this short link with others:
                </p>

                <div className="flex items-center gap-2 mb-4">
                  <div className="flex-1 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-900 dark:text-gray-100 truncate">
                    {shortUrl}
                  </div>
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                  >
                    {isCopied ? (
                      <>
                        <Check size={16} />
                        <span className="text-sm">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy size={16} />
                        <span className="text-sm">Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
                  <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                    This short link will redirect to the full URL
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default ShareButton;
