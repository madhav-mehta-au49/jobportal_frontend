/**
 * Secure API utility for making authenticated requests
 * Uses httpOnly cookies for authentication (no localStorage tokens)
 */

import { getApiBaseUrl } from '@/config/apiBaseUrl';

const API_URL = getApiBaseUrl();

/**
 * Default timeout (ms) for authenticated fetch requests
 */
export const FETCH_TIMEOUT_MS = 60000;

/**
 * Create authenticated fetch with credentials (cookies)
 * All auth tokens are now in httpOnly cookies managed by the backend
 * Requests are aborted after FETCH_TIMEOUT_MS to prevent hangs
 */
export const authenticatedFetch = async (endpoint: string, options: RequestInit = {}): Promise<Response> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  const fullUrl = `${API_URL}${endpoint}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  const callerSignal = options.signal;
  let signal = controller.signal;
  if (callerSignal) {
    // Combine signals: abort the controller if the caller's signal aborts
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener('abort', () => controller.abort(), { once: true });
    }
  }

  try {
    const response = await fetch(fullUrl, {
      ...options,
      credentials: 'include', // Always include cookies
      headers,
      signal,
    });

    // Note: 401 errors are intentionally NOT handled here.
    // Authentication state is managed by AuthContext which validates cookies via /api/user
    // Individual components should handle 401s based on their specific needs
    // This prevents aggressive logout on optional/public API calls

    return response;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error('Request timed out: ' + endpoint);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};

/**
 * Remove auth token (deprecated - using httpOnly cookies)
 * This function is kept for backward compatibility
 * Since we use httpOnly cookies, the actual logout happens server-side
 */
export const removeAuthToken = (): void => {
  // Clear encrypted auth state from localStorage (if using remember me)
  if (typeof window !== 'undefined') {
    import('./crypto').then(({ clearEncryptedAuthState }) => {
      clearEncryptedAuthState();
    });
  }
};

/**
 * Check if token is valid (deprecated - using httpOnly cookies)
 * This function is kept for backward compatibility
 * With httpOnly cookies, token validity is checked server-side
 */
export const isTokenValid = (): boolean => {
  // Since we use httpOnly cookies, we can't check token validity client-side
  // Return true and let the server handle validation
  return true;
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

// Alias for backwards compatibility
export const fetchWithAuth = authenticatedFetch;

// Default export
export default {
  get: apiGet,
  post: apiPost,
  put: apiPut,
  delete: apiDelete,
  fetch: authenticatedFetch,
  fetchWithAuth,
  removeAuthToken,
  isTokenValid,
};
