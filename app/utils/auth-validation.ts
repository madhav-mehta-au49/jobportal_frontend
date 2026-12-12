import { logger } from '@/app/lib/logger';
// Auth token validation utilities
/**
 * @deprecated Use useAuth() hook from AuthContext instead
 * This function reads from localStorage which is not the source of truth
 */
export const isAuthStateValid = (): boolean => {
  logger.warn('⚠️ isAuthStateValid() is deprecated. Use useAuth() hook from AuthContext instead.');
  if (typeof window === 'undefined') return false;
  
  const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
  const userRole = localStorage.getItem('userRole');
  
  // Must have both pieces of auth data (token now in httpOnly cookie)
  return !!(isAuthenticated && userRole);
};

/**
 * @deprecated Authentication now uses httpOnly cookies automatically
 */
export const shouldSendAuthToken = (): boolean => {
  logger.warn('⚠️ shouldSendAuthToken() is deprecated. httpOnly cookies are sent automatically.');
  // Only send token if we have a complete, valid auth state
  return isAuthStateValid();
};

/**
 * @deprecated Tokens are in httpOnly cookies, not accessible from JavaScript
 */
export const getValidAuthToken = (): string | null => {
  logger.warn('⚠️ getValidAuthToken() is deprecated. Tokens are in httpOnly cookies (not accessible from JS).');
  // Token is now in httpOnly cookie, not accessible from JavaScript
  // Return null to indicate token should come from cookies
  return null;
};

/**
 * @deprecated This function should not be called. AuthContext manages auth state.
 */
export const clearInvalidAuthState = (): void => {
  logger.warn('⚠️ clearInvalidAuthState() is deprecated and should not be called. AuthContext manages auth state.');
  // Skip clearing if localStorage is not accessible (some browsers/modes)
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    
    const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
    const userRole = localStorage.getItem('userRole');
    
    // Only clear if we have obvious inconsistency AND we're certain the state is invalid
    // Be very conservative here to avoid clearing valid auth states
    const hasInconsistentState = (isAuthenticated && !userRole) || (!isAuthenticated && userRole);
    
    // Also check if the user is trying to access the homepage after logout
    // If all auth fields are null/false, don't clear anything (normal logged out state)
    const isCompletelyLoggedOut = !isAuthenticated && !userRole;
    
    if (hasInconsistentState && !isCompletelyLoggedOut) {
      logger.debug('🧹 Clearing inconsistent auth state:', { isAuthenticated, userRole });
      localStorage.removeItem('isAuthenticated');
      localStorage.removeItem('userRole');
      localStorage.removeItem('userName');
      localStorage.removeItem('userId');
      localStorage.removeItem('userPoints');
    } else {
      // Validation passed or user is properly logged out
      logger.debug('✅ Auth state validation passed or user is logged out');
      return;
    }
  } catch (error) {
    logger.warn('Cannot access localStorage for auth validation:', error);
    // Don't clear anything if we can't access storage properly
  }
};
