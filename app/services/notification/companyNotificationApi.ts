import { fetchWithAuth } from '../../lib/api';
import { logger } from '@/app/lib/logger';

export interface CompanyNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  company_id: number;
  job_application_id?: number;
  is_read: boolean;
  created_at: string;
  read_at: string | null;
  data?: any;
  job_application?: {
    id: number;
    status: string;
    status_label: string;
    status_updated_at: string;
    applied_at: string;
    candidate?: {
      id: number;
      name: string;
      email: string;
      profile_picture: string;
      slug: string;
    };
    job_listing?: {
      id: number;
      title: string;
      slug: string;
    }
  };
}

export interface CompanyNotificationResponse {
  data: CompanyNotification[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    unread_count: number;
    error?: string;
  };
}

// Get all company notifications
export const fetchCompanyNotifications = async (page = 1, perPage = 20): Promise<CompanyNotificationResponse> => {
  try {
    const response = await fetchWithAuth(`/company/notifications?page=${page}&per_page=${perPage}&_t=${Date.now()}`);
    
    if (!response.ok) {
      logger.warn(`🏢 Company notifications endpoint returned status ${response.status}`);
      throw new Error(`Company notifications endpoint failed with status ${response.status}`);
    }
    
    const data = await response.json() as CompanyNotificationResponse;
    
    if (data && data.data && Array.isArray(data.data)) {
      if (data.data.length === 0) {
        logger.warn('🏢 Received empty company notifications array from API');
      }
      
      return data;
    }
    
    logger.error('🏢 Invalid response format from company notifications endpoint:', data);
    throw new Error('Invalid response format from company notifications endpoint');
  } catch (error) {
    logger.error('🏢 Error fetching company notifications:', error);
    
    // Return empty response as fallback to prevent UI errors
    return {
      data: [],
      meta: {
        current_page: 1,
        last_page: 1,
        per_page: perPage,
        total: 0,
        unread_count: 0,
        error: error instanceof Error ? error.message : String(error)
      }
    };
  }
};

// Get unread company notifications count
export const getCompanyUnreadNotificationsCount = async (): Promise<number> => {
  try {
    const response = await fetchWithAuth('/company/notifications/unread-count');
    
    if (!response.ok) {
      logger.warn(`🏢 Company unread notifications endpoint returned status ${response.status}`);
      throw new Error('Company unread notifications endpoint failed');
    }
    
    const data = await response.json() as { data: { unread_count: number } };
    
    if (data && typeof data.data?.unread_count === 'number') {
      return data.data.unread_count;
    }
    
    logger.warn('🏢 Invalid company unread count format:', data);
    throw new Error('Invalid company unread count format');
  } catch (error) {
    logger.error('🏢 Error fetching company unread count:', error);
    return 0;
  }
};

// Mark a company notification as read
export const markCompanyNotificationAsRead = async (notificationId: string): Promise<void> => {
  try {
    const response = await fetchWithAuth(`/company/notifications/${notificationId}/read`, {
      method: 'POST',
    });
    
    if (!response.ok) {
      logger.warn(`🏢 Company mark read endpoint returned status ${response.status}`);
      throw new Error('Company mark read endpoint failed');
    }
    
    const data = await response.json();
    return;
  } catch (error) {
    logger.error('🏢 Error marking company notification as read:', error);
    throw error;
  }
};

// Mark all company notifications as read
export const markAllCompanyNotificationsAsRead = async (): Promise<void> => {
  try {
    const response = await fetchWithAuth('/company/notifications/read-all', {
      method: 'POST',
    });
    
    if (!response.ok) {
      logger.warn(`🏢 Company mark all read endpoint returned status ${response.status}`);
      throw new Error('Company mark all read endpoint failed');
    }
    
    const data = await response.json();
    return;
  } catch (error) {
    logger.error('🏢 Error marking all company notifications as read:', error);
    throw error;
  }
};
