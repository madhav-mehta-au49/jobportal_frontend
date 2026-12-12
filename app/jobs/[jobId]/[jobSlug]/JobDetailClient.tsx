"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from 'next/navigation';
import { logger } from '@/app/lib/logger';
import Image from "next/image";
import Footer from "@/components/footer";
import Header from "@/app/web/components/header";
import SubHeader from "@/components/subheader";
import CompanyDetails from "@/app/user/components/jobs/CompanyDetails";
import JobDescription from "@/app/user/components/jobs/JobDescription";
import SimilarJobs from "@/app/user/components/jobs/SimilarJobs";
import { EmployeeHeader } from "@/components/EmployeeHeader";
import JobApplyWrapper from "@/app/components/jobs/JobApplyWrapper";
import { useJobActions } from "@/hooks/jobs";
import { formatSalary } from "@/app/utils/currency";
import { useRouter } from "next/navigation";
import { checkApplicationStatus } from "@/app/services/jobs/jobApplicationService";
import { useAnalytics, usePageTracking, trackFBViewContent } from '@/app/lib/analytics';
import { useUser } from "@/app/user/contexts/UserContext";
import { useAuth } from "@/app/contexts/AuthContext";
import Breadcrumb from "@/components/Breadcrumb";
import { generateBreadcrumbSchema } from "@/app/lib/schema/BreadcrumbSchema";
import { generateJobUrl } from "@/app/utils/share";
import JobAlertWidget from "@/components/widgets/JobAlertWidget";
import { formatDateReadable } from "@/utils/dateUtils";
import { formatImageUrl } from "@/app/utils/url-helpers";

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

interface Job {
  id: number;
  title: string;
  description: string;
  location: string;
  job_type: string | null;
  experience_level: string | null;
  location_type?: "remote" | "onsite" | "hybrid";
  salary_min: number | null;
  salary_max: number | null;
  currency: string | null;
  requirements: any;
  benefits: any;
  required_skills: any;
  preferred_skills: any;
  skills?: any[];
  application_deadline: string | null;
  start_date: string | null;
  is_remote_friendly: boolean;
  urgent: boolean;
  featured: boolean;
  questions: any[];
  posted_date: string | null;
  created_at: string;
  updated_at: string | null;
  slug: string;
  has_applied?: boolean;
  category_id: number | null;
  category?: {
    id: number;
    name: string;
    slug: string;
  } | null;
  company: {
    id: number;
    name: string;
    logo_url: string | null;
    description: string | null;
    size: string | null;
    industry: string | null;
    website: string | null;
  };
  // Additional fields for JobListing compatibility
  status?: string;
  company_id?: number;
  applicants_count?: number;
  views_count?: number;
}

interface JobDetailClientProps {
  initialJob: Job;
  similarJobs: Job[];
  jobSlug: string;
}

// Separate component to handle search params (must be wrapped in Suspense)
function SearchParamsHandler({ onShouldAutoApply }: { onShouldAutoApply: (value: boolean) => void }) {
  const searchParams = useSearchParams();
  const shouldAutoApply = searchParams.get('apply') === 'true';
  
  useEffect(() => {
    onShouldAutoApply(shouldAutoApply);
  }, [shouldAutoApply, onShouldAutoApply]);
  
  return null;
}

