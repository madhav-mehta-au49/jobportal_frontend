import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { logger } from '@/app/lib/logger';

// ISR: Cache short link pages for 24 hours (redirects don't change often)
export const revalidate = 86400;

interface PageProps {
  params: Promise<{ code: string }>;
}

// Generate metadata for social sharing
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { code } = await params;
  
  try {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
    const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    
    // Get short link details from API
    const response = await fetch(`${API_URL}/share/shortlink/${code}/meta`, {
      next: { revalidate: 3600 } // Cache for 1 hour
    });
    
    if (!response.ok) {
      return {
        title: 'Job Opportunity | JobLumin',
        description: 'Discover amazing job opportunities on JobLumin',
      };
    }
    
    const data = await response.json() as any;
    
    if (data.success && data.data) {
      const { title, description, image, type, url } = data.data;
      
      return {
        title,
        description,
        alternates: {
          canonical: url || `${BASE_URL}/j/${code}`, // Set canonical URL to target URL
        },
        openGraph: {
          title,
          description,
          type: 'website',
          url: url || `${BASE_URL}/j/${code}`, // Use the actual target URL from API
          images: image ? [
            {
              url: image,
              width: 1200,
              height: 630,
              alt: title,
            }
          ] : [],
          siteName: 'JobLumin',
        },
        twitter: {
          card: 'summary_large_image',
          title,
          description,
          images: image ? [image] : [],
        },
      };
    }
  } catch (error) {
    logger.error('Error fetching metadata:', error);
  }
  
  return {
    title: 'Job Opportunity | JobLumin',
    description: 'Discover amazing job opportunities on JobLumin',
  };
}

// This component handles the redirect
export default async function JobShortLinkPage({ params }: PageProps) {
  const { code } = await params;
  
  // Fetch the actual target URL from the API
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  let redirectUrl = '/jobs'; // Default fallback for jobs
  
  try {
    const response = await fetch(`${API_URL}/share/shortlink/${code}/stats`, {
      next: { revalidate: 0 } // Don't cache redirects
    });
    
    if (response.ok) {
      const data = await response.json() as any;
      if (data.success && data.data && data.data.target_url) {
        redirectUrl = data.data.target_url;
      }
    }
  } catch (error) {
    logger.error('Error fetching short link:', error);
  }
  
  // Use server-side redirect (proper 307 status code)
  // This is faster and more efficient than client-side redirect
  redirect(redirectUrl);
}
