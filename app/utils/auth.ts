import { logger } from '@/app/lib/logger';
// Secure Authentication Utilities
// SECURITY: Tokens stored in httpOnly cookies (backend), UI state in localStorage
// This file ONLY handles non-sensitive UI state - NO tokens stored client-side

/**
 * SECURITY ARCHITECTURE:
 * - Backend (Laravel): Stores auth_token in httpOnly cookie (JavaScript CANNOT access)
 * - Frontend: Stores ONLY UI state (userId, userName, userRole) for rendering
 * - Authentication: Validated server-side via /api/user endpoint
 * - XSS Protection: httpOnly cookies prevent token theft via JavaScript
 */

// UI State Keys (non-sensitive, for rendering only)
export const AUTH_UI_STATE = {
  USER_ROLE: 'userRole',
  USER_NAME: 'userName',
  USER_ID: 'userId',
  IS_AUTHENTICATED: 'isAuthenticated',
};

/**
 * Stores ONLY UI state for rendering (NO tokens, NO sensitive data)
 * Actual authentication uses httpOnly cookies set by backend
 * @param userData Non-sensitive user data for UI rendering
 */
export const storeUserAuth = (userData: { 
  id?: number | string,
  name?: string, 
  role?: string,
}) => {
  if (typeof window === 'undefined') return;

  // Store ONLY UI state in localStorage (NO tokens)
  if (userData.id) {
    localStorage.setItem(AUTH_UI_STATE.USER_ID, String(userData.id));
  }
  if (userData.name) {
    localStorage.setItem(AUTH_UI_STATE.USER_NAME, userData.name);
  }
  if (userData.role) {
    localStorage.setItem(AUTH_UI_STATE.USER_ROLE, userData.role);
  }
  localStorage.setItem(AUTH_UI_STATE.IS_AUTHENTICATED, 'true');
};

/**
 * Gets UI state from localStorage (NO sensitive data)
 * Actual authentication validated server-side via httpOnly cookies
 */
export const getUserAuth = () => {
  if (typeof window === 'undefined') {
    return {
      isAuthenticated: false,
      userRole: null,
      userName: 'User',
      userId: null,
    };
  }

  const isAuthenticated = localStorage.getItem(AUTH_UI_STATE.IS_AUTHENTICATED) === 'true';
  const userRole = localStorage.getItem(AUTH_UI_STATE.USER_ROLE) || null;
  const userName = localStorage.getItem(AUTH_UI_STATE.USER_NAME) || 'User';
  const userId = localStorage.getItem(AUTH_UI_STATE.USER_ID) || null;
  
  return {
    isAuthenticated,
    userRole,
    userName,
    userId,
  };
};

/**
 * Clear authentication UI state from localStorage
 * NOTE: This only clears localStorage UI state, not authentication tokens
 * Actual authentication tokens are httpOnly cookies cleared by backend logout endpoint
 */
export const clearUserAuth = () => {
  if (typeof window === 'undefined') return;

  // Clear ONLY UI state from localStorage
  Object.values(AUTH_UI_STATE).forEach(key => {
    localStorage.removeItem(key);
  });
  
  // Clear legacy keys (migration cleanup)
  localStorage.removeItem('auth_token'); // SECURITY: Tokens should NEVER be in localStorage
  localStorage.removeItem('token');
  localStorage.removeItem('userEmail');
  localStorage.removeItem('verifiedEmail');
  localStorage.removeItem('user');
  localStorage.removeItem('userFirstName');
  localStorage.removeItem('userLastName');
  
  // NOTE: httpOnly cookies cleared by backend /api/logout endpoint
  // Frontend JavaScript CANNOT access httpOnly cookies (security feature)
};

/**
 * Redirects user to home page after authentication
 */
export const redirectBasedOnRole = async (role: string | null) => {
  if (!role) {
    logger.warn('No role provided for redirect');
    // Intentional redirect to login for invalid role (not error handling)
    // This is legitimate app flow, not a manual 401 handler
    window.location.href = '/login';
    return;
  }

  try {
    // Store user authentication but redirect to home page for all roles
    logger.debug(`User authenticated with role: ${role}, redirecting to home page`);
    window.location.href = '/';
  } catch (error) {
    logger.error('Error during redirect:', error);
    window.location.href = '/';
  }
};

/**
 * Fetches the employer's company information to get the slug for redirection
 * @returns Promise<string|null> The company slug or null if not found
 */
const getEmployerCompanySlug = async (): Promise<string | null> => {
  try {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
    // Authentication validated via httpOnly cookies in fetch request
    logger.debug('Fetching company data for employer...');
    const response = await fetch(`${API_URL}/company/dashboard`, {
      credentials: 'include', // Include httpOnly cookies
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      logger.error('Failed to fetch company data:', response.status, response.statusText);
      return null;
    }

    const data: any = await response.json();
    logger.debug('Company dashboard response:', data);
    
    if (data.status === 'success' && data.data?.companies && data.data.companies.length > 0) {
      // Return the slug of the first company (for employers who manage multiple companies)
      const company = data.data.companies[0];
      logger.debug('Found company:', company);
      return company.slug || null;
    }
    
    logger.debug('No companies found for this employer');
    return null;
  } catch (error) {
    logger.error('Error fetching employer company data:', error);
    return null;
  }
};

/**
 * Redirects user to their profile page based on role
 * Accepts an optional Next.js router for client-side navigation (no full reload).
 * Falls back to window.location.href if no router provided.
 * @param role The user role (candidate, employer, etc.)
 * @param id The candidate slug or company ID (use slug, not numeric ID)
 * @param router Optional Next.js router for client-side navigation
 */
export const redirectToProfile = async (
  role: string | null,
  id?: string | number,
  router?: { push: (url: string) => void }
) => {
  const navigate = (url: string) => {
    if (router) {
      router.push(url);
    } else {
      window.location.href = url;
    }
  };

  if (!role) {
    navigate('/login');
    return;
  }
  
  // Get user ID from auth data if not provided
  let userId: string | number | undefined = id;
  if (!userId) {
    const authData = getUserAuth();
    if (authData.userId) {
      userId = authData.userId;
    }
  }
  
  if (role === 'candidate' && userId) {
    navigate(`/user/candidate/${userId}`);
  } else if (role === 'employer' || role === 'company') {
    // If slug is already provided, navigate directly (no API call needed)
    if (id) {
      navigate(`/companies/${id}`);
      return;
    }
    // Only fetch slug if not already provided
    try {
      const companySlug = await getEmployerCompanySlug();
      if (companySlug) {
        navigate(`/companies/${companySlug}`);
      } else {
        logger.debug('No company found for employer, redirecting to create page');
        navigate('/companies/create');
      }
    } catch (error) {
      logger.error('Error redirecting employer to company profile:', error);
      navigate('/companies/create');
    }
  } else if (role === 'candidate') {
    navigate('/user/candidate/create');
  } else {
    navigate('/');
  }
};