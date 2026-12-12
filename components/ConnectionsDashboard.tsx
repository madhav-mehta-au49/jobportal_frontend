'use client';

import React from 'react';
import { logger } from '@/app/lib/logger';
import LinkedInMessagingWorking from './LinkedInMessagingWorking';

interface ConnectionsDashboardProps {
  hideChat?: boolean;
  connectionsOnly?: boolean;
  onConnectionClick?: (connection: any) => void;
}

export const ConnectionsDashboard: React.FC<ConnectionsDashboardProps> = ({ 
  hideChat = false, 
  connectionsOnly = false, 
  onConnectionClick 
}) => {
  logger.debug('🎯 ConnectionsDashboard: Rendering LinkedIn-style messaging interface', {
    hideChat,
    connectionsOnly
  });
  
  return (
    <div className="w-full">
      {/* LinkedIn-style messaging interface for candidate profile connections tab */}
      <LinkedInMessagingWorking 
        hideChat={hideChat}
        connectionsOnly={connectionsOnly}
        onConnectionClick={onConnectionClick}
      />
    </div>
  );
};
