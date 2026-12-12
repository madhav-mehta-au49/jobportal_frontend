/**
 * Utility functions for URL generation and sharing
 */

/**
 * Generate a SEO-friendly slug from a string
 */
export const generateSlug = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .trim();
};

/**
 * Generate a shareable job URL
 * In development, uses localhost. In production, should use the actual domain.
 */
export const generateJobUrl = (jobId: number, jobTitle: string): string => {
  const slug = generateSlug(jobTitle);
  
  // Get the base URL
  let baseUrl = '';
  if (typeof window !== 'undefined') {
    // Client-side
    baseUrl = window.location.origin;
  } else {
    // Server-side - use the configured site URL
    baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  }
  
  return `${baseUrl}/jobs/${jobId}/${slug}`;
};

/**
 * Generate a shareable company URL
 * Uses the company slug for SEO-friendly URLs with Open Graph meta tags
 */
export const generateCompanyUrl = (companyId: number, companySlug?: string): string => {
  // Get the base URL
  let baseUrl = '';
  if (typeof window !== 'undefined') {
    // Client-side
    baseUrl = window.location.origin;
  } else {
    // Server-side - use the configured site URL
    baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  }
  
  // Use slug if available, otherwise fallback to ID
  const urlPath = companySlug ? companySlug : companyId.toString();
  return `${baseUrl}/companies/${urlPath}`;
};

/**
 * Generate sharing text for social media
 */
export const generateShareText = (title: string, companyName?: string, type: 'job' | 'company' | 'candidate' = 'job'): string => {
  if (type === 'company') {
    // For companies, extract the company name from title if it contains " - Company Profile"
    // to avoid duplication like "Mehta Madhav - Company Profile" + "Mehta Madhav"
    const cleanTitle = title.replace(/\s*-\s*Company Profile$/i, '');
    return `Check out ${cleanTitle} on JobLumin`;
  }
  
  if (type === 'candidate') {
    // For candidate profiles, format as professional profile share
    const cleanTitle = title.replace(/\s*-\s*Professional Profile$/i, '');
    return `Check out this professional profile: ${cleanTitle}${companyName ? ` from ${companyName}` : ''}`;
  }
  
  return `Check out this job opportunity: ${title}${companyName ? ` at ${companyName}` : ''}`;
};

/**
 * Format WhatsApp sharing URL
 */
export const formatWhatsAppUrl = (text: string, url: string): string => {
  // Simple WhatsApp Web format - this usually makes URLs more clickable
  const fullMessage = `${text}\n\n${url}`;
  return `https://wa.me/?text=${encodeURIComponent(fullMessage)}`;
};

/**
 * Format LinkedIn sharing URL with proper parameters
 * LinkedIn works best with just the URL, letting it scrape Open Graph data
 */
export const formatLinkedInUrl = (url: string, title?: string): string => {
  // Add cache-busting parameter to force LinkedIn to re-scrape
  const separator = url.includes('?') ? '&' : '?';
  const cacheUrl = `${url}${separator}v=${Date.now()}`;
  
  const params = new URLSearchParams({
    url: cacheUrl,
  });
  
  return `https://www.linkedin.com/sharing/share-offsite/?${params.toString()}`;
};

/**
 * Format Facebook sharing URL with proper parameters
 */
export const formatFacebookUrl = (url: string, quote?: string): string => {
  // Add cache-busting parameter to force Facebook to re-scrape
  const separator = url.includes('?') ? '&' : '?';
  const cacheUrl = `${url}${separator}v=${Date.now()}`;
  
  const params = new URLSearchParams({
    u: cacheUrl,
  });
  
  if (quote) {
    params.append('quote', quote);
  }
  
  return `https://www.facebook.com/sharer/sharer.php?${params.toString()}`;
};

/**
 * Format Twitter sharing URL with better formatting
 */
export const formatTwitterUrl = (text: string, url: string, hashtags?: string[]): string => {
  const params = new URLSearchParams({
    text: text,
    url: url,
  });
  
  if (hashtags && hashtags.length > 0) {
    params.append('hashtags', hashtags.join(','));
  }
  
  return `https://twitter.com/intent/tweet?${params.toString()}`;
};
