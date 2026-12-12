"use client";

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiLink, FiCopy, FiCheck } from 'react-icons/fi';
import { FaWhatsapp, FaLinkedin, FaFacebook, FaTwitter } from 'react-icons/fa';
import { useToast } from './Toast';
import { generateShareText, formatWhatsAppUrl, formatLinkedInUrl, formatFacebookUrl, formatTwitterUrl } from '../utils/share';

interface SocialShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobTitle: string;
  jobUrl: string;
  companyName?: string;
  type?: 'job' | 'company' | 'candidate';
  entityId?: number; // For creating short links
  enableShortLink?: boolean; // Enable short link feature
}

export const SocialShareModal: React.FC<SocialShareModalProps> = ({
  isOpen,
  onClose,
  jobTitle,
  jobUrl,
  companyName,
  type = 'job',
  entityId,
  enableShortLink = false,
}) => {
  const { addToast } = useToast();
  // Generate share text with the correct type
  const shareText = generateShareText(jobTitle, companyName, type);
  
  // Short link state
  const [shortUrl, setShortUrl] = useState<string>('');
  const [loadingShortLink, setLoadingShortLink] = useState(false);
  const [shortLinkError, setShortLinkError] = useState<string>('');
  const [copied, setCopied] = useState(false);

  // Generate short link when modal opens
  useEffect(() => {
    if (isOpen && enableShortLink && entityId) {
      generateShortLink();
    } else {
      setShortUrl('');
      setShortLinkError('');
    }
  }, [isOpen, enableShortLink, entityId]);

  const generateShortLink = async () => {
    if (!entityId) {
      setShortLinkError('No entity ID provided');
      return;
    }

    setLoadingShortLink(true);
    setShortLinkError('');

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const response = await fetch(`${API_URL}/share/shortlink`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include', // Include httpOnly cookies
        body: JSON.stringify({
          entity_type: type,
          entity_id: entityId,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = `Failed to create short link: ${response.status}`;
        try {
          const errorData = JSON.parse(errorText) as any;
          if (errorData.message) {
            errorMessage = errorData.message;
          }
        } catch (e) {
          if (errorText) {
            errorMessage = errorText;
          }
        }
        throw new Error(errorMessage);
      }

      const data = await response.json() as { 
        success: boolean; 
        data?: { short_url: string; code: string } 
      };
      
      if (data.success && data.data?.short_url) {
        setShortUrl(data.data.short_url);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Could not create short link';
      setShortLinkError(errorMessage);
      setShortUrl('');
      
      addToast({
        type: 'error',
        title: 'Short Link Failed',
        message: errorMessage,
        duration: 5000
      });
    } finally {
      setLoadingShortLink(false);
    }
  };

  // Use short URL if available, otherwise use full URL
  const shareableUrl = shortUrl || jobUrl;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareableUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      
      const entityName = type === 'company' ? 'Company' : type === 'candidate' ? 'Profile' : 'Job';
      addToast({
        type: 'success',
        title: 'Link copied!',
        message: `${entityName} link copied to clipboard${shortUrl ? ' (short link)' : ''}`,
        duration: 2000
      });
    } catch (error) {
      logger.error('Failed to copy link:', error);
      addToast({
        type: 'error',
        title: 'Copy failed',
        message: 'Unable to copy link to clipboard',
        duration: 3000
      });
    }
  };

  const shareOptions = [
    {
      name: 'WhatsApp',
      icon: FaWhatsapp,
      color: 'hover:bg-green-100 hover:text-green-600',
      url: formatWhatsAppUrl(shareText, shareableUrl),
    },
    {
      name: 'LinkedIn',
      icon: FaLinkedin,
      color: 'hover:bg-blue-100 hover:text-blue-600',
      url: formatLinkedInUrl(shareableUrl, shareText),
    },
    {
      name: 'Facebook',
      icon: FaFacebook,
      color: 'hover:bg-blue-100 hover:text-blue-600',
      url: formatFacebookUrl(shareableUrl, shareText),
    },
    {
      name: 'Twitter',
      icon: FaTwitter,
      color: 'hover:bg-sky-100 hover:text-sky-600',
      url: formatTwitterUrl(shareText, shareableUrl, type === 'job' ? ['jobs', 'career'] : type === 'candidate' ? ['profile', 'talent'] : ['company', 'employer']),
    },
  ];

  const handleSocialShare = (url: string) => {
    window.open(url, '_blank', 'width=600,height=400,scrollbars=yes,resizable=yes');
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence mode="wait">
      <div 
        className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
        style={{ isolation: 'isolate' }}
      >
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
          style={{ pointerEvents: 'auto' }}
        />
        
        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
          className="relative bg-white rounded-lg shadow-2xl p-6 w-full max-w-md transform-gpu"
          style={{ 
            willChange: 'auto',
            backfaceVisibility: 'hidden',
            perspective: '1000px',
            pointerEvents: 'auto',
            isolation: 'isolate'
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Share {type === 'candidate' ? 'Profile' : type === 'company' ? 'Company' : 'Job'}
              </h3>
              {enableShortLink && shortUrl && (
                <p className="text-xs text-teal-600 font-medium mt-1">✨ Short link generated</p>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-full hover:bg-gray-100 transition-colors"
            >
              <FiX className="h-5 w-5 text-gray-500" />
            </button>
          </div>

          {/* Entity Info */}
          <div className="mb-6">
            <p className="text-sm text-gray-600 mb-2">
              Share this {type === 'candidate' ? 'profile' : type === 'company' ? 'company' : 'job opportunity'}:
            </p>
            <p className="font-medium text-gray-900 line-clamp-2">{jobTitle}</p>
            {companyName && (
              <p className="text-sm text-gray-500 mt-1">at {companyName}</p>
            )}
          </div>

          {/* Social Media Options */}
          <div className="space-y-3 mb-6">
            <p className="text-sm font-medium text-gray-700">Share on social media:</p>
            <div className="grid grid-cols-2 gap-3">
              {shareOptions.map((option) => {
                const IconComponent = option.icon;
                return (
                  <button
                    key={option.name}
                    onClick={() => handleSocialShare(option.url)}
                    className={`flex items-center space-x-3 p-3 rounded-lg border border-gray-200 transition-colors ${option.color}`}
                  >
                    <IconComponent className="h-5 w-5" />
                    <span className="text-sm font-medium">{option.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Copy Link */}
          <div className="border-t border-gray-200 pt-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-gray-700">Or copy link:</p>
              {enableShortLink && (
                <span className="text-xs text-gray-500">
                  {loadingShortLink ? '⏳ Generating...' : shortUrl ? '🔗 Short link' : '📎 Full link'}
                </span>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <div className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                <div className="flex items-center space-x-2">
                  <FiLink className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  <input
                    type="text"
                    value={loadingShortLink ? 'Generating short link...' : shareableUrl}
                    readOnly
                    className="bg-transparent text-sm text-gray-600 w-full outline-none"
                  />
                </div>
              </div>
              <button
                onClick={handleCopyLink}
                disabled={loadingShortLink}
                className={`px-3 py-2 rounded-lg transition-colors flex items-center space-x-1 ${
                  loadingShortLink 
                    ? 'bg-gray-300 cursor-not-allowed' 
                    : copied
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-teal-600 hover:bg-teal-700'
                } text-white`}
              >
                {copied ? (
                  <>
                    <FiCheck className="h-4 w-4" />
                    <span className="text-sm font-medium">Copied</span>
                  </>
                ) : (
                  <>
                    <FiCopy className="h-4 w-4" />
                    <span className="text-sm font-medium">Copy</span>
                  </>
                )}
              </button>
            </div>
            {shortLinkError && (
              <p className="text-xs text-amber-600 mt-2">⚠️ {shortLinkError} - using full URL</p>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
