'use client';

import React from 'react';
import { logger } from '@/app/lib/logger';
import { notificationTriggers } from '../hooks/useNotificationIntegration';

// This component is for testing notifications in development
const NotificationDebugTriggers: React.FC = () => {
  // Only show in development
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  const testConnectionAccepted = () => {
    const currentUserId = parseInt(localStorage.getItem('userId') || '0');
    const currentUserName = localStorage.getItem('userName') || 'Test User';
    
    logger.debug('🧪 Testing connection accepted notification');
    notificationTriggers.connectionAccepted(
      currentUserId, // Notify current user (for testing)
      'Employer Test',
      12345
    );
  };

  const testConnectionRequest = () => {
    const currentUserId = parseInt(localStorage.getItem('userId') || '0');
    
    logger.debug('🧪 Testing connection request notification');
    notificationTriggers.connectionRequested(
      currentUserId, // Notify current user (for testing)
      'Test Candidate',
      12346
    );
  };

  const testJobApplicationStatus = () => {
    const currentUserId = parseInt(localStorage.getItem('userId') || '0');
    
    logger.debug('🧪 Testing job application status notification');
    notificationTriggers.applicationStatusChanged(
      currentUserId,
      'Software Engineer',
      'Test Company',
      'under_review',
      123,
      456
    );
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 bg-yellow-100 border border-yellow-400 rounded-lg p-4 space-y-2">
      <div className="text-xs font-semibold text-yellow-800">Notification Debug (Dev Only)</div>
      <div className="space-y-1">
        <button
          onClick={testConnectionAccepted}
          className="block w-full text-xs bg-green-500 text-white px-2 py-1 rounded hover:bg-green-600"
        >
          Test Connection Accepted
        </button>
        <button
          onClick={testConnectionRequest}
          className="block w-full text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
        >
          Test Connection Request
        </button>
        <button
          onClick={testJobApplicationStatus}
          className="block w-full text-xs bg-purple-500 text-white px-2 py-1 rounded hover:bg-purple-600"
        >
          Test Job Status
        </button>
      </div>
    </div>
  );
};

export default NotificationDebugTriggers;
