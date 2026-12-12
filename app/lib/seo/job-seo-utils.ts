import { Metadata } from 'next';
import { formatImageUrl } from '@/app/utils/url-helpers';

export interface JobSEOData {
  id: number;
  title: string;
  description: string;
  company: {
    name: string;
    logo_url?: string;
  };
  location: string;
  salary_min?: number;
  salary_max?: number;
  currency?: string;
  job_type?: string;
  experience_level?: string;
  required_skills?: string[];
  posted_date?: string; // Actual job posting date (may be backdated)
  created_at: string;
  updated_at: string;
  slug?: string;
}

export function generateJobMetadata(job: JobSEOData): Metadata {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  const slug = job.slug || job.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const jobUrl = `${baseUrl}/jobs/${job.id}/${slug}`;
  
  // Generate optimized meta title (50-60 characters)
  const metaTitle = `${job.title} at ${job.company.name} | ${job.location} | JobLumin`;
  
  // Generate optimized meta description (150-160 characters)
  const salaryInfo = job.salary_min && job.salary_max 
    ? `Salary: ${formatSalary(job.salary_min, job.salary_max, job.currency || 'USD')}. `
    : '';
  
  const jobTypeInfo = job.job_type ? `${job.job_type}. ` : '';
  const experienceInfo = job.experience_level ? `${job.experience_level} level. ` : '';
  
  const metaDescription = `${job.title} position at ${job.company.name} in ${job.location}. ${salaryInfo}${jobTypeInfo}${experienceInfo}Apply now on JobLumin - Find your dream job today!`;
  
  // Generate keywords
  const skills = job.required_skills ? job.required_skills.join(', ') : '';
  const keywords = [
    job.title,
    job.company.name,
    job.location,
    job.job_type,
    job.experience_level,
    'job',
    'career',
    'employment',
    'hiring',
    skills
  ].filter(Boolean).join(', ');

  // Clean description for social sharing (remove HTML tags and format properly)
  let cleanDescription = job.description.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  
  // Ensure description is properly formatted and not too long
  if (cleanDescription.length > 150) {
    cleanDescription = cleanDescription.substring(0, 147) + '...';
  }
  
  // Generate Open Graph image URL - use company logo directly as fallback
  let ogImage: string;
  
  if (job.company.logo_url) {
    // Use company logo directly for now (OG API might have edge runtime issues)
    ogImage = formatLogoUrl(job.company.logo_url);
  } else {
    // Fallback to default image
    ogImage = `${baseUrl}/images/joblumin-og-default.jpg`;
  }

  return {
    title: metaTitle,
    description: metaDescription.substring(0, 160),
    keywords,
    robots: { 
      index: true, 
      follow: true,
      'max-snippet': 160,
      'max-image-preview': 'large'
    },
    alternates: {
      canonical: jobUrl
    },
    openGraph: {
      title: `${job.title} at ${job.company.name}`,
      description: cleanDescription,
      url: jobUrl,
      siteName: 'JobLumin',
      type: 'website',
      images: [
        {
          url: ogImage,
          width: 800,
          height: 418,
          alt: `${job.title} at ${job.company.name} - ${job.location}`
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title: `${job.title} at ${job.company.name}`,
      description: cleanDescription,
      images: [ogImage]
    },
    other: {
      'job:company': job.company.name,
      'job:location': job.location,
      'job:type': job.job_type || '',
      'job:experience_level': job.experience_level || ''
    }
  };
}

export function generateJobStructuredData(job: JobSEOData) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  const slug = job.slug || job.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const jobUrl = `${baseUrl}/jobs/${job.id}/${slug}`;

  // Clean description - remove HTML tags and ensure plain text
  const cleanDescription = job.description
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .replace(/&nbsp;/g, ' ') // Replace &nbsp; with space
    .replace(/&amp;/g, '&') // Replace HTML entities
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();

  // Remove any undefined values from the schema
  const schema: any = {
    "@context": "https://schema.org/",
    "@type": "JobPosting",
    "title": job.title,
    "description": cleanDescription,
    "identifier": {
      "@type": "PropertyValue",
      "name": job.company.name,
      "value": job.id.toString()
    },
    "datePosted": job.posted_date || job.created_at,
    "validThrough": getJobValidThrough(job.posted_date || job.created_at),
    "employmentType": mapJobType(job.job_type),
    "hiringOrganization": {
      "@type": "Organization",
      "name": job.company.name,
      "sameAs": `${baseUrl}/companies/${job.company.name.toLowerCase().replace(/\s+/g, '-')}`,
    },
    "jobLocation": {
      "@type": "Place",
      "address": {
        "@type": "PostalAddress",
        "addressLocality": job.location.split(',')[0]?.trim() || job.location,
        "addressRegion": job.location.split(',')[1]?.trim() || "",
        "addressCountry": "IN" // India as primary market
      }
    },
    "url": jobUrl,
    "directApply": true,
    "applicantLocationRequirements": {
      "@type": "Country",
      "name": "India"
    },
  };

  // Add logo if available
  if (job.company.logo_url) {
    schema.hiringOrganization.logo = formatLogoUrl(job.company.logo_url);
  }

  // Add salary if available
  if (job.salary_min && job.salary_max) {
    schema.baseSalary = {
      "@type": "MonetaryAmount",
      "currency": job.currency || "INR",
      "value": {
        "@type": "QuantitativeValue",
        "minValue": job.salary_min,
        "maxValue": job.salary_max,
        "unitText": "YEAR"
      }
    };
  }

  // Add experience requirements if available
  if (job.experience_level) {
    schema.experienceRequirements = {
      "@type": "OccupationalExperienceRequirements",
      "monthsOfExperience": getExperienceMonths(job.experience_level)
    };
  }

  // Add skills if available
  if (job.required_skills && job.required_skills.length > 0) {
    schema.skills = job.required_skills.join(', ');
    schema.qualifications = job.required_skills.join(', ');
  }

  return schema;
}

/**
 * Generate BreadcrumbList for job detail page
 */
export function generateJobBreadcrumbSchema(job: JobSEOData) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  const slug = job.slug || job.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: baseUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Jobs',
        item: `${baseUrl}/jobs`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: job.title,
        item: `${baseUrl}/jobs/${job.id}/${slug}`,
      },
    ],
  };
}

