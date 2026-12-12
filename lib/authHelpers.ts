// Unified authentication token helper functions
// Maximizes component reuse and provides consistent token access patterns

/**
 * Gets authentication token from localStorage
 * Tries multiple storage locations for compatibility
 * @returns The auth token or null if not found
 */
export const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  
  // Try different token storage locations for backward compatibility
  return localStorage.getItem('auth_token') || 
         localStorage.getItem('token') ||
         localStorage.getItem('admin_token') || 
         null;
};

/**
 * Gets admin-specific token from localStorage
 * Prioritizes admin_token but falls back to general auth token
 * @returns The admin token or null if not found
 */
export const getAdminToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('admin_token') || getAuthToken();
};

/**
 * Checks if an authentication token exists
 * @returns Boolean indicating if any auth token is available
 */
export const hasAuthToken = (): boolean => {
  return !!getAuthToken();
};

/**
 * Checks if an admin token exists
 * @returns Boolean indicating if admin token is available
 */
export const hasAdminToken = (): boolean => {
  return !!getAdminToken();
};

/**
 * Sets authentication token in localStorage
 * @param token - The token to store
 */
export const setAuthToken = (token: string): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem('auth_token', token);
};

/**
 * Sets admin token in localStorage
 * @param token - The admin token to store
 */
export const setAdminToken = (token: string): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem('admin_token', token);
};

/**
 * Clears all authentication tokens from localStorage
 * Used during logout or session cleanup
 */
export const clearAllTokens = (): void => {
  if (typeof window === 'undefined') return;
  
  localStorage.removeItem('auth_token');
  localStorage.removeItem('token');
  localStorage.removeItem('admin_token');
};

/**
 * Gets authorization header value for API requests
 * @param useAdminToken - Whether to use admin token (default: false)
 * @returns Authorization header value or null if no token
 */
export const getAuthorizationHeader = (useAdminToken: boolean = false): string | null => {
  const token = useAdminToken ? getAdminToken() : getAuthToken();
  return token ? `Bearer ${token}` : null;
};

/**
 * Creates headers object with authorization for API requests
 * @param useAdminToken - Whether to use admin token (default: false)
 * @param additionalHeaders - Additional headers to include
 * @returns Headers object with authorization
 */
export const createAuthHeaders = (
  useAdminToken: boolean = false, 
  additionalHeaders: Record<string, string> = {}
): Record<string, string> => {
  const authHeader = getAuthorizationHeader(useAdminToken);
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    ...additionalHeaders
  };
  
  if (authHeader) {
    headers['Authorization'] = authHeader;
  }
  
  return headers;
};