/**
 * Centralized Authentication Error Handler
 * 
 * Provides a single source of truth for handling auth errors (401, 403, 500)
 * across the entire Next.js application.
 * 
 * USAGE:
 * - Use createAxiosInstance() to create axios instances with interceptors
 * - Or call handle401Error(), handle403Error() directly if needed
 * 
 * FEATURES:
 * - Prevents multiple simultaneous redirects (debouncing)
 * - Clears all auth state before redirect
 * - Preserves current path for post-login redirect
 * - Supports admin vs regular user context
 * - Handles 401, 403, 500 errors centrally
 * - Logs errors for debugging
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import { getApiBaseUrl } from '@/config/apiBaseUrl';
import { logger } from '@/app/lib/logger';
import { clearUserAuth } from '@/app/utils/auth';
import { clearEncryptedAuthState } from '@/app/lib/crypto';

// Track if we're already handling a 401 to prevent race conditions
let is401Handling = false;
let redirectTimeout: NodeJS.Timeout | null = null;
// Track if logout is in progress to prevent 401 redirect during intentional logout
let isLogoutInProgress = false;

// Detect if we're in admin context
function isAdminContext(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.startsWith('/admin');
}

// Detect if we're on a public page where 401 is expected (not an error)
function isPublicPage(): boolean {
  if (typeof window === 'undefined') return false;
  
  const publicPaths = [
    '/',           // Homepage
    '/jobs',       // Jobs listing
    '/user/jobs',  // Job browsing (public, no auth required)
    '/companies',  // Companies listing
    '/candidates', // Candidates listing  
    '/user/candidate', // Candidate profiles (public; backend enforces privacy/owner rules)  
    '/about',      // About page
    '/contact',    // Contact page
    '/blog',       // Blog
    '/resources',  // Resources
    '/for-candidates', // Candidate funnel
    '/for-employers',  // Employer funnel
    '/career-plans',   // Career plans funnel (public; bookings under /appointments are middleware-guarded)
    '/login',      // Login pages
    '/register',
    '/auth',
  ];
  
  const currentPath = window.location.pathname;
  
  // Check if current path starts with any public path
  return publicPaths.some(path => 
    currentPath === path || 
    currentPath.startsWith(path + '/')
  );
}

/**
 * Centralized 401 Error Handler
 * 
 * Call this function whenever a 401 Unauthenticated response is received
 * from the backend API. It will:
 * 1. Clear all authentication state
 * 2. Redirect to login with returnTo parameter
 * 3. Prevent duplicate redirects (debouncing)
 */
export function handle401Error(context?: string): void {
  // Skip if logout is in progress (intentional logout, not an error)
  if (isLogoutInProgress) {
    logger.debug('🚪 Logout in progress, skipping 401 redirect');
    return;
  }
  
  // Prevent multiple simultaneous 401 handling
  if (is401Handling) {
    logger.debug(`🔒 401 already being handled, skipping duplicate ${context || 'request'}`);
    return;
  }

  is401Handling = true;
  logger.error(`🚨 401 Unauthenticated Error${context ? ` from ${context}` : ''}`);

  // Clear any existing redirect timeout
  if (redirectTimeout) {
    clearTimeout(redirectTimeout);
  }

  // Client-side only
  if (typeof window === 'undefined') {
    is401Handling = false;
    return;
  }

  // Skip if already on login page
  if (window.location.pathname.includes('/login')) {
    logger.debug('🔒 Already on login page, skipping redirect');
    is401Handling = false;
    return;
  }

  // Skip redirect on public pages - 401 is expected when not logged in
  if (isPublicPage()) {
    logger.debug('🌐 Public page - 401 is expected, not redirecting:', window.location.pathname);
    is401Handling = false;
    return;
  }

  // Clear all authentication state
  try {
    logger.debug('🧹 Clearing authentication state...');
    clearUserAuth();
    clearEncryptedAuthState();
    
    // Clear any auth-related localStorage items
    const authKeys = ['auth_token', 'admin_token', 'userPoints', 'authNeedsRefresh'];
    authKeys.forEach(key => {
      localStorage.removeItem(key);
    });
  } catch (error) {
    logger.error('Error clearing auth state:', error);
  }

  // Prepare redirect URL with return path (admin vs regular)
  const currentPath = window.location.pathname + window.location.search;
  const returnTo = currentPath !== '/' ? encodeURIComponent(currentPath) : '';
  const isAdmin = isAdminContext();
  const loginUrl = isAdmin 
    ? (returnTo ? `/admin-auth/login?redirectTo=${returnTo}` : '/admin-auth/login')
    : (returnTo ? `/login?redirect=${returnTo}` : '/login');

  // Redirect after a short delay to allow cleanup
  redirectTimeout = setTimeout(() => {
    logger.debug(`🔄 Redirecting to login: ${loginUrl}`);
    window.location.href = loginUrl;
    
    // Reset flag after redirect initiated
    setTimeout(() => {
      is401Handling = false;
    }, 1000);
  }, 100);
}

