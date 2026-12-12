import { useRouter } from "next/navigation";
import { logger } from '@/app/lib/logger';
import React, { useState, useEffect, memo } from "react";
import Image from "next/image";
import Link from "next/link";
import { FiBookmark, FiShare2, FiThumbsUp, FiSend, FiMapPin, FiBell } from "react-icons/fi";
import { useJobActions } from "@/hooks/jobs";
import { JobListing } from "../../types/jobs";
import { useToast } from "../../../components/Toast";
import { SocialShareModal } from "../../../components/SocialShareModal";
import JobAlertWidget from "@/components/widgets/JobAlertWidget";
import toast from 'react-hot-toast';
import { useUser } from "@/app/user/contexts/UserContext";
import { toastDeduplicator, toastIds, globalToastHandler } from '@/app/utils/toastDeduplicator';
import CompanyLogo from "@/components/CompanyLogo";
import { formatImageUrl } from "@/app/utils/url-helpers";
import { formatSalary } from "@/app/utils/currency";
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

// Helper function to normalize required_skills (array | JSON string | null)
const getSkills = (skills: any): string[] => {
  if (!skills) return [];
  if (Array.isArray(skills)) return skills.map((skill) => String(skill));
  if (typeof skills === 'string') {
    try {
      const parsed = JSON.parse(skills);
      return Array.isArray(parsed) ? parsed.map((skill) => String(skill)) : [skills];
    } catch {
      return [skills];
    }
  }
  return [];
};

interface JobCardProps {
  job?: JobListing;
  onApplyClick?: (job: JobListing) => void;
}

