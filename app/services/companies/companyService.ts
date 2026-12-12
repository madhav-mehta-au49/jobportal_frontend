import { authenticatedFetch } from '@/app/lib/api';
import { logger } from '@/app/lib/logger';
import { api } from '@/app/services/api';
import { ApiErrorHandler } from '@/app/lib/errorHandler';

// Initialize centralized error handler
const errorHandler = new ApiErrorHandler('CompanyService');

// Type definitions
interface FollowResponse {
  is_following: boolean;
  followers_count: number;
}

interface SaveResponse {
  is_saved: boolean;
}

interface ApiResponse<T> {
  status: string;
  message: string;
  data: T;
}

// Extended type definitions for SSR
export interface CompanyLocation {
  id: number;
  city: string;
  country: string;
  is_primary: boolean;
}

export interface CompanySpecialty {
  id: number;
  specialty: string;
}

export interface CompanySocialLink {
  id: number;
  platform: string;
  url: string;
}

export interface JobListing {
  id: number;
  title: string;
  slug: string;
  location: string;
  job_type: string;
  status: string;
  created_at: string;
  application_deadline?: string;
}

export interface CompanyDetail {
  id: number;
  name: string;
  slug: string;
  description: string;
  industry: string;
  size: string;
  founded: number;
  website: string;
  headquarters: string;
  logo_url: string;
  cover_image_url: string;
  employees: number;
  followers: number;
  verified: boolean;
  rating?: number;
  locations: CompanyLocation[];
  specialties: CompanySpecialty[];
  social_links: CompanySocialLink[];
  job_listings?: JobListing[];
  created_at: string;
  updated_at: string;
}

