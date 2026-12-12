import { Metadata } from 'next';
import { logger } from '@/app/lib/logger';
import { generateJobMetadata, JobSEOData } from '../../../../lib/seo/job-seo-utils';

interface JobPageParams {
  params: Promise<{
    jobId: string;
    jobSlug: string;
  }>;
}

export async function generateMetadata({ params }: JobPageParams): Promise<Metadata> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  const { jobId, jobSlug } = await params;
  
  try {
    const response = await fetch(`${apiUrl}/job-listings/${jobId}`, {
      next: { revalidate: 3600 }, // Cache for 1 hour
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      logger.error(`Failed to fetch job ${jobId}: ${response.status}`);
      return {
        title: 'Job Not Found | JobLumin',
        description: 'The requested job could not be found. Browse our latest job opportunities.',
        robots: { index: false, follow: true }
      };
    }
    
    const data: any = await response.json();
    const job = data.data || data;
    
    if (!job) {
      return {
        title: 'Job Not Found | JobLumin',
        description: 'The requested job could not be found. Browse our latest job opportunities.',
        robots: { index: false, follow: true }
      };
    }

    // Map the API response to our SEO data interface
    const jobSEOData: JobSEOData = {
      id: job.id,
      title: job.title,
      description: job.description,
      company: {
        name: job.company?.name || 'Company',
        logo_url: job.company?.logo_url
      },
      location: job.location,
      salary_min: job.salary_min,
      salary_max: job.salary_max,
      currency: job.currency,
      job_type: job.job_type,
      experience_level: job.experience_level,
      required_skills: parseSkills(job.required_skills),
      posted_date: job.posted_date,
      created_at: job.created_at,
      updated_at: job.updated_at,
      slug: jobSlug
    };

    const metadata = generateJobMetadata(jobSEOData);
    
    // Ensure canonical URL is set correctly
    const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    const canonicalUrl = `${BASE_URL}/jobs/${jobId}/${jobSlug}`;
    
    return {
      ...metadata,
      alternates: {
        canonical: canonicalUrl,
      },
    };
    
  } catch (error) {
    logger.error('Error generating job metadata:', error);
    return {
      title: 'Job Details | JobLumin',
      description: 'Discover exciting job opportunities and advance your career with JobLumin.',
      robots: { index: true, follow: true }
    };
  }
}

// Helper function to parse skills from different formats
function parseSkills(skills: any): string[] {
  if (!skills) return [];
  
  if (Array.isArray(skills)) {
    return skills.map(skill => String(skill));
  }
  
  if (typeof skills === 'string') {
    try {
      const parsed = JSON.parse(skills);
      return Array.isArray(parsed) ? parsed.map(skill => String(skill)) : [skills];
    } catch {
      return [skills];
    }
  }
  
  return [];
}

export default function JobLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
