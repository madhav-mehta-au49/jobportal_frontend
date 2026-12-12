'use client';

import { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import userStatusService, { UserStatus, userStatusManager } from '@/app/services/userStatusService';
import { webSocketService } from '@/app/services/webSocketService';

export const useUserStatus = (userIds: number[] = []) => {
  const [userStatuses, setUserStatuses] = useState<Map<number, UserStatus>>(new Map());
  const [loading, setLoading] = useState(true);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const currentUserId = useRef<number | null>(null);

  // Initialize current user's status tracking
  useEffect(() => {
    const initializeCurrentUser = async () => {
      try {
        const savedUserId = localStorage.getItem('userId');
        if (savedUserId) {
          const userId = parseInt(savedUserId);
          currentUserId.current = userId;
          
          // Initialize status manager for current user
          userStatusManager.initialize(userId);
        }
      } catch (error) {
        logger.error('Failed to initialize current user status:', error);
      }
    };

    initializeCurrentUser();

    // WebSocket event listeners for real-time updates
    const handleUserStatusUpdate = (payload: any) => {
      const { user_id, is_online, last_seen } = payload;
      setUserStatuses(prev => {
        const newMap = new Map(prev);
        const existingStatus = newMap.get(user_id);
        newMap.set(user_id, {
          user_id,
          is_online,
          last_seen,
          is_typing: existingStatus?.is_typing || false,
          typing_in_connection: existingStatus?.typing_in_connection
        });
        return newMap;
      });
    };

    const handleUserOnline = (payload: any) => {
      const { user_id } = payload;
      setUserStatuses(prev => {
        const newMap = new Map(prev);
        const existingStatus = newMap.get(user_id);
        if (existingStatus) {
          newMap.set(user_id, { ...existingStatus, is_online: true });
        }
        return newMap;
      });
    };

    const handleUserOffline = (payload: any) => {
      const { user_id } = payload;
      setUserStatuses(prev => {
        const newMap = new Map(prev);
        const existingStatus = newMap.get(user_id);
        if (existingStatus) {
          newMap.set(user_id, { 
            ...existingStatus, 
            is_online: false, 
            last_seen: new Date().toISOString() 
          });
        }
        return newMap;
      });
    };

    // Register WebSocket event listeners
    webSocketService.on('userStatusUpdate', handleUserStatusUpdate);
    webSocketService.on('userOnline', handleUserOnline);
    webSocketService.on('userOffline', handleUserOffline);

    return () => {
      // Cleanup WebSocket listeners
      webSocketService.off('userStatusUpdate', handleUserStatusUpdate);
      webSocketService.off('userOnline', handleUserOnline);
      webSocketService.off('userOffline', handleUserOffline);
      
      // Cleanup status manager on unmount
      userStatusManager.cleanup();
    };
  }, []);

  // Fetch statuses for specific user IDs
  const fetchUserStatuses = async (ids: number[]) => {
    if (ids.length === 0) return;

    try {
      setLoading(true);
      const statuses = await userStatusService.getUsersStatus(ids);
      
      const statusMap = new Map<number, UserStatus>();
      statuses.forEach(status => {
        statusMap.set(status.user_id, status);
      });
      
      setUserStatuses(statusMap);
    } catch (error) {
      logger.error('Failed to fetch user statuses:', error);
    } finally {
      setLoading(false);
    }
  };

  // Get status for a specific user
  const getUserStatus = (userId: number): UserStatus | null => {
    return userStatuses.get(userId) || null;
  };

  // Check if user is online
  const isUserOnline = (userId: number): boolean => {
    const status = getUserStatus(userId);
    return status?.is_online || false;
  };

  // Get user's last seen time
  const getUserLastSeen = (userId: number): string | null => {
    const status = getUserStatus(userId);
    return status?.last_seen || null;
  };

  // Refresh statuses
  const refreshStatuses = () => {
    if (userIds.length > 0) {
      fetchUserStatuses(userIds);
    }
  };

  // Initial fetch and polling setup
  useEffect(() => {
    if (userIds.length > 0) {
      fetchUserStatuses(userIds);

      // Poll for status updates every 30 seconds
      pollingIntervalRef.current = setInterval(() => {
        fetchUserStatuses(userIds);
      }, 30000);

      return () => {
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
        }
      };
    }
  }, [userIds.join(',')]); // Re-run when userIds change

  return {
    userStatuses: userStatuses,
    loading,
    getUserStatus,
    isUserOnline,
    getUserLastSeen,
    refreshStatuses
  };
};

// Simplified hook for single user
export const useSingleUserStatus = (userId: number) => {
  const { userStatuses, loading, getUserStatus, isUserOnline, getUserLastSeen, refreshStatuses } = useUserStatus([userId]);
  
  return {
    userStatus: getUserStatus(userId),
    isOnline: isUserOnline(userId),
    lastSeen: getUserLastSeen(userId),
    loading,
    refreshStatus: refreshStatuses
  };
};

export default useUserStatus;
