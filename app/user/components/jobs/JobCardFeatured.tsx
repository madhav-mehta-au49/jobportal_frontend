import React, { useState, memo, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { JobListing } from '@/app/user/types/jobs';
import { Briefcase, Clock, Globe, Calendar, Bookmark, Heart, Share2 } from 'lucide-react';
import { formatSalary } from '@/app/utils/currency';
import { useRouter } from 'next/navigation';
import { useJobActions } from '@/hooks/jobs';
import { useToast } from '../../../components/Toast';
import { SocialShareModal } from '../../../components/SocialShareModal';
import { formatImageUrl } from "@/app/utils/url-helpers";
import CompanyLogo from '@/components/CompanyLogo';
import { useUser } from '@/app/user/contexts/UserContext';
import { generateJobUrl } from "@/app/utils/share";

// Helper function to format experience level for display
const formatExperienceLevel = (experienceLevel: string | null | undefined): string => {
  if (!experienceLevel) return '';
  
  const level = experienceLevel.toLowerCase().trim();
  
  // Handle fresher case
  if (level === 'fresher') {
    return 'Fresher';
  }
  
  // Handle years format (e.g., "3 years" or "5 years")
  if (level.includes('years')) {
    const match = level.match(/(\d+(?:\.\d+)?)\s*years?/);
    if (match) {
      const years = match[1];
      return `${years} years of experience`;
    }
  }
  
  // Handle numeric values without "years" (e.g., just "3")
  const numericMatch = level.match(/^(\d+(?:\.\d+)?)$/);
  if (numericMatch) {
    const years = numericMatch[1];
    return `${years} years of experience`;
  }
  
  // For any other case, capitalize and return as is
  return experienceLevel.charAt(0).toUpperCase() + experienceLevel.slice(1);
};

interface JobCardFeaturedProps {
  job: JobListing;
}

const JobCardFeatured: React.FC<JobCardFeaturedProps> = ({ job }) => {
  const router = useRouter();
  const { addToast } = useToast();
  const { isAuthenticated, userRole } = useUser();
  const {
    toggleLikeJob,
    toggleSaveJob,
    isJobLiked,
    isJobSaved,
    getLikesCount,
    loading: actionsLoading
  } = useJobActions();

  const [actionLoading, setActionLoading] = useState({
    like: false,
    save: false
  });

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const handleViewJob = useCallback(() => {
    // Create slug from title
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const jobUrl = `/jobs/${id}/${slug}`;
    if (!isAuthenticated) {
      router.push(`/login?redirect=${jobUrl}`);
    } else {
      router.push(jobUrl);
    }
  }, [title, id, isAuthenticated, router]);

  const {
    title,
    salary_range,
    salary_min,
    salary_max,
    currency = 'INR',
    location_type,
    job_type,
    location,
    experience_level,
    company,
    category,
    id,
    is_saved,
    featured,
  } = job;

  const logo = formatImageUrl(company.logo_url);

  // Salary display using utility for real formatting
  const salaryDisplay = formatSalary(salary_min, salary_max, currency);

  const getLocationText = () => {
    if (location_type === 'remote') return 'Work from anywhere';
    if (location_type === 'hybrid') return `${location} (Hybrid)`;
    return location || 'Onsite';
  };

  // Get current state values
  const liked = isJobLiked(id);
  const saved = isJobSaved(id);
  const likesCount = getLikesCount(id);

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setActionLoading(prev => ({ ...prev, like: true }));
    try {
      const wasLiked = liked;
      await toggleLikeJob(id);

      addToast({
        type: 'success',
        title: wasLiked ? 'Job unliked' : 'Job liked!',
        message: wasLiked ? 'Removed from your liked jobs' : 'Added to your liked jobs',
        duration: 3000
      });
    } catch (error: any) {
      logger.error('Failed to toggle like:', error);
      // Centralized error handling interceptors handle 401 errors automatically
      addToast({
        type: 'error',
        title: 'Failed to like job',
        message: 'Please try again later',
        duration: 4000
      });
    } finally {
      setActionLoading(prev => ({ ...prev, like: false }));
    }
  };

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setActionLoading(prev => ({ ...prev, save: true }));
    try {
      const wasSaved = saved;
      await toggleSaveJob(id);

      addToast({
        type: 'success',
        title: wasSaved ? 'Job removed from saved' : 'Job saved!',
        message: wasSaved ? 'Removed from your saved jobs' : 'Added to your saved jobs',
        duration: 3000
      });
    } catch (error: any) {
      logger.error('Failed to toggle save:', error);
      // Centralized error handling interceptors handle 401 errors automatically
      addToast({
        type: 'error',
        title: 'Failed to save job',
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
    <div className="w-full sm:w-[360px] bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between relative space-y-3 min-h-[380px] sm:min-h-[400px] m-1">
      {/* Featured Badge */}
      {featured && (
        <span className="absolute top-2 sm:top-3 right-2 sm:right-3 bg-yellow-100 text-yellow-800 text-xs font-semibold px-2 sm:px-3 py-1 rounded-full flex items-center gap-1 z-10">
          <span className="mr-1">⭐</span> Featured
        </span>
      )}
      {/* Logo & Company */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        <CompanyLogo 
          logo_url={company.logo_url}
          company_name={company.name}
          size="md"
          className="flex-shrink-0"
        />
        <h3 className="text-base sm:text-lg font-bold text-teal-600 line-clamp-1">{company.name}</h3>
      </div>

      {/* Tags */}
      <div className="flex flex-wrap gap-1.5 sm:gap-2 text-xs sm:text-sm font-normal text-black">
        {/* Only show category if present */}
        {category?.name && (
          <span className="bg-purple-100 text-purple-700 px-2 py-[2px] rounded line-clamp-1">{category.name}</span>
        )}
        {/* Only show experience level if present */}
        {experience_level && (
          <span className="bg-gray-100 text-gray-700 px-2 py-[2px] rounded capitalize line-clamp-1">{formatExperienceLevel(experience_level)}</span>
        )}
        {/* Only show industry if present */}
        {company.industry && (
          <span className="bg-teal-100 text-teal-800 px-2 py-[2px] rounded line-clamp-1">{company.industry}</span>
        )}
        {/* Only show Urgent if job.urgent is true */}
        {job.urgent === true && (
          <span className="bg-red-100 text-red-800 px-2 py-[2px] rounded flex items-center gap-1">🔥 Urgent</span>
        )}
      </div>

      {/* Title + Salary */}
      <div className="space-y-1">
        <h2 className="text-lg sm:text-xl font-bold leading-snug text-black line-clamp-2">{title}</h2>
        <p className="text-sm sm:text-base font-semibold text-gray-800">{salaryDisplay}</p>
      </div>

      {/* Job Details List */}
      <ul className="text-xs sm:text-sm text-gray-600 space-y-1 sm:space-y-1.5">
        {location && (
          <li className="flex items-center space-x-2">
            <Globe size={14} className="text-gray-500 flex-shrink-0" />
            <span className="line-clamp-1">{location}</span>
          </li>
        )}
        {job_type && (
          <li className="flex items-center space-x-2">
            <Clock size={14} className="text-gray-500 flex-shrink-0" />
            <span className="line-clamp-1">{job_type.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</span>
          </li>
        )}
        {location_type && (
          <li className="flex items-center space-x-2">
            <Briefcase size={14} className="text-gray-500 flex-shrink-0" />
            <span className="line-clamp-1">{location_type === 'onsite' ? 'Onsite' : location_type.charAt(0).toUpperCase() + location_type.slice(1)}</span>
          </li>
        )}
      </ul>

      {/* Action Buttons - Like, Save, Share & View Job */}
      <div className="flex items-center gap-1.5 sm:gap-2 mt-auto w-full">
        <button
          onClick={handleLike}
          disabled={actionLoading.like || actionsLoading}
          className={`p-1.5 sm:p-2 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${liked
              ? 'text-red-500 bg-red-50'
              : 'text-gray-500 hover:text-red-500 hover:bg-red-50'
            }`}
          aria-label={liked ? "Unlike job" : "Like job"}
        >
          <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
        </button>
        {/* Only show save button for non-employers */}
        {userRole !== 'employer' && (
          <button
            onClick={handleSave}
            disabled={actionLoading.save || actionsLoading}
            className={`p-1.5 sm:p-2 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${saved
                ? 'text-teal-500 bg-teal-50'
                : 'text-gray-500 hover:text-teal-500 hover:bg-teal-50'
              }`}
            aria-label={saved ? "Unsave job" : "Save job"}
          >
            <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />
          </button>
        )}
        <button
          onClick={handleShare}
          className="p-1.5 sm:p-2 rounded-full text-gray-500 hover:text-blue-500 hover:bg-blue-50 transition-colors"
          aria-label="Share job"
        >
          <Share2 size={16} />
        </button>
        <button
          className="flex-1 bg-black text-white py-2 sm:py-2.5 rounded-full text-xs sm:text-sm font-medium hover:bg-gray-900 transition"
          onClick={handleViewJob}
        >
          View job ↗
        </button>
      </div>
      
      {/* Social Share Modal */}
      <SocialShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        jobTitle={title}
        jobUrl={generateJobUrl(id, title)}
        companyName={company.name}
        type="job"
        entityId={typeof id === 'number' ? id : parseInt(id)}
        enableShortLink={true}
      />
    </div>
  );
};

// Custom comparison function for React.memo
const arePropsEqual = (prevProps: JobCardFeaturedProps, nextProps: JobCardFeaturedProps): boolean => {
  const prevJob = prevProps.job;
  const nextJob = nextProps.job;

  // Compare critical properties
  return (
    prevJob.id === nextJob.id &&
    prevJob.title === nextJob.title &&
    prevJob.company?.id === nextJob.company?.id &&
    prevJob.is_liked === nextJob.is_liked &&
    prevJob.is_saved === nextJob.is_saved &&
    prevJob.likes_count === nextJob.likes_count
  );
};

export default memo(JobCardFeatured, arePropsEqual);