export interface CompanyDetailResponse {
  company: CompanyDetail;
  is_following: boolean;
  is_saved: boolean;
  is_owner: boolean;
  followers_count: number;
  employer_user_id: number | null;
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export const companyService = {
  getCompanies: async (params = {}) => {
    try {
      const queryString = new URLSearchParams(params).toString();
      const endpoint = queryString ? `/companies?${queryString}` : '/companies';
      
      logger.debug('CompanyService: Making request to:', endpoint);
      logger.debug('CompanyService: Params:', params);
      
      // Use regular fetch for admin panel to avoid auth issues
      const fullUrl = `${API_URL}${endpoint}`;
      const response = await fetch(fullUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        }
      });
      
      logger.debug('CompanyService: Response status:', response.status);
      logger.debug('CompanyService: Response ok:', response.ok);
      
      if (!response.ok) {
        const errorText = await response.text();
        logger.error('CompanyService: Error response:', errorText);
        throw new Error(`HTTP ${response.status}: Failed to fetch companies - ${errorText}`);
      }
      
      const result = await response.json();
      logger.debug('CompanyService: Parsed result:', result);
      logger.debug('CompanyService: Result type:', typeof result);
      logger.debug('CompanyService: Result keys:', Object.keys(result || {}));
      
      return result;
    } catch (error) {
      const handled = errorHandler.handle(error, 'getCompanies');
      throw handled;
    }
  },

  getCompany: async (slug: string) => {
    try {
      // Use authenticatedFetch to get proper follow/save status for individual company
      const response = await authenticatedFetch(`/companies/${slug}`, {
        method: 'GET'
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Failed to fetch company`);
      }
      
      return await response.json();
    } catch (error) {
      const handled = errorHandler.handle(error, 'getCompany');
      throw handled;
    }
  },

  followCompany: async (companySlug: string, data = {}): Promise<FollowResponse> => {
    try {
      const response = await authenticatedFetch(`/companies/${companySlug}/follow`, {
        method: 'POST',
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        logger.error('Follow company API error:', response.status, errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      const result = await response.json() as ApiResponse<FollowResponse>;
      
      if (result.status === 'error') {
        throw new Error(result.message || 'Failed to follow company');
      }
      
      return result.data; // Return the data object with is_following and followers_count
    } catch (error) {
      const handled = errorHandler.handle(error, 'followCompany');
      throw handled;
    }
  },

  unfollowCompany: async (companySlug: string): Promise<FollowResponse> => {
    try {
      const response = await authenticatedFetch(`/companies/${companySlug}/follow`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        logger.error('Unfollow company API error:', response.status, errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      const result = await response.json() as ApiResponse<FollowResponse>;
      
      if (result.status === 'error') {
        throw new Error(result.message || 'Failed to unfollow company');
      }
      
      return result.data; // Return the data object with is_following and followers_count
    } catch (error) {
      const handled = errorHandler.handle(error, 'unfollowCompany');
      throw handled;
    }
  },

  saveCompany: async (companySlug: string, data = {}): Promise<SaveResponse> => {
    try {
      const response = await authenticatedFetch(`/companies/${companySlug}/save`, {
        method: 'POST',
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        logger.error('Save company API error:', response.status, errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      const result = await response.json() as ApiResponse<SaveResponse>;
      
      if (result.status === 'error') {
        throw new Error(result.message || 'Failed to save company');
      }
      
      return result.data; // Return the data object with is_saved
    } catch (error) {
      const handled = errorHandler.handle(error, 'saveCompany');
      throw handled;
    }
  },

  unsaveCompany: async (companySlug: string): Promise<SaveResponse> => {
    try {
      const response = await authenticatedFetch(`/companies/${companySlug}/save`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        logger.error('Unsave company API error:', response.status, errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      const result = await response.json() as ApiResponse<SaveResponse>;
      
      if (result.status === 'error') {
        throw new Error(result.message || 'Failed to unsave company');
      }
      
      return result.data; // Return the data object with is_saved
    } catch (error) {
      const handled = errorHandler.handle(error, 'unsaveCompany');
      throw handled;
    }
  },

  createCompany: async (data: any) => {
    try {
      const response = await authenticatedFetch('/companies', {
        method: 'POST',
        body: JSON.stringify(data)
      });
      return await response.json();
    } catch (error) {
      const handled = errorHandler.handle(error, 'createCompany');
      throw handled;
    }
  },

  updateCompany: async (companyId: string, data: any) => {
    try {
      const response = await authenticatedFetch(`/companies/${companyId}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });
      return await response.json();
    } catch (error) {
      const handled = errorHandler.handle(error, 'updateCompany');
      throw handled;
    }
  },

  deleteCompany: async (companyId: string) => {
    try {
      const response = await authenticatedFetch(`/companies/${companyId}`, {
        method: 'DELETE'
      });
      return await response.json();
    } catch (error) {
      const handled = errorHandler.handle(error, 'deleteCompany');
      throw handled;
    }
  },

  getFollowedCompanies: async () => {
    try {
      const response = await authenticatedFetch('/followed-companies');
      return await response.json();
    } catch (error) {
      const handled = errorHandler.handle(error, 'getFollowedCompanies');
      throw handled;
    }
  },

  getSavedCompanies: async () => {
    try {
      const response = await authenticatedFetch('/saved-companies');
      return await response.json();
    } catch (error) {
      const handled = errorHandler.handle(error, 'getSavedCompanies');
      throw handled;
    }
  },

  getMatchingCandidates: async (companyId?: number, limit: number = 20) => {
    try {
      const params = new URLSearchParams();
      if (companyId) {
        params.append('company_id', companyId.toString());
      }
      if (limit) {
        params.append('limit', limit.toString());
      }
      
      const endpoint = `/company/dashboard/matching-candidates${params.toString() ? '?' + params.toString() : ''}`;
      const response = await authenticatedFetch(endpoint);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Failed to fetch matching candidates`);
      }
      
      return await response.json();
    } catch (error) {
      const handled = errorHandler.handle(error, 'getMatchingCandidates');
      throw handled;
    }
  },

  /**
   * Get company dashboard data using centralized error handling
   * Automatically handles 401/403/500 errors via createAxiosInstance interceptors
   */
  getDashboard: async (companyId?: number) => {
    const params = companyId ? { company_id: companyId } : {};
    const response = await api.get('/company/dashboard', { params });
    return response.data;
  },

  /**
   * Get company dashboard jobs using centralized error handling
   * Automatically handles 401/403/500 errors via createAxiosInstance interceptors
   */
  getDashboardJobs: async (companyId?: number) => {
    const params = companyId ? { company_id: companyId } : {};
    const response = await api.get('/company/dashboard/jobs', { params });
    return response.data;
  }
};

// ============================================================================
// SERVER-SIDE RENDERING (SSR/ISR) UTILITIES
// ============================================================================
// These methods are for Server Components only and use Next.js fetch with ISR

/**
 * Fetch company details by slug for server-side rendering
 * Includes ISR caching and proper error handling
 * 
 * @param slug - Company slug
 * @returns Company details with relationships
 */
export async function getCompanyBySlugSSR(
  slug: string
): Promise<CompanyDetailResponse | null> {
  try {
    logger.debug('🔍 [SSR] Fetching company by slug:', slug);
    
    // Use explicit slug endpoint for clarity and SEO
    const url = `${API_URL}/companies/slug/${encodeURIComponent(slug)}`;
    
    // Server-side fetch with ISR caching
    const response = await fetch(url, {
      next: { 
        revalidate: 3600, // 1 hour ISR cache (aligned with backend)
        tags: [`company-${slug}`], // For on-demand revalidation
      },
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      logger.error(`[SSR] API returned ${response.status}:`, response.statusText);
      return null;
    }

    const result = await response.json();
    
    logger.debug('📦 [SSR] API Response:', {
      status: result.status,
      hasData: !!result.data,
    });

    if (result.status === 'error' || !result.data) {
      logger.debug('❌ [SSR] Company not found or error:', result.message);
      return null;
    }

    logger.debug('✅ [SSR] Successfully retrieved company data');
    return result.data;
  } catch (error) {
    logger.error('[SSR] Error fetching company:', error);
    return null;
  }
}

/**
 * Fetch company job listings by slug
 * 
 * @param slug - Company slug
 * @param page - Page number (default: 1)
 * @param perPage - Items per page (default: 10)
 * @returns Job listings with pagination
 */
export async function getCompanyJobsSSR(
  slug: string,
  page = 1,
  perPage = 20
): Promise<{
  data: JobListing[];
  meta?: PaginationMeta;
}> {
  try {
    logger.debug(`🔍 [SSR] Fetching jobs for company: ${slug}, page: ${page}`);
    
    const url = `${API_URL}/companies/${encodeURIComponent(slug)}/job-listings?page=${page}&per_page=${perPage}`;
    
    const response = await fetch(url, {
      next: { 
        revalidate: 1800, // 30 minutes (jobs change more frequently)
        tags: [`company-${slug}-jobs`],
      },
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      logger.error(`[SSR] Jobs API returned ${response.status}`);
      return { data: [] };
    }

    const result = await response.json();
    
    if (result.status === 'error' || !result.data) {
      return { data: [] };
    }

    // Handle Laravel pagination format
    const jobsData = result.data.data || result.data || [];
    const meta = result.data.meta || result.meta;
    
    logger.debug(`✅ [SSR] Retrieved ${jobsData.length} jobs`);
    
    return {
      data: Array.isArray(jobsData) ? jobsData : [],
      meta,
    };
  } catch (error) {
    logger.error('[SSR] Error fetching company jobs:', error);
    return { data: [] };
  }
}

/**
 * Fetch similar companies by industry
 * 
 * @param industry - Industry name
 * @param limit - Number of companies to return (default: 3)
 * @returns Array of similar companies
 */
export async function getSimilarCompaniesSSR(
  industry: string,
  limit = 3
): Promise<CompanyDetail[]> {
  try {
    logger.debug(`🔍 [SSR] Fetching similar companies for industry: ${industry}`);
    
    const url = `${API_URL}/companies?industry=${encodeURIComponent(industry)}&limit=${limit}`;
    
    const response = await fetch(url, {
      next: { 
        revalidate: 3600, // 1 hour
        tags: ['companies-list'],
      },
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      logger.error(`[SSR] Similar companies API returned ${response.status}`);
      return [];
    }

    const result = await response.json();
    
    if (result.status === 'error' || !result.data) {
      return [];
    }

    // Extract companies array from response
    const companies = Array.isArray(result.data)
      ? result.data
      : (result.data?.data || []);
    
    logger.debug(`✅ [SSR] Retrieved ${companies.length} similar companies`);
    
    return companies;
  } catch (error) {
    logger.error('[SSR] Error fetching similar companies:', error);
    return [];
  }
}

/**
 * Get list of all company slugs (for generateStaticParams)
 * 
 * @returns Array of company slugs
 */
export async function getAllCompanySlugsSSR(): Promise<string[]> {
  try {
    logger.debug('🔍 [SSR] Fetching all company slugs for static generation');
    
    const url = `${API_URL}/companies?per_page=1000&fields=slug`;
    
    const response = await fetch(url, {
      next: { 
        revalidate: 86400, // 24 hours
      },
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      logger.error(`[SSR] Slugs API returned ${response.status}`);
      return [];
    }

    const result = await response.json();
    
    if (result.status === 'error' || !result.data) {
      return [];
    }

    const companies = Array.isArray(result.data)
      ? result.data
      : (result.data?.data || []);
    
    const slugs = companies
      .map((c: any) => c.slug)
      .filter((slug: string) => slug && slug.trim() !== '');
    
    logger.debug(`✅ [SSR] Retrieved ${slugs.length} company slugs`);
    
    return slugs;
  } catch (error) {
    logger.error('[SSR] Error fetching company slugs:', error);
    return [];
  }
}

export default companyService;
