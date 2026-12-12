'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/app/contexts/AuthContext';
import ChangePasswordModal from '@/app/components/ChangePasswordModal';

/**
 * PasswordChangeRequired Component
 * 
 * This component checks if the authenticated user has the must_change_password flag set to true.
 * If true, it automatically displays the ChangePasswordModal in mandatory mode (cannot be closed).
 * 
 * Usage:
 * Wrap your authenticated page content with this component:
 * 
 * <PasswordChangeRequired>
 *   <YourDashboardContent />
 * </PasswordChangeRequired>
 */
export default function PasswordChangeRequired({ children }: { children: React.ReactNode }) {
  const { user, updateUser } = useAuth();
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  useEffect(() => {
    // Check if user must change password
    if (user?.must_change_password === true) {
      setShowPasswordModal(true);
    }
  }, [user?.must_change_password]);

  const handlePasswordChangeSuccess = () => {
    // Update user state to clear the must_change_password flag
    updateUser({ must_change_password: false });
    setShowPasswordModal(false);
  };

  return (
    <>
      {children}
      
      {/* Password Change Modal - Mandatory */}
      <ChangePasswordModal
        isOpen={showPasswordModal && user?.must_change_password === true}
        mustChange={true}
        onClose={() => {
          // This won't actually close the modal since mustChange=true
          // But we keep it for type consistency
        }}
        onSuccess={handlePasswordChangeSuccess}
      />
    </>
  );
}