function JobDetailClientContent({ initialJob, similarJobs, jobSlug, shouldAutoApply }: JobDetailClientProps & { shouldAutoApply: boolean }) {
  // Initialize state with server-provided data
  const [job, setJob] = useState<Job>(initialJob);
  const { initializeJobData } = useJobActions();
  const [isApplicationModalOpen, setIsApplicationModalOpen] = useState(false);
  const [hasApplied, setHasApplied] = useState(initialJob.has_applied || false);
  const [applicationStatus, setApplicationStatus] = useState<string | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const router = useRouter();
  const [hasTriggeredAutoApply, setHasTriggeredAutoApply] = useState(false);
  const { trackEvent } = useAnalytics();
  const { userRole, isAuthenticated } = useUser();
  const { isLoading: authLoading } = useAuth();
  
  // Use page tracking hook
  usePageTracking();

  // Initialize job actions with the provided job data
  useEffect(() => {
    if (job) {
      initializeJobData([job as any]);
      
      // Track SEO job detail viewed
      trackEvent('seo_job_detail_viewed', {
        job_id: job.id.toString(),
        job_title: job.title,
        company_name: job.company?.name || 'Unknown',
        job_slug: jobSlug,
        job_type: job.job_type || 'Unknown',
        salary_range: job.salary_min && job.salary_max ? `${job.salary_min}-${job.salary_max}` : 'Unknown',
        has_applied: job.has_applied || false,
        page: 'seo_job_detail'
      });

        trackFBViewContent({
          content_type: 'job',
          content_ids: [job.id.toString()],
          content_name: job.title,
          content_category: job.job_type || 'general',
        });

        // Push to GTM dataLayer for Google Ads conversion tracking
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: 'job_view', job_id: job.id.toString(), job_title: job.title });
      
      setHasApplied(job.has_applied || false);
      setApplicationStatus((job as any).application_status || null);
    }
  }, [job, initializeJobData, trackEvent, jobSlug]);

  // Check application status when authenticated user lands on page
  useEffect(() => {
    const checkAndUpdateApplicationStatus = async () => {
      if (job.id && isAuthenticated) {
        try {
          logger.debug('🔍 Job Detail Page: Checking application status for job:', job.id);
          
          // Check application status via API for authenticated users
          const appStatus = await checkApplicationStatus(job.id.toString());
          logger.debug('✅ Job Detail Page: Application status:', appStatus);
          
          if (appStatus && appStatus.has_applied && appStatus.application) {
            setHasApplied(true);
            setApplicationStatus(appStatus.application.status || 'pending');
          }
        } catch (error) {
          logger.error('❌ Job Detail Page: Error checking application status:', error);
        }
      }
    };

    checkAndUpdateApplicationStatus();
  }, [job.id, isAuthenticated]);

  // Listen for application events
  useEffect(() => {
    const handleJobApplicationSubmitted = (event: CustomEvent) => {
      if (event.detail.jobId && event.detail.jobId.toString() === job.id.toString()) {
        logger.debug('✅ Job Detail Page: Application submitted successfully');
        setHasApplied(true);
        setApplicationStatus('pending');
        setIsApplying(false);
      }
    };

    const handleJobApplicationFailed = (event: CustomEvent) => {
      if (event.detail.jobId && event.detail.jobId.toString() === job.id.toString()) {
        logger.debug('❌ Job Detail Page: Application failed, resetting state');
        setIsApplying(false);
        setHasApplied(job.has_applied || false);
      }
    };

    const handleJobApplicationStarted = (event: CustomEvent) => {
      if (event.detail.jobId && event.detail.jobId.toString() === job.id.toString()) {
        logger.debug('⏳ Job Detail Page: Application started');
        setIsApplying(true);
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
  }, [job.id, job.has_applied]);

  // Auto-open application modal when returning from login with ?apply=true
  useEffect(() => {
    // Check all conditions before auto-triggering
    if (
      shouldAutoApply &&              // ?apply=true in URL
      !hasTriggeredAutoApply &&        // Haven't already triggered
      isAuthenticated &&               // User is logged in
      !authLoading &&                  // Auth finished loading
      userRole === 'candidate' &&      // User is a candidate
      !hasApplied &&                   // Haven't already applied
      !isApplying                      // Not currently applying
    ) {
      logger.debug('🎯 Auto-opening application modal after login');
      setHasTriggeredAutoApply(true);
      setIsApplicationModalOpen(true);
      
      // Remove apply=true from URL to prevent re-trigger
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
      
      // Track auto-apply event
      trackEvent('auto_apply_triggered', {
        job_id: job.id.toString(),
        job_title: job.title,
        source: 'post_login_redirect',
        page: 'job_detail'
      });
    }
  }, [
    shouldAutoApply,
    hasTriggeredAutoApply,
    isAuthenticated,
    authLoading,
    userRole,
    hasApplied,
    isApplying,
    job.id,
    job.title,
    trackEvent
  ]);

  const handleApplyNow = () => {
    // Don't open the apply flow for expired jobs
    if (job.status === 'expired') {
      alert('This job is no longer accepting applications.');
      return;
    }

    // Wait for auth to finish loading
    if (authLoading) {
      logger.debug('⏳ Auth still loading, please wait...');
      return;
    }

    // Check if user is authenticated
    if (!isAuthenticated) {
      // Guest user - redirect to login with return URL
      const returnUrl = encodeURIComponent(window.location.pathname + `?apply=true`);
      router.push(`/login?redirect=${returnUrl}`);
      return;
    }

    // Check user role
    if (userRole === 'candidate') {
      // Candidate user - open application modal
      setIsApplicationModalOpen(true);
    } else if (userRole === 'employer') {
      // Employer user - show alert
      alert('Only job seekers can apply for jobs. Please log in as a candidate to apply.');
      return;
    } else {
      // Unknown role - redirect to login
      router.push('/login?message=Please log in as a job seeker to apply for jobs');
      return;
    }
  };

  const handleApplicationSubmitted = () => {
    logger.debug('handleApplicationSubmitted called in job profile');
    
    // Update local state immediately
    setHasApplied(true);
    setApplicationStatus('pending');
    
    logger.debug('Updated local state - hasApplied: true, applicationStatus: pending');
    
    // Push to GTM dataLayer for Google Ads conversion tracking
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'job_application', job_id: job.id.toString(), job_title: job.title });
  };

  // Prepare job data for display
  const jobData = {
    id: job.id.toString(),
    title: job.title,
    company: job.company.name,
    location: job.location,
    logoUrl: formatImageUrl(job.company.logo_url),
    jobUrl: generateJobUrl(job.id, job.title),
    description: job.description,
    salary: formatSalary(job.salary_min ?? undefined, job.salary_max ?? undefined, job.currency ?? undefined),
    employmentType: job.job_type || "Not specified",
    experienceLevel: job.experience_level || "Not specified",
    locationType: job.location_type || "Not specified",
    categoryId: job.category_id,
    categoryName: job.category?.name || null,
    
    requirements: (() => {
      return job.requirements ? (Array.isArray(job.requirements) ? job.requirements as string[] : (() => {
        try {
          const parsed = typeof job.requirements === 'string' ? JSON.parse(job.requirements) : job.requirements;
          return Array.isArray(parsed) ? parsed as string[] : [String(job.requirements)];
        } catch (e) {
          return [String(job.requirements)];
        }
      })()) : ["Requirements not specified"];
    })(),
    
    benefits: (() => {
      return job.benefits ? (Array.isArray(job.benefits) ? job.benefits as string[] : (() => {
        try {
          const parsed = typeof job.benefits === 'string' ? JSON.parse(job.benefits) : job.benefits;
          return Array.isArray(parsed) ? parsed as string[] : [String(job.benefits)];
        } catch (e) {
          return [String(job.benefits)];
        }
      })()) : ["Benefits not specified"];
    })(),
    
    requiredSkills: (() => {
      // First try to get skills from the relationship
      if (job.skills && Array.isArray(job.skills) && job.skills.length > 0) {
        return job.skills.map((skill: any) => skill.name || skill.title || String(skill));
      }
      
      // Fallback to required_skills JSON field
      return job.required_skills ? (Array.isArray(job.required_skills) ? job.required_skills as string[] : (() => {
        try {
          const parsed = typeof job.required_skills === 'string' ? JSON.parse(job.required_skills) : job.required_skills;
          return Array.isArray(parsed) ? parsed as string[] : [];
        } catch (e) {
          return [];
        }
      })()) : [];
    })(),
    
    preferredSkills: (() => {
      return job.preferred_skills ? (Array.isArray(job.preferred_skills) ? job.preferred_skills as string[] : (() => {
        try {
          const parsed = typeof job.preferred_skills === 'string' ? JSON.parse(job.preferred_skills) : job.preferred_skills;
          return Array.isArray(parsed) ? parsed as string[] : [];
        } catch (e) {
          return [];
        }
      })()) : [];
    })(),
    
    applicationDeadline: job.application_deadline ? formatDateReadable(job.application_deadline) : null,
    startDate: job.start_date ? formatDateReadable(job.start_date) : null,
    isRemoteFriendly: job.is_remote_friendly || false,
    isUrgent: job.urgent || false,
    isFeatured: job.featured || false,
    questions: job.questions || [],
    companyDetails: {
      about: job.company.description || "No company description available.",
      size: job.company.size || "Not specified",
      industry: job.company.industry || "Not specified",
      website: job.company.website || "#"
    },
    postedDate: (job.posted_date || job.created_at) ? formatDateReadable(job.posted_date || job.created_at) : "Recently posted"
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col max-md:overflow-x-hidden">
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <main className="flex-grow py-8 max-md:py-4">
        {/* Breadcrumb Navigation */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-4 max-md:px-3 max-md:mb-3">
          <Breadcrumb 
            items={[
              { name: 'Jobs', href: '/jobs' },
              { 
                name: jobData.title.length > 50 
                  ? `${jobData.title.substring(0, 50)}...` 
                  : jobData.title,
                current: true 
              }
            ]}
          />
        </div>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(generateBreadcrumbSchema([
              { name: 'Home', url: process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com', position: 1 },
              { name: 'Jobs', url: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com'}/jobs`, position: 2 },
              { name: jobData.title, url: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com'}/jobs/${jobData.id}/${jobSlug}`, position: 3 }
            ]))
          }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 max-md:px-3 max-md:overflow-hidden">
          {/* Job Header */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8 max-md:p-4 max-md:mb-4 max-md:overflow-hidden max-md:rounded-md">
            <div className="flex flex-col md:flex-row md:items-center max-md:gap-4">
              <div className="flex-grow max-md:min-w-0">
                <div className="flex items-start gap-4 mb-4 max-md:gap-3 max-md:mb-3">
                  <div className="relative h-14 w-14 rounded-md overflow-hidden bg-gray-100 border border-gray-200 flex-shrink-0 max-md:h-12 max-md:w-12">
                    <Image
                      src={jobData.logoUrl}
                      alt={`${jobData.company} logo`}
                      fill
                      className="object-contain"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = '/fallback-logo.svg';
                      }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h1 className="text-2xl font-bold text-gray-900 mb-2 max-md:text-xl max-md:mb-2 max-md:break-words max-md:overflow-hidden max-md:line-clamp-2">{jobData.title}</h1>
                    <p className="text-lg text-gray-600 mb-0 max-md:text-base max-md:break-words max-md:overflow-hidden">{jobData.company} • {jobData.location}</p>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2 mb-2 max-md:gap-1 max-md:mb-2 max-md:overflow-x-auto max-md:flex-nowrap max-md:pb-1">
                  {jobData.categoryName && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800 max-md:whitespace-nowrap max-md:text-[10px] max-md:px-1.5 max-md:py-0.5">
                      {jobData.categoryName}
                    </span>
                  )}
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-100 text-teal-800 max-md:whitespace-nowrap max-md:text-[10px] max-md:px-1.5 max-md:py-0.5">
                    {jobData.employmentType}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 max-md:whitespace-nowrap max-md:text-[10px] max-md:px-1.5 max-md:py-0.5">
                    {jobData.postedDate}
                  </span>
                  {jobData.locationType && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 capitalize max-md:whitespace-nowrap max-md:text-[10px] max-md:px-1.5 max-md:py-0.5">
                      {jobData.locationType}
                    </span>
                  )}
                  {jobData.experienceLevel && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 capitalize max-md:whitespace-nowrap max-md:text-[10px] max-md:px-1.5 max-md:py-0.5">
                      {formatExperienceLevel(jobData.experienceLevel)}
                    </span>
                  )}
                  {jobData.isUrgent && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 max-md:whitespace-nowrap max-md:text-[10px] max-md:px-1.5 max-md:py-0.5">
                      🔥 Urgent
                    </span>
                  )}
                  {jobData.isFeatured && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 max-md:whitespace-nowrap max-md:text-[10px] max-md:px-1.5 max-md:py-0.5">
                      ⭐ Featured
                    </span>
                  )}
                  {jobData.isRemoteFriendly && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 max-md:whitespace-nowrap max-md:text-[10px] max-md:px-1.5 max-md:py-0.5">
                      🏠 Remote OK
                    </span>
                  )}
                </div>
                
                <p className="text-teal-600 font-semibold max-md:text-sm">{jobData.salary}</p>
              </div>
              
              <div className="mt-4 md:mt-0 max-md:w-full max-md:mt-3">
                {(() => {
                  const isApplied = hasApplied || job.has_applied;
                  
                  if (isApplied) {
                    const status = applicationStatus || (job as any).application_status || 'Applied';
                    return (
                      <button 
                        disabled
                        className="w-full md:w-auto px-6 py-3 bg-green-100 text-green-700 font-medium rounded-md cursor-not-allowed border border-green-300 max-md:text-sm max-md:py-2"
                        title={`Application Status: ${status}`}
                      >
                        ✅ Applied {status !== 'Applied' ? `(${status.charAt(0).toUpperCase() + status.slice(1)})` : ''}
                      </button>
                    );
                  }

                  if (isApplying) {
                    return (
                      <button 
                        disabled
                        className="w-full md:w-auto px-6 py-3 bg-gray-100 text-gray-600 font-medium rounded-md cursor-not-allowed max-md:text-sm max-md:py-2"
                        title="Submitting application..."
                      >
                        ⏳ Applying...
                      </button>
                    );
                  }

                  if (isAuthenticated && userRole === 'employer') {
                    return (
                      <button 
                        disabled
                        className="w-full md:w-auto px-6 py-3 bg-gray-300 text-gray-600 font-medium rounded-md cursor-not-allowed max-md:text-sm max-md:py-2"
                        title="Employers cannot apply for jobs"
                      >
                        View Job Details
                      </button>
                    );
                  }

                  return (
                    <button 
                      onClick={handleApplyNow}
                      className="w-full md:w-auto px-6 py-3 bg-teal-600 text-white font-medium rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-colors max-md:text-sm max-md:py-2"
                    >
                      Apply Now
                    </button>
                  );
                })()}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-md:gap-4 max-md:overflow-hidden">
            {/* Main Content */}
            <div className="lg:col-span-2 max-md:min-w-0 max-md:overflow-hidden">
              <JobDescription
                title={jobData.title}
                company={jobData.company}
                location={jobData.location}
                description={jobData.description}
                benefits={jobData.benefits}
                postedDate={jobData.postedDate}
                salary={jobData.salary}
                employmentType={jobData.employmentType}
                jobUrl={jobData.jobUrl}
                experienceLevel={jobData.experienceLevel}
                locationType={jobData.locationType}
                requiredSkills={jobData.requiredSkills}
                preferredSkills={jobData.preferredSkills}
                applicationDeadline={jobData.applicationDeadline}
                startDate={jobData.startDate}
                isRemoteFriendly={jobData.isRemoteFriendly}
                isUrgent={jobData.isUrgent}
                isFeatured={jobData.isFeatured}
                questions={jobData.questions}
                jobId={job.id}
              />
            </div>

            {/* Sidebar */}
            <div className="space-y-8 max-md:space-y-4 max-md:min-w-0 max-md:overflow-hidden">
              <CompanyDetails
                company={jobData.company}
                logoUrl={jobData.logoUrl}
                about={jobData.companyDetails.about}
                size={jobData.companyDetails.size}
                industry={jobData.companyDetails.industry}
                website={jobData.companyDetails.website}
              />

              {/* Quick Apply Card */}
              <div className="bg-gradient-to-r from-teal-500 to-blue-500 rounded-lg shadow-md overflow-hidden">
                <div className="p-6 text-center max-md:p-4">
                  <h3 className="text-lg font-semibold text-white mb-2 max-md:text-base">Ready to Apply?</h3>
                  <p className="text-white opacity-90 mb-4 max-md:text-sm max-md:mb-3">Submit your application in just a few clicks</p>
                  {(() => {
                    const isApplied = hasApplied || job.has_applied;
                    
                    if (isApplied) {
                      const status = applicationStatus || (job as any).application_status || 'Applied';
                      return (
                        <button 
                          disabled
                          className="w-full bg-green-100 text-green-700 font-medium py-2 px-4 rounded-md cursor-not-allowed border border-green-300 max-md:text-sm max-md:py-2"
                          title={`Application Status: ${status}`}
                        >
                          ✅ Applied {status !== 'Applied' ? `(${status.charAt(0).toUpperCase() + status.slice(1)})` : ''}
                        </button>
                      );
                    }

                    if (isApplying) {
                      return (
                        <button 
                          disabled
                          className="w-full bg-gray-200 text-gray-600 font-medium py-2 px-4 rounded-md cursor-not-allowed max-md:text-sm max-md:py-2"
                          title="Submitting application..."
                        >
                          ⏳ Applying...
                        </button>
                      );
                    }

                    if (isAuthenticated && userRole === 'employer') {
                      return (
                        <button 
                          disabled
                          className="w-full bg-gray-200 text-gray-600 font-medium py-2 px-4 rounded-md cursor-not-allowed max-md:text-sm max-md:py-2"
                          title="Employers cannot apply for jobs"
                        >
                          View Details Only
                        </button>
                      );
                    }

                    return (
                      <button 
                        onClick={handleApplyNow}
                        className="w-full bg-white text-teal-600 font-medium py-2 px-4 rounded-md hover:bg-teal-50 transition-colors max-md:text-sm max-md:py-2"
                      >
                        Quick Apply
                      </button>
                    );
                  })()}
                </div>
              </div>

              {/* Job Alert Card */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 max-md:p-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 max-md:text-base max-md:mb-3">Get Similar Job Alerts</h3>
                <div className="space-y-4 max-md:space-y-3">
                  <JobAlertWidget 
                    jobId={job.id}
                    jobTitle={job.title}
                    variant="compact"
                    fullWidth={true}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Similar Jobs Section */}
          <div className="mt-12 max-md:mt-8">
            <SimilarJobs jobId={job.id} />
          </div>
        </div>
      </main>

      <Footer />

      {/* Job Application Wrapper - Handles Auto Apply or Modal */}
      <JobApplyWrapper
        isOpen={isApplicationModalOpen}
        onClose={() => setIsApplicationModalOpen(false)}
        job={job as any}
        onApplicationSubmitted={handleApplicationSubmitted}
      />
    </div>
  );
}

// Main export with Suspense wrapper for SearchParams
export default function JobDetailClient({ initialJob, similarJobs, jobSlug }: JobDetailClientProps) {
  const [shouldAutoApply, setShouldAutoApply] = useState(false);
  
  return (
    <>
      <Suspense fallback={null}>
        <SearchParamsHandler onShouldAutoApply={setShouldAutoApply} />
      </Suspense>
      <JobDetailClientContent 
        initialJob={initialJob}
        similarJobs={similarJobs}
        jobSlug={jobSlug}
        shouldAutoApply={shouldAutoApply}
      />
    </>
  );
}
