'use client';

import { useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useAuth } from '@/app/contexts/AuthContext';

/**
 * UPDATED: Now uses cookie-based authentication via AuthContext
 * This component logs auth state for debugging purposes only
 * All auth validation is handled by AuthContext automatically via httpOnly cookies
 */
export const AuthStateValidator: React.FC = () => {
  const { isAuthenticated, user, isLoading } = useAuth();

  useEffect(() => {
    // Simple logging for debugging - no localStorage manipulation
    if (!isLoading) {
      logger.debug('🔍 Auth State (Cookie-Based):', {
        isAuthenticated,
        userRole: user?.role,
        userId: user?.id,
        userName: user?.name,
        protocol: window.location.protocol
      });
    }
  }, [isAuthenticated, user, isLoading]);

  // This component doesn't render anything
  return null;
};

export default AuthStateValidator;
