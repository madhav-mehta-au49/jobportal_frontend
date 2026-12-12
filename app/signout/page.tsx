'use client';

import { useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { clearUserAuth } from '@/app/utils/auth';
import { authenticatedFetch, removeAuthToken } from '@/app/lib/api';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';
import { setLogoutInProgress } from '@/app/lib/authErrorHandler';

export default function SignOutPage() {
  const router = useRouter();
  const { trackEvent } = useAnalytics();
  usePageTracking();

  useEffect(() => {
    const performLogout = async () => {
      try {
        // Set flag to prevent 401 handler during intentional logout
        setLogoutInProgress(true);
        
        // Track logout initiated
        trackEvent('logout_initiated', {
          category: 'user_lifecycle'
        });
        
        // Call backend logout endpoint to revoke token
        await authenticatedFetch('/logout', { method: 'POST' });
      } catch (error) {
        logger.error('Logout request failed:', error);
        // Continue with local cleanup even if backend call fails
      }

      // Clear all authentication data locally
      clearUserAuth();
      removeAuthToken();
      
      // Nuclear cookie clearing - clear JS-deletable cookies. HttpOnly session
      // cookies (laravel_session/joblumin_session) are invisible to JS and
      // cannot be deleted here; the /logout call above already invalidates them.
      const allPossibleCookies = [
        'isAuthenticated', 'userRole', 'userName', 'userId',
        'isAuthenticated_fallback', 'userRole_fallback', 'userName_fallback', 'userId_fallback',
        'XSRF-TOKEN',
        'auth_status', 'auth_user_role', 'auth_user_name', 'auth_user_email', 'auth_user_id'
      ];
      
      // Clear cookies with multiple strategies
      allPossibleCookies.forEach(cookieName => {
        document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
        document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname};`;
        document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.${window.location.hostname};`;
      });
      
      // Also clear any existing cookies generically
      document.cookie.split(";").forEach(function(c) { 
        const name = c.trim().split('=')[0];
        if (name) {
          document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
          document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname};`;
        }
      });
      
      // Clear session storage as well
      sessionStorage.clear();
      
      // Track logout completed
      trackEvent('logout_completed', {
        category: 'user_lifecycle'
      });
      
      // Show a message (optional)
      logger.debug('Successfully signed out');
      
      // Reset flag before redirect
      setLogoutInProgress(false);
      
      // Force immediate page redirect to home page instead of login
      window.location.href = '/';
    };

    performLogout();
  }, [router, trackEvent]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-md text-center max-w-md w-full">
        <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" className="w-10 h-10 text-teal-600">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Signing Out</h1>
        <p className="text-gray-600 mb-8">Please wait while we sign you out...</p>
        <div className="flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-500"></div>
        </div>
      </div>
    </div>
  );
}