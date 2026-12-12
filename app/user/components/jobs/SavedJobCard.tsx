"use client";

import React, { useState, useEffect, memo } from "react";
import { logger } from '@/app/lib/logger';
import Image from "next/image";
import Link from "next/link";
import { Building2, Trash2, MapPin } from "lucide-react";
import { JobListing } from "../../types/jobs";
import { useJobActions } from "@/hooks/jobs";
import { useToast } from "../../../components/Toast";
import toast from 'react-hot-toast';
import SafeImage from "@/components/SafeImage";
import { formatImageUrl } from "@/app/utils/url-helpers";
import { formatSalary } from "@/app/utils/currency";

interface SavedJobCardProps {
  job: JobListing;
  onJobUnsaved?: (jobId: string) => void;
  onApplyClick?: (job: JobListing) => void;
}

const SavedJobCard = ({ job, onJobUnsaved, onApplyClick }: SavedJobCardProps) => {
  const { addToast } = useToast();
  const { unsaveJob } = useJobActions();
  const [isRemoving, setIsRemoving] = useState(false);
  const [localHasApplied, setLocalHasApplied] = useState(job.has_applied || false);
  const [isApplying, setIsApplying] = useState(false);

  // Update local state when job.has_applied prop changes
  useEffect(() => {
    setLocalHasApplied(job.has_applied || false);
  }, [job.has_applied]);

  // Listen for job application events to update applying state
  useEffect(() => {
    const handleJobApplicationStart = (event: CustomEvent) => {
      if (event.detail.jobId === job.id) {
        setIsApplying(true);
      }
    };

    const handleJobApplicationEnd = (event: CustomEvent) => {
      if (event.detail.jobId === job.id) {
        // Instantly update the state - no delay
        setIsApplying(false);
        setLocalHasApplied(true);
        
        logger.debug('✅ SavedJobCard: Instantly updated job application state for job:', job.id);
      }
    };

    const handleJobApplicationError = (event: CustomEvent) => {
      if (event.detail.jobId === job.id) {
        setIsApplying(false);
        // Don't change has_applied on error
        logger.debug('❌ SavedJobCard: Application failed for job:', job.id);
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('jobApplicationStart', handleJobApplicationStart as EventListener);
      window.addEventListener('jobApplicationSubmitted', handleJobApplicationEnd as EventListener);
      window.addEventListener('jobApplicationFailed', handleJobApplicationError as EventListener);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('jobApplicationStart', handleJobApplicationStart as EventListener);
        window.removeEventListener('jobApplicationSubmitted', handleJobApplicationEnd as EventListener);
        window.removeEventListener('jobApplicationFailed', handleJobApplicationError as EventListener);
      }
    };
  }, [job.id]);

  // Get the formatted salary to display
  const getSalaryDisplay = () => {
    // First try to use the pre-formatted salary_range from backend
    if (job.salary_range) {
      return job.salary_range;
    }
    // Fallback to formatting the salary ourselves with proper currency
    return formatSalary(job.salary_min, job.salary_max, job.currency || 'INR');
  };

  // Early return if job is not provided
  if (!job || !job.id) {
    return null;
  }

  const handleRemoveFromSaved = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setIsRemoving(true);
    try {
      await unsaveJob(job.id);
      
      // Call parent callback to update the UI
      onJobUnsaved?.(job.id.toString());
      
      // Show success notification
      addToast({
        type: 'success',
        title: 'Job removed',
        message: 'Job removed from your saved list',
        duration: 3000
      });
    } catch (error: any) {
      logger.error('Failed to remove saved job:', error);
      addToast({
        type: 'error',
        title: 'Failed to remove job',
        message: 'Please try again later',
        duration: 4000
      });
    } finally {
      setIsRemoving(false);
    }
  };

  const handleApplyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Check if already applied or applying
    if (localHasApplied || isApplying) {
      // Don't show toast here - let AutoApplyHandler handle the messaging
      // This prevents duplicate toasts when AutoApplyHandler also shows "already applied"
      logger.debug('SavedJobCard: User already applied or applying, skipping duplicate action');
      return;
    }
    
    // Instantly set the applying state for immediate UI feedback
    setIsApplying(true);
    
    // Dispatch start event to notify other components
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('jobApplicationStart', {
        detail: { jobId: job.id }
      });
      window.dispatchEvent(event);
    }
    
    // Call the parent's onApplyClick handler
    onApplyClick?.(job);
  };

  const formatSavedDate = () => {
    // Since we don't have a saved_at field, we'll show "Saved recently"
    return "Saved recently";
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 border border-gray-200 rounded-md shadow-sm hover:shadow-md transition-shadow bg-white w-full gap-3 sm:gap-4">
      <div className="flex items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
        {/* Company Logo */}
        <div className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center bg-gray-100 rounded-md flex-shrink-0">
          {job.company?.logo_url ? (
            <div className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-md overflow-hidden">
              <SafeImage
                src={formatImageUrl(job.company.logo_url)}
                alt={`${job.company.name} logo`}
                fill
                className="object-cover"
                fallback="/fallback-logo.svg"
                showErrorLog={false}
              />
            </div>
          ) : (
            <Building2 className="text-gray-400 w-4 h-4 sm:w-5 sm:h-5" />
          )}
        </div>

        {/* Job Info */}
        <div className="text-sm flex-1 min-w-0">
          <Link 
            href={`/jobs/${job.id}/${job.title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim()}`}
            prefetch={false}
            className="block hover:text-teal-600 transition-colors"
          >
            <div className="font-semibold text-gray-900 text-sm sm:text-base line-clamp-2 sm:line-clamp-1 mb-1">
              {job.title}
              {job.featured && (
                <span className="ml-1 sm:ml-2 inline-flex items-center px-1.5 sm:px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                  Featured
                </span>
              )}
              {job.urgent && (
                <span className="ml-1 sm:ml-2 inline-flex items-center px-1.5 sm:px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                  Urgent
                </span>
              )}
            </div>
            <div className="text-gray-700 mb-1 text-sm line-clamp-1">{job.company?.name}</div>
            <div className="flex items-center text-gray-600 mb-1 text-xs sm:text-sm">
              <MapPin className="w-3 h-3 mr-1 flex-shrink-0" />
              <span className="line-clamp-1">{job.location}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
              <span className="text-gray-400">{formatSavedDate()}</span>
              {getSalaryDisplay() && (
                <span className="text-teal-600 font-medium">{getSalaryDisplay()}</span>
              )}
              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full capitalize text-xs">
                {job.job_type?.replace('-', ' ')}
              </span>
            </div>
          </Link>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 flex-shrink-0">
        <button
          onClick={handleApplyNow}
          disabled={localHasApplied || isApplying}
          className={`text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-md transition-colors font-medium flex-1 sm:flex-initial ${
            localHasApplied 
              ? 'text-green-700 bg-green-100 border border-green-300 cursor-not-allowed'
              : isApplying
              ? 'text-teal-700 bg-teal-100 border border-teal-300 cursor-not-allowed'
              : 'text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500'
          }`}
          title={
            localHasApplied 
              ? 'Already applied to this job' 
              : isApplying 
              ? 'Submitting application...' 
              : 'Apply to this job'
          }
        >
          {localHasApplied ? '✅ Applied' : isApplying ? '⏳ Applying...' : 'Apply now'}
        </button>
        <button
          onClick={handleRemoveFromSaved}
          disabled={isRemoving}
          className="text-gray-500 hover:text-red-600 p-2 rounded-md hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
          title="Remove from saved jobs"
        >
          <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </div>
    </div>
  );
};

// Custom comparison function for React.memo
const arePropsEqual = (prevProps: SavedJobCardProps, nextProps: SavedJobCardProps): boolean => {
  return (
    prevProps.job.id === nextProps.job.id &&
    prevProps.job.title === nextProps.job.title &&
    prevProps.job.has_applied === nextProps.job.has_applied &&
    prevProps.job.is_saved === nextProps.job.is_saved &&
    prevProps.onJobUnsaved === nextProps.onJobUnsaved &&
    prevProps.onApplyClick === nextProps.onApplyClick
  );
};

export default memo(SavedJobCard, arePropsEqual);
