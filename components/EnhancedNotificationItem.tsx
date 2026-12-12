'use client';

import React, { memo } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Users, 
  Briefcase, 
  Calendar, 
  MessageCircle, 
  Eye, 
  Star, 
  Bell,
  ExternalLink,
  CheckCircle,
  XCircle,
  Clock,
  Building,
  GraduationCap
} from 'lucide-react';
import { 
  CandidateNotification, 
  NotificationType,
  getNotificationColors,
  getTimeAgo,
  getNotificationUrl
} from '@/types/notifications';

interface EnhancedNotificationItemProps {
  notification: CandidateNotification;
  onMarkAsRead: (id: string) => void;
  onNotificationClick?: (notification: CandidateNotification) => void;
}

const EnhancedNotificationItem: React.FC<EnhancedNotificationItemProps> = ({
  notification,
  onMarkAsRead,
  onNotificationClick
}) => {
  const router = useRouter();
  const colors = getNotificationColors(notification.type as NotificationType);
  const timeAgo = getTimeAgo(notification.created_at);

  // Get the appropriate icon
  const getIcon = () => {
    const iconClass = `w-5 h-5 ${colors.color}`;
    
    switch (notification.type) {
      case 'connection_request':
      case 'connection_accepted':
      case 'connection_rejected':
        return <Users className={iconClass} />;
      case 'job_application_status':
      case 'job_application_reviewed':
      case 'job_application_hired':
      case 'job_application_rejected':
        return <Briefcase className={iconClass} />;
      case 'interview_scheduled':
      case 'interview_updated':
      case 'interview_reminder':
        return <Calendar className={iconClass} />;
      case 'message_received':
        return <MessageCircle className={iconClass} />;
      case 'profile_viewed':
        return <Eye className={iconClass} />;
      case 'job_recommendation':
        return <Star className={iconClass} />;
      case 'campus_drive_alert':
        return <GraduationCap className={iconClass} />;
      default:
        return <Bell className={iconClass} />;
    }
  };

  // Get status icon for job applications
  const getStatusIcon = () => {
    if (notification.type === 'job_application_hired') {
      return <CheckCircle className="w-4 h-4 text-green-600" />;
    }
    if (notification.type === 'job_application_rejected') {
      return <XCircle className="w-4 h-4 text-red-600" />;
    }
    if (notification.type === 'interview_scheduled') {
      return <Clock className="w-4 h-4 text-purple-600" />;
    }
    return null;
  };

  // Handle notification click
  const handleNotificationClick = () => {
    // Mark as read if not already read
    if (!notification.is_read) {
      onMarkAsRead(notification.id);
    }

    // Custom click handler
    if (onNotificationClick) {
      onNotificationClick(notification);
      return;
    }

    // Navigate to appropriate page
    const url = getNotificationUrl(notification);
    if (url.startsWith('http')) {
      window.open(url, '_blank');
    } else {
      router.push(url);
    }
  };

  // Get company/job information
  const getJobInfo = () => {
    if (notification.job_application?.job_listing) {
      const job = notification.job_application.job_listing;
      return (
        <div className="flex items-center space-x-2 mt-1">
          {job.company?.logo ? (
            <img 
              src={job.company.logo} 
              alt={job.company.name}
              className="w-4 h-4 rounded object-cover"
            />
          ) : (
            <Building className="w-4 h-4 text-gray-400" />
          )}
          <span className="text-xs text-gray-600 truncate">
            {job.title} at {job.company?.name || 'Company'}
          </span>
        </div>
      );
    }
    return null;
  };

  // Get connection information
  const getConnectionInfo = () => {
    if (notification.connection?.other_user) {
      const user = notification.connection.other_user;
      return (
        <div className="flex items-center space-x-2 mt-1">
          {user.profile_image ? (
            <img 
              src={user.profile_image} 
              alt={user.name}
              className="w-4 h-4 rounded-full object-cover"
            />
          ) : (
            <Users className="w-4 h-4 text-gray-400" />
          )}
          <span className="text-xs text-gray-600 truncate">
            {user.name} ({user.role})
          </span>
        </div>
      );
    }
    return null;
  };

  return (
    <div
      onClick={handleNotificationClick}
      className={`
        relative p-4 cursor-pointer hover:bg-gray-50 transition-all duration-200
        border-b border-gray-100 group
        ${!notification.is_read ? `${colors.bgColor} border-l-4 ${colors.borderColor}` : ''}
      `}
    >
      <div className="flex items-start space-x-3">
        {/* Icon */}
        <div className={`
          flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center
          ${colors.bgColor} ${colors.borderColor} border
        `}>
          {getIcon()}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              {/* Title with status icon */}
              <div className="flex items-center space-x-2">
                <h4 className={`
                  text-sm font-medium text-gray-900 truncate
                  ${!notification.is_read ? 'font-semibold' : ''}
                `}>
                  {notification.title}
                </h4>
                {getStatusIcon()}
              </div>

              {/* Message */}
              <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                {notification.message}
              </p>

              {/* Job/Connection Info */}
              {getJobInfo()}
              {getConnectionInfo()}

              {/* Time and read status */}
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs text-gray-500">
                  {timeAgo}
                </span>
                <div className="flex items-center space-x-2">
                  {!notification.is_read && (
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  )}
                  <ExternalLink className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick action overlay for unread */}
      {!notification.is_read && (
        <div className="absolute top-2 right-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onMarkAsRead(notification.id);
            }}
            className="p-1 hover:bg-gray-200 rounded-full transition-colors"
            title="Mark as read"
          >
            <CheckCircle className="w-4 h-4 text-gray-400 hover:text-green-600" />
          </button>
        </div>
      )}
    </div>
  );
};

// Custom comparison function for React.memo
const arePropsEqual = (prevProps: EnhancedNotificationItemProps, nextProps: EnhancedNotificationItemProps): boolean => {
  const prevNotif = prevProps.notification;
  const nextNotif = nextProps.notification;
  
  return (
    prevNotif.id === nextNotif.id &&
    prevNotif.is_read === nextNotif.is_read &&
    prevNotif.title === nextNotif.title &&
    prevNotif.message === nextNotif.message &&
    prevProps.onMarkAsRead === nextProps.onMarkAsRead &&
    prevProps.onNotificationClick === nextProps.onNotificationClick
  );
};

export default memo(EnhancedNotificationItem, arePropsEqual);
