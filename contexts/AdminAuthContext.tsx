'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'super_admin';
  permissions: string[];
  last_login_at?: string;
}

interface AdminAuthContextType {
  admin: AdminUser | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  refreshAdmin: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const isAuthenticated = !!admin && !!token;

  // Load admin from localStorage on mount
  useEffect(() => {
    loadAdminFromStorage();
  }, []);

  const loadAdminFromStorage = () => {
    try {
      const storedToken = localStorage.getItem('admin_token');
      const storedAdmin = {
        id: parseInt(localStorage.getItem('admin_id') || '0'),
        name: localStorage.getItem('admin_name') || '',
        email: localStorage.getItem('admin_email') || '',
        role: localStorage.getItem('admin_role') as 'admin' | 'super_admin',
        permissions: JSON.parse(localStorage.getItem('admin_permissions') || '[]'),
        last_login_at: localStorage.getItem('admin_last_login') || undefined,
      };

      if (storedToken && storedAdmin.id && storedAdmin.email) {
        setToken(storedToken);
        setAdmin(storedAdmin);
      }
    } catch (error) {
      console.error('Error loading admin from storage:', error);
      clearAuthData();
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (credentials: { email: string; password: string }) => {
    setIsLoading(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      const response = await fetch(`${API_URL}/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(credentials)
      });

      const data = await response.json();

      if (!response.ok || data.status !== 'success') {
        throw new Error(data.message || 'Login failed');
      }

      const { admin: adminData, token: authToken } = data.data;

      // Store in localStorage
      localStorage.setItem('admin_token', authToken);
      localStorage.setItem('admin_id', adminData.id.toString());
      localStorage.setItem('admin_name', adminData.name);
      localStorage.setItem('admin_email', adminData.email);
      localStorage.setItem('admin_role', adminData.role);
      localStorage.setItem('admin_permissions', JSON.stringify(adminData.permissions));
      if (adminData.last_login_at) {
        localStorage.setItem('admin_last_login', adminData.last_login_at);
      }

      // Update state
      setToken(authToken);
      setAdmin(adminData);

    } catch (error) {
      clearAuthData();
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      if (token) {
        // Call logout endpoint
        await fetch(`${API_URL}/admin/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      clearAuthData();
      router.push('/admin-auth/login');
    }
  };

  const clearAuthData = () => {
    // Clear localStorage
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_id');
    localStorage.removeItem('admin_name');
    localStorage.removeItem('admin_email');
    localStorage.removeItem('admin_role');
    localStorage.removeItem('admin_permissions');
    localStorage.removeItem('admin_last_login');

    // Clear state
    setToken(null);
    setAdmin(null);
  };

  const hasPermission = (permission: string): boolean => {
    if (!admin) return false;
    if (admin.role === 'super_admin') return true;
    return admin.permissions.includes(permission);
  };

  const refreshAdmin = async () => {
    if (!token) return;

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      const response = await fetch(`${API_URL}/admin/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.status === 'success') {
          setAdmin(data.data.admin);
          // Update localStorage
          localStorage.setItem('admin_name', data.data.admin.name);
          localStorage.setItem('admin_email', data.data.admin.email);
          localStorage.setItem('admin_role', data.data.admin.role);
          localStorage.setItem('admin_permissions', JSON.stringify(data.data.admin.permissions));
        }
      } else {
        // Token might be invalid
        await logout();
      }
    } catch (error) {
      console.error('Error refreshing admin:', error);
    }
  };

  const value: AdminAuthContextType = {
    admin,
    token,
    isLoading,
    isAuthenticated,
    login,
    logout,
    hasPermission,
    refreshAdmin,
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (context === undefined) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}
