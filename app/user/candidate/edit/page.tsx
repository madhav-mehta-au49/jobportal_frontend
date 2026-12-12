'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/contexts/AuthContext';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';

export default function EditCandidatePage() {
  const router = useRouter();
  const { user: authUser, isAuthenticated, isLoading } = useAuth();
  const { trackEvent } = useAnalytics();
  
  // Use page tracking hook
  usePageTracking();

  useEffect(() => {
    // Wait for auth to load
    if (isLoading) return;

    // Check authentication using AuthContext
    if (!isAuthenticated || !authUser) {
      // Centralized error handler will redirect automatically
      return;
    }
    
    // Verify user is a candidate
    if (authUser.role !== 'candidate') {
      router.push('/');
      return;
    }
  }, [isAuthenticated, isLoading, authUser, router]);

  // Show loading while auth is being checked
  if (isLoading) {
    return (
      <div className="container mx-auto p-8">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  // Don't render if not authenticated or not a candidate
  if (!isAuthenticated || !authUser || authUser.role !== 'candidate') {
    return null; // Will redirect via useEffect
  }

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      
      <div className="container mx-auto p-8">
      <h1 className="text-2xl font-bold mb-6">Edit Candidate Profile</h1>
      
      <div className="max-w-2xl">
        <div className="bg-white rounded-lg border p-6">
          <h2 className="text-xl font-semibold mb-4">Profile Information</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Name</label>
              <input 
                type="text" 
                defaultValue={authUser.name || ''} 
                className="w-full border rounded-lg px-3 py-2"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input 
                type="email" 
                defaultValue={authUser.email || ''} 
                className="w-full border rounded-lg px-3 py-2"
                disabled
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">Bio</label>
              <textarea 
                rows={4}
                className="w-full border rounded-lg px-3 py-2"
                placeholder="Tell us about yourself..."
              />
            </div>
            
            <div className="flex gap-3 pt-4">
              <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
                Save Changes
              </button>
              <button 
                onClick={() => router.back()}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
      </div>
      
      <Footer />
    </>
  );
}