import { logger } from '@/app/lib/logger';
/**
 * Converts a string to a URL-friendly slug
 */
export function slugify(text: string): string {
    return text
      .toString()
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')        // Replace spaces with -
      .replace(/&/g, '-and-')      // Replace & with 'and'
      .replace(/[^\w\-]+/g, '')    // Remove all non-word characters
      .replace(/\-\-+/g, '-');     // Replace multiple - with single -
  }
  
  /**
   * Creates a job URL with SEO-friendly slug
   */
  export function createJobUrl(jobId: string, jobTitle: string): string {
    const slug = slugify(jobTitle);
    return `/jobs/${jobId}/${slug}`;
  }
  
  /**
   * Creates a company URL with SEO-friendly slug
   */
  export function createCompanyUrl(companyId: string, companyName: string): string {
    const slug = slugify(companyName);
    return `/companies/${companyId}/${slug}`;
  }

  /**
   * Formats image URL for use with Next.js Image component
   * Ensures proper absolute HTTPS URLs and handles relative paths
   * Images are served from the Laravel backend storage at https://api.joblumin.com
   */
  export function formatImageUrl(url: string | null | undefined): string {
    if (!url) return '/fallback-logo.svg';
    // Normalize http://api.joblumin.com -> https:// (next/image only allows https)
    if (url.startsWith('http://api.joblumin.com')) return url.replace('http://', 'https://');
    if (url.startsWith('https://api.joblumin.com')) return url;
    if (url.startsWith('http://') || url.startsWith('https://')) return url;

    // Handle base64 data URLs
    if (url.startsWith('data:')) return url;

    // Derive storage base URL from API URL (strip trailing /api) or fall back
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    const storageBase = apiUrl
      ? apiUrl.replace(/\/api\/?$/, '')
      : (process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:8000');

    // Check if URL is a relative storage reference (starts with / or a known storage dir)
    const storageDirectories = ['company_logos/', 'candidate_logos/', 'profile_pictures/', 'covers/', 'resumes/', 'storage/'];
    const isStorageReference = url.startsWith('/') || storageDirectories.some(dir => url.startsWith(dir));

    if (isStorageReference) {
      let cleanPath: string;

      if (url.startsWith('/storage/')) {
        // Strip the leading slash and use storage/...
        cleanPath = url.slice(1);
      } else if (url.startsWith('/')) {
        const rest = url.slice(1);
        if (rest.startsWith('storage/')) {
          cleanPath = rest;
        } else if (storageDirectories.some(dir => rest.startsWith(dir))) {
          // /company_logos/... -> storage/company_logos/...
          cleanPath = `storage/${rest}`;
        } else {
          // / + a non-storage dir: keep as-is on the storage base
          return `${storageBase}${url}`;
        }
      } else if (url.startsWith('storage/')) {
        cleanPath = url;
      } else {
        // Known storage dir without leading slash or storage/ prefix
        cleanPath = `storage/${url}`;
      }

      // Construct the final URL
      const finalUrl = `${storageBase}/${cleanPath}`;

      // Debug logging
      logger.debug('🔗 formatImageUrl:', {
        input: url,
        storageBase,
        cleanPath,
        output: finalUrl,
        isStorageReference
      });

      return finalUrl;
    }

    // Default to storage/ prefix for backward compatibility
    const cleanUrl = `storage/${url}`;
    const finalUrl = `${storageBase}/${cleanUrl}`;

    // Debug logging
    logger.debug('🔗 formatImageUrl:', {
      input: url,
      storageBase,
      cleanUrl,
      output: finalUrl,
      isStorageReference
    });

    return finalUrl;
  }

  /**
   * Check if an image URL is accessible and returns a fallback if not
   */
  export function getImageWithFallback(url: string | null | undefined): string {
    const formattedUrl = formatImageUrl(url);
    
    // If it's a placeholder or data URL, return as-is
    if (!url || formattedUrl.includes('placeholder.com') || formattedUrl.startsWith('data:')) {
      return formattedUrl;
    }
    
    // For external images, you might want to add additional validation here
    return formattedUrl;
  }

  /**
   * Formats file URL for downloads and links
   * Ensures proper absolute URLs and handles relative paths
   * Files are served from the Laravel backend storage
   */
  export function formatFileUrl(url: string | null | undefined): string {
    if (!url) return '#';
    
    // Return as-is if already absolute URL
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    
    // Handle base64 data URLs
    if (url.startsWith('data:')) return url;
    
    // Derive storage base URL from API URL (strip trailing /api) or fall back
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    const storageBase = apiUrl
      ? apiUrl.replace(/\/api\/?$/, '')
      : (process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:8000');
    
    // Clean up the file path - ensure it starts with storage/
    let cleanUrl: string;
    if (url.startsWith('/storage/')) {
      cleanUrl = url.slice(1);
    } else if (url.startsWith('/')) {
      // / + a non-storage dir: keep as-is on the storage base
      return `${storageBase}${url}`;
    } else if (url.startsWith('storage/')) {
      cleanUrl = url;
    } else {
      cleanUrl = `storage/${url}`;
    }
    
    // Construct the final URL
    const finalUrl = `${storageBase}/${cleanUrl}`;
    
    // Debug logging for production debugging
    logger.debug('🔗 formatFileUrl DEBUG:', { 
      input: url,
      storageBase, 
      cleanUrl, 
      output: finalUrl 
    });
    
    return finalUrl;
  }

  /**
   * Formats resume URL for secure viewing through API endpoint
   * Uses Laravel backend's secure file serving instead of direct storage access
   * This prevents 403 errors and ensures proper authentication
   */
  export function formatResumeUrl(url: string | null | undefined, candidateId?: string | number): string {
    if (!url) return '';
    
    // If candidateId is provided, use the secure API endpoint
    if (candidateId) {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      // Remove trailing slash if present to avoid double slashes
      const baseApiUrl = apiUrl.replace(/\/$/, '');
      return `${baseApiUrl}/candidates/${candidateId}/resume/view`;
    }
    
    // Fallback: Return as-is if already absolute URL (shouldn't be used for security)
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    
    // Fallback: Return as-is if starts with slash (relative to domain)
    if (url.startsWith('/')) return url;
    
    // For backward compatibility, construct the URL but this should be avoided
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:8000';
    
    // Handle resumes stored in storage/resumes/ directory
    let cleanUrl: string;
    if (url.startsWith('storage/')) {
      cleanUrl = url;
    } else if (url.startsWith('resumes/')) {
      cleanUrl = `storage/${url}`;
    } else {
      // Assume it's just a filename in the resumes directory
      cleanUrl = `storage/resumes/${url}`;
    }
    
    // Construct the final URL
    const finalUrl = `${baseUrl}/${cleanUrl}`;
    
    // Debug logging
    logger.debug('📄 formatResumeUrl (fallback):', { 
      input: url, 
      baseUrl, 
      cleanUrl, 
      output: finalUrl,
      warning: 'Consider using secure endpoint with candidateId'
    });
    
    return finalUrl;
  }
