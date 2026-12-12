"use client";

import { useJWTExpiry } from '../../hooks/useJWTExpiry';
import { logger } from '@/app/lib/logger';
import { useEffect } from 'react';

interface JWTAuthProviderProps {
  children: React.ReactNode;
}

export const JWTAuthProvider = ({ children }: JWTAuthProviderProps) => {
  // Initialize JWT expiry monitoring
  useJWTExpiry({
    warningTimeMs: 5 * 60 * 1000, // Show warning 5 minutes before expiry
    checkIntervalMs: 30 * 1000,   // Check every 30 seconds
    onExpiry: () => {
      logger.debug('JWT token expired - user logged out automatically');
    },
    onWarning: (timeRemaining) => {
      logger.debug(`JWT token expires in ${timeRemaining}`);
    }
  });

  // Listen for storage events to handle logout in other tabs
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      // If auth_token is removed in another tab, refresh this tab to log out
      if (e.key === 'auth_token' && e.newValue === null) {
        logger.debug('Auth token removed in another tab, refreshing to log out');
        window.location.reload();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return <>{children}</>;
};
