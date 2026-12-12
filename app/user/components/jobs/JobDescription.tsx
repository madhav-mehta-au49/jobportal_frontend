"use client";

import { useState } from "react";
import { logger } from '@/app/lib/logger';
import { FiBookmark, FiCheck, FiShare2, FiThumbsUp } from "react-icons/fi";
import { useJobActions } from "@/hooks/jobs";
import { useToast } from "../../../components/Toast";
import { SocialShareModal } from "../../../components/SocialShareModal";
import { useUser } from "../../contexts/UserContext";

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

interface JobDescriptionProps {
  title: string;
  company: string;
  location: string;
  description: string;
  benefits: string[];
  postedDate: string;
  salary: string;
  employmentType: string;
  jobUrl: string;
  // New fields to match create job form
  experienceLevel?: string;
  locationType?: string;
  requiredSkills?: string[];
  preferredSkills?: string[];
  applicationDeadline?: string | null;
  startDate?: string | null;
  isRemoteFriendly?: boolean;
  isUrgent?: boolean;
  isFeatured?: boolean;
  questions?: Array<{
    question_text?: string;
    is_required?: boolean;
  }>;
  // Add job ID to connect with job actions
  jobId: number;
}

const JobDescription = ({
  title,
  company,
  location,
  description,
  benefits,
  postedDate,
  salary,
  employmentType,
  jobUrl,
  // New props
  experienceLevel,
  locationType,
  requiredSkills = [],
  preferredSkills = [],
  applicationDeadline,
  startDate,
  isRemoteFriendly,
  isUrgent,
  isFeatured,
  questions = [],
  jobId
}: JobDescriptionProps) => {
  const { addToast } = useToast();
  const { userRole } = useUser();
  const {
    toggleSaveJob,
    toggleLikeJob,
    isJobSaved,
    isJobLiked,
    loading: actionsLoading
  } = useJobActions();  const [actionLoading, setActionLoading] = useState({
    like: false,
    save: false
  });

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const handleLike = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setActionLoading(prev => ({ ...prev, like: true }));
    try {
      const wasLiked = isJobLiked(jobId);
      await toggleLikeJob(jobId);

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

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setActionLoading(prev => ({ ...prev, save: true }));
    try {
      const wasSaved = isJobSaved(jobId);
      await toggleSaveJob(jobId);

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

  // Get current state values
  const liked = isJobLiked(jobId);
  const saved = isJobSaved(jobId);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden max-md:rounded-md">
      <div className="p-6 space-y-6 max-md:p-4 max-md:space-y-4">
        {/* Description Section */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4 max-md:text-lg max-md:mb-3">Job Description</h2>
          <p className="text-gray-700 whitespace-pre-line max-md:text-sm max-md:leading-relaxed">{description}</p>
        </div>

        {/* Benefits Section */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4 max-md:text-lg max-md:mb-3">Benefits</h2>
          <ul className="space-y-2 max-md:space-y-1.5">
            {benefits.map((benefit, index) => (
              <li key={index} className="flex items-start">
                <FiCheck className="text-teal-500 mt-1 mr-2 flex-shrink-0 max-md:mt-0.5" />
                <span className="text-gray-700 max-md:text-sm">{benefit}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Required Skills Section */}
        {requiredSkills.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-4">Required Skills</h2>
            <div className="flex flex-wrap gap-2">
              {requiredSkills.map((skill, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-teal-100 text-teal-800 font-medium"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Preferred Skills Section */}
        {preferredSkills.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-4">Preferred Skills (Nice to Have)</h2>
            <div className="flex flex-wrap gap-2">
              {preferredSkills.map((skill, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800 font-medium"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Application Questions Section */}
        {questions.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-4">Application Questions</h2>
            <div className="space-y-3">
              {questions.map((question, index) => (
                <div key={index} className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-gray-800 font-medium">
                    {question.question_text}
                    {question.is_required && (
                      <span className="text-red-500 ml-1">*</span>
                    )}
                  </p>
                  {question.is_required && (
                    <p className="text-sm text-gray-600 mt-1">Required</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-4 border-t border-gray-200">
          <div className="flex flex-wrap gap-3">
            {/* Apply button will be managed by the parent component */}
            
            <button
              onClick={handleLike}
              disabled={actionLoading.like || actionsLoading}
              className={`inline-flex items-center px-4 py-2 border rounded-md shadow-sm text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${liked
                  ? 'bg-teal-50 border-teal-200 text-teal-700 hover:bg-teal-100'
                  : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500`}
              aria-label={liked ? "Unlike job" : "Like job"}
            >
              <FiThumbsUp className={`mr-2 h-5 w-5 transition-colors ${liked ? 'text-teal-600 fill-current' : 'text-gray-400'}`} />
              {liked ? 'Liked' : 'Like'}
            </button>

            {/* Only show save button for non-employers */}
            {userRole !== 'employer' && (
              <button
                onClick={handleBookmark}
                disabled={actionLoading.save || actionsLoading}
                className={`inline-flex items-center px-4 py-2 border rounded-md shadow-sm text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${saved
                    ? 'bg-teal-50 border-teal-200 text-teal-700 hover:bg-teal-100'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                  } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500`}
                aria-label={saved ? "Unsave job" : "Save job"}
              >
                <FiBookmark className={`mr-2 h-5 w-5 ${saved ? 'text-teal-600 fill-teal-600' : 'text-gray-400'}`} />
                {saved ? 'Saved' : 'Save'}
              </button>
            )}

            <button
              onClick={handleShare}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
              aria-label="Share job"
            >
              <FiShare2 className="mr-2 h-5 w-5 text-gray-400" />
              Share
            </button>
          </div>
        </div>
        {/* Job Details Summary */}
        <div className="bg-gray-50 -mx-6 -mb-6 p-6 mt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Job Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-medium text-gray-500">Job Type</h4>
              <p className="text-gray-900">{employmentType}</p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-500">Salary Range</h4>
              <p className="text-gray-900">{salary}</p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-500">Location</h4>
              <p className="text-gray-900">{location}</p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-500">Posted</h4>
              <p className="text-gray-900">{postedDate}</p>
            </div>
            {experienceLevel && (
              <div>
                <h4 className="text-sm font-medium text-gray-500">Experience in years</h4>
                <p className="text-gray-900">{formatExperienceLevel(experienceLevel)}</p>
              </div>
            )}
            {locationType && (
              <div>
                <h4 className="text-sm font-medium text-gray-500">Work Type</h4>
                <p className="text-gray-900 capitalize">{locationType}</p>
              </div>
            )}
            {applicationDeadline && (
              <div>
                <h4 className="text-sm font-medium text-gray-500">Application Deadline</h4>
                <p className="text-gray-900">{applicationDeadline}</p>
              </div>
            )}
            {startDate && (
              <div>
                <h4 className="text-sm font-medium text-gray-500">Start Date</h4>
                <p className="text-gray-900">{startDate}</p>
              </div>
            )}
            {isRemoteFriendly && (
              <div>
                <h4 className="text-sm font-medium text-gray-500">Remote Work</h4>
                <p className="text-gray-900">Remote-friendly</p>
              </div>
            )}
          </div>

          {/* Job Badges */}
          {(isUrgent || isFeatured) && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex flex-wrap gap-2">
                {isUrgent && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                    Urgent Hiring
                  </span>
                )}
                {isFeatured && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                    Featured Job
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Social Share Modal */}
      <SocialShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        jobTitle={title}
        jobUrl={jobUrl}
        companyName={company}
        type="job"
        entityId={jobId}
        enableShortLink={true}
      />
    </div>
  );
};

export default JobDescription;

