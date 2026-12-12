import React, { useState, useEffect, memo } from 'react';
import { logger } from '@/app/lib/logger';
import SafeImage from '@/components/SafeImage';
import { 
  BuildingIcon, 
  BookmarkIcon, 
  ShareIcon,
  HeartIcon
} from 'lucide-react';
import { PlaceholderLogo } from '@/app/components/PlaceholderLogo';
import { useCompanyActions } from '../../../../hooks/useCompanies';
import { useToast } from '../../../components/Toast';
import { SocialShareModal } from '../../../components/SocialShareModal';
import { StarRating } from '@/app/components/ui/StarRating';
import { useUser } from '../../../user/contexts/UserContext';
import { generateCompanyUrl } from '../../../utils/share';

interface CompanyCardProps {
  id: number;
  name: string;
  description: string;
  industry: string;
  logoUrl?: string;
  location: string;
  hashtags: string[];
  slug: string; // Add slug for API calls
  is_following?: boolean; // Add this
  is_saved?: boolean; // Add this
  rating?: number;
  totalReviews?: number;
  isFollowing?: boolean;
  isSaved?: boolean;
  onBookmark?: () => void;
  onShare?: () => void;
  onViewProfile?: () => void;
  onActionComplete?: () => void; // Add callback for when actions complete
}

