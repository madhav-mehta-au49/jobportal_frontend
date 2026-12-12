import { logger } from '@/app/lib/logger';
/**
 * Cross-browser compatible cookie utilities
 * Handles different browser security policies and cookie limitations
 */

export interface CookieOptions {
  maxAge?: number;
  path?: string;
  secure?: boolean;
  sameSite?: 'Strict' | 'Lax' | 'None';
  domain?: string;
}

/**
 * Set a cookie with cross-browser compatibility
 * Tries multiple cookie setting strategies to work across different browsers
 */
export const setCrossBrowserCookie = (name: string, value: string, options: CookieOptions = {}): boolean => {
  const {
    maxAge = 86400, // 24 hours default
    path = '/',
    secure = window.location.protocol === 'https:',
    sameSite = secure ? 'None' : 'Lax'
  } = options;

  const cookieStrategies = [
    // Strategy 1: Modern browser with SameSite
    () => {
      const cookieString = `${name}=${encodeURIComponent(value)}; path=${path}; max-age=${maxAge}${
        secure ? '; Secure' : ''
      }; SameSite=${sameSite}`;
      document.cookie = cookieString;
      return document.cookie.includes(`${name}=`);
    },

    // Strategy 2: Fallback without SameSite for older browsers
    () => {
      const cookieString = `${name}=${encodeURIComponent(value)}; path=${path}; max-age=${maxAge}${
        secure ? '; Secure' : ''
      }`;
      document.cookie = cookieString;
      return document.cookie.includes(`${name}=`);
    },

    // Strategy 3: Basic cookie for maximum compatibility
    () => {
      const cookieString = `${name}=${encodeURIComponent(value)}; path=${path}; max-age=${maxAge}`;
      document.cookie = cookieString;
      return document.cookie.includes(`${name}=`);
    },

    // Strategy 4: Session cookie fallback (no max-age)
    () => {
      const cookieString = `${name}=${encodeURIComponent(value)}; path=${path}`;
      document.cookie = cookieString;
      return document.cookie.includes(`${name}=`);
    }
  ];

  // Try each strategy until one works
  for (let i = 0; i < cookieStrategies.length; i++) {
    try {
      const strategy = cookieStrategies[i];
      if (strategy && strategy()) {
        logger.debug(`✅ Cookie '${name}' set using strategy ${i + 1}`);
        return true;
      }
    } catch (error) {
      logger.warn(`Cookie strategy ${i + 1} failed:`, error);
    }
  }

  logger.error(`❌ Failed to set cookie '${name}' with all strategies`);
  return false;
};

/**
 * Set authentication cookies with maximum browser compatibility
 */
export const setAuthCookies = (userId: string, userRole: string): boolean => {
  const cookieOptions: CookieOptions = {
    maxAge: 86400, // 24 hours
    path: '/',
  };

  let success = true;

  // Set primary auth cookies
  success = setCrossBrowserCookie('isAuthenticated', 'true', cookieOptions) && success;
  success = setCrossBrowserCookie('userRole', userRole, cookieOptions) && success;
  success = setCrossBrowserCookie('userId', userId, cookieOptions) && success;

  // Set fallback cookies for extra compatibility
  setCrossBrowserCookie('isAuthenticated_fallback', 'true', cookieOptions);
  setCrossBrowserCookie('userRole_fallback', userRole, cookieOptions);
  setCrossBrowserCookie('userId_fallback', userId, cookieOptions);

  return success;
};

/**
 * Clear authentication cookies
 */
export const clearAuthCookies = (): void => {
  const clearCookie = (name: string) => {
    document.cookie = `${name}=; path=/; max-age=0`;
    document.cookie = `${name}=; path=/; max-age=0; Secure`;
    document.cookie = `${name}=; path=/; max-age=0; SameSite=None; Secure`;
  };

  // Clear all auth cookies
  clearCookie('isAuthenticated');
  clearCookie('userRole');
  clearCookie('userId');
  clearCookie('isAuthenticated_fallback');
  clearCookie('userRole_fallback');
  clearCookie('userId_fallback');
};

/**
 * Get cookie value with fallback support
 */
export const getCookie = (name: string): string | null => {
  if (typeof document === 'undefined') return null;
  
  const value = document.cookie
    .split('; ')
    .find(row => row.startsWith(`${name}=`))
    ?.split('=')[1];
    
  if (value) {
    return decodeURIComponent(value);
  }
  
  // Try fallback cookie
  const fallbackValue = document.cookie
    .split('; ')
    .find(row => row.startsWith(`${name}_fallback=`))
    ?.split('=')[1];
    
  return fallbackValue ? decodeURIComponent(fallbackValue) : null;
};

/**
 * Check if auth-related signal cookie exists (from backend)
 * Note: laravel_session/joblumin_session are httpOnly and invisible to JS.
 * XSRF-TOKEN is not httpOnly, is set by Laravel on every response (even for
 * anonymous visitors), and remains JS-visible — so its presence keeps the
 * API-check path alive in AuthContext instead of short-circuiting.
 */
export const hasAuthCookie = (): boolean => {
  if (typeof document === 'undefined') return false;

  // Laravel sets XSRF-TOKEN for anonymous visitors too, so this effectively
  // stays true → AuthContext falls through to the real /api/user check.
  const hasXsrfToken = document.cookie.includes('XSRF-TOKEN=');

  // Check for our client-side auth cookies
  const hasClientAuth = getCookie('isAuthenticated') === 'true';
  
  return hasXsrfToken || hasClientAuth;
};
