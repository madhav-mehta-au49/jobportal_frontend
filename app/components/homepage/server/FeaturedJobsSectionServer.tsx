import Link from 'next/link';
import { logger } from '@/app/lib/logger';
import { FiArrowRight } from 'react-icons/fi';
import ServerJobCard from './ServerJobCard';
import type { JobListing } from '@/app/user/types/jobs';

async function fetchFeaturedJobs(): Promise<JobListing[]> {
  try {
    const API_BASE = process.env.NEXT_PUBLIC_API_URL;
    if (!API_BASE) {
      logger.error('NEXT_PUBLIC_API_URL is not configured');
      return [];
    }
    
    const response = await fetch(`${API_BASE}/jobs/featured?limit=5`, {
      next: { revalidate: 300 }, // Revalidate every 5 minutes
      signal: AbortSignal.timeout(15000)
    });
    
    if (!response.ok) {
      logger.error('Failed to fetch featured jobs:', response.statusText);
      return [];
    }
    
    const data = await response.json() as { data?: JobListing[] };
    return Array.isArray(data.data) ? data.data : [];
  } catch (error) {
    logger.error('Error fetching featured jobs:', error);
    return [];
  }
}

async function fetchLatestJobsFallback(): Promise<JobListing[]> {
  try {
    const API_BASE = process.env.NEXT_PUBLIC_API_URL;
    if (!API_BASE) return [];
    
    const response = await fetch(`${API_BASE}/jobs?limit=5`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(15000)
    });
    
    if (!response.ok) return [];
    
    const data = await response.json() as { data?: JobListing[] };
    return Array.isArray(data.data) ? data.data : [];
  } catch (error) {
    logger.error('Error fetching fallback jobs:', error);
    return [];
  }
}

export default async function FeaturedJobsSectionServer() {
  let jobs = await fetchFeaturedJobs();
  const isFeatured = jobs.length > 0;
  
  // Fallback to latest jobs if no featured jobs available
  if (!isFeatured) {
    jobs = await fetchLatestJobsFallback();
  }
  
  const title = isFeatured ? 'Featured Jobs' : 'Top Jobs';
  const viewAllHref = isFeatured ? '/jobs/featured' : '/jobs';
  const viewAllText = isFeatured ? 'View All Featured Jobs' : 'View All Jobs';

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 sm:mb-8 gap-2 sm:gap-0">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900">{title}</h2>
        <Link
          href={viewAllHref}
          className="text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1 group text-sm sm:text-base"
        >
          {viewAllText}
          <FiArrowRight className="group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>
      
      {jobs.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-4 sm:p-6 text-center text-gray-500 text-sm sm:text-base">
          No jobs to display yet.
        </div>
      ) : (
        <div className="flex flex-row gap-3 sm:gap-4 overflow-x-auto no-scrollbar py-2 pb-4 -mx-2 px-2">
          {jobs.map((job) => (
            <div 
              className="shrink-0 w-[240px] sm:w-[260px] lg:w-[280px]" 
              key={job.id}
            >
              <ServerJobCard job={job} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}