export const CompanyCard: React.FC<CompanyCardProps> = ({
  id,
  name,
  description,
  industry,
  logoUrl,
  location,
  hashtags,
  slug,
  is_following: propIsFollowing,
  is_saved: propIsSaved,
  rating,
  totalReviews,
  isFollowing: propIsFollowing2 = false,
  isSaved: propIsSaved2 = false,
  onBookmark,
  onShare,
  onViewProfile,
  onActionComplete
}) => {
  const { addToast } = useToast();
  const { userRole } = useUser();
  const {
    toggleFollowCompany,
    toggleSaveCompany,
    shareCompany,
    isCompanyFollowed,
    isCompanySaved,
    loading: actionsLoading,
    updateCompanyState
  } = useCompanyActions();

  const [actionLoading, setActionLoading] = useState({
    follow: false,
    save: false
  });

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  // Use hook state directly (same pattern as JobCard)
  const isFollowing = isCompanyFollowed(slug);
  const isSaved = isCompanySaved(slug);

  // Sync prop state with hook state on mount/changes
  useEffect(() => {
    if (propIsFollowing !== undefined || propIsSaved !== undefined) {
      updateCompanyState(slug, propIsFollowing, propIsSaved);
    }
  }, [slug, propIsFollowing, propIsSaved, updateCompanyState]);

  const handleFollow = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setActionLoading(prev => ({ ...prev, follow: true }));
    try {
      const wasFollowing = isFollowing;
      await toggleFollowCompany(slug);

      addToast({
        type: 'success',
        title: wasFollowing ? 'Company unfollowed' : 'Company followed!',
        message: wasFollowing ? 'Removed from your followed companies' : 'Added to your followed companies',
        duration: 3000
      });
      
      // Trigger refresh of parent component
      onActionComplete?.();
    } catch (error: any) {
      logger.error('Failed to toggle follow:', error);
      // Error handling now done by centralized interceptors
      addToast({
        type: 'error',
        title: 'Failed to follow company',
        message: 'Please try again later',
        duration: 4000
      });
    } finally {
      setActionLoading(prev => ({ ...prev, follow: false }));
    }
  };

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setActionLoading(prev => ({ ...prev, save: true }));
    try {
      const wasSaved = isSaved;
      const result = await toggleSaveCompany(slug);

      // Determine the correct message based on the API response
      const nowSaved = result?.is_saved === true;
      
      addToast({
        type: 'success',
        title: nowSaved ? 'Company saved!' : 'Company removed from saved',
        message: nowSaved ? 'Added to your saved companies' : 'Removed from your saved companies',
        duration: 3000
      });
      
      // Trigger refresh of parent component
      onActionComplete?.();
    } catch (error: any) {
      logger.error('Failed to toggle save:', error);
      // Error handling now done by centralized interceptors
      addToast({
        type: 'error',
        title: 'Failed to save company',
        message: 'Please try again later',
        duration: 4000
      });
    } finally {
      setActionLoading(prev => ({ ...prev, save: false }));
    }
  };

  const handleShare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsShareModalOpen(true);
  };
  return (
    <div className="bg-white rounded-xl border border-gray-200 hover:border-teal-300 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden">
      <div className="p-4 sm:p-6">
        {/* Header Section - Logo, Name, and Basic Info */}
        <div className="flex items-start gap-3 sm:gap-4 mb-4">
          {/* Company Logo */}
          <div className="flex-shrink-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded-lg sm:rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
              {logoUrl ? (
                <SafeImage
                  src={logoUrl}
                  alt={`${name} logo`}
                  width={80}
                  height={80}
                  className="w-full h-full object-cover"
                  fallback="/placeholder-logo.png"
                />
              ) : null}
              <PlaceholderLogo 
                name={name} 
                className={`w-full h-full ${logoUrl ? 'hidden' : ''}`}
                width={80}
                height={80}
              />
            </div>
          </div>
          
          {/* Company Details */}
          <div className="flex-1 min-w-0">
            <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-1 line-clamp-1">{name}</h3>
            <p className="text-sm text-teal-600 font-medium mb-1">{industry}</p>
            <p className="text-sm text-gray-500 mb-2">{location}</p>
            
            {/* Rating */}
            {rating !== undefined && (
              <div className="flex items-center gap-2">
                <StarRating 
                  rating={rating} 
                  size="sm" 
                  showRating={true}
                  className=""
                />
                {totalReviews && (
                  <span className="text-xs text-gray-500">({totalReviews} reviews)</span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Industry Tags */}
        <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-3 sm:mb-4">
          {Array.isArray(hashtags) && hashtags.length > 0 ? (
            hashtags.slice(0, 3).map((hashtag) => (
              <span 
                key={`${id}-hashtag-${hashtag}`}
                className="px-2 sm:px-3 py-1 text-xs font-medium text-teal-700 bg-teal-50 rounded-full"
              >
                #{hashtag}
              </span>
            ))
          ) : (
            <span className="px-2 sm:px-3 py-1 text-xs font-medium text-teal-700 bg-teal-50 rounded-full">
              #{industry}
            </span>
          )}
          {Array.isArray(hashtags) && hashtags.length > 3 && (
            <span className="px-2 sm:px-3 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded-full">
              +{hashtags.length - 3} more
            </span>
          )}
        </div>
        
        {/* Description */}
        <p className="text-gray-600 text-sm sm:text-base line-clamp-2 mb-4 sm:mb-6 leading-relaxed">{description}</p>
        
        {/* Action Buttons */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {/* Only show save button for non-employers */}
            {userRole !== 'employer' && (
              <button 
                onClick={handleSave}
                disabled={actionLoading.save || actionsLoading}
                className={`p-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${isSaved 
                  ? 'text-teal-600 bg-teal-50' 
                  : 'text-gray-500 hover:text-teal-600 hover:bg-teal-50'
                }`}
                title={isSaved ? "Saved" : "Save"}
                aria-label={isSaved ? "Remove from saved" : "Save company"}
              >
                <BookmarkIcon className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
              </button>
            )}
            <button 
              onClick={handleShare}
              className="p-2 rounded-lg text-gray-500 hover:text-teal-600 hover:bg-teal-50 transition-colors"
              title="Share"
              aria-label="Share company"
            >
              <ShareIcon className="w-4 h-4" />
            </button>
            <button
              onClick={handleFollow}
              disabled={actionLoading.follow || actionsLoading}
              className={`flex items-center gap-1 px-3 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium ${
                isFollowing 
                  ? 'bg-teal-50 text-teal-700 border border-teal-300' 
                  : 'bg-gray-50 text-gray-700 border border-gray-300 hover:bg-gray-100'
              }`}
              aria-label={isFollowing ? "Unfollow company" : "Follow company"}
            >
              <HeartIcon className={`w-4 h-4 ${isFollowing ? 'fill-current text-teal-500' : ''}`} />
              <span>{isFollowing ? 'Following' : 'Follow'}</span>
            </button>
          </div>
          
          <button
            onClick={onViewProfile}
            className="flex items-center gap-1.5 px-3 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors text-sm font-medium whitespace-nowrap"
            aria-label="View company profile"
          >
            <BuildingIcon className="w-4 h-4" />
            <span>View Profile</span>
          </button>
        </div>
      </div>
      
      {/* Social Share Modal */}
      <SocialShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        jobTitle={`${name} - Company Profile`}
        jobUrl={generateCompanyUrl(id, slug)}
        companyName={name}
        type="company"
        entityId={id}
        enableShortLink={true}
      />
    </div>
  );
};

// Custom comparison function for React.memo
const arePropsEqual = (prevProps: CompanyCardProps, nextProps: CompanyCardProps): boolean => {
  // Compare critical properties that affect rendering
  return (
    prevProps.id === nextProps.id &&
    prevProps.name === nextProps.name &&
    prevProps.is_following === nextProps.is_following &&
    prevProps.is_saved === nextProps.is_saved &&
    prevProps.isFollowing === nextProps.isFollowing &&
    prevProps.isSaved === nextProps.isSaved &&
    prevProps.rating === nextProps.rating &&
    prevProps.totalReviews === nextProps.totalReviews &&
    prevProps.onBookmark === nextProps.onBookmark &&
    prevProps.onShare === nextProps.onShare &&
    prevProps.onViewProfile === nextProps.onViewProfile &&
    prevProps.onActionComplete === nextProps.onActionComplete
  );
};

export default memo(CompanyCard, arePropsEqual);
