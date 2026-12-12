import { fetchWithAuth } from '@/app/lib/api';
import { logger } from '@/app/lib/logger';

export interface CandidateNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  job_application_id: number;
  is_read: boolean;
  created_at: string;
  read_at: string | null;
  data?: any;
  job_application?: {
    id: number;
    status: string;
    status_label: string;
    status_updated_at: string;
    job_listing?: {
      id: number;
      title: string;
      company?: {
        id: number;
        name: string;
        logo: string;
      }
    }
  };
}

export interface NotificationResponse {
  data: CandidateNotification[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    unread_count: number;
  };
}

// Get all notifications
export const fetchNotifications = async (page = 1, perPage = 20): Promise<NotificationResponse> => {
  try {
    // Try the specific candidate notifications endpoint first
    try {
      const url = `/candidate-notifications?page=${page}&per_page=${perPage}&_t=${Date.now()}`;
      const response = await fetchWithAuth(url); // Add timestamp to prevent caching
      
      if (!response.ok) {
        throw new Error(`Candidate notifications endpoint failed with status ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data && data.data && Array.isArray(data.data)) {
        return data;
      }
      
      logger.error('🔔 Invalid response format from candidate-notifications endpoint:', data);
      throw new Error('Invalid response format from candidate-notifications endpoint');
    } catch (error) {
      // Fall back to the regular notifications endpoint
      const fallbackUrl = `/notifications?page=${page}&per_page=${perPage}&_t=${Date.now()}`;
      const fallbackResponse = await fetchWithAuth(fallbackUrl);
      
      if (!fallbackResponse.ok) {
        logger.error('🔔 API: Both notification endpoints failed. Fallback status:', fallbackResponse.status);
        throw new Error('Both notification endpoints failed');
      }
      
      const fallbackData: any = await fallbackResponse.json();
      logger.debug('🔔 API: Fallback notifications response data:', fallbackData);
      
      // Handle both formats: direct data or wrapped in status object
      if (fallbackData.status === 'success' && fallbackData.data) {
        return {
          data: fallbackData.data,
          meta: fallbackData.meta
        };
      }
      
      return fallbackData as NotificationResponse;
    }
  } catch (error) {
    logger.error('🔔 Error fetching notifications:', error);
    
    // Return empty response as fallback to prevent UI errors
    return {
      data: [],
      meta: {
        current_page: 1,
        last_page: 1,
        per_page: perPage,
        total: 0,
        unread_count: 0
      }
    };
  }
};

// Get unread notifications count
export const getUnreadNotificationsCount = async (): Promise<number> => {
  try {
    
    // Try candidate-notifications endpoint first
    try {
      const response = await fetchWithAuth('/candidate-notifications/unread-count');
      
      if (!response.ok) {
        throw new Error('Candidate notifications unread endpoint failed');
      }
      
      const data: any = await response.json();
      
      if (data && typeof data.data?.unread_count === 'number') {
        return data.data.unread_count;
      }
      
      throw new Error('Invalid unread count format');
    } catch (error) {
      
      // Fall back to the regular notifications endpoint
      const fallbackResponse = await fetchWithAuth('/notifications/unread-count');
      
      if (!fallbackResponse.ok) {
        throw new Error('Both unread count endpoints failed');
      }
      
      const fallbackData: any = await fallbackResponse.json();
      
      return fallbackData.unread_count || 0;
    }
  } catch (error) {
    return 0;
  }
};

// Mark a notification as read
export const markNotificationAsRead = async (notificationId: string): Promise<void> => {
  try {
    
    // Try candidate-notifications endpoint first
    try {
      const response = await fetchWithAuth(`/candidate-notifications/${notificationId}/read`, {
        method: 'POST',
      });
      
      if (!response.ok) {
        throw new Error('Candidate notifications mark read endpoint failed');
      }
      
      const data = await response.json();
      return;
    } catch (error) {
      
      // Fall back to the regular notifications endpoint
      const fallbackResponse = await fetchWithAuth(`/notifications/${notificationId}/read`, {
        method: 'POST',
      });
      
      if (!fallbackResponse.ok) {
        logger.error(`🔔 Generic mark read endpoint also failed with status ${fallbackResponse.status}`);
        throw new Error('Both mark read endpoints failed');
      }
      
      return;
    }
  } catch (error) {
    logger.error('🔔 Error marking notification as read:', error);
    throw error;
  }
};

// Mark all notifications as read
export const markAllNotificationsAsRead = async (): Promise<void> => {
  try {
    
    // Try candidate-notifications endpoint first
    try {
      const response = await fetchWithAuth('/candidate-notifications/read-all', {
        method: 'POST',
      });
      
      if (!response.ok) {
        throw new Error('Candidate notifications mark all read endpoint failed');
      }
      
      const data = await response.json();
      return;
    } catch (error) {
      logger.warn('🔔 Candidate mark all read error:', error instanceof Error ? error.message : String(error));
      
      // Fall back to the regular notifications endpoint
      const fallbackResponse = await fetchWithAuth('/notifications/read-all', {
        method: 'POST',
      });
      
      if (!fallbackResponse.ok) {
        logger.error(`🔔 Generic mark all read endpoint also failed with status ${fallbackResponse.status}`);
        throw new Error('Both mark all read endpoints failed');
      }
      
      return;
    }
  } catch (error) {
    logger.error('🔔 Error marking all notifications as read:', error);
    throw error;
  }
};
