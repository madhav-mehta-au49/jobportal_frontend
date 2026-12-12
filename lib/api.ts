/**
 * @deprecated This API client is deprecated. Use @/app/services/api instead.
 * 
 * This file will be removed in v2.0.
 * 
 * Migration guide:
 * ```typescript
 * // Old (lib/api.ts)
 * import { apiGet, apiPost } from '@/lib/api';
 * const response = await apiGet('/endpoint');
 * const data = await response.json();
 * 
 * // New (app/services/api.ts)
 * import { api } from '@/app/services/api';
 * const response = await api.get('/endpoint');
 * const data = response.data; // Axios response
 * ```
 * 
 * The new API client provides:
 * - Better TypeScript support with generics
 * - Centralized error handling
 * - CSRF token management
 * - Request/response interceptors
 * - Upload support for multipart/form-data
 */

// SECURITY: Authentication via httpOnly cookies (set by backend)
// Frontend code does NOT handle tokens - httpOnly cookies sent automatically
import { handle401Error } from '../app/lib/authErrorHandler';
import { logger } from '@/app/lib/logger';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// Properly derive BASE_URL from API_URL or use NEXT_PUBLIC_BASE_URL
const BASE_URL = (() => {
  // If NEXT_PUBLIC_BASE_URL is explicitly set, use it
  if (process.env.NEXT_PUBLIC_BASE_URL) {
    return process.env.NEXT_PUBLIC_BASE_URL;
  }
  
  // Otherwise derive from API_URL by removing /api suffix
  if (API_URL.endsWith('/api')) {
    return API_URL.slice(0, -4); // Remove '/api'
  }
  
  // Fallback: try to parse as URL and reconstruct without path
  try {
    const url = new URL(API_URL);
    return `${url.protocol}//${url.host}`;
  } catch {
    return API_URL;
  }
})();

// Get CSRF token from cookie
function getCSRFToken(): string | null {
  if (typeof document === 'undefined') return null;
  const value = `; ${document.cookie}`;
  const parts = value.split(`; XSRF-TOKEN=`);
  if (parts.length === 2) {
    return decodeURIComponent(parts.pop()!.split(';').shift()!);
  }
  return null;
}

// Initialize CSRF cookie before authentication requests
let csrfInitialized = false;
export async function initCSRF(): Promise<void> {
  if (csrfInitialized) return;
  
  try {
    const csrfUrl = `${BASE_URL}/sanctum/csrf-cookie`;
    logger.debug('🔒 Initializing CSRF token from:', csrfUrl);
    logger.debug('📍 Environment:', {
      API_URL,
      BASE_URL,
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
      NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL
    });
    
    // Add timeout to prevent indefinite hangs
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
    
    const response = await fetch(csrfUrl, {
      credentials: 'include',
      headers: { 'Accept': 'application/json' },
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`CSRF initialization failed: ${response.status} ${response.statusText}`);
    }
    
    csrfInitialized = true;
    logger.debug('✅ CSRF token initialized successfully');
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        logger.error('❌ CSRF request timed out after 5 seconds');
      } else {
        logger.error('❌ Failed to initialize CSRF token:', error.message);
      }
    }
    // Don't throw - allow login to proceed without CSRF (backend may not require it)
    csrfInitialized = true; // Mark as initialized to prevent repeated attempts
  }
}

// Create authenticated fetch with httpOnly cookies
export const authenticatedFetch = async (endpoint: string, options: RequestInit = {}): Promise<Response> => {
  // Get CSRF token for state-changing requests
  const csrfToken = getCSRFToken();
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...(csrfToken && { 'X-XSRF-TOKEN': csrfToken }), // Include CSRF token if available
    ...(options.headers as Record<string, string>),
  };

  // SECURITY: No Authorization header needed
  // httpOnly cookies sent automatically with credentials: 'include'

  // Check if endpoint is already a full URL (starts with http/https)
  const fullUrl = endpoint.startsWith('http') ? endpoint : `${API_URL}${endpoint}`;
  logger.debug('Making API request:', {
    url: fullUrl,
    method: options.method || 'GET',
    usesHttpOnlyCookies: true,
    hasCsrfToken: !!csrfToken,
    headers
  });

  const response = await fetch(fullUrl, {
    ...options,
    credentials: 'include', // CRITICAL: Include httpOnly cookies
    headers,
  });

  logger.debug('API response received:', {
    url: fullUrl,
    status: response.status,
    ok: response.ok,
    contentType: response.headers.get('content-type')
  });

  // If unauthorized, use centralized 401 handler
  if (response.status === 401) {
    handle401Error('lib/api.ts');
  }
  
  // Handle CSRF token mismatch - refresh token and retry once
  if (response.status === 419) {
    logger.debug('CSRF token mismatch, refreshing...');
    csrfInitialized = false;
    await initCSRF();
    
    // Retry the request once with new CSRF token
    const newCsrfToken = getCSRFToken();
    if (newCsrfToken) {
      headers['X-XSRF-TOKEN'] = newCsrfToken;
      return fetch(fullUrl, {
        ...options,
        credentials: 'include',
        headers,
      });
    }
  }

  return response;
};

// Convenience methods for common HTTP methods
export const apiGet = (endpoint: string): Promise<Response> => 
  authenticatedFetch(endpoint, { method: 'GET' });

export const apiPost = (endpoint: string, data?: any): Promise<Response> => 
  authenticatedFetch(endpoint, {
    method: 'POST',
    body: data ? JSON.stringify(data) : undefined,
  });

export const apiPut = (endpoint: string, data?: any): Promise<Response> => 
  authenticatedFetch(endpoint, {
    method: 'PUT',
    body: data ? JSON.stringify(data) : undefined,
  });

export const apiDelete = (endpoint: string): Promise<Response> => 
  authenticatedFetch(endpoint, { method: 'DELETE' });

// Default export
const api = {
  get: apiGet,
  post: apiPost,
  put: apiPut,
  delete: apiDelete,
  fetch: authenticatedFetch,
};

export default api;