/**
 * Generate complete structured data for job detail page (returns object)
 */
export function generateJobDetailStructuredData(job: JobSEOData) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      generateJobStructuredData(job),
      generateJobBreadcrumbSchema(job),
    ],
  };
}

/**
 * Generate complete structured data for job detail page (returns string - for legacy use)
 */
export function generateJobDetailStructuredDataString(job: JobSEOData): string {
  const schemas = generateJobDetailStructuredData(job);
  return JSON.stringify(schemas, null, 2);
}

/**
 * Get experience in months from experience level string
 */
function getExperienceMonths(experienceLevel: string): number {
  const level = experienceLevel.toLowerCase();
  
  // Extract years from patterns like "3 years", "5+ years", "3-5 years"
  const yearsMatch = level.match(/(\d+)[\s-]*(?:to|-)?\s*(\d+)?\s*years?/);
  if (yearsMatch) {
    const minYears = parseInt(yearsMatch[1]);
    return minYears * 12;
  }
  
  // Map common experience levels to months
  const levelMonths: { [key: string]: number } = {
    'fresher': 0,
    'entry': 0,
    'junior': 12,
    'mid': 36,
    'senior': 60,
    'lead': 84,
    'manager': 96,
    'director': 120,
  };
  
  for (const [key, months] of Object.entries(levelMonths)) {
    if (level.includes(key)) {
      return months;
    }
  }
  
  return 0;
}

// Helper functions
function formatSalary(min: number, max: number, currency: string): string {
  const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    maximumFractionDigits: 0,
  });
  
  return `${formatter.format(min)} - ${formatter.format(max)}`;
}

function formatLogoUrl(logoUrl: string): string {
  return formatImageUrl(logoUrl);
}

function getJobValidThrough(createdAt: string): string {
  const created = new Date(createdAt);
  const validThrough = new Date(created);
  validThrough.setDate(validThrough.getDate() + 60); // Valid for 60 days
  return validThrough.toISOString();
}

function mapJobType(jobType?: string): string[] {
  const typeMapping: { [key: string]: string } = {
    'full-time': 'FULL_TIME',
    'part-time': 'PART_TIME',
    'contract': 'CONTRACTOR',
    'temporary': 'TEMPORARY',
    'internship': 'INTERN',
    'freelance': 'CONTRACTOR'
  };
  
  if (!jobType) return [];
  
  const normalizedType = jobType.toLowerCase().replace(/[-_\s]/g, '-');
  return [typeMapping[normalizedType] || 'FULL_TIME'];
}

function mapExperienceLevel(level?: string): string {
  const levelMapping: { [key: string]: string } = {
    'entry': 'Entry Level',
    'junior': 'Entry Level', 
    'mid': 'Mid Level',
    'senior': 'Senior Level',
    'lead': 'Senior Level',
    'manager': 'Manager Level',
    'director': 'Executive Level',
    'executive': 'Executive Level'
  };
  
  if (!level) return '';
  
  const normalizedLevel = level.toLowerCase();
  return levelMapping[normalizedLevel] || level;
}

function getCountryFromLocation(location: string): string {
  // Simple country detection based on common patterns
  if (location.includes('USA') || location.includes('United States') || 
      location.match(/,\s*[A-Z]{2}$/)) { // e.g., "New York, NY"
    return 'US';
  }
  
  if (location.includes('Canada') || location.includes('CA')) {
    return 'CA';
  }
  
  if (location.includes('UK') || location.includes('United Kingdom') || 
      location.includes('London') || location.includes('Manchester')) {
    return 'GB';
  }
  
  // Default to US for now - this should be improved based on actual location data
  return 'US';
}
