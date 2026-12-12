/**
 * Public Candidate Service
 * Handles API calls for browsing public candidate profiles
 */

import { authenticatedFetch } from '../lib/api';
import type {
  PublicCandidate,
  PaginatedResponse,
  PublicCandidateFilters,
  QuickSearchResult,
  ApiError
} from '../types/publicCandidate';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

/**
 * Build query string from filters
 */
const buildQueryString = (filters: PublicCandidateFilters): string => {
  const params = new URLSearchParams();
  
  if (filters.search) params.append('search', filters.search);
  if (filters.location) params.append('location', filters.location);
  if (filters.min_experience !== undefined) params.append('min_experience', filters.min_experience.toString());
  if (filters.max_experience !== undefined) params.append('max_experience', filters.max_experience.toString());
  if (filters.skills && filters.skills.length > 0) {
    filters.skills.forEach(skill => params.append('skills[]', skill));
  }
  if (filters.work_type) params.append('work_type', filters.work_type);
  if (filters.willing_to_relocate !== undefined) params.append('willing_to_relocate', filters.willing_to_relocate.toString());
  if (filters.per_page) params.append('per_page', filters.per_page.toString());
  if (filters.page) params.append('page', filters.page.toString());
  
  const queryString = params.toString();
  return queryString ? `?${queryString}` : '';
};

/**
 * Fetch paginated list of public candidates with optional filters
 * Public endpoint - no authentication required
 */
export const fetchPublicCandidates = async (
  filters: PublicCandidateFilters = {}
): Promise<PaginatedResponse<PublicCandidate>> => {
  try {
    const queryString = buildQueryString(filters);
    const response = await fetch(`${API_URL}/public/candidates${queryString}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      cache: 'no-store', // Disable caching for fresh data
    });

    if (!response.ok) {
      const errorData: ApiError = await response.json();
      throw new Error(errorData.message || 'Failed to fetch candidates');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching public candidates:', error);
    throw error;
  }
};

/**
 * Fetch single public candidate profile by slug
 * Public endpoint - no authentication required
 * Contact info will be masked unless unlocked
 */
export const fetchPublicCandidate = async (slug: string): Promise<PublicCandidate> => {
  try {
    const response = await fetch(`${API_URL}/public/candidates/${slug}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorData: ApiError = await response.json();
      throw new Error(errorData.message || 'Failed to fetch candidate profile');
    }

    const result = await response.json();
    return result.data; // API wraps single resource in {data: {...}}
  } catch (error) {
    console.error('Error fetching public candidate:', error);
    throw error;
  }
};

/**
 * Quick search for candidates (autocomplete)
 * Returns limited fields for fast lookups
 * Public endpoint - no authentication required
 */
export const quickSearchCandidates = async (
  query: string,
  limit: number = 10
): Promise<QuickSearchResult[]> => {
  try {
    if (!query || query.length < 2) {
      return [];
    }

    const response = await fetch(
      `${API_URL}/public/candidates/quick-search?q=${encodeURIComponent(query)}&limit=${limit}`,
      {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
      }
    );

    if (!response.ok) {
      const errorData: ApiError = await response.json();
      throw new Error(errorData.message || 'Failed to search candidates');
    }

    const result = await response.json();
    return result.data || [];
  } catch (error) {
    console.error('Error searching candidates:', error);
    throw error;
  }
};

/**
 * Fetch candidate with authentication context
 * This will show unlocked contact info if employer has already unlocked
 * Requires authentication
 */
export const fetchCandidateWithAuth = async (slug: string): Promise<PublicCandidate> => {
  try {
    const response = await authenticatedFetch(`/public/candidates/${slug}`, {
      method: 'GET',
    });

    if (!response.ok) {
      const errorData: ApiError = await response.json();
      throw new Error(errorData.message || 'Failed to fetch candidate profile');
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('Error fetching candidate with auth:', error);
    throw error;
  }
};
