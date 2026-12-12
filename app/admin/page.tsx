'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';

export default function AdminIndexPage() {
  const router = useRouter();
  usePageTracking();

  useEffect(() => {
    const userRole = localStorage.getItem('user_role');
    const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
    
    if (isAuthenticated && userRole === 'admin') {
      // User is authenticated as admin, redirect to dashboard
      router.push('/admin/dashboard');
    } else {
      // User is not authenticated or not admin, redirect to login
      router.push('/admin-auth/login');
    }
  }, [router]);

  // Show loading state while checking authentication
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Checking authentication...</p>
      </div>
    </div>
  );
}