const JobListingCard = ({ job, onApplyClick }: JobCardProps) => {
  const router = useRouter();
  const { addToast } = useToast();
  const { isAuthenticated, userRole } = useUser();
  const skills = getSkills(job?.required_skills);
  const {
    likeJob,
    unlikeJob,
    toggleLikeJob,
    isJobLiked,
    getLikesCount,
    saveJob,
    unsaveJob,
    toggleSaveJob,
    isJobSaved,
    loading,
    error
  } = useJobActions();

  const [actionLoading, setActionLoading] = useState<{
    like: boolean;
    save: boolean;
    apply: boolean;
  }>({
    like: false,
    save: false,
    apply: false
  });

  const [showJobAlert, setShowJobAlert] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [localHasApplied, setLocalHasApplied] = useState(job?.has_applied || false);

  // Listen for application status changes from other components
  useEffect(() => {
    if (!job) return;
    
    const handleJobApplicationSubmitted = (event: CustomEvent) => {
      if (job && event.detail.jobId && event.detail.jobId.toString() === job.id.toString()) {
        setLocalHasApplied(true);
        setActionLoading(prev => ({ ...prev, apply: false }));
      }
    };

    const handleJobApplicationFailed = (event: CustomEvent) => {
      if (job && event.detail.jobId && event.detail.jobId.toString() === job.id.toString()) {
        // Reset the button if application failed
        setLocalHasApplied(job.has_applied || false);
        setActionLoading(prev => ({ ...prev, apply: false }));
      }
    };

    const handleJobApplicationStarted = (event: CustomEvent) => {
      if (job && event.detail.jobId && event.detail.jobId.toString() === job.id.toString()) {
        // Set loading state when application starts
        setActionLoading(prev => ({ ...prev, apply: true }));
      }
    };

    window.addEventListener('jobApplicationSubmitted', handleJobApplicationSubmitted as EventListener);
    window.addEventListener('jobApplicationFailed', handleJobApplicationFailed as EventListener);
    window.addEventListener('jobApplicationStarted', handleJobApplicationStarted as EventListener);
    
    return () => {
      window.removeEventListener('jobApplicationSubmitted', handleJobApplicationSubmitted as EventListener);
      window.removeEventListener('jobApplicationFailed', handleJobApplicationFailed as EventListener);
      window.removeEventListener('jobApplicationStarted', handleJobApplicationStarted as EventListener);
    };
  }, [job?.id, job?.has_applied]);

  // Update local state when job prop changes
  useEffect(() => {
    if (job) {
      setLocalHasApplied(job.has_applied || false);
    }
  }, [job?.has_applied]);

  // Early return if job is not provided (AFTER all hooks)
  if (!job || !job.id) {
    return null;
  }

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setActionLoading(prev => ({ ...prev, like: true }));
    try {
      const wasLiked = isJobLiked(job.id);
      await toggleLikeJob(job.id);
      
      // Show success notification
      addToast({
        type: 'success',
        title: wasLiked ? 'Job unliked' : 'Job liked!',
        message: wasLiked ? 'Removed from your liked jobs' : 'Added to your liked jobs',
        duration: 3000
      });
    } catch (error: any) {
      logger.error('Failed to toggle like:', error);
      // Error handling now done by centralized interceptors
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

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setActionLoading(prev => ({ ...prev, save: true }));
    try {
      const wasSaved = isJobSaved(job.id);
      await toggleSaveJob(job.id);
      
      // Show success notification
      addToast({
        type: 'success',
        title: wasSaved ? 'Job removed from saved' : 'Job saved!',
        message: wasSaved ? 'Removed from your saved jobs' : 'Added to your saved jobs',
        duration: 3000
      });
    } catch (error: any) {
      logger.error('Failed to toggle save:', error);
      // Error handling now done by centralized interceptors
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
    try {
      e.preventDefault();
      e.stopPropagation();
      
      if (!job || !job.id) {
        addToast({
          type: 'error',
          title: 'Share Error',
          message: 'Job data is not available',
          duration: 3000
        });
        return;
      }
      
      setShowShareModal(true);
    } catch (error) {
      addToast({
        type: 'error',
        title: 'Share Error',
        message: 'Failed to open share dialog',
        duration: 3000
      });
    }
  };

  const handleApplyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Prevent multiple clicks while processing
    if (actionLoading.apply) {
      logger.debug('Apply already in progress, ignoring click');
      return;
    }
    
    // Check if user is an employer
    if (isAuthenticated && userRole === 'employer') {
      // For employers, navigate to job detail page instead of applying
      const jobSlug = job?.title
        ?.toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
      router.push(`/jobs/${job?.id}/${jobSlug}`);
      return;
    }
    
    // Check if already applied
    if (localHasApplied) {
      // Don't show toast here - let AutoApplyHandler handle the messaging
      // This prevents duplicate toasts when AutoApplyHandler also shows "already applied"
      logger.debug('JobCard: User already applied, skipping duplicate toast');
      return;
    }
    
    // Set loading state immediately to prevent double clicks
    setActionLoading(prev => ({ ...prev, apply: true }));
    
    // Call the parent's onApplyClick handler without changing state
    // State will be updated only after successful application via event listener
    if (job) {
      onApplyClick?.(job);
    }
  };

  const handleJobAlert = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowJobAlert(!showJobAlert);
  };

  // Get the formatted salary to display
  const getSalaryDisplay = () => {
    // First try to use the pre-formatted salary_range from backend
    if (job?.salary_range) {
      return job.salary_range;
    }
    // Fallback to formatting the salary ourselves with proper currency
    return formatSalary(job?.salary_min, job?.salary_max, job?.currency || 'INR');
  };

  const liked = isJobLiked(job?.id);
  const saved = isJobSaved(job?.id);
  // Get count from hook state, fall back to job prop only if hook has no data
  const hookLikesCount = getLikesCount(job?.id);
  const likesCount = hookLikesCount !== undefined ? hookLikesCount : (job?.likes_count || 0);

  return (
    <div 
      className="bg-white border border-gray-200 rounded-lg p-6 w-full h-full min-h-[280px] hover:shadow-lg hover:shadow-teal-50 hover:border-teal-200 transition-all duration-200 relative
                 max-md:p-4 max-md:min-h-[240px] job-card"
      data-testid="job-card"
    >
      {/* Job Header */}
      <div className="mb-4">
        {/* Company Logo and Job Title in same line */}
        <div className="flex items-start gap-3 mb-3">
          <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0 border border-gray-200">
            <CompanyLogo
              logo_url={job?.company?.logo_url}
              company_name={job?.company?.name}
              size="md"
              className="rounded-lg"
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <h2 className="text-xl font-bold text-gray-900 max-md:text-lg leading-tight flex-1">
                {job?.title}
              </h2>
              {/* Urgent and Featured tags beside job title */}
              <div className="flex gap-1 flex-shrink-0">
                {job?.urgent && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                    🔥 Urgent
                  </span>
                )}
                {job?.featured && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                    ⭐ Featured
                  </span>
                )}
              </div>
            </div>
            <p className="text-sm text-gray-600 font-medium">{job?.company?.name} • {job?.location}</p>
          </div>
        </div>

        {/* Salary Display */}
        <div className="mb-3">
          {getSalaryDisplay() && (
            <p className="text-lg font-bold text-teal-600">{getSalaryDisplay()}</p>
          )}
        </div>
      </div>

      {/* Job Description */}
      <p className="text-sm text-gray-600 line-clamp-3 mb-4">
        {job?.description}
      </p>

      {/* Job Details Tags */}
      <div className="flex flex-wrap gap-2 mb-4">
        {job?.category?.name && (
          <span className="px-2.5 py-1 bg-orange-50 text-orange-700 text-xs font-medium rounded-full">
            {job.category.name}
          </span>
        )}
        <span className="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-full capitalize">
          {job?.job_type?.replace('-', ' ')}
        </span>
        <span className="px-2.5 py-1 bg-green-50 text-green-700 text-xs font-medium rounded-full capitalize">
          {job?.location_type}
        </span>
        <span className="px-2.5 py-1 bg-purple-50 text-purple-700 text-xs font-medium rounded-full capitalize">
          {formatExperienceLevel(job?.experience_level)}
        </span>
        
        {/* Skills */}
        {skills.slice(0, 3).map((skill, index) => (
          <span key={index} className="px-2.5 py-1 bg-teal-50 text-teal-700 text-xs font-medium rounded-full">
            {skill}
          </span>
        ))}
        {skills.length > 3 && (
          <span className="px-2.5 py-1 bg-gray-50 text-gray-700 text-xs font-medium rounded-full">
            +{skills.length - 3} more
          </span>
        )}
      </div>

      {/* Posted Date */}
      <div className="flex items-center text-xs text-gray-500 mb-6">
        <FiMapPin className="mr-1 text-teal-500 w-3 h-3" />
        <span>Posted {new Date(job?.posted_date || job?.created_at).toLocaleDateString()}</span>
      </div>

      {/* Actions Footer */}
      <div className="flex justify-between items-center mt-auto pt-4 border-t border-gray-100">
        <div className="flex space-x-3">
          <button
            onClick={handleLike}
            disabled={actionLoading.like || loading}
            className={`flex items-center space-x-1 p-2 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              liked ? 'bg-teal-50 text-teal-600' : 'text-gray-500'
            }`}
            aria-label={liked ? "Unlike job" : "Like job"}
          >
            <FiThumbsUp className={`h-4 w-4 transition-colors ${liked ? 'fill-current' : ''}`} />
            <span className="text-xs font-medium">{likesCount}</span>
          </button>
          
          {userRole !== 'employer' && (
            <button
              onClick={handleBookmark}
              disabled={actionLoading.save || loading}
              className={`p-2 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                saved ? 'bg-teal-50 text-teal-600' : 'text-gray-500'
              }`}
              aria-label={saved ? "Unsave job" : "Save job"}
            >
              <FiBookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
            </button>
          )}
          
          <button
            onClick={handleShare}
            disabled={loading}
            className="p-2 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-gray-500"
            aria-label="Share job"
            data-share-modal="true"
          >
            <FiShare2 className="h-4 w-4" />
          </button>
          
          {userRole !== 'employer' && (
            <button
              onClick={handleJobAlert}
              className={`p-2 rounded-lg hover:bg-gray-50 transition-colors ${
                showJobAlert ? 'bg-blue-50 text-blue-600' : 'text-gray-500'
              }`}
              aria-label="Create job alert"
            >
              <FiBell className="h-4 w-4" />
            </button>
          )}
        </div>
        
        <button
          onClick={handleApplyNow}
          disabled={localHasApplied || actionLoading.apply}
          className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm transition-colors ${
            localHasApplied 
              ? 'text-green-700 bg-green-100 border-green-300 cursor-not-allowed'
              : actionLoading.apply
              ? 'text-gray-600 bg-gray-100 border-gray-300 cursor-not-allowed'
              : isAuthenticated && userRole === 'employer'
              ? 'text-teal-700 bg-teal-100 border-teal-300 hover:bg-teal-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500'
              : 'text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500'
          } max-md:w-full max-md:justify-center max-md:text-xs max-md:px-3 max-md:py-2`}
          title={
            localHasApplied 
              ? 'Already applied to this job' 
              : actionLoading.apply 
              ? 'Submitting application...' 
              : isAuthenticated && userRole === 'employer'
              ? 'View job details'
              : 'Apply to this job'
          }
        >
          {localHasApplied 
            ? '✅ Applied' 
            : actionLoading.apply 
            ? '⏳ Applying...' 
            : isAuthenticated && userRole === 'employer'
            ? 'View Job'
            : 'Apply Now'
          }
        </button>
      </div>

      {/* Job Alert Widget - conditionally rendered only for non-employers */}
      {userRole !== 'employer' && showJobAlert && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <JobAlertWidget 
            jobId={job?.id}
            jobTitle={job?.title}
            variant="compact"
            fullWidth={true}
          />
        </div>
      )}

      {/* Social Share Modal */}
      {showShareModal && job && job.id && (
        <SocialShareModal
          isOpen={true}
          onClose={() => setShowShareModal(false)}
          jobTitle={job.title || 'Job Opportunity'}
          jobUrl={generateJobUrl(job.id, job.title || '')}
          companyName={job.company?.name || ''}
          type="job"
          entityId={typeof job.id === 'number' ? job.id : parseInt(job.id)}
          enableShortLink={true}
        />
      )}
    </div>
  );
};

// Custom comparison function for React.memo
// Only re-render if job data or callback functions change
const arePropsEqual = (prevProps: JobCardProps, nextProps: JobCardProps): boolean => {
  // If job objects are the same reference, props are equal
  if (prevProps.job === nextProps.job && prevProps.onApplyClick === nextProps.onApplyClick) {
    return true;
  }

  // If one is undefined and the other isn't, they're not equal
  if (!prevProps.job || !nextProps.job) {
    return prevProps.job === nextProps.job;
  }

  // Compare critical job properties that affect rendering
  return (
    prevProps.job.id === nextProps.job.id &&
    prevProps.job.title === nextProps.job.title &&
    prevProps.job.company?.id === nextProps.job.company?.id &&
    prevProps.job.is_liked === nextProps.job.is_liked &&
    prevProps.job.is_saved === nextProps.job.is_saved &&
    prevProps.job.likes_count === nextProps.job.likes_count &&
    prevProps.onApplyClick === nextProps.onApplyClick
  );
};

export default memo(JobListingCard, arePropsEqual);

