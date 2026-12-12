/**
 * SEO Configuration for JobLumin
 * Central configuration for all SEO-related settings
 */

export const SEO_CONFIG = {
  // Site Information
  siteName: 'JobPortal',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com',
  siteDescription: 'Discover thousands of job opportunities at JobPortal. Connect with top employers, advance your career, and find the perfect job match today!',
  siteLogo: '/images/joblumin-logo.png',
  defaultOgImage: '/images/joblumin-og-image.jpg',
  
  // Social Media
  social: {
    twitter: '',
    facebook: '',
    linkedin: '',
    instagram: '',
  },
  
  // Contact Information
  contact: {
    email: 'hello@example.com',
    address: {
      country: 'India',
    }
  },
  
  // Default SEO Values
  defaults: {
    title: 'JobPortal - Find Your Dream Job | Top Employers & Career Opportunities',
    titleTemplate: '%s | JobPortal',
    description: 'Discover thousands of job opportunities at JobPortal. Connect with top employers, advance your career, and find the perfect job match today!',
    keywords: 'jobs, careers, employment, job search, recruitment, find job, career opportunities, hiring, employers, job portal, India jobs',
    robots: 'index, follow',
    ogType: 'website',
    twitterCard: 'summary_large_image',
  },
  
  // Page-specific defaults
  pages: {
    home: {
      title: 'JobPortal - Find Your Dream Job | Top Employers & Career Opportunities',
      description: 'Discover thousands of job opportunities across India. Connect with top employers, upload your resume, and apply to jobs instantly. Your career starts here!',
      keywords: 'job portal India, find jobs, career opportunities, top employers, job search, recruitment, hiring, employment, work from home jobs',
    },
    jobs: {
      title: 'Browse Jobs | Find Your Next Career Opportunity',
      description: 'Search and apply to thousands of job openings across various industries. Filter by location, experience, salary, and more. Find your perfect job match.',
      keywords: 'browse jobs, job listings, career search, job openings, employment opportunities, apply jobs',
    },
    companies: {
      title: 'Top Companies Hiring | Employer Profiles',
      description: 'Explore profiles of top companies hiring on JobPortal. Learn about company culture, benefits, and open positions. Find your ideal employer.',
      keywords: 'companies hiring, employer profiles, top companies, company reviews, workplace culture',
    },
    blog: {
      title: 'Career Blog | Job Search Tips & Career Advice',
      description: 'Expert career advice, job search tips, resume writing guides, and interview strategies. Stay updated with the latest career trends.',
      keywords: 'career advice, job search tips, resume writing, interview tips, career development, professional growth',
    },
  },
  
  // JSON-LD Organization Schema
  organization: {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'JobPortal',
    url: process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com',
    logo: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com'}/images/joblumin-logo.png`,
    description: 'A job portal connecting talented professionals with top employers.',
    sameAs: [],
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'hello@example.com',
      contactType: 'Customer Service',
      areaServed: 'IN',
      availableLanguage: ['English', 'Hindi'],
    },
  },
};

/**
 * Format URL with site URL
 */
export function formatUrl(path: string): string {
  const baseUrl = SEO_CONFIG.siteUrl.replace(/\/$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${cleanPath}`;
}

/**
 * Format image URL
 */
export function formatImageUrl(imagePath: string): string {
  if (!imagePath) return formatUrl(SEO_CONFIG.defaultOgImage);
  
  // If already a full URL, return as is
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  
  return formatUrl(imagePath);
}

/**
 * Truncate text to specified length
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
}

/**
 * Clean HTML tags from text
 */
export function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * Generate page title with template
 */
export function generateTitle(pageTitle: string, useTemplate: boolean = true): string {
  if (!useTemplate) return pageTitle;
  return SEO_CONFIG.defaults.titleTemplate.replace('%s', pageTitle);
}

/**
 * Validate and sanitize description
 */
export function sanitizeDescription(description: string, maxLength: number = 160): string {
  const cleaned = stripHtmlTags(description);
  return truncateText(cleaned, maxLength);
}
