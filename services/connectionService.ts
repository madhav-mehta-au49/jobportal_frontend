import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// Create axios instance with session-based authentication (httpOnly cookies)
const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor - httpOnly cookies sent automatically
api.interceptors.request.use((config) => {
  // No manual token handling needed - httpOnly cookies are sent automatically
  return config;
});

// Connection interfaces
export interface ConnectionRequest {
  id: number;
  sender_id: number;
  sender_role: 'candidate' | 'employer';
  receiver_id: number;
  receiver_role: 'candidate' | 'employer';
  status: 'pending' | 'accepted' | 'rejected';
  message?: string;
  created_at: string;
  updated_at: string;
  sender?: any;
  receiver?: any;
  senderCandidate?: any;
  receiverCandidate?: any;
  senderCompany?: any;
  receiverCompany?: any;
  sender_company?: any;  // Snake case version from API
  receiver_company?: any; // Snake case version from API
}

export interface ChatMessage {
  id: number;
  connection_id: number;
  sender_id: number;
  receiver_id: number;
  message: string;
  is_read: boolean;
  created_at: string;
  sender?: any;
  receiver?: any;
}

export interface Connection {
  id: number;
  status: string;
  created_at: string;
  updated_at: string;
  other_user: {
    id: number;
    name: string;
    email: string;
    role: 'candidate' | 'employer';
    candidate?: any;
  };
  latest_message?: ChatMessage;
  unread_count: number;
}

export interface ConnectionStatus {
  status: 'none' | 'pending' | 'accepted' | 'rejected';
  connection_id?: number;
  can_chat: boolean;
  is_sender: boolean;
}

export const connectionService = {
  // Send a connection request
  async sendRequest(receiverId: number, receiverRole: 'candidate' | 'employer', message?: string): Promise<ConnectionRequest> {
    const response = await api.post('/connections/send', {
      receiver_id: receiverId,
      receiver_role: receiverRole,
      message
    });
    return response.data.data;
  },

  // Respond to a connection request
  async respondToRequest(connectionRequestId: number, action: 'accept' | 'reject'): Promise<ConnectionRequest> {
    const response = await api.post('/connections/respond', {
      connection_request_id: connectionRequestId,
      action
    });
    return response.data.data;
  },

  // Get connection status with another user
  async getConnectionStatus(otherUserId: number): Promise<ConnectionStatus> {
    const response = await api.get('/connections/status', {
      params: { other_user_id: otherUserId }
    });
    return response.data;
  },

  // Get sent connection requests
  async getSentRequests(): Promise<ConnectionRequest[]> {
    const response = await api.get('/connections/sent');
    return response.data.data;
  },

  // Get received connection requests
  async getReceivedRequests(): Promise<ConnectionRequest[]> {
    const response = await api.get('/connections/received');
    return response.data.data;
  },

  // Get accepted connections
  async getConnections(): Promise<Connection[]> {
    const response = await api.get('/connections/accepted');
    return response.data.data;
  },

  // Send a chat message
  async sendMessage(connectionId: number, message: string): Promise<ChatMessage> {
    const response = await api.post('/chat/send', {
      connection_id: connectionId,
      message
    });
    return response.data.data;
  },

  // Get chat messages for a connection
  async getChatMessages(connectionId: number, page = 1, perPage = 50): Promise<{ data: ChatMessage[], pagination: any }> {
    const response = await api.get('/chat/messages', {
      params: {
        connection_id: connectionId,
        page,
        per_page: perPage
      }
    });
    return {
      data: response.data.data,
      pagination: response.data.pagination
    };
  },

  // Get chat rooms (same as connections with latest messages)
  async getChatRooms(): Promise<Connection[]> {
    const response = await api.get('/chat/rooms');
    return response.data.data;
  },

  // Mark messages as read
  async markAsRead(connectionId: number): Promise<void> {
    await api.post('/chat/mark-read', {
      connection_id: connectionId
    });
  },

  // Get current user's candidate profile for sharing
  async getMyProfile(): Promise<any> {
    const response = await api.get('/candidates/me');
    return response.data.candidate;
  },

  // Get candidate profile by ID (for shared links)
  async getCandidateProfile(candidateId: string | number): Promise<any> {
    try {
      // Try public endpoint first for shared profiles
      const response = await api.get(`/candidates/${candidateId}/public`);
      return response.data.data;
    } catch (error) {
      // Fallback to regular endpoint
      const response = await api.get(`/candidates/${candidateId}`);
      return response.data.data;
    }
  },

  // Send a connection request (method already exists, ensuring it's here)
  async sendConnectionRequest(receiverId: number, receiverRole: 'candidate' | 'employer' = 'employer', message?: string): Promise<ConnectionRequest> {
    return this.sendRequest(receiverId, receiverRole, message);
  },

  // Get messages with alias method name for compatibility
  async getMessages(connectionId: number, page = 1, perPage = 50): Promise<{ data: ChatMessage[], pagination: any }> {
    return this.getChatMessages(connectionId, page, perPage);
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
  }
};