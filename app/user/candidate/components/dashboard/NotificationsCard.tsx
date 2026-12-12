'use client';

import React, { useState, useEffect, useMemo } from "react";
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { 
  Bell, 
  Users, 
  Briefcase, 
  Calendar, 
  MessageCircle, 
  ChevronRight,
  CheckCircle
} from 'lucide-react';
import { 
  fetchNotifications, 
  markNotificationAsRead,
  type CandidateNotification 
} from '../../../../services/notification/notificationApi';
import { getTimeAgo, getNotificationUrl } from '../../../../../types/notifications';

interface NotificationsCardProps {
  className?: string;
}

export default function NotificationsCard({ className = "" }: NotificationsCardProps) {
  const router = useRouter();
  const [notifications, setNotifications] = useState<CandidateNotification[]>([]);
  const [loading, setLoading] = useState(true);

  // Load recent notifications
  useEffect(() => {
    const loadRecentNotifications = async () => {
      try {
        setLoading(true);
        const response = await fetchNotifications(1, 5); // Load latest 5 notifications
        setNotifications(response.data);
      } catch (error) {
        logger.error('Failed to load notifications:', error);
      } finally {
        setLoading(false);
      }
    };

    loadRecentNotifications();
  }, []);

  // Get notification icon
  const getIcon = (type: string) => {
    const iconClass = "w-4 h-4";
    
    switch (type) {
      case 'connection_request':
      case 'connection_accepted':
      case 'connection_rejected':
        return <Users className={`${iconClass} text-blue-500`} />;
      case 'job_application_status':
      case 'job_application_reviewed':
      case 'job_application_hired':
      case 'job_application_rejected':
        return <Briefcase className={`${iconClass} text-green-500`} />;
      case 'interview_scheduled':
      case 'interview_updated':
      case 'interview_reminder':
        return <Calendar className={`${iconClass} text-purple-500`} />;
      case 'message_received':
        return <MessageCircle className={`${iconClass} text-indigo-500`} />;
      default:
        return <Bell className={`${iconClass} text-gray-500`} />;
    }
  };

  // Handle notification click
  const handleNotificationClick = async (notification: CandidateNotification) => {
    // Mark as read if not already read
    if (!notification.is_read) {
      try {
        await markNotificationAsRead(notification.id);
        setNotifications(prev =>
          prev.map(n =>
            n.id === notification.id ? { ...n, is_read: true } : n
          )
        );
      } catch (error) {
        logger.error('Failed to mark notification as read:', error);
      }
    }

    // Navigate to relevant page
    const url = getNotificationUrl(notification);
    router.push(url);
  };

  // Memoize unread count to avoid filtering on every render
  const unreadCount = useMemo(() => notifications.filter(n => !n.is_read).length, [notifications]);

  return (
    <section className={`bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-6 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-8 h-8 bg-purple-100 text-purple-600 rounded-full">
            <Bell className="w-5 h-5" />
          </span>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Notifications</h2>
          {unreadCount > 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
              {unreadCount} new
            </span>
          )}
        </div>
        <button
          onClick={() => router.push('/user/notifications')}
          className="text-purple-600 hover:text-purple-700 text-sm font-medium flex items-center gap-1 transition-colors"
        >
          View All
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                <div className="flex-1">
                  <div className="h-3 bg-gray-200 rounded mb-1"></div>
                  <div className="h-2 bg-gray-200 rounded w-3/4"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-6">
          <Bell className="w-8 h-8 text-gray-300 mx-auto mb-2" />
          <p className="text-gray-500 text-sm">No notifications yet</p>
          <p className="text-gray-400 text-xs mt-1">
            You'll see updates about your applications and connections here
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              onClick={() => handleNotificationClick(notification)}
              className={`
                p-3 rounded-lg cursor-pointer transition-all duration-200 hover:bg-gray-50 dark:hover:bg-gray-700 group
                ${!notification.is_read ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800' : 'border border-gray-100 dark:border-gray-700'}
              `}
            >
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0 mt-0.5">
                  {getIcon(notification.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className={`text-sm font-medium text-gray-900 dark:text-white truncate ${!notification.is_read ? 'font-semibold' : ''}`}>
                      {notification.title}
                    </p>
                    <div className="flex items-center space-x-2 ml-2">
                      {!notification.is_read && (
                        <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0"></div>
                      )}
                      <ChevronRight className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                    </div>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 truncate">
                    {notification.message}
                  </p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-gray-400">
                      {getTimeAgo(notification.created_at)}
                    </span>
                    {/* Show job/connection context */}
                    {notification.job_application?.job_listing && (
                      <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                        {notification.job_application.job_listing.title}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <button 
        onClick={() => router.push('/user/notifications')}
        className="mt-4 w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium text-sm"
      >
        View All Notifications
      </button>
    </section>
  );
}
