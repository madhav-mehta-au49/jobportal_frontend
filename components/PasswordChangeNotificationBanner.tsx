'use client';

import React, { useState, useEffect } from 'react';
import { FaLock, FaTimes, FaExclamationCircle } from 'react-icons/fa';

interface PasswordChangeNotificationBannerProps {
  onOpenModal: () => void;
}

const DISMISS_KEY = 'password_change_notification_dismissed';
const DISMISS_DURATION = 24 * 60 * 60 * 1000; // 24 hours

export default function PasswordChangeNotificationBanner({ onOpenModal }: PasswordChangeNotificationBannerProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if notification was recently dismissed
    const dismissedAt = localStorage.getItem(DISMISS_KEY);
    if (dismissedAt) {
      const dismissTime = parseInt(dismissedAt, 10);
      const now = Date.now();
      
      // Show again after DISMISS_DURATION
      if (now - dismissTime < DISMISS_DURATION) {
        setIsVisible(false);
        return;
      }
    }
    
    setIsVisible(true);
  }, []);

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, Date.now().toString());
    setIsVisible(false);
  };

  if (!isVisible) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 flex-1 min-w-0">
            <div className="flex-shrink-0">
              <FaExclamationCircle className="h-5 w-5 text-amber-600" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-amber-900">
                Security Reminder: You're using a temporary password
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                For your account security, please update your password.
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3 flex-shrink-0 ml-4">
            <button
              onClick={onOpenModal}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-amber-600 hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 transition-colors"
            >
              <FaLock className="h-4 w-4 mr-2" aria-hidden="true" />
              Change Password
            </button>
            
            <button
              onClick={handleDismiss}
              className="inline-flex items-center p-2 border border-transparent rounded-md text-amber-600 hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 transition-colors"
              aria-label="Dismiss notification"
            >
              <FaTimes className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
