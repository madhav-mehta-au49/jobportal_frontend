/**
 * Utility functions for generating shareable URLs
 */

/**
 * Get the base URL for sharing
 * In development, you might want to use a production URL or ngrok tunnel
 * In production, use the actual domain
 */
export const getShareableBaseUrl = (): string => {
  // Check if we're in the browser
  if (typeof window === 'undefined') {
    return process.env.NEXT_PUBLIC_SITE_URL || 'https://yourapp.com';
  }

  // In development, prefer environment variable or use localhost
  if (process.env.NODE_ENV === 'development') {
    // You can set NEXT_PUBLIC_SHARE_URL to a ngrok URL or staging URL for testing
    return process.env.NEXT_PUBLIC_SHARE_URL || 
           process.env.NEXT_PUBLIC_SITE_URL || 
           window.location.origin;
  }

  // In production, use the current origin
  return window.location.origin;
};

/**
 * Generate a shareable job URL
 */
export const generateJobShareUrl = (jobId: number, jobTitle: string): string => {
  const baseUrl = getShareableBaseUrl();
  const jobSlug = jobTitle
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .trim();
  
  return `${baseUrl}/jobs/${jobId}/${jobSlug}`;
};

/**
 * Generate a shareable company URL
 */
export const generateCompanyShareUrl = (companyId: number, companyName: string): string => {
  const baseUrl = getShareableBaseUrl();
  const companySlug = companyName
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
  
  return `${baseUrl}/companies/${companyId}/${companySlug}`;
};

/**
 * Check if URL is accessible (not localhost when sharing externally)
 */
export const isUrlShareable = (url: string): boolean => {
  return !url.includes('localhost') && !url.includes('127.0.0.1');
};
