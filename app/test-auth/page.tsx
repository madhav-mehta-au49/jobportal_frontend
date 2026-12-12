"use client";

import { useEffect, useState } from 'react';
import { logger } from '@/app/lib/logger';
import { getUserAuth } from '@/app/utils/auth';

export default function TestAuthPage() {
  const [authState, setAuthState] = useState<any>(null);
  const [lastUpdate, setLastUpdate] = useState<string>('');

  const checkAuthState = () => {
    const auth = getUserAuth();
    const storageData = {
      localStorage_isAuthenticated: localStorage.getItem('isAuthenticated'),
      localStorage_userRole: localStorage.getItem('userRole'),
      localStorage_userName: localStorage.getItem('userName'),
      localStorage_userId: localStorage.getItem('userId'),
      localStorage_authToken: !!localStorage.getItem('auth_token'),
    };
    
    setAuthState({ ...auth, storage: storageData });
    setLastUpdate(new Date().toLocaleTimeString());
  };

  useEffect(() => {
    // Initial check
    checkAuthState();
    
    // Listen for auth updates
    const handleAuthUpdate = (e: any) => {
      logger.debug('Auth update event received:', e.detail);
      checkAuthState();
    };
    
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key && ['isAuthenticated', 'userRole', 'userName', 'userId'].includes(e.key)) {
        logger.debug('Storage change detected:', e.key, e.newValue);
        checkAuthState();
      }
    };
    
    window.addEventListener('auth-updated', handleAuthUpdate);
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('auth-updated', handleAuthUpdate);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Authentication State Test</h1>
        <p className="text-sm text-gray-600 mb-4">Last updated: {lastUpdate}</p>
        
        <button 
          onClick={checkAuthState}
          className="bg-blue-500 text-white px-4 py-2 rounded mb-6"
        >
          Refresh Auth State
        </button>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Current Authentication State</h2>
          <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
            {JSON.stringify(authState, null, 2)}
          </pre>
        </div>

        <div className="mt-6 bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Test OAuth Signup</h2>
          <div className="space-y-4">
            <a 
              href="http://localhost:8000/auth/google?state=eyJyZWRpcmVjdCI6Ii90ZXN0LWF1dGgiLCJyb2xlIjoiZW1wbG95ZXIifQ=="
              className="bg-red-500 text-white px-4 py-2 rounded inline-block"
            >
              Test Google OAuth as Employer
            </a>
            <a 
              href="http://localhost:8000/auth/google?state=eyJyZWRpcmVjdCI6Ii90ZXN0LWF1dGgiLCJyb2xlIjoiY2FuZGlkYXRlIn0="
              className="bg-blue-500 text-white px-4 py-2 rounded inline-block ml-4"
            >
              Test Google OAuth as Candidate
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}