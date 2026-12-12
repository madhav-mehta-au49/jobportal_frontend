"use client";

import { useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useParams, useRouter } from 'next/navigation';
import { JobService } from '@/app/services/jobs/jobService';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';

// This page handles the redirect from /user/jobs/[jobId] to /jobs/[jobId]/[jobSlug]
export default function JobRedirectPage() {
  const params = useParams();
  const router = useRouter();
  const { trackEvent } = useAnalytics();
  
  // Use page tracking hook
  usePageTracking();
  
  useEffect(() => {
    const redirectToJobWithSlug = async () => {
      try {
        const jobId = params.jobId as string;
        
        if (!jobId) {
          router.push('/jobs');
        }
        
        // Fetch job details to get the slug
        const job = await JobService.getJob(parseInt(jobId));
        
        if (job) {
          // Track job detail viewed (redirect)
          trackEvent('job_detail_viewed', {
            job_id: jobId,
            job_title: job.title,
            company_name: job.company?.name || 'Unknown',
            view_type: 'redirect_to_slug',
            page: 'job_detail_redirect'
          });
          
          // Create slug from title if not available
          const slug = job.slug || createSlugFromTitle(job.title);
          
          // Redirect to the correct URL with slug
          router.replace(`/jobs/${jobId}/${slug}${window.location.search}`);
        } else {
          // Job not found, redirect to jobs list
          router.push('/jobs');
        }
      } catch (error) {
        logger.error('Error fetching job for redirect:', error);
        // If there's an error, redirect to jobs list
        router.push('/jobs');
      }
    };
    
    redirectToJobWithSlug();
  }, [params.jobId, router]);
  
  // Create a slug from job title
  const createSlugFromTitle = (title: string): string => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };
  
  // Show loading while redirecting
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading job details...</p>
      </div>
    </div>
  );
}
