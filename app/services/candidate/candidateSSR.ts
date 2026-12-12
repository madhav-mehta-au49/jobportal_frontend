/**
 * Server-side candidate data fetching utilities
 * Used exclusively in Server Components for ISR/SSR
 * 
 * Architecture Notes:
 * - Backend enforces privacy and data validation
 * - Backend returns 200 status with error/success in response body
 * - Backend handles caching with proper CDN headers
 * - No privacy field exists yet (future feature)
 */

import { logger } from '@/app/lib/logger';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export interface CandidateResponse {
  status: 'success' | 'error';
  message?: string;
  data: any | null;
}

/**
 * Fetch candidate by slug for server-side rendering
 * Backend enforces all privacy and validation rules
 * 
 * @param slug - Candidate slug
 * @returns Candidate data or null if not found/error
 */
export async function getCandidateBySlugSSR(slug: string): Promise<any | null> {
  try {
    logger.debug('🔍 [SSR] Fetching candidate by slug:', slug);
    
    const url = `${API_URL}/candidates/slug/${encodeURIComponent(slug)}`;
    
    // Server-side fetch with ISR caching and timeout (aligns with backend cache TTL)
    const response = await fetch(url, {
      next: { revalidate: 3600 }, // 1 hour ISR cache
      headers: {
        'Accept': 'application/json',
      },
      // Add timeout to prevent hanging during build
      signal: AbortSignal.timeout(10000), // 10 second timeout
    });

    // Backend returns 200 even for errors - check response body
    if (!response.ok) {
      logger.error(`[SSR] HTTP error ${response.status}:`, response.statusText);
      return null;
    }

    let result = await response.json() as any;

    // Defensive: handle legacy double-wrapped response format
    // {"headers":{},"original":{"status":"success","data":{...}}} → unwrap to inner object
    if (result && typeof result === 'object' && result.original && !result.status) {
      logger.debug('⚠️ [SSR] Unwrapping double-wrapped JsonResponse (cached legacy format)');
      result = result.original;
    }

    const typed = result as CandidateResponse;

    logger.debug('📦 [SSR] API Response:', {
      status: typed.status,
      message: typed.message,
      hasData: !!typed.data,
    });

    // Backend returns structured error response
    if (typed.status === 'error') {
      logger.debug('❌ [SSR] Backend returned error:', typed.message);
      return null;
    }

    // Backend validates minimum data requirements
    if (!typed.data) {
      logger.debug('❌ [SSR] No data returned from backend');
      return null;
    }

    result = typed;

    logger.debug('✅ [SSR] Successfully retrieved candidate data');
    return result.data;

  } catch (error) {
    // Check if it's a connection error (ECONNREFUSED, timeout, etc.)
    const isConnectionError = error instanceof Error && 
      (error.message.includes('ECONNREFUSED') || 
       error.message.includes('fetch failed') ||
       error.message.includes('timeout') ||
       error.name === 'AbortError');
    
    if (isConnectionError) {
      logger.error(`❌ [SSR] Connection error fetching candidate - API may be down or unreachable at ${API_URL}:`, error);
      console.error(`⚠️ Cannot connect to backend API at ${API_URL}. Ensure Docker containers are running.`);
    } else {
      logger.error('❌ [SSR] Error fetching candidate:', error);
    }
    return null;
  }
}

/**
 * Get top candidate slugs for generateStaticParams
 * Fetches most recently updated public candidates
 * 
 * @param limit - Number of slugs to return (default: 50)
 * @returns Array of candidate slugs
 */
export async function getTopCandidateSlugs(limit: number = 50): Promise<string[]> {
  try {
    logger.debug(`🔍 [SSR] Fetching top ${limit} candidate slugs for static generation`);
    
    const url = `${API_URL}/candidates?per_page=${limit}&sort_by=updated_at&sort_order=desc`;
    
    const response = await fetch(url, {
      next: { revalidate: 86400 }, // 24 hours cache for slug list
      headers: {
        'Accept': 'application/json',
      },
      signal: AbortSignal.timeout(10000), // 10 second timeout
    });

    if (!response.ok) {
      logger.error('[SSR] Failed to fetch candidate slugs');
      return [];
    }

    const result = await response.json() as any;
    
    // Handle Laravel pagination structure
    const candidates = result.data?.data || result.data || [];
    
    const slugs = candidates
      .filter((c: any) => c.slug) // Backend filters by minimum data requirements
      .map((c: any) => c.slug);
    
    logger.debug(`✅ [SSR] Retrieved ${slugs.length} candidate slugs`);
    return slugs;

  } catch (error) {
    // Check if it's a connection error
    const isConnectionError = error instanceof Error && 
      (error.message.includes('ECONNREFUSED') || 
       error.message.includes('fetch failed') ||
       error.message.includes('timeout') ||
       error.name === 'AbortError');
    
    if (isConnectionError) {
      logger.error(`❌ [SSR] Connection error fetching candidate slugs - API may be down at ${API_URL}:`, error);
      console.error(`⚠️ Cannot connect to backend API for generating static params. Build will continue without pre-rendering candidate pages.`);
    } else {
      logger.error('❌ [SSR] Error fetching candidate slugs:', error);
    }
    return [];
  }
}
