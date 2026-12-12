"use client";

import * as React from 'react';
import { logger } from '@/app/lib/logger';
import { useState, useEffect, useRef } from 'react';

// Module-level cache: prevent redundant notification fetches on every page mount
let _notifLastFetch = 0;
const NOTIF_REFETCH_INTERVAL = 30 * 1000; // 30 seconds
import { useRouter } from 'next/navigation';
import { BellIcon, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  type CandidateNotification 
} from '../app/services/notification/notificationApi';
import {
  fetchCompanyNotifications,
  markCompanyNotificationAsRead,
  markAllCompanyNotificationsAsRead,
  type CompanyNotification
} from '../app/services/notification/companyNotificationApi';
import { getCompanyNotificationUrl } from '../types/notifications';
import EnhancedNotificationItem from './EnhancedNotificationItem';
import { useNotificationEffects } from '../hooks/useNotificationEffects';
import { useRealtimeCompanyNotifications } from '../hooks/useRealtimeCompanyNotifications';
import { centralizedPollingService } from '../app/services/centralizedPollingService';

interface NotificationBellProps {
  userRole: string | null;
  isAuthenticated: boolean;
  firebaseUnreadCount?: number;
  className?: string;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  userRole,
  isAuthenticated,
  firebaseUnreadCount,
  className = ""
}) => {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<(CandidateNotification | CompanyNotification)[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessingClick, setIsProcessingClick] = useState(false);
  const [previousUnreadCount, setPreviousUnreadCount] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Notification effects hook
  const { playNotificationSound, showBrowserNotification, soundEnabled, toggleSound } = useNotificationEffects();

  // 🚀 Real-time notifications hook for company users
  const realtimeNotifications = useRealtimeCompanyNotifications();

  // Determine if this is a company user (employer, hr, company)
  const isCompanyUser = userRole && ['employer', 'hr', 'company'].includes(userRole);
  const displayUnreadCount = firebaseUnreadCount ?? unreadCount;

  // Merge real-time notifications with regular notifications for company users
  useEffect(() => {
    if (isCompanyUser && realtimeNotifications.notifications.length > 0) {
      logger.debug('🚀 Real-time notifications received:', realtimeNotifications.notifications);
      
      // Merge real-time notifications with existing notifications
      setNotifications(prev => {
        const existingIds = prev.map(n => String(n.id)); // Ensure string comparison
        const newRealtimeNotifications = realtimeNotifications.notifications
          .filter(n => !existingIds.includes(String(n.id)))
          .map(n => ({
            ...n,
            id: String(n.id), // Ensure consistent string ID type
          }));
        
        // Also check for duplicates based on job_application_id for application_received notifications
        const filteredNotifications = newRealtimeNotifications.filter(newNotif => {
          if (newNotif.type === 'application_received' && newNotif.job_application_id) {
            return !prev.some(existingNotif => 
              existingNotif.type === 'application_received' && 
              existingNotif.job_application_id === newNotif.job_application_id
            );
          }
          return true;
        });
        
        return [...filteredNotifications, ...prev];
      });
      
      // Use real-time unread count directly (not additive)
      const realTimeUnread = realtimeNotifications.unreadCount;
      if (realTimeUnread >= 0) {
        logger.debug('🚀 Setting unread count from real-time:', realTimeUnread);
        setUnreadCount(realTimeUnread);
        
        // Play sound and show browser notification for new real-time notifications
        if (realTimeUnread > previousUnreadCount) {
          playNotificationSound();
          
          // Show browser notification for the latest real-time notification
          const latestNotification = realtimeNotifications.notifications[0];
          if (latestNotification) {
            showBrowserNotification(
              latestNotification.title,
              {
                body: latestNotification.message,
                icon: '/favicon.ico',
                tag: latestNotification.id.toString()
              }
            );
          }
        }
        setPreviousUnreadCount(realTimeUnread);
      }
    }
  }, [isCompanyUser, realtimeNotifications.notifications, realtimeNotifications.unreadCount, playNotificationSound, showBrowserNotification, previousUnreadCount]);
  // Fetch notifications based on user role
  const fetchUserNotifications = async () => {
    if (!isAuthenticated || !userRole) {
      return;
    }

    _notifLastFetch = Date.now();
    try {
      setIsLoading(true);

      if (isCompanyUser) {
        // Fetch company notifications
        const response = await fetchCompanyNotifications(1, 20);
        
        logger.debug('🏢 Company notifications response:', response);
        if (response && response.data && Array.isArray(response.data)) {
          // For company users with real-time notifications, merge carefully to avoid duplicates
          if (realtimeNotifications.notifications.length > 0) {
            setNotifications(prev => {
              const existingIds = prev.map(n => String(n.id));
              const existingJobAppIds = prev
                .filter(n => n.type === 'application_received' && n.job_application_id)
                .map(n => n.job_application_id);
              
              const newApiNotifications = response.data
                .filter(n => {
                  const idExists = existingIds.includes(String(n.id));
                  const jobAppExists = n.type === 'application_received' && n.job_application_id && 
                                      existingJobAppIds.includes(n.job_application_id);
                  return !idExists && !jobAppExists;
                })
                .map(n => ({
                  ...n,
                  id: String(n.id),
                }));
              
              return [...prev, ...newApiNotifications];
            });
          } else {
            // No real-time notifications yet, use API data directly
            setNotifications(response.data.map(n => ({ ...n, id: String(n.id) })));
          }
          
          const newUnreadCount = response.meta.unread_count || 0;
          
          // Check for new notifications
          if (newUnreadCount > previousUnreadCount && previousUnreadCount > 0) {
            // New notification arrived
            playNotificationSound();
            
            // Show browser notification for the latest notification
            const latestNotification = response.data[0];
            if (latestNotification && !latestNotification.is_read) {
              showBrowserNotification(
                latestNotification.title,
                {
                  body: latestNotification.message,
                  icon: '/favicon.ico',
                  tag: latestNotification.id // Prevent duplicates
                }
              );
            }
          }
          
          setUnreadCount(newUnreadCount);
          setPreviousUnreadCount(newUnreadCount);
        } else {
          logger.error('🏢 Invalid company notifications response format:', response);
        }
      } else {
        // Fetch candidate notifications
        const response = await fetchNotifications(1, 20);
        
        if (response && response.data && Array.isArray(response.data)) {
          const formattedNotifications = response.data.map((notification: CandidateNotification) => ({
            ...notification,
            timestamp: new Date(notification.created_at).toLocaleString()
          }));
          
          setNotifications(formattedNotifications);
          setUnreadCount(response.meta.unread_count || 0);
          logger.debug('👤 Set notifications and unread count:', { count: response.data.length, unreadCount: response.meta.unread_count });
        } else {
          logger.error('👤 Invalid candidate notifications response format:', response);
        }
      }
    } catch (error) {
      logger.error('🔔 Failed to fetch notifications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Mark notification as read
  const handleMarkAsRead = async (id: string) => {
    try {
      if (isCompanyUser) {
        await markCompanyNotificationAsRead(id);
      } else {
        await markNotificationAsRead(id);
      }
      
      setNotifications(prev =>
        prev.map(notification =>
          notification.id === id ? { ...notification, is_read: true } : notification
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      logger.error('Failed to mark notification as read:', error);
    }
  };

  // Handle company notification clicks with navigation - FIXED VERSION
  const handleCompanyNotificationClick = async (notification: CompanyNotification) => {
    // Prevent multiple clicks during processing
    if (isProcessingClick) {
      logger.debug('🔄 Already processing a notification click, ignoring...');
      return;
    }

    setIsProcessingClick(true);
    logger.debug('🔔 Company notification clicked:', notification);
    logger.debug('🔔 Notification type:', notification.type);
    logger.debug('🔔 Job Application ID:', notification.job_application_id);
    logger.debug('🔔 User role:', userRole);
    logger.debug('🔔 Is company user:', isCompanyUser);
    
    // Close the dropdown immediately to prevent state issues
    setIsOpen(false);
    
    try {
      // Generate the URL for navigation - Navigate to Applications Tab only for job-related notifications
      const jobRelatedTypes = ['application_received', 'interview_scheduled', 'job_application_status'];
      const connectionTypes = ['connection_accepted', 'connection_request'];
      let url = '';
      
      if (jobRelatedTypes.includes(notification.type)) {
        // Navigate to company dashboard applications tab WITHOUT highlighting specific application
        // This ensures the Applications Tab opens showing all applications, not a specific detail view
        url = '/companies/dashboard?tab=applications';
        logger.debug('🔔 Job-related notification - Navigating to Applications Tab only:', url);
        logger.debug('🔔 Notification type:', notification.type);
      } else if (connectionTypes.includes(notification.type)) {
        // Special handling for connection notifications - use direct navigation
        logger.debug('🔔 Connection-related notification - Using direct navigation for reliable redirect');
        logger.debug('🔔 Notification type:', notification.type);
        logger.debug('🔔 Connection notification details:', {
          id: notification.id,
          type: notification.type,
          title: notification.title,
          message: notification.message,
          is_read: notification.is_read,
          created_at: notification.created_at,
          user_type: 'employer', // This is employer dashboard
          current_url: window.location.href
        });
        
        // Mark as read first
        if (!notification.is_read) {
          try {
            await handleMarkAsRead(notification.id);
            logger.debug('✅ Connection notification marked as read successfully');
          } catch (markReadError) {
            logger.warn('⚠️ Failed to mark connection notification as read:', markReadError);
          }
        }
        
        // Use router.push for client-side navigation (no full page reload)
        const connectionUrl = '/companies/dashboard?tab=connections';
        setIsOpen(false);
        setIsProcessingClick(false);
        router.push(connectionUrl);
        return; // Exit early
      } else {
        url = getCompanyNotificationUrl(notification);
        logger.debug('🔔 Non-job notification - Using default URL:', url);
      }
      
      logger.debug('🔔 Final navigation URL:', url);

      // Mark as read AFTER navigation URL is determined but BEFORE navigation
      // This prevents async race conditions
      if (!notification.is_read) {
        try {
          await handleMarkAsRead(notification.id);
          logger.debug('✅ Notification marked as read successfully');
        } catch (markReadError) {
          logger.warn('⚠️ Failed to mark notification as read, continuing with navigation:', markReadError);
          // Continue with navigation even if marking as read fails
        }
      }

      // Navigate using router.push with timeout protection
      logger.debug('🔔 Starting navigation with router.push...');
      
      // Create a promise that resolves after a timeout to prevent hanging
      const navigationWithTimeout = Promise.race([
        router.push(url),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Navigation timeout')), 5000)
        )
      ]);
      
      try {
        await navigationWithTimeout;
        logger.debug('🔔 Router.push completed successfully');
        
        // Additional feedback for job-related notifications
        if (jobRelatedTypes.includes(notification.type)) {
          logger.debug('✅ Employer navigated to Applications Tab - can now browse all applications');
          logger.debug('📋 Note: Application detail will NOT auto-open - employer must click to select');
          logger.debug('🎯 Notification type handled:', notification.type);
        }
        
        // Additional feedback for connection-related notifications
        if (connectionTypes.includes(notification.type)) {
          logger.debug('✅ Employer navigated to Connections Tab - can now see connection updates');
          logger.debug('🤝 Connection notification handled successfully');
          logger.debug('🎯 Notification type handled:', notification.type);
        }
        
      } catch (routerError) {
        logger.error('❌ Router.push failed or timed out, using window.location as fallback:', routerError);
        // Use window.location as fallback but with a delay to prevent blocking
        setTimeout(() => {
          window.location.href = url;
        }, 100);
        return;
      }
      
    } catch (error) {
      logger.error('❌ Failed to handle company notification click:', error);
      
      // Ensure dropdown stays closed even if there's an error
      setIsOpen(false);
      
      // Simple fallback navigation for critical errors
      if (notification.type === 'application_received' || notification.type === 'connection_accepted') {
        logger.debug('🔄 Attempting simple fallback navigation to company dashboard...');
        setTimeout(async () => {
          try {
            await router.push('/companies/dashboard');
          } catch (fallbackError) {
            logger.error('❌ Router fallback failed, using window.location:', fallbackError);
            window.location.href = '/companies/dashboard';
          }
        }, 200);
      }
    } finally {
      // Always reset processing state
      setIsProcessingClick(false);
    }
  };

  // Mark all notifications as read
  const handleMarkAllAsRead = async () => {
    try {
      if (isCompanyUser) {
        await markAllCompanyNotificationsAsRead();
      } else {
        await markAllNotificationsAsRead();
      }
      
      setNotifications(prev => prev.map(notification => ({ ...notification, is_read: true })));
      setUnreadCount(0);
    } catch (error) {
      logger.error('Failed to mark all notifications as read:', error);
    }
  };

  // Close dropdown if clicked outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Fetch notifications on mount and set up centralized polling
  useEffect(() => {
    logger.debug('🔔 NotificationBell useEffect triggered:', { isAuthenticated, userRole });
    
    if (!isAuthenticated || !userRole) {
      logger.debug('🔔 NotificationBell: Skipping fetch - missing requirements');
      return;
    }

    // ✅ Subscribe to centralized polling service (REPLACES manual 30-second polling)
    let unsubscribe: (() => void) | undefined;
    
    const pollingCallback = (data: any) => {
      const now = Date.now();
      if (now - _notifLastFetch < NOTIF_REFETCH_INTERVAL) {
        logger.debug('🔔 NotificationBell: Skipping poll fetch - recently fetched');
        return;
      }
      logger.debug('🔔 NotificationBell: Received notification update from centralized service');
      fetchUserNotifications();
    };

    logger.debug('📡 NotificationBell: Subscribing to centralized notifications polling');
    unsubscribe = centralizedPollingService.subscribe('notifications', pollingCallback);
    
    // Handle visibility changes for immediate refresh (with time guard)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        const now = Date.now();
        if (now - _notifLastFetch < NOTIF_REFETCH_INTERVAL) return;
        logger.debug('👁️ NotificationBell: Page became visible, refreshing notifications');
        fetchUserNotifications();
      }
    };

    // ✅ Handle instant refresh events with CONTROLLED burst mode (max 6 requests over 30 seconds)
    const handleInstantRefresh = (event: CustomEvent) => {
      logger.debug('🚀 NotificationBell: Instant refresh triggered:', event.detail);
      
      // Force immediate notification fetch
      fetchUserNotifications();
      
      // Trigger controlled burst mode for connection-related events
      if (event.detail.type === 'connection_accepted' || event.detail.triggeredBy === 'connection_accept') {
        logger.debug('🚀 Starting controlled burst mode for connection events');
        centralizedPollingService.startBurstMode('notifications', 'connection accepted');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('refresh-notifications', handleInstantRefresh as EventListener);
    
    return () => {
      if (unsubscribe) unsubscribe();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('refresh-notifications', handleInstantRefresh as EventListener);
    };
  }, [isAuthenticated, userRole, isCompanyUser]);

  // Fetch notifications when dropdown opens (ensures fresh data without fetching on every mount)
  useEffect(() => {
    if (isOpen && isAuthenticated && userRole) {
      fetchUserNotifications();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Conditional rendering to avoid hooks issue
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        className="relative p-1.5 sm:p-2 text-current hover:text-opacity-80 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 rounded-full cursor-pointer transition-all duration-200 hover:bg-black hover:bg-opacity-10"
        aria-label="View notifications"
      >
        <BellIcon className="h-5 w-5 sm:h-6 sm:w-6" />
        {displayUnreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 sm:h-5 sm:w-5 flex items-center justify-center animate-pulse"
                style={{fontSize: '8px'}}>
            {displayUnreadCount > 99 ? '99+' : displayUnreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Mobile backdrop */}
            <div 
              className="fixed inset-0 z-[1050] bg-black bg-opacity-25 sm:hidden"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="absolute right-0 mt-2 w-80 sm:w-80 lg:w-96 bg-white rounded-lg shadow-xl border border-gray-200 max-h-[70vh] sm:max-h-[80vh] overflow-hidden z-[1100]
                         sm:absolute sm:right-0 
                         max-[640px]:fixed max-[640px]:top-16 max-[640px]:right-2 max-[640px]:left-2 max-[640px]:w-auto"
          >
            <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center bg-gray-50">
              <h3 className="text-sm font-semibold text-gray-900">
                {isCompanyUser ? 'Company Notifications' : 'Notifications'}
                {displayUnreadCount > 0 && (
                  <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {displayUnreadCount} new
                  </span>
                )}
              </h3>
              <div className="flex items-center space-x-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    fetchUserNotifications();
                  }}
                  className="text-xs text-gray-500 hover:text-gray-700 font-medium transition-colors flex items-center p-1 rounded hover:bg-gray-200"
                  title="Refresh notifications"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
                {displayUnreadCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors px-2 py-1 rounded hover:bg-blue-50"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  className="text-xs text-gray-500 hover:text-gray-700 font-medium transition-colors p-1 rounded hover:bg-gray-200"
                  title={soundEnabled ? "Disable notification sounds" : "Enable notification sounds"}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSound();
                  }}
                >
                  {soundEnabled ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M9 12a1 1 0 01-.293-.707L5 8H2a1 1 0 00-1 1v6a1 1 0 001 1h3l3.707 3.293A1 1 0 0010 18V6a1 1 0 00-1.707-.707z" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H2a1 1 0 01-1-1V10a1 1 0 011-1h3.586l3.707-3.293A1 1 0 0110 6v12a1 1 0 01-1.707.707L5.586 15z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="max-h-[60vh] overflow-y-auto">
              {isLoading ? (
                <div className="px-4 py-8 text-center">
                  <div className="animate-spin h-5 w-5 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2"></div>
                  <p className="text-sm text-gray-500">Loading notifications...</p>
                </div>
              ) : notifications.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <BellIcon className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No notifications yet</p>
                  <p className="text-xs text-gray-400 mt-2">
                    {isCompanyUser ? 'Job applications will appear here' : 'Status updates will appear here'}
                  </p>
                </div>
              ) : (
                <>
                  <div className="bg-blue-50 px-4 py-2 border-b border-blue-100">
                    <p className="text-xs text-blue-600">
                      Showing {notifications.length} notification{notifications.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                  {notifications.map((notification) => {
                    // For candidate notifications, use the enhanced component
                    if (!isCompanyUser) {
                      return (
                        <EnhancedNotificationItem
                          key={notification.id}
                          notification={notification as CandidateNotification}
                          onMarkAsRead={handleMarkAsRead}
                        />
                      );
                    }

                    // For company notifications, use the existing layout
                    return (
                      <div
                        key={notification.id}
                        className={`px-4 py-3 border-b border-gray-100 transition-colors ${
                          isProcessingClick 
                            ? 'cursor-wait opacity-50' 
                            : 'cursor-pointer hover:bg-gray-50'
                        } ${
                          !notification.is_read ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                        }`}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          
                          if (isProcessingClick) {
                            logger.debug('🔄 Click ignored - already processing...');
                            return;
                          }
                          
                          logger.debug('🔔 Company notification div clicked, calling handler...');
                          handleCompanyNotificationClick(notification as CompanyNotification);
                        }}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{notification.title}</p>
                            <p className="text-xs text-gray-600 mt-1 line-clamp-2">{notification.message}</p>
                            
                            {/* Show job/candidate info for company users */}
                            {(notification as CompanyNotification).job_application ? (
                              <p className="text-xs text-blue-600 mt-1">
                                {(notification as CompanyNotification).job_application?.job_listing?.title} - {(notification as CompanyNotification).job_application?.candidate?.name}
                              </p>
                            ) : (
                              <p className="text-xs text-gray-400 mt-1">Job details not available</p>
                            )}
                            
                            <p className="text-xs text-gray-400 mt-1">
                              {new Date(notification.created_at).toLocaleString()}
                            </p>
                          </div>
                          {!notification.is_read && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full ml-2 mt-1 flex-shrink-0"></div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
