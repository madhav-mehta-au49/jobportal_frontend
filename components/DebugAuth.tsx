"use client"

import React, { useState, useEffect } from 'react';

export const DebugAuth: React.FC = () => {
  const [authState, setAuthState] = useState<{
    isAuthenticated: boolean;
    userRole: string | null;
    token: string | null;
  }>({
    isAuthenticated: false,
    userRole: null,
    token: null
  });

  useEffect(() => {
    const isAuth = localStorage.getItem('isAuthenticated') === 'true';
    const userRole = localStorage.getItem('userRole');
    
    setAuthState({
      isAuthenticated: isAuth,
      userRole,
      token: null // Token no longer stored in localStorage
    });
  }, []);

  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
      <h3 className="font-semibold text-yellow-800 mb-2">🔍 Authentication Debug</h3>
      <div className="text-sm space-y-1">
        <p><strong>Is Authenticated:</strong> <span className={authState.isAuthenticated ? 'text-green-600' : 'text-red-600'}>{authState.isAuthenticated ? 'YES' : 'NO'}</span></p>
        <p><strong>User Role:</strong> <span className="font-mono">{authState.userRole || 'null'}</span></p>
        <p><strong>Token Present:</strong> {authState.token || 'No token'}</p>
        <p><strong>Connect Button Condition:</strong> 
          <span className={authState.isAuthenticated && authState.userRole === 'employer' ? 'text-green-600' : 'text-red-600'}>
            {authState.isAuthenticated && authState.userRole === 'employer' ? ' ✅ WILL SHOW' : ' ❌ WILL NOT SHOW'}
          </span>
        </p>
      </div>
    </div>
  );
};
