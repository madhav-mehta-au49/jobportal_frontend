"use client";
import { useState, useEffect, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import Link from 'next/link';
import { FiSearch, FiExternalLink, FiCheck, FiClock, FiUsers, FiLoader } from 'react-icons/fi';
import JobListingCard from "../jobs/jobCard";
import EnhancedApplicationStatusTimeline from "./EnhancedApplicationStatusTimeline";
import { useJobApplications } from '@/hooks/useJobApplications';
import { JobApplication } from '@/app/user/types/jobs';
import { JobApplicationService } from '@/app/services/jobs';

// Utility function for creating SEO-friendly URLs
const createJobUrl = (jobId: string, jobTitle: string): string => {
  const slug = jobTitle
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-');
  return `/jobs/${jobId}/${slug}`;
};

interface ApplicationStatusSectionProps {
  className?: string;
  showSimilarJobs?: boolean;
  highlightedApplicationId?: string | null;
}

const ApplicationStatusSection: React.FC<ApplicationStatusSectionProps> = ({ 
  className = '', 
  showSimilarJobs = true,
  highlightedApplicationId = null
}) => {
  const [search, setSearch] = useState('');
  const [selectedApplicationId, setSelectedApplicationId] = useState<number | null>(null);
  const [totalApplicationsForJob, setTotalApplicationsForJob] = useState<number>(0);
  const [loadingJobStats, setLoadingJobStats] = useState<boolean>(false);

  // Use the hook to fetch real job applications
  const { applications, loading, error, fetchApplications } = useJobApplications();
  
  // Check if we're on mobile from the className (mobile-responsive-timeline)
  const isMobileView = className.includes('mobile-responsive-timeline');

  // Callback for retry button
  const handleRetry = useCallback(() => {
    fetchApplications();
  }, [fetchApplications]);

  // Callback for selecting application
  const handleSelectApplication = useCallback((jobId: string | number) => {
    setSelectedApplicationId(Number(jobId));
  }, []);

  // Initialize candidate ID mapping on component mount (no fetch needed - hook handles it)
  useEffect(() => {
    // Debug authentication state
    logger.debug('=== AUTHENTICATION DEBUG ===');
    logger.debug('userId:', localStorage.getItem('userId'));
    logger.debug('userRole:', localStorage.getItem('userRole'));
    logger.debug('candidateId:', localStorage.getItem('candidateId'));
    logger.debug('isAuthenticated:', localStorage.getItem('isAuthenticated'));
    
    // Ensure candidate ID is set for user 27
    const userId = localStorage.getItem('userId');
    const userRole = localStorage.getItem('userRole');
    if (userId === '27' && userRole === 'candidate') {
      logger.debug('🔧 Setting candidate ID 5 for user 27');
      localStorage.setItem('candidateId', '5');
    }
    // Note: fetchApplications is called by useJobApplications hook, no need to call again
  }, []); // Remove fetchApplications from deps to prevent duplicate calls

  // Handle highlighted application from notification redirect
  useEffect(() => {
    if (highlightedApplicationId && applications && applications.length > 0) {
      logger.debug('🎯 Processing highlighted application:', highlightedApplicationId);
      
      // Find the application with the matching ID
      const targetApplication = applications.find(app => 
        app.id?.toString() === highlightedApplicationId
      );
      
      if (targetApplication) {
        logger.debug('✅ Found highlighted application:', targetApplication);
        setSelectedApplicationId(Number(highlightedApplicationId));
      } else {
        logger.debug('⚠️ Highlighted application not found, showing latest application');
        // If specific application not found, show the most recent one
        if (applications.length > 0 && applications[0]?.id) {
          setSelectedApplicationId(applications[0].id);
        }
      }
    } else if (applications && applications.length > 0 && !selectedApplicationId && applications[0]?.id) {
      // Default behavior: select first application if none is selected
      setSelectedApplicationId(applications[0].id);
    }
  }, [highlightedApplicationId, applications, selectedApplicationId]);

  // Convert backend JobApplication data to display format
  const jobApplications = applications && applications.length > 0
    ? applications.map((app: JobApplication) => ({
        id: app.id?.toString() || '0',
        title: app.job_listing?.title || 'Unknown Position',
        company: app.job_listing?.company?.name || 'Unknown Company',
        dateApplied: app.applied_at ? new Date(app.applied_at).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        }) : 'Unknown Date',
        dateSent: app.applied_at ? new Date(app.applied_at).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        }) : 'Unknown Date',
        status: app.status ? app.status.charAt(0).toUpperCase() + app.status.slice(1) : 'Pending',
        logoUrl: app.job_listing?.company?.logo_url || 'https://via.placeholder.com/150',
        actualApplication: app // Store the full application object
      }))
    : [];

  const similarJobs = [
    {
      id: "3",
      title: "Frontend Developer",
      company: "Tech Corp",
      location: "San Francisco, CA",
      logoUrl: "https://via.placeholder.com/150",
      jobUrl: "https://example.com/job/2",
      description: "We are looking for a skilled Frontend Developer with 3+ years of experience in JavaScript and React."
    },
    {
      id: "4",
      title: "Backend Developer",
      company: "Health Solutions",
      location: "Boston, MA",
      logoUrl: "https://via.placeholder.com/150",
      jobUrl: "https://example.com/job/3",
      description: "Join our team as a Backend Developer to lead the development of innovative healthcare solutions."
    },
    {
      id: "5",
      title: "Full Stack Developer",
      company: "FinTech Pro",
      location: "New York, NY",
      logoUrl: "https://via.placeholder.com/150",
      jobUrl: "https://example.com/job/4",
      description: "We are seeking a creative Full Stack Developer with a strong portfolio in mobile application design."
    },
  ];
  // Get the currently selected job application (first one by default or based on selection)
  const selectedJob = selectedApplicationId 
    ? jobApplications.find(app => app.id === selectedApplicationId.toString())
    : jobApplications.length > 0 ? jobApplications[0] : null;

  // Filter applications based on search
  const filteredApplications = jobApplications.filter(app => 
    app.title.toLowerCase().includes(search.toLowerCase()) ||
    app.company.toLowerCase().includes(search.toLowerCase())
  );

  // Fetch job application statistics when a job is selected
  const fetchJobApplicationStats = async (jobId: string | null) => {
    if (!jobId) {
      setTotalApplicationsForJob(0);
      return;
    }
    
    setLoadingJobStats(true);
    
    try {
      // Get job listing information using the job ID
      const currentJob = jobApplications.find(app => app.id === jobId);
      const totalApps = currentJob?.actualApplication?.job_listing?.total_applications_for_job;
      
      if (typeof totalApps === 'number' && totalApps > 0) {
        // Use the real data from backend
        setTotalApplicationsForJob(totalApps);
      } else {
        // Fallback
        setTotalApplicationsForJob(1); // At least 1 (current application)
      }
    } catch (error) {
      logger.error('Error in fetchJobApplicationStats:', error);
      setTotalApplicationsForJob(1);
    }
    
    setLoadingJobStats(false);
  };

  // Effect to update total applications for the selected job position
  useEffect(() => {
    if (selectedApplicationId && jobApplications.length > 0) {
      const currentJob = jobApplications.find(app => app.id === selectedApplicationId.toString());
      if (currentJob && currentJob.actualApplication && currentJob.actualApplication.job_listing) {
        const totalApps = currentJob.actualApplication.job_listing.total_applications_for_job;
        if (typeof totalApps === 'number' && totalApps > 0) {
          setTotalApplicationsForJob(totalApps);
        } else {
          setTotalApplicationsForJob(1);
        }
      } else {
        setTotalApplicationsForJob(1);
      }
    } else if (jobApplications.length > 0) {
      // Auto-select first application if none selected
      const firstApp = jobApplications[0];
      if (firstApp && firstApp.id) {
        setSelectedApplicationId(Number(firstApp.id));
      }
    } else {
      setTotalApplicationsForJob(0);
    }
  }, [selectedApplicationId, jobApplications]);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center min-h-[300px]">
          <div className="flex items-center space-x-2">
            <FiLoader className="animate-spin text-teal-600" size={20} />
            <span className="text-gray-600">Loading applications...</span>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">Error loading applications: {error}</p>
          <button 
            onClick={handleRetry}
            className="mt-2 text-red-600 hover:text-red-800 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && jobApplications.length === 0 && (
        <div className="text-center py-12">
          <div className="bg-gray-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
            <FiSearch className="text-gray-400" size={24} />
          </div>
          <h3 className="text-lg font-medium text-gray-800 mb-2">No Applications Found</h3>
          <p className="text-gray-600 mb-4">You haven&apos;t applied to any jobs yet.</p>
          <Link 
            href="/jobs" 
            className="inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 transition-colors"
          >
            Browse Jobs
          </Link>
        </div>
      )}

      {/* Show content only when we have applications */}
      {!loading && !error && jobApplications.length > 0 && (
        <>
          {/* Summary Stats - Mobile Responsive */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-6">
            <div className="bg-white p-3 sm:p-4 rounded-lg border border-gray-200">
              <div className="text-center">
                <p className="text-xl sm:text-2xl font-bold text-teal-600">{jobApplications.length}</p>
                <p className="text-gray-500 text-xs sm:text-sm">Total Applications</p>
              </div>
            </div>
            <div className="bg-white p-3 sm:p-4 rounded-lg border border-gray-200">
              <div className="text-center">
                <p className="text-xl sm:text-2xl font-bold text-blue-600">
                  {jobApplications.filter(app => ['Reviewing', 'Interviewed'].includes(app.status)).length}
                </p>
                <p className="text-gray-500 text-xs sm:text-sm">In Progress</p>
              </div>
            </div>
            <div className="bg-white p-3 sm:p-4 rounded-lg border border-gray-200">
              <div className="text-center">
                <p className="text-xl sm:text-2xl font-bold text-green-600">
                  {jobApplications.filter(app => ['Hired', 'Offered'].includes(app.status)).length}
                </p>
                <p className="text-gray-500 text-xs sm:text-sm">Positive Responses</p>
              </div>
            </div>
          </div>

          {/* Main Content - Mobile First Responsive */}
          <div className="flex flex-col lg:grid lg:grid-cols-3 gap-4 lg:gap-6">
            {/* Sidebar - Full width on mobile, 1/3 on desktop */}
            <div className="lg:col-span-1">
              <div className="bg-white p-3 sm:p-4 rounded-lg shadow-sm border border-gray-200">
                <div className="mb-3 sm:mb-4">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-800">
                    Applications ({filteredApplications.length})
                  </h3>
                </div>
                
                {/* Search Box - Mobile Optimized */}
                <div className="relative mb-3 sm:mb-4">
                  <input
                    type="text"
                    placeholder="Search applications..."
                    className="w-full pl-8 sm:pl-10 pr-3 sm:pr-4 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500 text-sm"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <FiSearch className="absolute left-2 sm:left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                </div>
                
                {/* Job Applications List - Mobile Responsive Height */}
                <div className={`space-y-2 sm:space-y-3 ${isMobileView ? 'max-h-64' : 'max-h-96'} overflow-y-auto`}>
                  {filteredApplications.map((job) => (
                    <div 
                      key={job.id} 
                      className={`p-2 sm:p-3 border rounded transition-all cursor-pointer ${
                        selectedJob && selectedJob.id === job.id
                          ? 'bg-teal-50 border-teal-200' 
                          : 'bg-white border-gray-200 hover:bg-gray-50'
                      }`}
                      onClick={() => handleSelectApplication(job.id)}
                    >
                      <h3 className="font-semibold text-gray-800 hover:text-teal-600 text-xs sm:text-sm break-words">
                        {job.title}
                      </h3>
                      <p className="text-gray-600 text-xs sm:text-sm break-words">{job.company}</p>
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mt-1 sm:mt-2 text-xs gap-1 sm:gap-0">
                        <span className={`flex items-center gap-1 font-medium ${
                          job.status === 'Applied' || job.status === 'Pending' ? 'text-green-600' : 
                          job.status === 'Reviewing' ? 'text-blue-600' :
                          job.status === 'Interviewed' ? 'text-purple-600' :
                          job.status === 'Offered' ? 'text-orange-600' :
                          job.status === 'Hired' ? 'text-green-700' :
                          job.status === 'Rejected' ? 'text-red-600' : 'text-gray-600'
                        }`}>
                          {job.status === 'Applied' || job.status === 'Hired' ? <FiCheck size={10} /> : <FiClock size={10} />}
                          {job.status}
                        </span>
                        <span className="text-gray-500 text-xs">
                          {job.dateApplied}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Job Details - Full width on mobile, 2/3 on desktop */}
            <div className="lg:col-span-2">
              {selectedJob ? (
                <div className="bg-white p-3 sm:p-6 rounded-lg shadow-sm border border-gray-200">
                  <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-100 rounded-md flex-shrink-0 overflow-hidden border border-gray-200">
                      <img 
                        src={selectedJob.logoUrl} 
                        alt={`${selectedJob.company} logo`} 
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-lg sm:text-xl font-semibold text-gray-800 mb-1 break-words">
                        {selectedJob.title}
                      </h2>
                      <p className="text-gray-600 mb-1 text-sm sm:text-base break-words">{selectedJob.company}</p>
                      <Link 
                        href={createJobUrl(selectedJob.id, selectedJob.title)} 
                        className="text-teal-500 text-xs sm:text-sm hover:underline flex items-center"
                      >
                        View job details <FiExternalLink className="ml-1 w-3 h-3 sm:w-4 sm:h-4" />
                      </Link>
                    </div>
                  </div>

                  {/* Application Status Timeline - Mobile Responsive */}
                  <div className="mb-4 sm:mb-6">
                    <EnhancedApplicationStatusTimeline
                      applicationId={Number(selectedJob.id)}
                      currentStatus={selectedJob.actualApplication?.status || 'pending'}
                      appliedDate={selectedJob.dateApplied}
                      jobTitle={selectedJob.title}
                      companyName={selectedJob.company}
                      className="mobile-optimized"
                    />
                  </div>

                  {/* Statistics - Mobile Responsive */}
                  <div className="mb-4 sm:mb-6">
                    <div className="border p-3 sm:p-4 rounded-lg bg-gray-50">
                      <div className="flex items-center justify-between">
                        {loadingJobStats ? (
                          <div className="flex items-center gap-2">
                            <FiLoader className="animate-spin text-teal-600 w-4 h-4" />
                            <span className="text-teal-600 font-medium text-sm sm:text-base">Loading...</span>
                          </div>
                        ) : (
                          <p className="text-lg sm:text-xl font-bold text-teal-600">
                            {selectedJob?.actualApplication?.job_listing?.total_applications_for_job || totalApplicationsForJob || 1}
                          </p>
                        )}
                        <div className="bg-teal-100 p-2 rounded-full">
                          <FiUsers className="text-teal-600 w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                      </div>
                      <p className="text-gray-600 text-xs sm:text-sm">📊 Total Applications for This Position</p>
                      <p className="text-xs text-gray-500 mt-1">Including yourself and all other candidates</p>
                    </div>
                  </div>

                  {/* Similar Jobs - Hidden on small mobile for better performance */}
                  {showSimilarJobs && (
                    <div className="hidden sm:block">
                      <h3 className="font-semibold text-gray-800 mb-3 sm:mb-4 text-sm sm:text-base">Similar Jobs You Might Like</h3>
                      <div className="grid grid-cols-1 gap-3 sm:gap-4">
                        {similarJobs.slice(0, isMobileView ? 2 : 3).map((job) => (
                          <Link key={job.id} href={createJobUrl(job.id, job.title)}>
                            <div className="border border-gray-200 rounded-lg p-3 hover:shadow-md transition-shadow">
                              <h4 className="font-medium text-gray-800 text-sm break-words">{job.title}</h4>
                              <p className="text-gray-600 text-xs break-words">{job.company}</p>
                              <p className="text-gray-500 text-xs mt-1">{job.location}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                      
                      <div className="mt-4 sm:mt-6 text-center">
                        <Link 
                          href="/jobs" 
                          className="inline-flex items-center px-3 sm:px-4 py-2 border border-teal-500 text-teal-600 rounded-md hover:bg-teal-50 transition-colors text-sm"
                        >
                          View More Jobs
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-white p-4 sm:p-6 rounded-lg shadow-sm border border-gray-200">
                  <div className="text-center py-8 sm:py-12">
                    <div className="bg-gray-100 rounded-full w-12 h-12 sm:w-16 sm:h-16 flex items-center justify-center mx-auto mb-3 sm:mb-4">
                      <FiSearch className="text-gray-400 w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <h3 className="text-base sm:text-lg font-medium text-gray-800 mb-2">Select an Application</h3>
                    <p className="text-gray-600 text-sm sm:text-base">Choose an application from the list to view its details and timeline.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ApplicationStatusSection;
