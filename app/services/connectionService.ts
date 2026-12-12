import { api } from '@/app/services/api';
import { logger } from '@/app/lib/logger';
import { notificationTriggers } from '../../hooks/useNotificationIntegration';
import { centralizedPollingService } from '@/app/services/centralizedPollingService';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export interface ConnectionRequest {
  id: number;
  sender_id: number;
  receiver_id: number;
  sender_role: 'candidate' | 'employer';
  receiver_role: 'candidate' | 'employer';
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  updated_at: string;
  message?: string;
  // New structure from backend
  other_user?: {
    id: number;
    name: string;
    email: string;
    role: 'candidate' | 'employer';
    candidate?: any;
  };
  latest_message?: {
    id: number;
    connection_id: number;
    sender_id: number;
    receiver_id: number;
    message: string;
    is_read: boolean;
    created_at: string;
    updated_at: string;
  };
  unread_count?: number;
  // Old structure (fallback)
  sender?: {
    id: number;
    name: string;
    email: string;
    profile_picture?: string;
  };
  receiver?: {
    id: number;
    name: string;
    email: string;
    profile_picture?: string;
  };
  senderCompany?: {
    id: number;
    name: string;
    email?: string;
    logo_url?: string;
  };
  receiverCompany?: {
    id: number;
    name: string;
    email?: string;
    logo_url?: string;
  };
  sender_company?: {
    id: number;
    name: string;
    email?: string;
    logo_url?: string;
  };
  receiver_company?: {
    id: number;
    name: string;
    email?: string;
    logo_url?: string;
  };
  senderCandidate?: {
    id: number;
    name: string;
    email: string;
    profile_picture?: string;
  };
  receiverCandidate?: {
    id: number;
    name: string;
    email: string;
    profile_picture?: string;
  };
}

export interface Connection {
  id: number;
  sender_id: number;
  receiver_id: number;
  sender_role: 'candidate' | 'employer';
  receiver_role: 'candidate' | 'employer';
  status: 'accepted';
  created_at: string;
  updated_at: string;
  // New structure from backend
  other_user?: {
    id: number;
    name: string;
    email: string;
    role: 'candidate' | 'employer';
    candidate?: any;
  };
  latest_message?: {
    id: number;
    connection_id: number;
    sender_id: number;
    receiver_id: number;
    message: string;
    is_read: boolean;
    created_at: string;
    updated_at: string;
  };
  unread_count?: number;
  // Old structure (fallback)
  sender?: {
    id: number;
    name: string;
    email: string;
    profile_picture?: string;
  };
  receiver?: {
    id: number;
    name: string;
    email: string;
    profile_picture?: string;
  };
}

export interface ChatMessage {
  id: number;
  connection_id: number;
  sender_id: number;
  receiver_id: number;
  message: string;
  is_read: boolean;
  created_at: string;
  updated_at: string;
}

