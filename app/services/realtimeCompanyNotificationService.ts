// Real-time notification service for employers/companies
import { fetchWithAuth } from '@/app/lib/api';
import { logger } from '@/app/lib/logger';
import { webSocketService } from './webSocketService';
import { centralizedPollingService } from './centralizedPollingService';

export interface CompanyNotification {
  id: number;
  type: string;
  title: string;
  message: string;
  data: any;
  company_id: number;
  job_application_id?: number;
  connection_request_id?: number;
  wallet_transaction_id?: number;
  chat_message_id?: number;
  candidate_name?: string;
  job_title?: string;
  applied_at?: string;
  created_at: string;
  is_read: boolean;
  read_at: string | null;
  action_url?: string;
}

interface NotificationCallback {
  (notification: CompanyNotification): void;
}

class RealtimeCompanyNotificationService {
  private static instance: RealtimeCompanyNotificationService;
  private callbacks: NotificationCallback[] = [];
  private isInitialized = false;
  private pollingInterval: NodeJS.Timeout | null = null;
  private eventSource: EventSource | null = null;
  private lastPollingTime = new Date();

  static getInstance(): RealtimeCompanyNotificationService {
    if (!RealtimeCompanyNotificationService.instance) {
      RealtimeCompanyNotificationService.instance = new RealtimeCompanyNotificationService();
    }
    return RealtimeCompanyNotificationService.instance;
  }

  /**
   * Initialize the real-time notification service
   * Uses WebSocket as primary method, with HTTP polling as fallback
   * Authentication via httpOnly cookies (sent automatically with requests)
   */
  initialize(userId: number, userRole: string): void {
    if (this.isInitialized || userRole !== 'employer') {
      return;
    }

    logger.debug('🔔 Initializing real-time company notifications for user:', userId);

    this.isInitialized = true;

    // Method 1: Try WebSocket first
    this.initializeWebSocket(userId);

    // Delay SSE + polling startup by 5 seconds so the page's initial data
    // requests (job categories, featured jobs, etc.) can complete first
    // before adding more load to PHP-FPM workers.
    setTimeout(() => {
      if (!this.isInitialized) return;
      // Method 2: Try Server-Sent Events as secondary option
      this.initializeSSE();

      // Method 3: HTTP Polling as final fallback
      this.initializePolling();
    }, 5000);
  }

  /**
   * Initialize WebSocket connection for real-time notifications
   * Authentication via httpOnly cookies (sent automatically with WebSocket upgrade)
   */
  private initializeWebSocket(userId: number): void {
    if (webSocketService.isConnected()) {
      logger.debug('🔗 Using existing WebSocket connection for notifications');
      
      // Listen for job application notifications
      webSocketService.on('jobApplicationNotification', (payload: any) => {
        logger.debug('🔔 WebSocket: Job application notification received:', payload);
        this.handleNotification(payload.notification || payload);
      });

      // Listen for general notifications
      webSocketService.on('notification', (payload: any) => {
        logger.debug('🔔 WebSocket: General notification received:', payload);
        if (payload.type === 'job_application_notification' || payload.type === 'application_received') {
          this.handleNotification(payload.notification || payload);
        }
      });
    } else {
      logger.debug('🔔 WebSocket not available, will use HTTP fallbacks');
    }
  }

  /**
   * Initialize Server-Sent Events for real-time notifications
   * Note: EventSource automatically sends cookies with requests
   */
  private initializeSSE(): void {
    if (process.env.NODE_ENV === 'development') {
      logger.debug('🔔 SSE disabled in development (single-threaded dev server; using polling fallback)');
      return;
    }
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      // EventSource automatically includes credentials/cookies
      this.eventSource = new EventSource(`${apiUrl}/company/notifications/realtime/stream`, { withCredentials: true });
      
      this.eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as { type: string; notification: CompanyNotification };
          logger.debug('🔔 SSE: Notification received:', data);
          
          if (data.type === 'job_application_notification') {
            this.handleNotification(data.notification);
          }
        } catch (error) {
          logger.error('Error parsing SSE data:', error);
        }
      };

      this.eventSource.onerror = (error) => {
        logger.error('SSE connection error:', error);
        this.eventSource?.close();
        this.eventSource = null;
      };

      logger.debug('🔔 Server-Sent Events initialized for notifications');
    } catch (error) {
      logger.error('Failed to initialize SSE:', error);
    }
  }

  /**
   * Initialize HTTP polling as fallback method
   * Now integrated with centralized polling service for efficiency
   */
  private initializePolling(): void {
    logger.debug('🔔 Integrating with centralized polling service for notifications');
    
    // Subscribe to centralized polling instead of managing own intervals
    centralizedPollingService.subscribe('notifications', (data) => {
      logger.debug('🔔 Real-time service: Received notification update from centralized service');
      
      if (data && data.data) {
        const notifications = Array.isArray(data.data) ? data.data : [];
        
        notifications.forEach((notification: CompanyNotification) => {
          const notificationTime = new Date(notification.created_at);
          if (notificationTime > this.lastPollingTime) {
            logger.debug('🔔 Processing new notification:', notification);
            this.handleNotification(notification);
          }
        });
        
        this.lastPollingTime = new Date();
      }
    });

    logger.debug('✅ Subscribed to centralized polling service for notifications');
    
    // Listen for connection events to trigger burst polling via centralized service
    if (typeof window !== 'undefined') {
      window.addEventListener('connectionStatusChanged', () => {
        logger.debug('🚀 Connection status changed, starting burst mode');
        centralizedPollingService.startBurstMode('notifications', 'connection status changed');
      });
      window.addEventListener('connectionRequestAccepted', () => {
        logger.debug('🚀 Connection request accepted, starting burst mode');
        centralizedPollingService.startBurstMode('notifications', 'connection request accepted');
      });
      window.addEventListener('connectionRequestRejected', () => {
        logger.debug('🚀 Connection request rejected, starting burst mode');
        centralizedPollingService.startBurstMode('notifications', 'connection request rejected');
      });
    }
  }

  /**
   * Handle incoming notification and notify all callbacks
   */
  private handleNotification(notification: CompanyNotification): void {
    logger.debug('🔔 Processing notification:', notification);
    
    // Ensure the notification has required fields
    if (!notification.id || !notification.type || !notification.title) {
      logger.warn('Invalid notification received:', notification);
      return;
    }

    // Notify all registered callbacks
    this.callbacks.forEach(callback => {
      try {
        callback(notification);
      } catch (error) {
        logger.error('Error in notification callback:', error);
      }
    });
  }

  /**
   * Subscribe to real-time notifications
   */
  onNotification(callback: NotificationCallback): () => void {
    this.callbacks.push(callback);
    
    // Return unsubscribe function
    return () => {
      this.callbacks = this.callbacks.filter(cb => cb !== callback);
    };
  }

  /**
   * Cleanup all connections and intervals
   */
  cleanup(): void {
    // Centralized service handles cleanup when all subscribers unsubscribe
    // No need to manually clear intervals here anymore
    
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }

    this.callbacks = [];
    this.isInitialized = false;
    
    logger.debug('🔔 Real-time notification service cleaned up');
  }

  /**
   * Check if the service is active
   */
  isActive(): boolean {
    return this.isInitialized && (
      webSocketService.isConnected() || 
      this.eventSource?.readyState === EventSource.OPEN ||
      // Service is active if centralized polling is running
      true // Always true since centralized service manages polling
    );
  }
}

export const realtimeCompanyNotificationService = RealtimeCompanyNotificationService.getInstance();
