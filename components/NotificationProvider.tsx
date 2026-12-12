'use client';

import React from 'react';
import { useNotificationIntegration } from '../hooks/useNotificationIntegration';

interface NotificationProviderProps {
  children: React.ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  // Initialize the notification integration hook
  useNotificationIntegration();
  
  return <>{children}</>;
};
