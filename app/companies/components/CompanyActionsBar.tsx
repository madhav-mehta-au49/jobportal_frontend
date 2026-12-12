'use client';

import React, { useState, useEffect } from 'react';
import { Heart, Bookmark, Share2, Mail } from 'lucide-react';
import { useCompanyActions } from '@/hooks/useCompanies';
import { useUser } from '@/app/user/contexts/UserContext';
import { SocialShareModal } from '@/app/components/SocialShareModal';
import { toast } from 'react-hot-toast';
import ConnectButtonSimple from '@/components/ConnectButtonSimple';

interface CompanyActionsBarProps {
  companySlug: string;
  companyName: string;
  initialIsFollowing?: boolean;
  initialIsSaved?: boolean;
  isOwner?: boolean;
  employerUserId?: number;
  onFollowersUpdate?: (count: number) => void;
}

/**
 * Client component for company action buttons (Follow, Save, Share)
 * Used in ISR-converted company profile pages
 */
export function CompanyActionsBar({
  companySlug,
  companyName,
  initialIsFollowing = false,
  initialIsSaved = false,
  isOwner = false,
  employerUserId,
  onFollowersUpdate,
}: CompanyActionsBarProps) {
  const { isAuthenticated, userRole } = useUser();
  const { toggleFollowCompany, toggleSaveCompany } = useCompanyActions();
  const [showShareModal, setShowShareModal] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [isSaved, setIsSaved] = useState(initialIsSaved);
  // employer_user_id from ISR prop OR fetched client-side (ISR cache bypass)
  const [resolvedEmployerUserId, setResolvedEmployerUserId] = useState<number | null>(employerUserId ?? null);

  // Fetch employer_user_id client-side for candidates when ISR prop is missing
  useEffect(() => {
    const localRole = typeof window !== 'undefined' ? localStorage.getItem('userRole') : null;
    if ((userRole === 'candidate' || localRole === 'candidate') && !isOwner && !resolvedEmployerUserId) {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      fetch(`${API_URL}/companies/slug/${encodeURIComponent(companySlug)}`, {
        headers: { 'Accept': 'application/json' },
      })
        .then((r) => r.json())
        .then((result) => {
          const id = result?.data?.employer_user_id;
          if (id) setResolvedEmployerUserId(id);
        })
        .catch(() => {});
    }
  }, [userRole, isOwner, companySlug, resolvedEmployerUserId]);

  const handleFollow = async () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to follow companies');
      // TODO: Trigger auth modal
      return;
    }

    setIsActionLoading(true);
    try {
      const result = await toggleFollowCompany(companySlug);
      
      // Update local state
      setIsFollowing(result?.is_following ?? !isFollowing);
      
      // Update followers count if callback provided
      if (result?.followers_count !== undefined) {
        onFollowersUpdate?.(result.followers_count);
      }
      
      toast.success(isFollowing ? 'Unfollowed company' : 'Following company');
    } catch (error: any) {
      toast.error(error.message || 'Failed to update follow status');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleSave = async () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to save companies');
      return;
    }

    setIsActionLoading(true);
    try {
      const result = await toggleSaveCompany(companySlug);
      
      // Update local state
      setIsSaved(result?.is_saved ?? !isSaved);
      
      toast.success(isSaved ? 'Removed from saved' : 'Saved company');
    } catch (error: any) {
      toast.error(error.message || 'Failed to save company');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleShare = () => {
    setShowShareModal(true);
  };

  return (
    <>
      <div className="flex flex-wrap gap-3">
        {/* Follow Button */}
        <button
          onClick={handleFollow}
          disabled={isActionLoading || isOwner}
          className={`
            flex items-center gap-2 px-6 py-3 rounded-lg font-semibold
            transition-all duration-200 min-h-[44px]
            ${
              isFollowing
                ? 'bg-teal-100 text-teal-700 hover:bg-teal-200 dark:bg-teal-900 dark:text-teal-200'
                : 'bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-700 dark:hover:bg-teal-800'
            }
            ${isActionLoading || isOwner ? 'opacity-50 cursor-not-allowed' : ''}
          `}
          title={isOwner ? 'You own this company' : undefined}
        >
          <Heart className={`h-5 w-5 ${isFollowing ? 'fill-current' : ''}`} />
          <span className="hidden sm:inline">
            {isFollowing ? 'Following' : 'Follow'}
          </span>
        </button>

        {/* Save Button - Only for non-employers */}
        {userRole !== 'employer' && !isOwner && (
          <button
            onClick={handleSave}
            disabled={isActionLoading}
            className={`
              flex items-center gap-2 px-6 py-3 rounded-lg font-semibold
              transition-all duration-200 min-h-[44px]
              border border-gray-300 dark:border-gray-600
              ${
                isSaved
                  ? 'bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-900 dark:text-blue-200'
                  : 'bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700'
              }
              ${isActionLoading ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            <Bookmark className={`h-5 w-5 ${isSaved ? 'fill-current' : ''}`} />
            <span className="hidden sm:inline">
              {isSaved ? 'Saved' : 'Save'}
            </span>
          </button>
        )}

        {/* Share Button */}
        <button
          onClick={handleShare}
          className="flex items-center gap-2 px-6 py-3 rounded-lg font-semibold border border-gray-300 dark:border-gray-600 bg-white text-gray-700 hover:bg-gray-50 transition-all duration-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 min-h-[44px]"
          title="Share company profile"
        >
          <Share2 className="h-5 w-5" />
          <span className="hidden sm:inline">Share</span>
        </button>

        {/* Contact Button - Only for authenticated non-owners */}
        {isAuthenticated && !isOwner && (
          <button
            className="flex items-center gap-2 px-6 py-3 rounded-lg font-semibold border border-gray-300 dark:border-gray-600 bg-white text-gray-700 hover:bg-gray-50 transition-all duration-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 min-h-[44px]"
            title="Contact company"
          >
            <Mail className="h-5 w-5" />
            <span className="hidden sm:inline">Contact</span>
          </button>
        )}

        {/* Connect Button - Only for candidates viewing a company (not the owner) */}
        {(userRole === 'candidate') && !isOwner && resolvedEmployerUserId && (
          <ConnectButtonSimple
            targetUserId={resolvedEmployerUserId}
            targetRole="employer"
            companyName={companyName}
            className="min-h-[44px]"
          />
        )}
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <SocialShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          jobTitle={`${companyName} on JobLumin`}
          jobUrl={`https://www.joblumin.com/companies/${companySlug}`}
          companyName={companyName}
          type="company"
        />
      )}
    </>
  );
}
