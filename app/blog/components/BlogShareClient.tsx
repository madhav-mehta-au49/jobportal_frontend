'use client';

import React, { useState } from 'react';
import { logger } from '@/app/lib/logger';
import { Share2, Facebook, Linkedin, Twitter, Link as LinkIcon, Check } from 'lucide-react';

/**
 * Props for BlogShareClient component
 */
interface BlogShareClientProps {
  /** Blog post title for sharing */
  title: string;
  /** Full URL of the blog post */
  url: string;
  /** Optional excerpt for social sharing */
  excerpt?: string;
}

/**
 * Client component for social media sharing buttons
 * 
 * Handles:
 * - Facebook share popup
 * - LinkedIn share popup
 * - Twitter share popup
 * - Copy link to clipboard
 * - Native Web Share API (mobile)
 * 
 * @component
 */
export default function BlogShareClient({ title, url, excerpt }: BlogShareClientProps) {
  const [copied, setCopied] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);

  /**
   * Share on Facebook
   */
  const handleFacebookShare = () => {
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
    window.open(facebookUrl, '_blank', 'width=580,height=400');
  };

  /**
   * Share on LinkedIn
   */
  const handleLinkedInShare = () => {
    const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
    window.open(linkedInUrl, '_blank', 'width=580,height=400');
  };

  /**
   * Share on Twitter
   */
  const handleTwitterShare = () => {
    const text = excerpt ? `${title} - ${excerpt}` : title;
    const twitterUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
    window.open(twitterUrl, '_blank', 'width=580,height=400');
  };

  /**
   * Copy link to clipboard
   */
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      logger.error('Failed to copy link:', error);
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = url;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  /**
   * Native Web Share API (mobile)
   */
  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title,
          text: excerpt,
          url
        });
      } catch (error) {
        // User cancelled or error occurred
        logger.debug('Share cancelled or failed:', error);
      }
    } else {
      // Fallback to showing share menu
      setShowShareMenu(!showShareMenu);
    }
  };

  return (
    <div className="mt-8 pt-6 border-t border-gray-200">
      <div className="flex items-center justify-between flex-wrap gap-4">
        {/* Share Label */}
        <div className="flex items-center gap-2">
          <Share2 className="w-4 h-4 text-gray-500" />
          <span className="text-gray-600 font-medium">Share this article:</span>
        </div>

        {/* Share Buttons */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Facebook */}
          <button
            onClick={handleFacebookShare}
            className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded-lg transition-colors"
            aria-label="Share on Facebook"
          >
            <Facebook className="w-4 h-4" />
            <span className="hidden sm:inline">Facebook</span>
          </button>

          {/* LinkedIn */}
          <button
            onClick={handleLinkedInShare}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
            aria-label="Share on LinkedIn"
          >
            <Linkedin className="w-4 h-4" />
            <span className="hidden sm:inline">LinkedIn</span>
          </button>

          {/* Twitter */}
          <button
            onClick={handleTwitterShare}
            className="flex items-center gap-2 bg-sky-500 hover:bg-sky-600 text-white px-4 py-2 rounded-lg transition-colors"
            aria-label="Share on Twitter"
          >
            <Twitter className="w-4 h-4" />
            <span className="hidden sm:inline">Twitter</span>
          </button>

          {/* Copy Link */}
          <button
            onClick={handleCopyLink}
            className={`flex items-center gap-2 ${
              copied 
                ? 'bg-green-600 hover:bg-green-700' 
                : 'bg-gray-600 hover:bg-gray-700'
            } text-white px-4 py-2 rounded-lg transition-colors`}
            aria-label="Copy link to clipboard"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                <span className="hidden sm:inline">Copied!</span>
              </>
            ) : (
              <>
                <LinkIcon className="w-4 h-4" />
                <span className="hidden sm:inline">Copy Link</span>
              </>
            )}
          </button>

          {/* Native Share (Mobile) */}
          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
            <button
              onClick={handleNativeShare}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors sm:hidden"
              aria-label="Share via native share"
            >
              <Share2 className="w-4 h-4" />
              <span>More</span>
            </button>
          )}
        </div>
      </div>

      {/* Success Message for Copied Link */}
      {copied && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 text-green-800 rounded-lg text-sm">
          ✓ Link copied to clipboard!
        </div>
      )}
    </div>
  );
}
