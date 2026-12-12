'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { UserRole } from '../types/points';
import { useAuth } from '@/app/contexts/AuthContext';
// REMOVED: clearInvalidAuthState - auth validation now handled by AuthContext

interface UserContextType {
  userRole: UserRole | null;
  setUserRole: (role: UserRole | null) => void;
  isAuthenticated: boolean;
  userPoints: number;
  setUserPoints: (points: number) => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};

interface UserProviderProps {
  children: React.ReactNode;
}

export const UserProvider: React.FC<UserProviderProps> = ({ children }) => {
  // Use AuthContext as the single source of truth for authentication
  const { user, isAuthenticated: authContextAuthenticated } = useAuth();
  const [userPoints, setUserPoints] = useState(0);
  
  // Derive role from AuthContext user
  const userRole = (user?.role as UserRole) || null;
  const isAuthenticated = authContextAuthenticated;
  
  // Function to sync points from localStorage
  const syncUserPoints = () => {
    if (isAuthenticated && userRole) {
      const savedPoints = localStorage.getItem('userPoints');
      
      if (savedPoints) {
        setUserPoints(parseInt(savedPoints, 10));
      } else {
        // Set default points based on role
        const defaultPoints = {
          candidate: 42,
          hr: 85,
          company: 120,
          employer: 120
        };
        const points = defaultPoints[userRole as keyof typeof defaultPoints] || 0;
        setUserPoints(points);
        localStorage.setItem('userPoints', points.toString());
      }
    } else {
      setUserPoints(0);
    }
  };
  
  // Sync points when authentication state changes
  useEffect(() => {
    syncUserPoints();
  }, [isAuthenticated, userRole]);

  const setUserRole = (role: UserRole | null) => {
    // This function is now deprecated - role is managed by AuthContext
    logger.warn('setUserRole is deprecated - role is managed by AuthContext');
    // For backward compatibility, we can still update points
    if (role && ['candidate', 'hr', 'company', 'employer'].includes(role)) {
      const defaultPoints = {
        candidate: 42,
        hr: 85,
        company: 120,
        employer: 120
      };
      const points = defaultPoints[role as keyof typeof defaultPoints];
      setUserPoints(points);
      localStorage.setItem('userPoints', points.toString());
    } else {
      setUserPoints(0);
      localStorage.removeItem('userPoints');
    }
  };

  const contextValue: UserContextType = {
    userRole,
    setUserRole,
    isAuthenticated,
    userPoints,
    setUserPoints: (points: number) => {
      setUserPoints(points);
      localStorage.setItem('userPoints', points.toString());
    }
  };

  return (
    <UserContext.Provider value={contextValue}>
      {children}
    </UserContext.Provider>
  );
};
