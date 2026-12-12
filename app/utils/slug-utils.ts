/**
 * Utility function to generate SEO-friendly URL slugs from strings
 * This can be used for job titles, article titles, etc.
 */

/**
 * Convert a string to a URL-friendly slug
 * @param text - The string to convert to a slug
 * @param maxLength - Maximum length of the slug (default: 60)
 * @returns A URL-friendly slug
 */
export function generateSlug(text: string, maxLength: number = 60): string {
  if (!text) return '';
  
  // Convert to lowercase
  let slug = text.toLowerCase();
  
  // Replace non-alphanumeric characters with dashes
  slug = slug.replace(/[^\w\s-]/g, '');
  
  // Replace whitespace with dashes
  slug = slug.replace(/[\s_]+/g, '-');
  
  // Remove consecutive dashes
  slug = slug.replace(/-+/g, '-');
  
  // Remove leading and trailing dashes
  slug = slug.replace(/^-+|-+$/g, '');
  
  // Truncate to the maximum length
  if (slug.length > maxLength) {
    slug = slug.substring(0, maxLength);
    
    // If we've cut at a dash, remove the trailing partial word
    const lastDash = slug.lastIndexOf('-');
    if (lastDash > maxLength - 20) {
      slug = slug.substring(0, lastDash);
    }
  }
  
  return slug;
}

/**
 * Generate a job slug from job title and company name
 * @param jobTitle - The job title
 * @param companyName - The company name (optional)
 * @returns A URL-friendly job slug
 */
export function generateJobSlug(jobTitle: string, companyName?: string): string {
  if (!jobTitle) return '';
  
  let slug = '';
  
  if (companyName) {
    // Combine job title and company name for a more unique slug
    slug = generateSlug(`${jobTitle} at ${companyName}`);
  } else {
    slug = generateSlug(jobTitle);
  }
  
  return slug;
}

/**
 * Generate a complete job URL with ID and slug
 * @param jobId - The job ID
 * @param jobTitle - The job title
 * @param companyName - The company name (optional)
 * @returns A complete job URL with ID and slug
 */
export function generateJobUrl(jobId: string, jobTitle: string, companyName?: string): string {
  const slug = generateJobSlug(jobTitle, companyName);
  return `/jobs/${jobId}/${slug}`;
}

/**
 * Generate an event URL with ID and slug
 * @param eventId - The event ID
 * @param eventTitle - The event title
 * @returns A complete event URL with ID and slug
 */
export function generateEventUrl(eventId: string, eventTitle: string): string {
  const slug = generateSlug(eventTitle);
  return `/user/events/${eventId}/${slug}`;
}

/**
 * Generate an article URL with ID and slug
 * @param articleId - The article ID
 * @param articleTitle - The article title
 * @returns A complete article URL with ID and slug
 */
export function generateArticleUrl(articleId: string, articleTitle: string): string {
  const slug = generateSlug(articleTitle);
  return `/resources/articles/${articleId}/${slug}`;
}
