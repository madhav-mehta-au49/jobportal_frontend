/**
 * API Client Configuration
 * Centralized HTTP client for making API requests
 * Uses httpOnly cookies for secure authentication
 * All error handling (401, 403, 500) handled by createAxiosInstance
 * 
 * Features:
 * - Automatic request deduplication for GET requests
 * - CSRF token management for state-changing requests
 * - Centralized error handling
 */

import { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { logger } from '@/app/lib/logger';
import { authenticatedFetch } from '@/app/lib/api';
import { createAxiosInstance } from '@/app/lib/authErrorHandler';
import { initCSRF, getCSRFToken } from '@/app/lib/csrf';
import { dedupedRequest, generateRequestKey } from '@/app/lib/requestDeduplication';

import { getApiBaseUrl } from '@/config/apiBaseUrl';

// API Configuration
const API_BASE_URL = getApiBaseUrl();
const API_TIMEOUT = 30000; // 30 seconds

// Create axios instance using centralized factory (includes error handling interceptors)
const apiClient: AxiosInstance = createAxiosInstance({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  contextName: 'app/services/api.ts',
});

// Add CSRF token to state-changing requests
apiClient.interceptors.request.use(
  async (config: any) => {
    // Initialize CSRF for state-changing requests
    if (config.method && ['post', 'put', 'patch', 'delete'].includes(config.method.toLowerCase())) {
      await initCSRF();
      const csrfToken = getCSRFToken();
      if (csrfToken) {
        config.headers['X-XSRF-TOKEN'] = csrfToken;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add development logging interceptor
if (process.env.NODE_ENV === 'development') {
  apiClient.interceptors.request.use(
    (config: any) => {
      logger.debug(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`);
      return config;
    }
  );

  apiClient.interceptors.response.use(
    (response: AxiosResponse) => {
      logger.debug(`✅ API Response: ${response.status} ${response.config.url}`);
      return response;
    },
    (error) => {
      logger.error(`❌ API Error: ${error.response?.status} ${error.config?.url}`, error.response?.data);
      return Promise.reject(error);
    }
  );
}

// API methods wrapper
export const api = {
  // GET request with automatic deduplication
  get: <T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    // Generate cache key for deduplication
    const cacheKey = generateRequestKey('GET', url, config?.params);
    
    // Deduplicate GET requests within 5-second window
    return dedupedRequest(
      cacheKey,
      () => apiClient.get(url, config),
      5000 // 5-second deduplication window
    );
  },

  // POST request
  post: <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    return apiClient.post(url, data, config);
  },

  // PUT request
  put: <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    return apiClient.put(url, data, config);
  },

  // PATCH request
  patch: <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    return apiClient.patch(url, data, config);
  },

  // DELETE request
  delete: <T = any>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    return apiClient.delete(url, config);
  },

  // Upload file
  upload: <T = any>(url: string, formData: FormData, config?: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
    return apiClient.post(url, formData, {
      ...config,
      headers: {
        ...config?.headers,
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // Get current base URL
  getBaseURL: (): string => {
    return API_BASE_URL;
  },

  // Check if API is available
  healthCheck: async (): Promise<boolean> => {
    try {
      const response = await apiClient.get('/health');
      return response.status === 200;
    } catch (error) {
      return false;
    }
  },

  // Fetch with authentication (using httpOnly cookies)
  // Reuses authenticatedFetch so requests are bounded by FETCH_TIMEOUT_MS
  fetchWithAuth: async (url: string, options: RequestInit = {}): Promise<Response> => {
    return authenticatedFetch(url, options);
  },
};

// Export both named and default
export { apiClient };
export const { fetchWithAuth } = api;
export default api;
