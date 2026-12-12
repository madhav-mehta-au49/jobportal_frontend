/**
 * Homepage SEO Utilities
 * Generates comprehensive SEO metadata for the homepage
 */

import { Metadata } from 'next';
import { SEO_CONFIG, formatUrl, formatImageUrl } from './seo-config';

export interface HomepageSEOData {
  jobCount?: number;
  companyCount?: number;
  candidateCount?: number;
  featuredCategories?: string[];
}

/**
 * Generate homepage metadata
 */
export function generateHomepageMetadata(data?: HomepageSEOData): Metadata {
  const { pages, siteName, siteUrl, defaultOgImage } = SEO_CONFIG;
  
  // Enhance description with dynamic data if available
  let description = pages.home.description;
  if (data?.jobCount) {
    description = `Discover ${data.jobCount.toLocaleString()}+ job opportunities across India. Connect with ${data.companyCount ? data.companyCount.toLocaleString() + '+ ' : ''}top employers, upload your resume, and apply to jobs instantly. Your career starts here!`;
  }
  
  return {
    title: pages.home.title,
    description,
    keywords: pages.home.keywords,
    authors: [{ name: 'JobLumin Team' }],
    robots: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
    alternates: {
      canonical: siteUrl,
    },
    openGraph: {
      type: 'website',
      url: siteUrl,
      title: pages.home.title,
      description,
      siteName,
      locale: 'en_IN',
      images: [
        {
          url: formatImageUrl(defaultOgImage),
          width: 1200,
          height: 630,
          alt: `${siteName} - Find Your Dream Job`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      site: SEO_CONFIG.social.twitter,
      creator: SEO_CONFIG.social.twitter,
      title: pages.home.title,
      description,
      images: [formatImageUrl(defaultOgImage)],
    },
    other: {
      'og:phone_number': SEO_CONFIG.contact.phone,
      'og:email': SEO_CONFIG.contact.email,
    },
  };
}

/**
 * Generate homepage JSON-LD structured data (returns @graph format for StructuredData component)
 */
export function generateHomepageJsonLd(data?: HomepageSEOData) {
  const schemas = generateHomepageSchemas(data);
  return [schemas.website, schemas.organization, schemas.breadcrumb];
}

/**
 * Generate individual homepage schemas
 */
export function generateHomepageSchemas(data?: HomepageSEOData) {
  const { siteUrl, siteName, organization } = SEO_CONFIG;
  
  return {
    // WebSite Schema with SearchAction
    website: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteName,
      url: siteUrl,
      description: SEO_CONFIG.defaults.description,
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${siteUrl}/jobs?search={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
      publisher: {
        '@type': 'Organization',
        name: siteName,
        logo: {
          '@type': 'ImageObject',
          url: formatImageUrl(SEO_CONFIG.siteLogo),
        },
      },
    },
    
    // Organization Schema
    organization: {
      ...organization,
      logo: formatImageUrl(SEO_CONFIG.siteLogo),
      url: siteUrl,
      potentialAction: [
        {
          '@type': 'SearchAction',
          target: `${siteUrl}/jobs?search={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      ],
    },
    
    // BreadcrumbList for homepage
    breadcrumb: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: siteUrl,
        },
      ],
    },
  };
}

/**
 * Generate JSON-LD script tag content for homepage (string format - for legacy use)
 */
export function generateHomepageStructuredData(data?: HomepageSEOData): string {
  const schemas = generateHomepageSchemas(data);
  
  // Combine all schemas into a single array
  const combinedSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      schemas.website,
      schemas.organization,
      schemas.breadcrumb,
    ],
  };
  
  return JSON.stringify(combinedSchema, null, 2);
}

/**
 * Get FAQ schema for homepage
 */
export function getHomepageFAQSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How do I find jobs on JobLumin?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'You can search for jobs using keywords, location, skills, or browse by categories. Use our advanced filters to refine your search by salary, experience level, job type, and more.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is JobLumin free for job seekers?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, JobLumin is completely free for job seekers. You can create a profile, upload your resume, search for jobs, and apply to unlimited positions at no cost.',
        },
      },
      {
        '@type': 'Question',
        name: 'How do I create a candidate profile?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Sign up with your email, complete your profile with personal details, work experience, education, and skills. You can also upload your resume for quick applications.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can employers find my profile?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, employers can search and view candidate profiles. You can control your profile visibility settings in your account preferences.',
        },
      },
      {
        '@type': 'Question',
        name: 'How quickly can I apply to jobs?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'With a complete profile and uploaded resume, you can apply to jobs with just one click. The quick apply feature allows you to submit applications instantly.',
        },
      },
    ],
  };
}
