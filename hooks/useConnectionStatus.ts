import { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { connectionService } from '@/app/services/connectionService';
import { centralizedPollingService } from '@/app/services/centralizedPollingService';

export interface ConnectionStatusHook {
  connectionStatus: {
    status: 'not_connected' | 'pending_sent' | 'pending_received' | 'connected';
    connection?: any;
  } | null;
  refreshStatus: () => Promise<void>;
}

export const useConnectionStatus = (targetUserId: number, targetUserRole?: 'candidate' | 'employer'): ConnectionStatusHook => {
  const [connectionStatus, setConnectionStatus] = useState<{
    status: 'not_connected' | 'pending_sent' | 'pending_received' | 'connected';
    connection?: any;
  } | null>(null);

  // Function to refresh connection status
  const refreshStatus = async () => {
    try {
      if (!targetUserRole) {
        logger.warn('useConnectionStatus: targetUserRole is required');
        return;
      }

      // OPTIMIZED: Use cached data from centralized service instead of API call
      const cachedStatus = centralizedPollingService.getConnectionStatusForUser(targetUserId);
      
      if (cachedStatus.status !== 'not_connected') {
        // Found in cache - no API call needed!
        setConnectionStatus(cachedStatus);
        logger.debug('✅ useConnectionStatus: Status from cache for user', targetUserId, ':', cachedStatus.status);
        return;
      }
      
      // Fallback: Only call API if not in cache (new connection or cache miss)
      const status = await connectionService.getConnectionStatus(targetUserId, targetUserRole);
      setConnectionStatus(status);
      logger.debug('🔄 useConnectionStatus: Status from API for user', targetUserId, ':', status);
    } catch (error) {
      logger.error('useConnectionStatus: Error refreshing status:', error);
      setConnectionStatus({ status: 'not_connected' });
    }
  };

  // Initial status load
  useEffect(() => {
    if (targetUserId && targetUserRole) {
      refreshStatus();
    }
  }, [targetUserId, targetUserRole]);

  // Subscribe to centralized polling service (REPLACES all manual polling)
  useEffect(() => {
    if (!targetUserId || !targetUserRole) return;

    logger.debug('📡 useConnectionStatus: Subscribing to centralized polling for user', targetUserId);

    const unsubscribe = centralizedPollingService.subscribe('connections', (data) => {
      logger.debug('🔄 useConnectionStatus: Received connection update from centralized service');
      // Use cached data directly - no API call needed
      const cachedStatus = centralizedPollingService.getConnectionStatusForUser(targetUserId);
      setConnectionStatus(cachedStatus);
      logger.debug('✅ useConnectionStatus: Updated from cache for user', targetUserId, ':', cachedStatus.status);
    });

    return unsubscribe;
  }, [targetUserId, targetUserRole]);

  // Real-time event listeners for immediate updates
  useEffect(() => {
    const handleConnectionStatusChange = (event: CustomEvent) => {
      logger.debug('🔄 useConnectionStatus: Connection status change detected:', event.detail);
      
      const { targetUserId: eventTargetId, senderId } = event.detail;
      
      if (eventTargetId === targetUserId || senderId === targetUserId) {
        logger.debug('🎯 useConnectionStatus: Status change is relevant, refreshing...');
        refreshStatus();
        
        // Trigger burst mode for faster updates during pending state
        if (event.detail.type === 'connection_sent' || event.detail.type === 'connection_received') {
          centralizedPollingService.startBurstMode('connections', 'connection status changed');
        }
      }
    };

    const handleConnectionAccepted = (event: CustomEvent) => {
      logger.debug('✅ useConnectionStatus: Connection accepted event:', event.detail);
      
      const { senderId } = event.detail;
      const currentUserId = parseInt(localStorage.getItem('userId') || '0');
      
      if (senderId === currentUserId || senderId === targetUserId) {
        logger.debug('✅ useConnectionStatus: Connection acceptance is relevant, updating to Connected...');
        setConnectionStatus(prev => prev ? { ...prev, status: 'connected' } : { status: 'connected' });
        
        // Trigger burst mode for confirmation
        centralizedPollingService.startBurstMode('connections', 'connection accepted');
      }
    };

    const handleRefreshNotifications = (event: CustomEvent) => {
      logger.debug('🔔 useConnectionStatus: Notification refresh triggered:', event.detail);
      
      if (event.detail?.type === 'connection_accepted' || 
          event.detail?.triggeredBy === 'connection_accept') {
        logger.debug('🔄 useConnectionStatus: Connection-related notification, refreshing status...');
        refreshStatus();
      }
    };

    // Add event listeners
    window.addEventListener('connectionStatusChanged', handleConnectionStatusChange as EventListener);
    window.addEventListener('connectionRequestAccepted', handleConnectionAccepted as EventListener);
    window.addEventListener('refresh-notifications', handleRefreshNotifications as EventListener);

    return () => {
      window.removeEventListener('connectionStatusChanged', handleConnectionStatusChange as EventListener);
      window.removeEventListener('connectionRequestAccepted', handleConnectionAccepted as EventListener);
      window.removeEventListener('refresh-notifications', handleRefreshNotifications as EventListener);
    };
  }, [targetUserId]);

  return {
    connectionStatus,
    refreshStatus
  };
};