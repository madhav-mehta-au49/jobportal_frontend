import { createAxiosInstance } from '@/app/lib/authErrorHandler';
import { logger } from '@/app/lib/logger';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// Create axios instance using centralized factory (includes error handling interceptors)
const api = createAxiosInstance({
  baseURL: API_BASE,
  contextName: 'app/services/candidates/candidateService.ts',
});

export class CandidateService {
  /**
   * Search candidates by name
   */
  static async quickSearch(query: string, location?: string): Promise<any[]> {
    try {
      logger.debug('CandidateService.quickSearch called with:', { query, location });
      
      // Allow search if either query is valid OR location is provided (both need 3+ chars)
      const hasValidQuery = query && query.trim().length >= 3;
      const hasValidLocation = location && location.trim().length >= 3;
      
      if (!hasValidQuery && !hasValidLocation) {
        logger.debug('Neither valid query nor location provided, returning empty results');
        return [];
      }
      
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      const params = new URLSearchParams();
      
      // Add search query only if provided and valid
      if (hasValidQuery) {
        params.append('search', query.trim());
        logger.debug('Added search parameter:', query.trim());
      }
      
      // Add location if provided (independent of search query)
      if (hasValidLocation) {
        const locationTerm = location.trim().toLowerCase();
        
        // Check if the location is a work type preference (remote, hybrid, onsite)
        const workTypes = ['remote', 'hybrid', 'onsite'];
        if (workTypes.includes(locationTerm)) {
          params.append('work_type', locationTerm);
          logger.debug('Added work_type parameter:', locationTerm);
        } else {
          // It's a regular location (city, state) - search in candidate locations
          params.append('location', location.trim());
          logger.debug('Added location parameter:', location.trim());
        }
      }
      
      params.append('per_page', '10');
      
      const fullUrl = `/candidates?${params}`;
      logger.debug('Making API call to:', fullUrl);
      
      const response = await api.get(fullUrl);
      
      logger.debug('API response status:', response.status);
      logger.debug('API response data structure:', response.data ? Object.keys(response.data) : 'no data');
      
      // Handle Laravel API response structure
      const data = response.data;
      if (data.status === 'success' && data.data && data.data.data) {
        logger.debug('Found candidates:', data.data.data.length);
        return data.data.data;
      }
      
      logger.debug('No candidates found or invalid response structure');
      return [];
    } catch (error) {
      logger.error('Candidate search error:', error);
      return [];
    }
  }
}