export const connectionService = {
  // Connection requests
  async sendConnectionRequest(targetUserId: number, targetRole: 'candidate' | 'employer', message?: string): Promise<ConnectionRequest> {
    const response = await api.post('/connections/send', {
      receiver_id: targetUserId,
      receiver_role: targetRole,
      message: message || ''
    });
    
    const connectionRequest = response.data.data;
    
    // Get current user name for notification
    const currentUserName = localStorage.getItem('userName') || 'Someone';
    
    // Trigger notification for receiver
    notificationTriggers.connectionRequested(
      targetUserId,
      currentUserName,
      connectionRequest.id
    );
    
    // 🚀 INSTANT STATUS UPDATE: Trigger events for sender's ConnectButton
    setTimeout(() => {
      if (typeof window !== 'undefined') {
        // Trigger event to update ConnectButton status to "Request Sent"
        const statusChangeEvent = new CustomEvent('connectionStatusChanged', {
          detail: {
            type: 'request_sent',
            targetUserId: targetUserId,
            connectionId: connectionRequest.id,
            triggeredBy: 'connection_send'
          }
        });
        window.dispatchEvent(statusChangeEvent);
      }
    }, 300);
    
    return connectionRequest;
  },

  async getConnectionStatus(targetUserId: number, targetRole: 'candidate' | 'employer'): Promise<{ 
    status: 'not_connected' | 'pending_sent' | 'pending_received' | 'connected';
    connection?: ConnectionRequest;
  }> {
    try {
      const response = await api.get('/connections/status', {
        params: {
          other_user_id: targetUserId
        }
      });
      
      // Map backend response to our expected format
      const data = response.data;
      
      // Handle the case where no connection exists
      if (data.status === 'none') {
        return { status: 'not_connected' };
      }
      
      // Map backend statuses to our frontend statuses
      let mappedStatus: 'not_connected' | 'pending_sent' | 'pending_received' | 'connected';
      
      if (data.status === 'accepted') {
        mappedStatus = 'connected';
      } else if (data.status === 'pending') {
        // Determine if it's sent or received based on is_sender flag
        mappedStatus = data.is_sender ? 'pending_sent' : 'pending_received';
      } else {
        mappedStatus = 'not_connected';
      }
      
      return { 
        status: mappedStatus,
        connection: data.connection_id ? { 
          id: data.connection_id,
          sender_id: data.is_sender ? 0 : targetUserId, // Will be filled by actual API response
          receiver_id: data.is_sender ? targetUserId : 0,
          sender_role: targetRole,
          receiver_role: targetRole,
          status: data.status,
          created_at: '',
          updated_at: ''
        } : undefined
      };
    } catch (error) {
      logger.error('❌ Error getting connection status:', error);
      return { status: 'not_connected' };
    }
  },

  async acceptConnection(connectionId: number): Promise<ConnectionRequest> {
    const response = await api.put(`/connections/${connectionId}/accept`);
    const connection = response.data.data;
    
    // Clear all connection caches to ensure fresh data
    this.clearConnectionCaches();
    
    // Get current user name and sender ID for notification
    const currentUserName = localStorage.getItem('userName') || 'Someone';
    
    // Trigger notification for the original sender
    if (connection.sender_id) {
      notificationTriggers.connectionAccepted(
        connection.sender_id,
        currentUserName,
        connectionId
      );
    }
    
    // 🚀 INSTANT NOTIFICATION: Trigger immediate refresh for employer notifications
    // This ensures the notification shows up instantly without waiting for polling
    setTimeout(() => {
      if (typeof window !== 'undefined') {
        // Trigger a custom event to refresh notifications immediately
        const refreshEvent = new CustomEvent('refresh-notifications', {
          detail: {
            type: 'connection_accepted',
            connectionId: connectionId,
            triggeredBy: 'connection_accept'
          }
        });
        window.dispatchEvent(refreshEvent);
        
        // Also trigger a specific connection accepted event
        const connectionEvent = new CustomEvent('connectionRequestAccepted', {
          detail: {
            connectionId: connectionId,
            senderId: connection.sender_id,
            triggeredBy: 'connection_accept'
          }
        });
        window.dispatchEvent(connectionEvent);
      }
    }, 500); // Small delay to ensure backend processing is complete
    
    return connection;
  },

  async rejectConnection(connectionId: number): Promise<void> {
    await api.put(`/connections/${connectionId}/reject`);
    // Clear all connection caches to ensure fresh data
    this.clearConnectionCaches();
  },

  async getMyConnections(): Promise<ConnectionRequest[]> {
    // Add caching to prevent excessive requests
    const cacheKey = 'my_connections_cache';
    const cacheTimeKey = 'my_connections_cache_time';
    const cacheTimeout = 5000; // 5 seconds cache
    
    if (typeof window !== 'undefined') {
      const cachedData = sessionStorage.getItem(cacheKey);
      const cachedTime = sessionStorage.getItem(cacheTimeKey);
      
      if (cachedData && cachedTime) {
        const timeDiff = Date.now() - parseInt(cachedTime);
        if (timeDiff < cacheTimeout) {
          return JSON.parse(cachedData) as ConnectionRequest[];
        }
      }
    }
    
    try {
      const response = await api.get('/connections');
      const connections = response.data.data;
      
      // Cache the result
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(cacheKey, JSON.stringify(connections));
        sessionStorage.setItem(cacheTimeKey, Date.now().toString());
      }
      
      return connections;
    } catch (error: any) {
      // Don't log 401 errors repeatedly - these are expected when not authenticated
      if (error?.response?.status !== 401 && error?.status !== 401) {
        logger.error('❌ Error fetching my connections:', error);
      }
      return [];
    }
  },

  async getPendingRequests(): Promise<ConnectionRequest[]> {
    // Add caching to prevent excessive requests
    const cacheKey = 'pending_requests_cache';
    const cacheTimeKey = 'pending_requests_cache_time';
    const cacheTimeout = 5000; // 5 seconds cache
    
    if (typeof window !== 'undefined') {
      const cachedData = sessionStorage.getItem(cacheKey);
      const cachedTime = sessionStorage.getItem(cacheTimeKey);
      
      if (cachedData && cachedTime) {
        const timeDiff = Date.now() - parseInt(cachedTime);
        if (timeDiff < cacheTimeout) {
          return JSON.parse(cachedData) as ConnectionRequest[];
        }
      }
    }
    
    try {
      const response = await api.get('/connections/pending');
      const requests = response.data.data;
      
      // Cache the result
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(cacheKey, JSON.stringify(requests));
        sessionStorage.setItem(cacheTimeKey, Date.now().toString());
      }
      
      return requests;
    } catch (error: any) {
      // Don't log 401 errors repeatedly - these are expected when not authenticated
      if (error?.response?.status !== 401 && error?.status !== 401) {
        logger.error('❌ Error fetching pending requests:', error);
      }
      return [];
    }
  },

  // New methods for dashboard
  async getSentRequests(): Promise<ConnectionRequest[]> {
    // Add caching to prevent excessive requests
    const cacheKey = 'sent_requests_cache';
    const cacheTimeKey = 'sent_requests_cache_time';
    const cacheTimeout = 5000; // 5 seconds cache
    
    if (typeof window !== 'undefined') {
      const cachedData = sessionStorage.getItem(cacheKey);
      const cachedTime = sessionStorage.getItem(cacheTimeKey);
      
      if (cachedData && cachedTime) {
        const timeDiff = Date.now() - parseInt(cachedTime);
        if (timeDiff < cacheTimeout) {
          return JSON.parse(cachedData) as ConnectionRequest[];
        }
      }
    }
    
    try {
      const response = await api.get('/connections/sent');
      const requests = response.data.data;
      
      // Cache the result
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(cacheKey, JSON.stringify(requests));
        sessionStorage.setItem(cacheTimeKey, Date.now().toString());
      }
      
      return requests;
    } catch (error: any) {
      // Don't log 401 errors repeatedly - these are expected when not authenticated
      if (error?.response?.status !== 401 && error?.status !== 401) {
        logger.error('❌ Error fetching sent requests:', error);
      }
      return [];
    }
  },

  async getReceivedRequests(): Promise<ConnectionRequest[]> {
    // Add caching to prevent excessive requests
    const cacheKey = 'received_requests_cache';
    const cacheTimeKey = 'received_requests_cache_time';
    const cacheTimeout = 5000; // 5 seconds cache
    
    if (typeof window !== 'undefined') {
      const cachedData = sessionStorage.getItem(cacheKey);
      const cachedTime = sessionStorage.getItem(cacheTimeKey);
      
      if (cachedData && cachedTime) {
        const timeDiff = Date.now() - parseInt(cachedTime);
        if (timeDiff < cacheTimeout) {
          return JSON.parse(cachedData) as ConnectionRequest[];
        }
      }
    }
    
    try {
      const response = await api.get('/connections/received');
      const requests = response.data.data;
      
      // Cache the result
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(cacheKey, JSON.stringify(requests));
        sessionStorage.setItem(cacheTimeKey, Date.now().toString());
      }
      
      return requests;
    } catch (error: any) {
      // Don't log 401 errors repeatedly - these are expected when not authenticated
      if (error?.response?.status !== 401 && error?.status !== 401) {
        logger.error('❌ Error fetching received requests:', error);
      }
      return [];
    }
  },

  async getConnections(): Promise<Connection[]> {
    // Prefer the centralized polling service cache first. It is populated from
    // GET /connections/summary (which already includes accepted connections), so
    // reading it here avoids a duplicate concurrent GET /connections/accepted
    // request during the post-login burst and on the recurring chat refreshes.
    const polledAccepted = centralizedPollingService.getAcceptedConnections();
    if (Array.isArray(polledAccepted) && polledAccepted.length > 0) {
      return polledAccepted as Connection[];
    }

    // Add caching to prevent excessive requests
    const cacheKey = 'connections_cache';
    const cacheTimeKey = 'connections_cache_time';
    const cacheTimeout = 30000; // 30 seconds cache — aligns with centralizedPollingService interval
    
    if (typeof window !== 'undefined') {
      const cachedData = sessionStorage.getItem(cacheKey);
      const cachedTime = sessionStorage.getItem(cacheTimeKey);
      
      if (cachedData && cachedTime) {
        const timeDiff = Date.now() - parseInt(cachedTime);
        if (timeDiff < cacheTimeout) {
          return JSON.parse(cachedData) as Connection[];
        }
      }
    }
    
    try {
      const response = await api.get('/connections/accepted');
      const connections = response.data.data;
      
      // Cache the result
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(cacheKey, JSON.stringify(connections));
        sessionStorage.setItem(cacheTimeKey, Date.now().toString());
      }
      
      return connections;
    } catch (error: any) {
      // Don't log 401 errors repeatedly - these are expected when not authenticated
      if (error?.response?.status !== 401 && error?.status !== 401) {
        logger.error('❌ Error fetching connections:', error);
      }
      // Return empty array on error
      return [];
    }
  },

  // Respond to connection request
  async respondToRequest(requestId: number, action: 'accept' | 'reject'): Promise<void> {
    try {
      const response = await api.post('/connections/respond', {
        connection_request_id: requestId,
        action: action
      });
      
      // Clear all connection caches to ensure fresh data
      this.clearConnectionCaches();
      
      // 🚀 INSTANT NOTIFICATION: Trigger immediate refresh for connection responses
      if (action === 'accept' && typeof window !== 'undefined') {
        setTimeout(() => {
          const event = new CustomEvent('refresh-notifications', {
            detail: {
              type: 'connection_accepted_response',
              requestId: requestId,
              triggeredBy: 'candidate_accept'
            }
          });
          window.dispatchEvent(event);
        }, 500);
      }
      
      // Note: Connection accepted notifications are now handled by the backend
      // in the ConnectionService::acceptConnection() method
      
      return response.data;
    } catch (error: any) {
      logger.error('❌ API Error:', error.response?.data || error);
      throw error;
    }
  },

  // Chat messages
  async sendMessage(connectionId: number, message: string): Promise<ChatMessage> {
    const response = await api.post('/chat/send', {
      connection_id: connectionId,
      message
    });
    
    const chatMessage = response.data.data;
    
    // Get current user name and receiver ID for notification
    const currentUserName = localStorage.getItem('userName') || 'Someone';
    const currentUserId = parseInt(localStorage.getItem('userId') || '0');
    
    // Get the receiver ID from the connection
    if (chatMessage.receiver_id && chatMessage.receiver_id !== currentUserId) {
      notificationTriggers.messageReceived(
        chatMessage.receiver_id,
        currentUserName,
        message,
        connectionId
      );
    }
    
    return chatMessage;
  },

  async getMessages(connectionId: number): Promise<{data: ChatMessage[]}> {
    const response = await api.get('/chat/messages', {
      params: {
        connection_id: connectionId,
        per_page: 50
      }
    });
    return response.data;
  },

  async markAsRead(connectionId: number): Promise<void> {
    await api.post('/chat/mark-read', {
      connection_id: connectionId
    });
  },

  async getUnreadCount(): Promise<number> {
    const response = await api.get('/chat/unread-count');
    return response.data.data.count;
  },

  // Get total connection count
  async getTotalConnectionCount(): Promise<number> {
    try {
      const response = await api.get('/connections/count');
      return response.data.count || 0;
    } catch (error) {
      // Fallback: get all connections and count them
      const connections = await this.getConnections();
      return connections.length;
    }
  },

  // Get connection count for a specific user
  async getUserConnectionCount(userId: number): Promise<number> {
    try {
      const response = await api.post('/connections/user-count', {
        user_id: userId
      });
      return response.data.count || 0;
    } catch (error) {
      logger.error('Failed to get user connection count:', error);
      return 0;
    }
  },

  // Clear all connection caches (call this after accepting/rejecting connections)
  clearConnectionCaches(): void {
    if (typeof window !== 'undefined') {
      const cacheKeys = [
        'connections_cache',
        'connections_cache_time',
        'pending_requests_cache',
        'pending_requests_cache_time',
        'sent_requests_cache',
        'sent_requests_cache_time',
        'received_requests_cache',
        'received_requests_cache_time',
        'my_connections_cache',
        'my_connections_cache_time'
      ];
      
      cacheKeys.forEach(key => {
        sessionStorage.removeItem(key);
      });
    }
  }
};

export default connectionService;
