'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { FiBookmark } from 'react-icons/fi';
import { FaEye, FaExternalLinkAlt, FaHistory, FaTimesCircle } from 'react-icons/fa';
import { logger } from '@/app/lib/logger';
import { JobService } from '@/app/services/jobs/jobService';
import { SavedJob, JobListing } from '@/app/user/types/jobs';
import SavedJobCard from '@/app/user/components/jobs/SavedJobCard';

interface SavedJobsTabProps {
  onApplyClick: (job: JobListing) => void;
}

/**
 * SavedJobsTab Component
 * Displays a candidate's saved jobs with search and filtering capabilities
 * Extracted from main profile page for better maintainability and performance
 */
export function SavedJobsTab({ onApplyClick }: SavedJobsTabProps) {
  logger.debug('🔍 SavedJobsTab component loaded');
  
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch saved jobs on mount
  useEffect(() => {
    const candidateId = localStorage.getItem('candidateId');
    logger.debug('SavedJobsTab - candidateId from localStorage:', candidateId);

    if (candidateId) {
      fetchSavedJobs();
    } else {
      // Retry after a short delay if candidateId not available yet
      const timeout = setTimeout(() => {
        const retryCandidate = localStorage.getItem('candidateId');
        if (retryCandidate) {
          fetchSavedJobs();
        } else {
          setError('Candidate profile not loaded yet. Please refresh the page.');
          setIsLoading(false);
        }
      }, 1000);

      return () => clearTimeout(timeout);
    }
  }, []);

  // Listen for job application events to update the UI
  useEffect(() => {
    const handleJobApplicationSubmitted = (event: CustomEvent) => {
      const { jobId } = event.detail;
      logger.debug('🎯 SavedJobsTab: Received job application event for job:', jobId);

      // Update the specific job's application status
      setSavedJobs(currentJobs =>
        currentJobs.map(savedJob => {
          // Handle both job_listing and jobListing properties
          const jobData = savedJob.job_listing || (savedJob as any).jobListing || savedJob;

          if (jobData && jobData.id === jobId) {
            logger.debug('✅ Updating application status for job:', jobId);

            // Update the correct property based on current structure
            if (savedJob.job_listing) {
              return {
                ...savedJob,
                job_listing: {
                  ...savedJob.job_listing,
                  has_applied: true,
                  application_status: 'pending'
                }
              };
            } else if ((savedJob as any).jobListing) {
              return {
                ...savedJob,
                jobListing: {
                  ...(savedJob as any).jobListing,
                  has_applied: true,
                  application_status: 'pending'
                }
              };
            } else {
              // If the job data is directly on savedJob
              return {
                ...savedJob,
                has_applied: true,
                application_status: 'pending'
              };
            }
          }
          return savedJob;
        })
      );
    };

    // Listen for the custom event
    if (typeof window !== 'undefined') {
      window.addEventListener('jobApplicationSubmitted', handleJobApplicationSubmitted as EventListener);
    }

    // Cleanup
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('jobApplicationSubmitted', handleJobApplicationSubmitted as EventListener);
      }
    };
  }, []);

  const fetchSavedJobs = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const candidateId = localStorage.getItem('candidateId') || localStorage.getItem('userId');
      logger.debug('fetchSavedJobs - Using candidateId:', candidateId);

      const response: any = await JobService.getSavedJobs();
      logger.debug('Raw API response for saved jobs:', response);

      // Handle different response formats
      let jobs = [];
      if (response && typeof response === 'object') {
        if (response.status === 'success') {
          // Handle wrapped response with paginated data
          if (response.data?.data && Array.isArray(response.data.data)) {
            jobs = response.data.data;
          } else if (Array.isArray(response.data)) {
            jobs = response.data;
          }
        } else if (Array.isArray(response)) {
          jobs = response;
        } else if (response.data && Array.isArray(response.data)) {
          jobs = response.data;
        }
      }

      logger.debug('Processed saved jobs:', jobs.length, 'jobs found');
      setSavedJobs(jobs);
    } catch (error: any) {
      logger.error('Error fetching saved jobs:', error);
      setError(error.message || 'Failed to load saved jobs');
    } finally {
      setIsLoading(false);
    }
  };

  const handleJobUnsaved = (jobId: string) => {
    const jobIdNum = parseInt(jobId);
    setSavedJobs(currentJobs => currentJobs.filter(job =>
      job.id !== jobIdNum && job.job_listing_id !== jobIdNum
    ));

    if (savedJobs.length <= 1) {
      setTimeout(() => {
        fetchSavedJobs();
      }, 500);
    }
  };

  const filteredJobs = savedJobs.filter(job => {
    const jobData = job.job_listing || job;

    if (!jobData || !jobData.title) {
      return false;
    }

    const title = jobData.title || '';
    const companyName = jobData.company?.name || '';
    const location = jobData.location || '';

    return title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <FiBookmark className="text-teal-600 mr-2" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Saved Jobs</h3>
        </div>
        <Link
          href="/user/candidate/saved-jobs"
          className="inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 transition-colors text-sm font-medium"
        >
          <FaExternalLinkAlt className="mr-2 h-3 w-3" />
          View All Saved Jobs
        </Link>
      </div>

      {/* Search bar */}
      <div className="relative mb-6">
        <div className="flex items-center bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg overflow-hidden">
          <div className="pl-4">
            <FaEye className="text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search saved jobs by title, company, or location..."
            className="w-full p-3 bg-transparent outline-none text-gray-900 dark:text-white placeholder-gray-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex justify-center items-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-600"></div>
        </div>
      ) : error ? (
        <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 mb-6">
          <div className="flex flex-col">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <FaTimesCircle className="h-5 w-5 text-red-500" />
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
              </div>
            </div>
            <div className="mt-3 ml-8">
              <button
                onClick={fetchSavedJobs}
                className="flex items-center text-teal-600 hover:text-teal-700 font-medium"
              >
                <FaHistory className="mr-1" /> Retry
              </button>
            </div>
          </div>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-700 rounded-lg">
          {searchTerm ? (
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-lg mb-4">No jobs match your search criteria</p>
              <button
                onClick={() => setSearchTerm('')}
                className="text-teal-600 hover:text-teal-700"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div>
              <FiBookmark className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                You haven&apos;t saved any jobs yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Start exploring jobs and save the ones you&apos;re interested in
              </p>
              <Link
                href="/jobs"
                className="bg-teal-600 text-white px-6 py-3 rounded-md hover:bg-teal-700 transition-colors inline-block"
              >
                Explore Jobs
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredJobs.slice(0, 6).map((savedJob) => {
            const jobData = savedJob.job_listing || savedJob;

            if (!jobData || !jobData.title) {
              logger.debug('⚠️ Skipping job with missing data:', savedJob);
              return null;
            }

            return (
              <SavedJobCard
                key={`saved-job-${savedJob.id}`}
                job={jobData}
                onJobUnsaved={handleJobUnsaved}
                onApplyClick={(job) => {
                  logger.debug('🎯 SavedJobsTab: Apply clicked for job:', job.id);
                  onApplyClick(job);
                }}
              />
            );
          })}
        </div>
      )}

      {filteredJobs.length > 6 && (
        <div className="mt-6 text-center">
          <Link
            href="/user/candidate/saved-jobs"
            className="text-teal-600 hover:text-teal-700 font-medium"
          >
            View All {savedJobs.length} Saved Jobs →
          </Link>
        </div>
      )}
    </div>
  );
}
