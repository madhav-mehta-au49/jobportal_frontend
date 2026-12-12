import { createAxiosInstance } from '@/app/lib/authErrorHandler';
import { logger } from '@/app/lib/logger';
import { webSocketService } from './webSocketService';

// Create axios instance using centralized factory (includes error handling interceptors)
const api = createAxiosInstance({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
  contextName: 'userStatusService',
});

export interface UserStatus {
  user_id: number;
  is_online: boolean;
  last_seen: string;
  is_typing?: boolean;
  typing_in_connection?: number;
}

export interface TypingIndicator {
  connection_id: number;
  user_id: number;
  is_typing: boolean;
  started_at?: string;
}

export const userStatusService = {
  // Update user's online status
  async updateOnlineStatus(isOnline: boolean): Promise<void> {
    try {
      // Send via WebSocket if connected, otherwise via API
      if (webSocketService.isConnected()) {
        webSocketService.updateUserStatus(isOnline);
      } else {
        await api.post('/user/status/online', { is_online: isOnline });
      }
    } catch (error) {
      logger.error('Failed to update online status:', error);
    }
  },

  // Get user's status by ID
  async getUserStatus(userId: number): Promise<UserStatus | null> {
    try {
      const response = await api.get(`/user/status/${userId}`);
      return response.data.data;
    } catch (error) {
      logger.error('Failed to get user status:', error);
      return null;
    }
  },

  // Get multiple users' statuses
  async getUsersStatus(userIds: number[]): Promise<UserStatus[]> {
    try {
      const response = await api.post('/user/status/bulk', { user_ids: userIds });
      return response.data.data || [];
    } catch (error) {
      logger.error('Failed to get users status:', error);
      return [];
    }
  },

  // Set typing indicator
  async setTypingIndicator(connectionId: number, isTyping: boolean): Promise<void> {
    try {
      // Send via WebSocket if connected, otherwise via API
      if (webSocketService.isConnected()) {
        webSocketService.sendTypingIndicator(connectionId, isTyping);
      } else {
        await api.post('/chat/typing', {
          connection_id: connectionId,
          is_typing: isTyping
        });
      }
    } catch (error) {
      logger.error('Failed to set typing indicator:', error);
    }
  },

  // Get typing status for a connection
  async getTypingStatus(connectionId: number): Promise<TypingIndicator | null> {
    try {
      const response = await api.get(`/chat/typing/${connectionId}`);
      return response.data.data;
    } catch (error) {
      logger.error('Failed to get typing status:', error);
      return null;
    }
  },

  // Update last seen timestamp
  async updateLastSeen(): Promise<void> {
    try {
      await api.post('/user/status/last-seen');
    } catch (error) {
      logger.error('Failed to update last seen:', error);
    }
  }
};

// Auto-update online status and last seen
class UserStatusManager {
  private static instance: UserStatusManager;
  private onlineInterval: NodeJS.Timeout | null = null;
  private lastSeenInterval: NodeJS.Timeout | null = null;
  private isInitialized = false;
  private currentUserId: number | null = null;

  static getInstance(): UserStatusManager {
    if (!UserStatusManager.instance) {
      UserStatusManager.instance = new UserStatusManager();
    }
    return UserStatusManager.instance;
  }

  // Initialize status tracking
  initialize(userId: number): void {
    if (this.isInitialized) return;
    
    this.currentUserId = userId;
    this.isInitialized = true;

    // Try to initialize WebSocket connection (using httpOnly cookie auth)
    webSocketService.initialize(userId, '');

    // Set user as online immediately
    userStatusService.updateOnlineStatus(true);

    // Update online status every 30 seconds
    this.onlineInterval = setInterval(() => {
      userStatusService.updateOnlineStatus(true);
    }, 30000);

    // Update last seen every minute
    this.lastSeenInterval = setInterval(() => {
      userStatusService.updateLastSeen();
    }, 60000);

    // Set user as offline when leaving the page
    const handleBeforeUnload = () => {
      userStatusService.updateOnlineStatus(false);
    };

    // Handle visibility changes
    const handleVisibilityChange = () => {
      if (document.hidden) {
        userStatusService.updateOnlineStatus(false);
      } else {
        userStatusService.updateOnlineStatus(true);
        userStatusService.updateLastSeen();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Cleanup on instance destruction
    const cleanup = () => {
      if (this.onlineInterval) clearInterval(this.onlineInterval);
      if (this.lastSeenInterval) clearInterval(this.lastSeenInterval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      userStatusService.updateOnlineStatus(false);
      webSocketService.disconnect();
    };

    // Store cleanup function for manual cleanup if needed
    (window as any).__userStatusCleanup = cleanup;
  }

  // Manual cleanup
  cleanup(): void {
    if (this.onlineInterval) clearInterval(this.onlineInterval);
    if (this.lastSeenInterval) clearInterval(this.lastSeenInterval);
    this.isInitialized = false;
    this.currentUserId = null;
    
    if (this.currentUserId) {
      userStatusService.updateOnlineStatus(false);
    }
    
    webSocketService.disconnect();
  }
}

export const userStatusManager = UserStatusManager.getInstance();
export default userStatusService;
