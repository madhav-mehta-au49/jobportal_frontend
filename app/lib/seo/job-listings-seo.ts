/**
 * Job Listings SEO Utilities
 * Generates SEO metadata for job listing pages with filters and pagination
 */

import { Metadata } from 'next';
import { SEO_CONFIG, formatUrl, formatImageUrl, sanitizeDescription } from './seo-config';
import { JobSearchFilters } from '@/app/user/types/jobs';

export interface JobListingSEOData {
  filters?: JobSearchFilters;
  totalJobs?: number;
  currentPage?: number;
  totalPages?: number;
  categoryName?: string;
}

/**
 * Generate job listings page metadata with dynamic filters
 */
export function generateJobListingsMetadata(data: JobListingSEOData = {}): Metadata {
  const { filters, totalJobs, currentPage, totalPages, categoryName } = data;
  const { pages, siteName, siteUrl, defaultOgImage } = SEO_CONFIG;
  
  // Build dynamic title based on filters
  let title = pages.jobs.title;
  let description = pages.jobs.description;
  let keywords = pages.jobs.keywords;
  
  const titleParts: string[] = [];
  const descParts: string[] = [];
  
  // Add search keyword to title
  if (filters?.search) {
    titleParts.push(filters.search);
    descParts.push(`${filters.search} jobs`);
  }
  
  // Add category to title
  if (categoryName) {
    titleParts.push(categoryName);
    descParts.push(`in ${categoryName}`);
  }
  
  // Add location to title
  if (filters?.location) {
    titleParts.push(`in ${filters.location}`);
    descParts.push(`located in ${filters.location}`);
  }
  
  // Add location type
  if (filters?.location_type) {
    const locationType = Array.isArray(filters.location_type) 
      ? filters.location_type[0] 
      : filters.location_type;
    titleParts.push(locationType.charAt(0).toUpperCase() + locationType.slice(1));
    descParts.push(locationType);
  }
  
  // Add experience level
  if (filters?.experience_level) {
    const expLevel = Array.isArray(filters.experience_level) 
      ? filters.experience_level[0] 
      : filters.experience_level;
    titleParts.push(expLevel);
    descParts.push(`${expLevel} level`);
  }
  
  // Add job type
  if (filters?.job_type) {
    const jobType = Array.isArray(filters.job_type) 
      ? filters.job_type[0] 
      : filters.job_type;
    titleParts.push(jobType);
    descParts.push(jobType);
  }
  
  // Build final title and description
  if (titleParts.length > 0) {
    title = `${titleParts.join(' ')} Jobs | JobLumin`;
    description = `Find ${descParts.join(', ')} opportunities. ${totalJobs ? `Browse ${totalJobs.toLocaleString()}+ ` : ''}job openings and apply instantly.`;
  } else if (totalJobs) {
    description = `Search and apply to ${totalJobs.toLocaleString()}+ job openings across various industries. Filter by location, experience, salary, and more.`;
  }
  
  // Add pagination info to title
  if (currentPage && currentPage > 1) {
    title = `${title} - Page ${currentPage}`;
  }
  
  // Build canonical URL with filters
  const urlParams = new URLSearchParams();
  if (filters?.search) urlParams.append('search', filters.search);
  if (filters?.location) urlParams.append('location', filters.location);
  if (filters?.location_type) {
    const locType = Array.isArray(filters.location_type) ? filters.location_type[0] : filters.location_type;
    urlParams.append('location_type', locType);
  }
  if (currentPage && currentPage > 1) urlParams.append('page', currentPage.toString());
  
  const canonicalUrl = `${siteUrl}/jobs${urlParams.toString() ? '?' + urlParams.toString() : ''}`;
  
  // Pagination meta tags
  const paginationLinks: { rel: string; url: string }[] = [];
  if (currentPage && totalPages) {
    if (currentPage > 1) {
      const prevParams = new URLSearchParams(urlParams);
      prevParams.set('page', (currentPage - 1).toString());
      paginationLinks.push({
        rel: 'prev',
        url: `${siteUrl}/jobs?${prevParams.toString()}`,
      });
    }
    if (currentPage < totalPages) {
      const nextParams = new URLSearchParams(urlParams);
      nextParams.set('page', (currentPage + 1).toString());
      paginationLinks.push({
        rel: 'next',
        url: `${siteUrl}/jobs?${nextParams.toString()}`,
      });
    }
  }
  
  return {
    title,
    description: sanitizeDescription(description, 160),
    keywords,
    robots: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
    },
    alternates: {
      canonical: canonicalUrl,
      ...( paginationLinks.length > 0 && {
        types: {
          'prev': paginationLinks.find(l => l.rel === 'prev')?.url,
          'next': paginationLinks.find(l => l.rel === 'next')?.url,
        }
      })
    },
    openGraph: {
      type: 'website',
      url: canonicalUrl,
      title,
      description: sanitizeDescription(description, 200),
      siteName,
      locale: 'en_IN',
      images: [
        {
          url: formatImageUrl(defaultOgImage),
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      site: SEO_CONFIG.social.twitter,
      title,
      description: sanitizeDescription(description, 200),
      images: [formatImageUrl(defaultOgImage)],
    },
  };
}

/**
 * Generate ItemList JSON-LD for job listings
 */
export function generateJobListingsJsonLd(jobs: any[], data: JobListingSEOData = {}) {
  const { siteUrl } = SEO_CONFIG;
  const { currentPage = 1 } = data;
  
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: jobs.map((job, index) => ({
      '@type': 'ListItem',
      position: (currentPage - 1) * jobs.length + index + 1,
      url: `${siteUrl}/jobs/${job.id}/${job.slug || createSlug(job.title)}`,
      name: job.title,
      description: sanitizeDescription(job.description || '', 200),
    })),
  };
}

/**
 * Generate BreadcrumbList for job listings
 */
export function generateJobListingsBreadcrumb(data: JobListingSEOData = {}) {
  const { siteUrl } = SEO_CONFIG;
  const { categoryName, filters } = data;
  
  const items: any[] = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: siteUrl,
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Jobs',
      item: `${siteUrl}/jobs`,
    },
  ];
  
  if (categoryName) {
    items.push({
      '@type': 'ListItem',
      position: 3,
      name: categoryName,
      item: `${siteUrl}/jobs?category=${categoryName}`,
    });
  }
  
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items,
  };
}

/**
 * Generate complete structured data for job listings page (returns object)
 */
export function generateJobListingsStructuredData(jobs: any[], data: JobListingSEOData = {}) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      generateJobListingsJsonLd(jobs, data),
      generateJobListingsBreadcrumb(data),
    ],
  };
}

/**
 * Generate complete structured data for job listings page (returns string - for legacy use)
 */
export function generateJobListingsStructuredDataString(jobs: any[], data: JobListingSEOData = {}): string {
  const schemas = generateJobListingsStructuredData(jobs, data);
  return JSON.stringify(schemas, null, 2);
}

/**
 * Helper function to create slug from title
 */
function createSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
