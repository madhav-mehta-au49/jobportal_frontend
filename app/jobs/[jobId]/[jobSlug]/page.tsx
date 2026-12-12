import { Metadata } from 'next';
import { logger } from '@/app/lib/logger';
import { notFound } from 'next/navigation';
import JobDetailClient from './JobDetailClient';

// ============================================================================
// ISR Configuration - 4 hours revalidation for job details
// ============================================================================
export const revalidate = 14400;

// ============================================================================
// TypeScript Interfaces
// ============================================================================

interface JobPageProps {
  params: Promise<{
    jobId: string;
    jobSlug: string;
  }>;
}

interface Job {
  id: number;
  title: string;
  description: string;
  location: string;
  job_type: string | null;
  experience_level: string | null;
  location_type: string | null;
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
}

interface ApiResponse {
  success?: boolean;
  data?: Job;
}

// ============================================================================
// Data Fetching Functions
// ============================================================================

/**
 * Fetch job by ID from backend API with ISR caching
 */
async function getJobById(jobId: string): Promise<Job | null> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  try {
    const response = await fetch(`${apiUrl}/jobs/${jobId}`, {
      next: { 
        revalidate: 1800, // 30 minutes cache
        tags: ['jobs', `job-${jobId}`]
      }
    });

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error(`Failed to fetch job: ${response.status}`);
    }

    const data = await response.json() as ApiResponse;
    return data.data || null;
  } catch (error) {
    logger.error(`Error fetching job ${jobId}:`, error);
    return null;
  }
}

/**
 * Fetch similar jobs for sidebar
 */
async function getSimilarJobs(jobId: number, categoryId: number | null): Promise<Job[]> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  try {
    const params = new URLSearchParams();
    if (categoryId) {
      params.append('category_id', categoryId.toString());
    }
    params.append('per_page', '5');
    params.append('status', 'active');
    
    const response = await fetch(`${apiUrl}/jobs?${params.toString()}`, {
      next: { 
        revalidate: 1800,
        tags: ['jobs', 'similar-jobs']
      }
    });

    if (!response.ok) {
      return [];
    }

    const data = await response.json() as any;
    const jobs = data.data?.data || data.data || [];
    
    // Filter out the current job
    return jobs.filter((job: Job) => job.id !== jobId).slice(0, 5);
  } catch (error) {
    logger.error('Error fetching similar jobs:', error);
    return [];
  }
}

// ============================================================================
// Static Generation Configuration
// ============================================================================

/**
 * Generate static params for active jobs at build time
 * Fetches multiple pages to pre-render more job pages
 */
export async function generateStaticParams() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  const allJobs: { jobId: string; jobSlug: string }[] = [];
  const maxPages = 5;

  try {
    for (let page = 1; page <= maxPages; page++) {
      const response = await fetch(`${apiUrl}/jobs?status=active&per_page=100&page=${page}&sort_by=created_at&sort_order=desc`);
      
      if (!response.ok) {
        logger.warn(`Failed to fetch jobs for generateStaticParams page ${page}: ${response.status}`);
        break;
      }

      const data = await response.json() as any;
      const jobs = data.data?.data || data.data || [];

      if (jobs.length === 0) break;

      for (const job of jobs) {
        allJobs.push({
          jobId: job.id.toString(),
          jobSlug: job.slug || job.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
        });
      }

      // Stop if we've reached the last page
      const lastPage = data.data?.last_page || data.last_page || 1;
      if (page >= lastPage) break;
    }

    return allJobs;
  } catch (error) {
    logger.error('Error generating static params:', error);
    return [];
  }
}

// ============================================================================
// Metadata Generation (SEO)
// ============================================================================

/**
 * Generate metadata for job detail pages
 * Includes Open Graph tags, Twitter cards, and structured data
 */
