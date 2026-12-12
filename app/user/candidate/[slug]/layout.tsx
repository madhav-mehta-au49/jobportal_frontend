import { Metadata } from 'next';
import { logger } from '@/app/lib/logger';
import { notFound } from 'next/navigation';

interface CandidateLayoutProps {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

// Generate metadata for SEO and social sharing
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  
  try {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
    const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    
    // Fetch candidate data from API
    const response = await fetch(`${API_URL}/candidates/slug/${slug}`, {
      next: { revalidate: 3600 } // Cache for 1 hour
    });
    
    if (!response.ok) {
      return {
        title: 'Candidate Profile | JobLumin',
        description: 'Discover talented professionals on JobLumin',
      };
    }
    
    const data = await response.json();
    
    if ((data.success || data.status === 'success') && data.data) {
      const candidate = data.data;
      const candidateUrl = `${BASE_URL}/user/candidate/${slug}`;
      
      // Construct title
      const title = candidate.name 
        ? `${candidate.name}${candidate.headline ? ` - ${candidate.headline}` : ''} | JobLumin`
        : 'Candidate Profile | JobLumin';
      
      // Construct description
      const description = candidate.about || candidate.bio || candidate.professional_summary || 
        `${candidate.name || 'Experienced professional'} - View profile, skills, experience and contact information on JobLumin.`;
      
      // Get profile image
      const profileImage = candidate.profile_picture || 
        candidate.profile_picture_url || 
        candidate.photo_url || 
        `${BASE_URL}/images/default-avatar.png`;
      
      return {
        title,
        description,
        alternates: {
          canonical: candidateUrl,
        },
        openGraph: {
          title: candidate.name 
            ? `${candidate.name}${candidate.headline ? ` - ${candidate.headline}` : ''}`
            : 'Candidate Profile',
          description,
          type: 'profile',
          url: candidateUrl,
          images: [
            {
              url: profileImage,
              width: 1200,
              height: 630,
              alt: candidate.name || 'Candidate Profile',
            }
          ],
          siteName: 'JobLumin',
        },
        twitter: {
          card: 'summary_large_image',
          title: candidate.name 
            ? `${candidate.name}${candidate.headline ? ` - ${candidate.headline}` : ''}`
            : 'Candidate Profile',
          description,
          images: [profileImage],
        },
        robots: {
          index: true,
          follow: true,
        },
      };
    }
  } catch (error) {
    logger.error('Error generating metadata for candidate:', error);
  }
  
  // Fallback metadata
  return {
    title: 'Candidate Profile | JobLumin',
    description: 'Discover talented professionals on JobLumin',
  };
}

export default function CandidateLayout({ children }: CandidateLayoutProps) {
  return <>{children}</>;
}
