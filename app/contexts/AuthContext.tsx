'use client'

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { saveEncryptedAuthState, loadEncryptedAuthState, clearEncryptedAuthState, AuthState } from '@/app/lib/crypto';
import { storeUserAuth, clearUserAuth } from '@/app/utils/auth';
import { hasAuthCookie } from '@/app/utils/cookies';
import { getCurrentUser, logoutUser } from '@/app/services/auth/authService';
import { centralizedPollingService } from '@/app/services/centralizedPollingService';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  phone?: string | null;
  must_change_password?: boolean;
  email_verified_at?: string | null;
  phone_verified_at?: string | null;
  is_teacher?: boolean;
  is_employer?: boolean;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (userData: User, remember?: boolean) => void;
  logout: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load auth state on mount
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = useCallback(async () => {
    setIsLoading(true);
    try {
      // First check if auth cookie exists - don't call API if user is not logged in
      const hasCookie = hasAuthCookie();
      
      if (!hasCookie) {
        // No auth cookie - user is not logged in, no need to call API
        logger.debug('🍪 No auth cookie found - skipping API call');
        setUser(null);
        clearEncryptedAuthState();
        
        // Notify polling service that user is not authenticated
        centralizedPollingService.setAuthStatus(false);
        
        setIsLoading(false);
        return;
      }

      // Try to load from encrypted localStorage (remember me) for immediate UI update
      const savedState = loadEncryptedAuthState();

      if (savedState) {
        // Set user immediately from cache for better UX (no flash)
        setUser({
          id: savedState.userId,
          name: savedState.userName,
          email: savedState.userEmail,
          role: savedState.userRole,
          phone: null,
          must_change_password: false, // Will be updated from backend
          email_verified_at: null,
          phone_verified_at: null,
        });
      }

      // Validate with backend using auth service (only called if cookie exists)
      const data = await getCurrentUser();
      
      if (data.status === 'success' && (data.user || data.data)) {
        const userData = data.user || data.data;
        if (userData) {
          setUser({
            id: userData.id,
            name: userData.name,
            email: userData.email,
            role: userData.role,
            phone: userData.phone ?? null,
            must_change_password: userData.must_change_password ?? false,
            email_verified_at: userData.email_verified_at ?? null,
            phone_verified_at: userData.phone_verified_at ?? null,
            is_teacher: userData.is_teacher ?? false,
            is_employer: userData.is_employer ?? false,
          });
          
          // Notify polling service that user is authenticated
          centralizedPollingService.setAuthStatus(true);
        } else {
          setUser(null);
          
          // Notify polling service that authentication failed
          centralizedPollingService.setAuthStatus(false);
        }
      } else {
        logger.debug('🔒 Session invalid (401), clearing auth state');
        setUser(null);
        clearEncryptedAuthState();
        
        // Notify polling service that authentication failed
        centralizedPollingService.setAuthStatus(false);
      }
    } catch (error) {
      logger.error('Auth check failed:', error);
      setUser(null);
      clearEncryptedAuthState();
      
      // Notify polling service that authentication failed
      centralizedPollingService.setAuthStatus(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback((userData: User, remember: boolean = false) => {
    setUser(userData);
    
    // Always store auth state in cookies and localStorage for session persistence
    storeUserAuth({
      id: userData.id,
      name: userData.name,
      role: userData.role,
    });
    
    // Notify polling service that user is authenticated
    centralizedPollingService.setAuthStatus(true);
    
    // If remember me is enabled, save encrypted state to localStorage
    if (remember) {
      const expiresAt = Date.now() + (30 * 24 * 60 * 60 * 1000); // 30 days
      saveEncryptedAuthState({
        userId: userData.id,
        userName: userData.name,
        userEmail: userData.email,
        userRole: userData.role,
        expiresAt,
      });
    }
  }, []);

  const logout = useCallback(async () => {
    // Import setLogoutInProgress dynamically to avoid circular dependency
    const { setLogoutInProgress } = await import('@/app/lib/authErrorHandler');
    
    try {
      // Set flag to prevent 401 handler during intentional logout
      setLogoutInProgress(true);
      
      // Use auth service instead of raw fetch (handles errors automatically)
      await logoutUser();
    } catch (error) {
      logger.error('Logout request failed:', error);
    } finally {
      setUser(null);
      clearEncryptedAuthState();
      clearUserAuth(); // Clear cookies and localStorage
      
      // Notify polling service that user logged out
      centralizedPollingService.setAuthStatus(false);
      
      // Reset flag and redirect to home
      setLogoutInProgress(false);
      
      // Redirect to home page (not login) to allow public access
      if (typeof window !== 'undefined') {
        window.location.href = '/';
      }
    }
  }, []);

  const updateUser = useCallback((userData: Partial<User>) => {
    setUser(prev => {
      if (!prev) return null;
      const updated = { ...prev, ...userData };
      
      // Update encrypted state if it exists
      const savedState = loadEncryptedAuthState();
      if (savedState) {
        saveEncryptedAuthState({
          ...savedState,
          userId: updated.id,
          userName: updated.name,
          userEmail: updated.email,
          userRole: updated.role,
        });
      }
      
      return updated;
    });
  }, []);

  const value = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
    updateUser,
    checkAuth,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