export async function generateMetadata({ params }: JobPageProps): Promise<Metadata> {
  const { jobId } = await params;
  const job = await getJobById(jobId);

  if (!job) {
    return {
      title: 'Job Not Found',
      description: 'The requested job posting could not be found.'
    };
  }

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.joblumin.com';
  const jobUrl = `${baseUrl}/jobs/${job.id}/${job.slug}`;
  const logoUrl = job.company.logo_url 
    ? (job.company.logo_url.startsWith('http') 
        ? job.company.logo_url 
        : `${baseUrl}/storage/${job.company.logo_url}`)
    : `${baseUrl}/fallback-logo.svg`;

  // Format salary for display
  const salaryText = job.salary_min && job.salary_max
    ? `${job.currency || 'INR'} ${job.salary_min.toLocaleString()} - ${job.salary_max.toLocaleString()}`
    : 'Competitive salary';

  // Build rich description
  const description = job.description 
    ? `${job.title} at ${job.company.name} in ${job.location}. ${salaryText}. Apply now for this ${job.job_type || 'full-time'} position.`
    : `Apply for ${job.title} at ${job.company.name}. ${salaryText}.`;

  return {
    title: `${job.title} at ${job.company.name} | JobLumin`,
    description: description.substring(0, 160),
    keywords: [
      job.title,
      job.company.name,
      job.location,
      job.job_type || 'job',
      job.experience_level || 'experience',
      ...(job.category?.name ? [job.category.name] : [])
    ].join(', '),
    
    // Open Graph
    openGraph: {
      title: `${job.title} - ${job.company.name}`,
      description: description.substring(0, 200),
      url: jobUrl,
      siteName: 'JobLumin',
      locale: 'en_US',
      type: 'website',
      images: [
        {
          url: logoUrl,
          width: 1200,
          height: 630,
          alt: `${job.company.name} logo`
        }
      ]
    },
    
    // Twitter Card
    twitter: {
      card: 'summary_large_image',
      title: `${job.title} - ${job.company.name}`,
      description: description.substring(0, 200),
      images: [logoUrl],
      creator: '@JobLumin'
    },
    
    // Canonical URL
    alternates: {
      canonical: jobUrl
    },
    
    // Robots
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    
    // Additional meta tags
    other: {
      'article:published_time': job.posted_date || job.created_at,
      'article:modified_time': job.updated_at || job.created_at,
      'og:job:company': job.company.name,
      'og:job:location': job.location,
      'og:job:salary': salaryText,
      'og:job:type': job.job_type || 'Full-time'
    }
  };
}

// ============================================================================
// Main Page Component (Server Component)
// ============================================================================

export default async function JobDetailPage({ params }: JobPageProps) {
  const { jobId, jobSlug } = await params;
  
  // Fetch job data server-side
  const job = await getJobById(jobId);
  
  if (!job) {
    notFound();
  }
  
  // Fetch similar jobs
  const similarJobs = await getSimilarJobs(job.id, job.category_id);
  
  // Generate structured data for SEO (JobPosting schema)
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.joblumin.com';
  const jobUrl = `${baseUrl}/jobs/${job.id}/${jobSlug}`;
  
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description,
    datePosted: job.posted_date || job.created_at,
    validThrough: job.application_deadline || undefined,
    employmentType: job.job_type?.toUpperCase().replace(' ', '_') || 'FULL_TIME',
    hiringOrganization: {
      '@type': 'Organization',
      name: job.company.name,
      sameAs: job.company.website || undefined,
      logo: job.company.logo_url 
        ? (job.company.logo_url.startsWith('http') 
            ? job.company.logo_url 
            : `${baseUrl}/storage/${job.company.logo_url}`)
        : undefined
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: job.location,
        addressCountry: 'IN'
      }
    },
    baseSalary: job.salary_min && job.salary_max ? {
      '@type': 'MonetaryAmount',
      currency: job.currency || 'INR',
      value: {
        '@type': 'QuantitativeValue',
        minValue: job.salary_min,
        maxValue: job.salary_max,
        unitText: 'YEAR'
      }
    } : undefined,
    identifier: {
      '@type': 'PropertyValue',
      name: job.company.name,
      value: job.id.toString()
    },
    url: jobUrl,
    directApply: true,
    jobLocationType: job.location_type === 'remote' ? 'TELECOMMUTE' : undefined
  };
  
  return (
    <>
      {/* Inject structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData)
        }}
      />
      
      {/* Render client component with server-fetched data */}
      <JobDetailClient 
        initialJob={job}
        similarJobs={similarJobs}
        jobSlug={jobSlug}
      />
    </>
  );
}
