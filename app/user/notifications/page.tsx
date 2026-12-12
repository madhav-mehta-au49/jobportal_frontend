'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { logger } from '@/app/lib/logger';
import { 
  Bell, 
  CheckCircle, 
  Filter,
  Search,
  MoreVertical,
  Trash2,
  Archive,
  Eye
} from 'lucide-react';
import { 
  fetchNotifications, 
  markNotificationAsRead, 
  markAllNotificationsAsRead,
  type CandidateNotification 
} from '../../services/notification/notificationApi';
import EnhancedNotificationItem from '../../../components/EnhancedNotificationItem';
import { NotificationType } from '../../../types/notifications';

const NotificationCenter: React.FC = () => {
  const [notifications, setNotifications] = useState<CandidateNotification[]>([]);
  const [filteredNotifications, setFilteredNotifications] = useState<CandidateNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [showOnlyUnread, setShowOnlyUnread] = useState(false);
  const [selectedNotifications, setSelectedNotifications] = useState<Set<string>>(new Set());

  // Load notifications
  const loadNotifications = async () => {
    try {
      setLoading(true);
      const response = await fetchNotifications(1, 100); // Load more notifications for the center
      setNotifications(response.data);
    } catch (error) {
      logger.error('Failed to load notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter notifications
  useEffect(() => {
    let filtered = notifications;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(notification =>
        notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        notification.message.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by type
    if (filterType !== 'all') {
      filtered = filtered.filter(notification => notification.type === filterType);
    }

    // Filter by read status
    if (showOnlyUnread) {
      filtered = filtered.filter(notification => !notification.is_read);
    }

    setFilteredNotifications(filtered);
  }, [notifications, searchTerm, filterType, showOnlyUnread]);

  // Handle mark as read
  const handleMarkAsRead = async (id: string) => {
    try {
      await markNotificationAsRead(id);
      setNotifications(prev =>
        prev.map(notification =>
          notification.id === id ? { ...notification, is_read: true } : notification
        )
      );
    } catch (error) {
      logger.error('Failed to mark notification as read:', error);
    }
  };

  // Handle mark all as read
  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications(prev => prev.map(notification => ({ ...notification, is_read: true })));
    } catch (error) {
      logger.error('Failed to mark all notifications as read:', error);
    }
  };

  // Toggle notification selection
  const toggleNotificationSelection = (id: string) => {
    const newSelected = new Set(selectedNotifications);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedNotifications(newSelected);
  };

  // Select all notifications
  const selectAll = () => {
    setSelectedNotifications(new Set(filteredNotifications.map(n => n.id)));
  };

  // Clear selection
  const clearSelection = () => {
    setSelectedNotifications(new Set());
  };

  // Get notification type options for filter
  const getNotificationTypes = () => {
    const types = new Set(notifications.map(n => n.type));
    return Array.from(types);
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  // Memoize unread count to avoid filtering on every render
  const unreadCount = useMemo(() => notifications.filter(n => !n.is_read).length, [notifications]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Bell className="w-8 h-8 text-blue-600" />
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Notification Center</h1>
                  <p className="text-sm text-gray-500">
                    {unreadCount} unread of {notifications.length} total
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={loadNotifications}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                >
                  Refresh
                </button>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                  >
                    Mark All Read
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Filters and Search */}
          <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
              <div className="flex items-center space-x-4">
                {/* Search */}
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search notifications..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 w-64 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Type Filter */}
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Types</option>
                  {getNotificationTypes().map(type => (
                    <option key={type} value={type}>
                      {type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center space-x-4">
                {/* Unread filter */}
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={showOnlyUnread}
                    onChange={(e) => setShowOnlyUnread(e.target.checked)}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">Unread only</span>
                </label>

                {/* Bulk actions */}
                {selectedNotifications.size > 0 && (
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600">
                      {selectedNotifications.size} selected
                    </span>
                    <button
                      onClick={clearSelection}
                      className="px-2 py-1 text-xs text-gray-600 hover:text-gray-800"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Notifications List */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin h-8 w-8 border-2 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-gray-500">Loading notifications...</p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="p-8 text-center">
              <Bell className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchTerm || filterType !== 'all' || showOnlyUnread 
                  ? 'No notifications match your filters' 
                  : 'No notifications yet'
                }
              </h3>
              <p className="text-gray-500">
                {searchTerm || filterType !== 'all' || showOnlyUnread
                  ? 'Try adjusting your search or filters'
                  : 'Notifications will appear here when you receive them'
                }
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredNotifications.map((notification) => (
                <div key={notification.id} className="relative">
                  {/* Checkbox for bulk actions */}
                  <div className="absolute left-2 top-1/2 transform -translate-y-1/2 z-10">
                    <input
                      type="checkbox"
                      checked={selectedNotifications.has(notification.id)}
                      onChange={() => toggleNotificationSelection(notification.id)}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                  
                  {/* Notification Item */}
                  <div className="pl-10">
                    <EnhancedNotificationItem
                      notification={notification}
                      onMarkAsRead={handleMarkAsRead}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {filteredNotifications.length > 0 && (
          <div className="mt-6 flex items-center justify-between text-sm text-gray-500">
            <div>
              Showing {filteredNotifications.length} of {notifications.length} notifications
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={selectAll}
                className="text-blue-600 hover:text-blue-800"
              >
                Select all
              </button>
              <button
                onClick={clearSelection}
                className="text-gray-600 hover:text-gray-800"
              >
                Clear selection
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationCenter;
