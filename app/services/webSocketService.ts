import { logger } from '@/app/lib/logger';
// Real-time WebSocket service for user status and chat updates
export class WebSocketService {
  private static instance: WebSocketService;
  private socket: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private userId: number | null = null;
  private listeners: { [event: string]: Function[] } = {};

  static getInstance(): WebSocketService {
    if (!WebSocketService.instance) {
      WebSocketService.instance = new WebSocketService();
    }
    return WebSocketService.instance;
  }

  // Initialize WebSocket connection
  // NOTE: WebSocket authentication still uses token parameter in URL
  // TODO: Backend needs to support cookie-based WebSocket authentication
  initialize(userId: number, authToken: string): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      return; // Already connected
    }

    this.userId = userId;
    
    // Use WebSocket URL - fallback to polling if not available
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || null;
    
    if (!wsUrl) {
      logger.debug('WebSocket URL not configured, using polling for real-time updates');
      return;
    }

    try {
      // WebSocket URL auth - token passed as parameter (not from localStorage)
      this.socket = new WebSocket(`${wsUrl}?token=${authToken}&user_id=${userId}`);
      
      this.socket.onopen = () => {
        logger.debug('WebSocket connected');
        this.reconnectAttempts = 0;
        this.emit('connected');
        
        // Send initial status
        this.sendMessage('user_online', { user_id: userId });
      };

      this.socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleMessage(data);
        } catch (error) {
          logger.error('Error parsing WebSocket message:', error);
        }
      };

      this.socket.onclose = () => {
        logger.debug('WebSocket disconnected');
        this.emit('disconnected');
        this.attemptReconnect();
      };

      this.socket.onerror = (error) => {
        logger.error('WebSocket error:', error);
        this.emit('error', error);
      };

    } catch (error) {
      logger.error('Error initializing WebSocket:', error);
    }
  }

  // Handle incoming messages
  private handleMessage(data: any): void {
    const { event, payload } = data;
    
    switch (event) {
      case 'user_status_update':
        this.emit('userStatusUpdate', payload);
        break;
      case 'typing_indicator':
        this.emit('typingIndicator', payload);
        break;
      case 'new_message':
        this.emit('newMessage', payload);
        break;
      case 'user_online':
        this.emit('userOnline', payload);
        break;
      case 'user_offline':
        this.emit('userOffline', payload);
        break;
      case 'job_application_notification':
      case 'job.application.notification':
        logger.debug('🔔 WebSocket: Job application notification received:', payload);
        this.emit('jobApplicationNotification', payload);
        break;
      case 'notification':
        this.emit('notification', payload);
        break;
      default:
        this.emit(event, payload);
    }
  }

  // Send message through WebSocket
  private sendMessage(event: string, payload: any): void {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ event, payload }));
    }
  }

  // Public methods for sending events
  updateUserStatus(isOnline: boolean): void {
    this.sendMessage('update_status', {
      user_id: this.userId,
      is_online: isOnline,
      timestamp: new Date().toISOString()
    });
  }

  sendTypingIndicator(connectionId: number, isTyping: boolean): void {
    this.sendMessage('typing_indicator', {
      connection_id: connectionId,
      user_id: this.userId,
      is_typing: isTyping,
      timestamp: new Date().toISOString()
    });
  }

  // Event listener management
  on(event: string, callback: Function): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  off(event: string, callback: Function): void {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    }
  }

  private emit(event: string, data?: any): void {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => callback(data));
    }
  }

  // Reconnection logic
  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      logger.debug('Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    
    setTimeout(() => {
      logger.debug(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      if (this.userId) {
        // NOTE: WebSocket now uses httpOnly cookie authentication
        // Token parameter kept for backward compatibility but not used
        // TODO: Remove token parameter after backend migration complete
        this.initialize(this.userId, '');
      }
    }, delay);
  }

  // Cleanup
  disconnect(): void {
    if (this.socket) {
      this.sendMessage('user_offline', { user_id: this.userId });
      this.socket.close();
      this.socket = null;
    }
    this.listeners = {};
    this.userId = null;
  }

  // Check if WebSocket is available and connected
  isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }
}

export const webSocketService = WebSocketService.getInstance();
