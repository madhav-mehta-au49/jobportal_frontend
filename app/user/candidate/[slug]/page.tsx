import { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getCandidateBySlugSSR, getTopCandidateSlugs } from '@/app/services/candidate/candidateSSR';
import CandidateProfileClient from './CandidateProfileClient';

// ISR Configuration: Revalidate every 4 hours
export const revalidate = 14400;

/**
 * Generate static params for top candidates
 * Pre-renders the most active/recent 50 candidate profiles
 */
export async function generateStaticParams() {
  try {
    const slugs = await getTopCandidateSlugs(50);
    return slugs.map((slug: string) => ({
      slug: slug,
    }));
  } catch (error) {
    console.error('Error generating static params for candidates:', error);
    return [];
  }
}

/**
 * Generate metadata for SEO
 * Includes OpenGraph tags, structured data, and privacy controls
 */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const candidate = await getCandidateBySlugSSR(slug);

  // Backend enforces privacy rules - no data returned for private/invalid profiles
  if (!candidate) {
    return {
      title: 'Candidate Not Found | JobLumin',
      description: 'The candidate profile you are looking for could not be found.',
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  // Build profile metadata
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.joblumin.com';
  const profileUrl = `${baseUrl}/user/candidate/${slug}`;
  const title = `${candidate.name}${candidate.headline ? ` - ${candidate.headline}` : ''} | JobLumin`;
  const description = candidate.professional_summary || 
                     candidate.about || 
                     `View ${candidate.name}'s professional profile on JobLumin. ${candidate.headline || ''}`.trim();

  // Profile image for social sharing
  const profileImage = candidate.profile_picture 
    ? (candidate.profile_picture.startsWith('http') 
        ? candidate.profile_picture 
        : `${baseUrl}/storage/${candidate.profile_picture}`)
    : `${baseUrl}/fallback-avatar.svg`;

  return {
    title,
    description,
    keywords: [
      candidate.name,
      candidate.headline || '',
      ...(candidate.skills?.map((s: any) => s.name) || []),
      'candidate profile',
      'job seeker',
      'professional profile',
    ].filter(Boolean),
    authors: [{ name: candidate.name }],
    openGraph: {
      title,
      description,
      url: profileUrl,
      siteName: 'JobLumin',
      locale: 'en_US',
      type: 'profile',
      images: [
        {
          url: profileImage,
          width: 800,
          height: 800,
          alt: `${candidate.name}'s profile picture`,
        },
      ],
      ...(candidate.name && {
        firstName: candidate.name.split(' ')[0],
        lastName: candidate.name.split(' ').slice(1).join(' '),
      }),
    },
    twitter: {
      card: 'summary',
      title,
      description,
      images: [profileImage],
    },
    alternates: {
      canonical: profileUrl,
    },
    robots: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
    // Person Structured Data (JSON-LD)
    other: {
      'script:ld+json': JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: candidate.name,
        ...(candidate.headline && { jobTitle: candidate.headline }),
        ...(candidate.location && { address: { '@type': 'PostalAddress', addressLocality: candidate.location } }),
        ...(candidate.professional_summary && { description: candidate.professional_summary }),
        ...(profileImage && { image: profileImage }),
        url: profileUrl,
        ...(candidate.linkedin_profile && { sameAs: [candidate.linkedin_profile] }),
        ...(candidate.skills && candidate.skills.length > 0 && {
          knowsAbout: candidate.skills.map((s: any) => s.name),
        }),
        ...(candidate.experiences && candidate.experiences.length > 0 && {
          worksFor: candidate.experiences.slice(0, 1).map((exp: any) => ({
            '@type': 'Organization',
            name: exp.company_name || exp.company,
          })),
        }),
      }),
    },
  };
}

/**
 * Candidate Profile Page (Server Component)
 * Fetches candidate data server-side for SEO and ISR caching
 */
export default async function CandidateProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const candidate = await getCandidateBySlugSSR(slug);

  // Backend enforces privacy and validation - no data returned for private/invalid profiles
  if (!candidate) {
    notFound();
  }

  // CandidateProfileClient uses useSearchParams() which requires a Suspense boundary
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
      <CandidateProfileClient initialCandidate={candidate} />
    </Suspense>
  );
}

