// useJWTExpiry Hook - Manages token expiry and automatic logout
import { useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { isTokenExpired, isJWTToken, isSanctumToken } from '../services/auth/jwt';
import { removeAuthToken } from '../app/lib/api';
import { clearUserAuth } from '../app/utils/auth';
import toast from 'react-hot-toast';

interface UseJWTExpiryOptions {
  warningTimeMs?: number; // When to show expiry warning (default: 5 minutes)
  checkIntervalMs?: number; // How often to check (default: 30 seconds)
  onExpiry?: () => void; // Custom callback on expiry
  onWarning?: (timeRemaining: string) => void; // Custom callback on warning
}

export const useJWTExpiry = (options: UseJWTExpiryOptions = {}) => {
  const {
    warningTimeMs = 5 * 60 * 1000, // 5 minutes
    checkIntervalMs = 30 * 1000, // 30 seconds
    onExpiry,
    onWarning
  } = options;

  const router = useRouter();
  const warningShownRef = useRef(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastTokenRef = useRef<string | null>(null);

  const handleLogout = () => {
    // Clear all auth data
    removeAuthToken();
    clearUserAuth();
    
    // Show logout message
    toast.error('Your session has expired. Please log in again.', {
      duration: 5000,
    });
    
    // Check if user is on a protected page before redirecting
    const currentPath = window.location.pathname;
    const protectedPaths = [
      '/user/candidate',
      '/user/employer', 
      '/companies/dashboard',
      '/wallet',
      '/admin'
    ];
    
    const isOnProtectedPage = protectedPaths.some(path => currentPath.startsWith(path));
    
    if (isOnProtectedPage) {
      // Redirect to login only if on protected page
      router.push('/login');
    } else {
      // Stay on public page, just refresh to clear auth UI state
      window.location.reload();
    }
    
    // Call custom callback if provided
    if (onExpiry) {
      onExpiry();
    }
  };

  const checkTokenExpiry = async () => {
    if (typeof window === 'undefined') {
      return;
    }

    const isAuth = localStorage.getItem('isAuthenticated') === 'true';
    if (!isAuth) {
      return; // Not authenticated
    }

    // Note: With httpOnly cookies, we can't check token expiry client-side
    // The server will handle token validation and expiry

    try {
      // For Sanctum tokens, we'll use a simplified approach
      // Since Sanctum expiry is handled server-side, we'll only check on API errors
      if (isSanctumToken(token)) {
        // For Sanctum tokens, we rely on API 401 responses to detect expiry
        // The token expiry is managed server-side by Laravel
        logger.debug('Sanctum token detected - expiry managed server-side');
        return;
      }

      // For JWT tokens, check client-side expiry
      if (isJWTToken(token)) {
        const expired = await isTokenExpired(token);
        if (expired) {
          logger.debug('JWT token has expired, logging out...');
          handleLogout();
          return;
        }
      }
    } catch (error) {
      logger.error('Error checking token expiry:', error);
      // On error, don't automatically logout - let API calls handle it
    }
  };

  useEffect(() => {
    // With httpOnly cookies, token type checking is done server-side
    // Client-side expiry checking is no longer needed
    const isAuth = localStorage.getItem('isAuthenticated') === 'true';
    if (isAuth) {
      logger.debug('Using httpOnly cookie authentication - server handles expiry');
      return;
    }

    // No periodic checking needed with httpOnly cookies

    // Cleanup on unmount
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [checkIntervalMs, warningTimeMs]);

  // Reset warning shown flag on mount
  useEffect(() => {
    const isAuth = localStorage.getItem('isAuthenticated') === 'true';
    if (isAuth) {
      warningShownRef.current = false;
    }
  }, []);

  return {
    checkTokenExpiry,
    handleLogout,
  };
};
