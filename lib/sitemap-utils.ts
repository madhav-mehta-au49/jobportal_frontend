import { logger } from '@/app/lib/logger';
/**
 * Sitemap Utilities
 * Shared functions for sitemap generation across the application
 */

export interface SitemapUrl {
  loc: string;
  lastmod: string;
  changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority: number;
}

/**
 * Format a date string for sitemap lastmod field
 * @param dateString - ISO date string or undefined
 * @returns Formatted date string (YYYY-MM-DD)
 */
export function formatDateForSitemap(dateString?: string): string {
  if (!dateString) return new Date().toISOString().split('T')[0] || '';
  try {
    return new Date(dateString).toISOString().split('T')[0] || '';
  } catch {
    return new Date().toISOString().split('T')[0] || '';
  }
}

/**
 * Generate a URL-safe slug from a title
 * @param title - The title to convert to a slug
 * @returns URL-safe slug
 */
export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Create a single sitemap URL entry
 * @param url - Sitemap URL configuration
 * @returns XML string for a single URL entry
 */
export function createSitemapUrl(url: SitemapUrl): string {
  return `  <url>
    <loc>${url.loc}</loc>
    <lastmod>${url.lastmod}</lastmod>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`;
}

/**
 * Wrap URL entries in sitemap XML structure
 * @param urls - Array of XML URL entries
 * @returns Complete sitemap XML
 */
export function wrapSitemap(urls: string[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;
}

/**
 * Fetch API with error handling and logging
 * @param url - API endpoint URL
 * @param resourceName - Name of the resource for logging
 * @returns Response object or null on error
 */
export async function fetchWithErrorHandling(
  url: string,
  resourceName: string
): Promise<Response | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      logger.error(`${resourceName} API HTTP Error:`, {
        status: response.status,
        statusText: response.statusText,
        url,
      });
    }
    return response;
  } catch (error) {
    logger.error(`${resourceName} API Fetch Error:`, error);
    return null;
  }
}

/**
 * Fetch all items from a paginated API endpoint in batches
 * @param baseUrl - Base API endpoint URL (without per_page/page params)
 * @param resourceName - Name of the resource for logging
 * @param perPage - Items per page (default: 100)
 * @returns Combined array of all items from all pages
 */
export async function fetchAllPaginated(
  baseUrl: string,
  resourceName: string,
  perPage: number = 100
): Promise<any[]> {
  const allItems: any[] = [];
  let currentPage = 1;
  let hasMorePages = true;

  try {
    while (hasMorePages) {
      const separator = baseUrl.includes('?') ? '&' : '?';
      const url = `${baseUrl}${separator}per_page=${perPage}&page=${currentPage}`;
      
      const response = await fetchWithErrorHandling(url, `${resourceName} (page ${currentPage})`);
      if (!response) {
        logger.error(`Failed to fetch ${resourceName} page ${currentPage}`);
        break;
      }

      const data = await parseApiResponse(response, resourceName);
      const items = extractDataArray(data, resourceName.toLowerCase());
      
      if (!items || items.length === 0) {
        hasMorePages = false;
        break;
      }

      allItems.push(...items);

      // Check if there are more pages based on meta information
      const meta = data.meta || {};
      const total = meta.total || 0;
      const lastPage = meta.last_page || Math.ceil(total / perPage);
      
      if (currentPage >= lastPage || items.length < perPage) {
        hasMorePages = false;
      } else {
        currentPage++;
      }

      logger.debug(`Fetched ${items.length} ${resourceName} from page ${currentPage - 1}. Total so far: ${allItems.length}`);
    }

    logger.debug(`Successfully fetched all ${allItems.length} ${resourceName} items in ${currentPage} page(s)`);
    return allItems;
  } catch (error) {
    logger.error(`Error fetching all ${resourceName}:`, error);
    return allItems; // Return what we got so far
  }
}

/**
 * Parse API response with error handling
 * @param response - Fetch response object
 * @param resourceName - Name of the resource for logging
 * @returns Parsed JSON data or empty data object
 */
export async function parseApiResponse(
  response: Response | null,
  resourceName: string
): Promise<any> {
  if (!response) {
    return { data: [] };
  }

  try {
    const data: any = await response.json();
    
    // Log response structure for debugging
    logger.debug(`${resourceName} API Response:`, {
      hasData: !!data.data,
      isArray: Array.isArray(data.data),
      hasNestedData: !!data.data?.data,
      dataType: typeof data.data,
      sampleKeys: data.data && typeof data.data === 'object' ? Object.keys(data.data).slice(0, 5) : [],
    });

    return data;
  } catch (error) {
    logger.error(`${resourceName} API Parse Error:`, error);
    return { data: [] };
  }
}

/**
 * Extract array from API response with multiple fallback strategies
 * @param apiData - Raw API response data
 * @param resourceName - Name of the resource for logging
 * @returns Array of items
 */
export function extractDataArray(apiData: any, resourceName: string): any[] {
  // Try different data structures
  const data = Array.isArray(apiData.data?.data)
    ? apiData.data.data
    : Array.isArray(apiData.data)
    ? apiData.data
    : [];

  logger.debug(`Parsed ${data.length} ${resourceName} for sitemap`);
  
  return data;
}
