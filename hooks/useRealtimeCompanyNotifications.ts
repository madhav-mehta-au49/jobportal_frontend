// React hook for real-time company notifications
import { useEffect, useState } from 'react';
import { logger } from '@/app/lib/logger';
import { realtimeCompanyNotificationService, CompanyNotification } from '@/app/services/realtimeCompanyNotificationService';
import { useUser } from '@/app/user/contexts/UserContext';
import { useToast } from '@/app/components/Toast';
import { getCompanyUnreadNotificationsCount } from '@/app/services/notification/companyNotificationApi';

interface UseRealtimeCompanyNotificationsResult {
  notifications: CompanyNotification[];
  unreadCount: number;
  isActive: boolean;
  clearNotifications: () => void;
  markAsRead: (notificationId: number) => void;
}

export const useRealtimeCompanyNotifications = (): UseRealtimeCompanyNotificationsResult => {
  const [notifications, setNotifications] = useState<CompanyNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { userRole, isAuthenticated } = useUser();
  const { addToast } = useToast();

  useEffect(() => {
    // Only initialize for employers
    if (!isAuthenticated || userRole !== 'employer') {
      logger.debug('🔔 Skipping real-time notifications - not an authenticated employer', { isAuthenticated, userRole });
      return;
    }

    const isAuth = localStorage.getItem('isAuthenticated') === 'true';
    const userId = localStorage.getItem('userId');
    if (!isAuth || !userId) {
      logger.debug('🔔 Skipping real-time notifications - missing auth data');
      return;
    }

    logger.debug('🔔 Initializing real-time notifications for employer:', userId);
    
    // IMPORTANT: Clear any existing state to prevent fake counts
    setNotifications([]);
    setUnreadCount(0);
    
    // Fetch the REAL initial unread count from backend
    getCompanyUnreadNotificationsCount().then(realUnreadCount => {
      logger.debug('🔔 Setting initial REAL unread count:', realUnreadCount);
      setUnreadCount(realUnreadCount);
    }).catch(error => {
      logger.error('Failed to fetch initial unread count:', error);
      setUnreadCount(0);
    });
    
    // Initialize the real-time service (auth via httpOnly cookies)
    realtimeCompanyNotificationService.initialize(parseInt(userId), userRole);

    // Subscribe to real-time notifications
    const unsubscribe = realtimeCompanyNotificationService.onNotification((notification) => {
      logger.debug('🔔 Hook: Received real-time notification:', notification);

      // Add to notifications list
      setNotifications(prev => {
        // Check if notification already exists to avoid duplicates (by ID)
        const idExists = prev.some(n => String(n.id) === String(notification.id));
        if (idExists) {
          return prev;
        }
        
        // For application_received notifications, also check job_application_id to prevent functional duplicates
        if (notification.type === 'application_received' && notification.job_application_id) {
          const jobAppExists = prev.some(n => 
            n.type === 'application_received' && 
            n.job_application_id === notification.job_application_id
          );
          if (jobAppExists) {
            logger.debug('🔔 Duplicate job application notification prevented:', notification.job_application_id);
            return prev;
          }
        }
        
        return [notification, ...prev].slice(0, 20); // Keep last 20 notifications
      });

      // Fetch real unread count from backend instead of incrementing locally
      getCompanyUnreadNotificationsCount().then(realUnreadCount => {
        logger.debug('🔔 Setting real unread count:', realUnreadCount);
        setUnreadCount(realUnreadCount);
      }).catch(error => {
        logger.error('Failed to fetch real unread count:', error);
      });

      // Show toast notification for job applications
      if (notification.type === 'application_received') {
        const candidateName = notification.candidate_name || 'Someone';
        const jobTitle = notification.job_title || 'a position';
        
        addToast({
          type: 'info',
          title: '📝 New Job Application',
          message: `${candidateName} applied for ${jobTitle}`,
          duration: 8000
        });
      }
    });

    // Cleanup function
    return () => {
      unsubscribe();
      realtimeCompanyNotificationService.cleanup();
    };
  }, [isAuthenticated, userRole, addToast]);

  const clearNotifications = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

  const markAsRead = (notificationId: number) => {
    setNotifications(prev =>
      prev.map(notification =>
        notification.id === notificationId
          ? { ...notification, is_read: true }
          : notification
      )
    );
    
    // Decrement unread count
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  return {
    notifications,
    unreadCount,
    isActive: realtimeCompanyNotificationService.isActive(),
    clearNotifications,
    markAsRead
  };
};
