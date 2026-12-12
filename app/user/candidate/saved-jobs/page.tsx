'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { JobService } from '@/app/services/jobs/jobService';
import { SavedJob } from '@/app/user/types/jobs';
import JobListingCard from '../../components/jobs/jobCard';
import { FiBookmark, FiSearch, FiFilter, FiRefreshCw } from 'react-icons/fi';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';
import JobApplyWrapper from '@/app/components/jobs/JobApplyWrapper';
import { JobListing } from '@/app/user/types/jobs';
import { useToast } from '@/app/components/Toast';

export default function SavedJobsPage() {
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const { trackEvent } = useAnalytics();
  
  // Use page tracking hook
  usePageTracking();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const router = useRouter();

  // Modal state for job application
  const [isApplicationModalOpen, setIsApplicationModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const { addToast } = useToast();

  useEffect(() => {
    // Check authentication
    const userId = localStorage.getItem('userId');
    const userRole = localStorage.getItem('userRole');
    
    if (!userId || userRole !== 'candidate') {
      // Centralized error handler will redirect automatically
      return;
    }

    // Store the candidateId in localStorage if it doesn't exist
    if (!localStorage.getItem('candidateId')) {
      localStorage.setItem('candidateId', userId);
    }

    fetchSavedJobs();

    // Setup an event listener for page visibility changes
    // This helps refresh the list when user returns to this tab/page
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchSavedJobs();
      }
    };

    // Set up an event listener for the savedJobsChanged event
    const handleSavedJobsChanged = () => {
      logger.debug('Saved jobs changed event detected, refreshing list');
      fetchSavedJobs();
    };

    // Listen for localStorage changes from other tabs/windows
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'savedJobsChanged') {
        logger.debug('Saved jobs changed in another tab, refreshing list');
        fetchSavedJobs();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('savedJobsChanged', handleSavedJobsChanged);
    window.addEventListener('storage', handleStorageChange);

    // Clean up event listeners
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('savedJobsChanged', handleSavedJobsChanged);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [router]);

  const fetchSavedJobs = async (isRetry = false) => {
    try {
      // Validate authentication before making API call
      const userId = localStorage.getItem('userId');
      const userRole = localStorage.getItem('userRole');
      const isAuth = localStorage.getItem('isAuthenticated') === 'true';
      
      if (!userId || userRole !== 'candidate' || !isAuth) {
        setError('Authentication required. Please log in again.');
        setIsLoading(false);
        return;
      }
      
      setIsLoading(true);
      setError(null);
      
      const jobs = await JobService.getSavedJobs();
      
      if (jobs && Array.isArray(jobs)) {
        // The backend now returns has_applied status directly, so we don't need to check separately
        setSavedJobs(jobs as SavedJob[]);
      } else {
        setSavedJobs([]);
      }
      
      setIsLoading(false);
    } catch (error: any) {
      logger.error('Error fetching saved jobs:', error);
      
      setIsLoading(false);
      const errorMessage = error?.message || 'Failed to load your saved jobs. Please try again.';
      setError(errorMessage);
      
      // If we haven't retried too many times and it's not an auth error, retry automatically
      if (!isRetry && retryCount < 2 && !errorMessage.includes('Authentication required')) {
        setRetryCount(retryCount + 1);
        setTimeout(() => {
          fetchSavedJobs(true);
        }, 2000); // Retry after 2 seconds
      }
    }
  };

  // Handler for when a job is unsaved from the job card
  const handleJobUnsaved = (jobId: string | number) => {
    // Filter out the unsaved job from the current list
    setSavedJobs(currentJobs => currentJobs.filter(job => 
      job.id.toString() !== jobId.toString() && job.job_listing_id.toString() !== jobId.toString()
    ));
    
    // If the list is now empty, show a message
    if (savedJobs.length <= 1) {
      setTimeout(() => {
        fetchSavedJobs(); // Refresh from API to be sure
      }, 500);
    }
  };

  // Handle job application modal
  const handleApplyClick = (job: JobListing) => {
    logger.debug('🎯 Saved Jobs page: Apply clicked for job:', job.id);
    
    // Track job apply initiated from saved jobs
    trackEvent('job_apply_initiated', {
      job_id: job.id.toString(),
      job_title: job.title,
      company_name: job.company?.name || 'Unknown',
      job_type: job.job_type || 'Unknown',
      salary_range: job.salary_min && job.salary_max ? `${job.salary_min}-${job.salary_max}` : 'Unknown',
      page: 'saved_jobs',
      source: 'saved_jobs_list'
    });
    
    setSelectedJob(job);
    setIsApplicationModalOpen(true);
  };

  const handleApplicationModalClose = () => {
    setIsApplicationModalOpen(false);
    setSelectedJob(null);
  };

  const handleApplicationSubmitted = () => {
    logger.debug('📧 Saved Jobs page: Application submitted for job:', selectedJob?.id);
    
    // Update the job's application status in the saved jobs array
    if (selectedJob) {
      setSavedJobs(currentJobs => 
        currentJobs.map(savedJob => {
          // Handle both job_listing and jobListing properties (backend inconsistency)
          const jobData = savedJob.job_listing || (savedJob as any).jobListing || savedJob;
          
          if (jobData && jobData.id === selectedJob.id) {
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
      
      // Track successful application
      trackEvent('job_application_submitted', {
        job_id: selectedJob.id.toString(),
        job_title: selectedJob.title,
        company_name: selectedJob.company?.name || 'Unknown',
        page: 'saved_jobs',
        source: 'saved_jobs_list'
      });
      
      addToast({
        type: 'success',
        title: 'Application submitted successfully!',
        message: 'Your application has been sent to the employer.'
      });
    }
    
    handleApplicationModalClose();
  };

  // Filter jobs based on search term
  const filteredJobs = savedJobs.filter(job => {
    // Handle both job_listing and jobListing properties (backend inconsistency)
    const jobData = job.job_listing || (job as any).jobListing || job;
    
    // Safety check for required properties
    if (!jobData || !jobData.title) {
      logger.warn('Invalid job data found:', job);
      return false;
    }
    
    return (
      jobData.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (jobData.company?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (jobData.location || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      
      <div className="container mx-auto px-4 py-8 min-h-screen">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl md:text-3xl font-bold flex items-center">
            <FiBookmark className="mr-2 text-teal-600" />
            Saved Jobs
          </h1>
          {/* Browse Jobs button removed as requested */}
        </div>

        {/* Search bar */}
        <div className="relative mb-6">
          <div className="flex items-center bg-white border rounded-lg overflow-hidden">
            <div className="pl-4">
              <FiSearch className="text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search saved jobs by title, company, or location..."
              className="w-full p-3 outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6">
            <div className="flex flex-col">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <FiFilter className="h-5 w-5 text-red-500" />
                </div>
                <div className="ml-3">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              </div>
              <div className="mt-3 ml-8">
                <button 
                  onClick={() => fetchSavedJobs()}
                  className="flex items-center text-teal-600 hover:text-teal-700 font-medium"
                >
                  <FiRefreshCw className="mr-1" /> Retry
                </button>
              </div>
            </div>
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg">
            {searchTerm ? (
              <div>
                <p className="text-gray-600 text-lg mb-4">No jobs match your search criteria</p>
                <button 
                  onClick={() => setSearchTerm('')}
                  className="text-teal-600 hover:text-teal-700"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div>
                <h3 className="text-xl font-semibold mb-2">You haven't saved any jobs yet</h3>
                <p className="text-gray-600 mb-6">Start exploring jobs and save the ones you're interested in</p>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredJobs.map((savedJob) => {
              // Handle both job_listing and jobListing properties (backend inconsistency)
              const jobData = savedJob.job_listing || (savedJob as any).jobListing || savedJob;
              
              // Skip invalid job data
              if (!jobData || !jobData.title) {
                logger.warn('Skipping invalid job data:', savedJob);
                return null;
              }
              
              return (
                <JobListingCard
                  key={`saved-job-${savedJob.id}`}
                  job={jobData as JobListing}
                  onApplyClick={handleApplyClick}
                />
              );
            }).filter(Boolean)} {/* Remove null entries */}
          </div>
        )}
      </div>

      {/* Job Application Handler - One-click Apply */}
      {selectedJob && (
        <JobApplyWrapper
          isOpen={isApplicationModalOpen}
          onClose={handleApplicationModalClose}
          job={selectedJob}
          onApplicationSubmitted={handleApplicationSubmitted}
        />
      )}

      <Footer />
    </>
  );
}