/**
 * Check if a 401 error is currently being handled
 * Useful for preventing duplicate API calls during logout
 */
export function is401BeingHandled(): boolean {
  return is401Handling;
}

/**
 * Set logout in progress flag to prevent 401 handler during intentional logout
 * Call this BEFORE starting logout process
 */
export function setLogoutInProgress(value: boolean): void {
  isLogoutInProgress = value;
  logger.debug(`🚪 Logout in progress flag set to: ${value}`);
}

/**
 * Reset 401 handling state (for testing or edge cases)
 */
export function reset401Handler(): void {
  is401Handling = false;
  if (redirectTimeout) {
    clearTimeout(redirectTimeout);
    redirectTimeout = null;
  }
}

/**
 * Handle 403 Forbidden errors (different from 401)
 * User is authenticated but doesn't have permission
 */
export function handle403Error(context?: string): void {
  logger.error(`🚫 403 Forbidden Error${context ? ` from ${context}` : ''}`);
  
  if (typeof window !== 'undefined') {
    const isAdmin = isAdminContext();
    
    // For admin context, treat 403 as auth failure (redirect to admin login)
    if (isAdmin) {
      logger.debug('🔒 Admin permission denied, redirecting to admin login');
      clearUserAuth();
      clearEncryptedAuthState();
      window.location.href = '/admin-auth/login';
    } else {
      // For regular users, log the permission error but do NOT redirect.
      // Background API calls (polling, notifications, etc.) can return 403
      // legitimately when a user lacks permission for that specific resource.
      // Redirecting the entire page on every background 403 breaks navigation.
      logger.debug('🔒 Permission denied for resource (non-admin). Skipping redirect to avoid breaking navigation.');
    }
  }
}

/**
 * Handle 500 Internal Server errors
 */
export function handle500Error(context?: string): void {
  logger.error(`💥 500 Internal Server Error${context ? ` from ${context}` : ''}`);
  
  if (typeof window !== 'undefined') {
    // Could show a toast notification or error page
    logger.debug('Server error occurred. Please try again later.');
  }
}

/**
 * Handle other auth-related errors
 */
export function handleAuthError(status: number, context?: string): void {
  switch (status) {
    case 401:
      handle401Error(context);
      break;
    case 403:
      handle403Error(context);
      break;
    case 500:
      handle500Error(context);
      break;
    default:
      logger.error(`Auth error ${status}${context ? ` from ${context}` : ''}`);
  }
}

/**
 * Factory function to create axios instances with centralized error handling
 * Use this instead of creating raw axios instances
 */
export function createAxiosInstance(config?: {
  baseURL?: string;
  timeout?: number;
  contextName?: string;
}): AxiosInstance {
  const API_BASE = config?.baseURL || getApiBaseUrl();
  const contextName = config?.contextName || 'axios-instance';
  
  const instance = axios.create({
    baseURL: API_BASE,
    timeout: config?.timeout || 30000,
    withCredentials: true,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  });
  
  // Request interceptor
  instance.interceptors.request.use(
    (config) => {
      // httpOnly cookies are sent automatically via withCredentials
      return config;
    },
    (error) => {
      logger.error(`❌ ${contextName} Request Error:`, error);
      return Promise.reject(error);
    }
  );
  
  // Response interceptor with centralized error handling
  instance.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      const status = error.response?.status;
      const isPublic = typeof window !== 'undefined' && isPublicPage();
      
      if (status === 401) {
        // Don't log or redirect on public pages - 401 is expected when not logged in
        if (!isPublic) {
          logger.error(`🚨 401 Unauthorized from ${contextName}`);
          handle401Error(contextName);
        }
        // On public pages, silently return the error for the caller to handle
      } else if (status === 403) {
        handle403Error(contextName);
      } else if (status === 500) {
        handle500Error(contextName);
      }
      
      return Promise.reject(error);
    }
  );
  
  return instance;
}
