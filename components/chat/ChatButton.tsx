'use client';

import React, { useState, useEffect } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ChatButtonProps {
  onClick?: () => void;
  unreadCount?: number;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  isAuthenticated?: boolean;
  userRole?: string;
}

const ChatButton: React.FC<ChatButtonProps> = ({
  onClick,
  unreadCount = 0,
  className = "",
  size = 'md',
  position = 'bottom-right',
  isAuthenticated,
  userRole
}) => {
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');

  // Authentication check if not provided via props
  useEffect(() => {
    if (isAuthenticated !== undefined && userRole) {
      setCurrentUserRole(userRole);
      return;
    }
    
    const savedUserId = localStorage.getItem('userId');
    const savedUserRole = localStorage.getItem('userRole');
    
    if (savedUserId && savedUserRole) {
      setCurrentUserId(parseInt(savedUserId));
      setCurrentUserRole(savedUserRole);
    }
  }, [isAuthenticated, userRole]);

  // Don't render if user is not authenticated
  const shouldShow = isAuthenticated !== undefined 
    ? isAuthenticated && (userRole === 'candidate' || userRole === 'employer')
    : currentUserId && (currentUserRole === 'candidate' || currentUserRole === 'employer');

  if (!shouldShow) {
    return null;
  }

  // Size configurations
  const sizeClasses = {
    sm: 'w-10 h-10',
    md: 'w-12 h-12 sm:w-14 sm:h-14',
    lg: 'w-14 h-14 sm:w-16 sm:h-16'
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5 sm:w-6 sm:h-6',
    lg: 'w-6 h-6 sm:w-7 sm:h-7'
  };

  // Position configurations
  const positionClasses = {
    'bottom-right': 'bottom-4 right-4 sm:bottom-6 sm:right-6',
    'bottom-left': 'bottom-4 left-4 sm:bottom-6 sm:left-6',
    'top-right': 'top-4 right-4 sm:top-6 sm:right-6',
    'top-left': 'top-4 left-4 sm:top-6 sm:left-6'
  };

  return (
    <div className={`fixed ${positionClasses[position]} z-50 ${className}`}>
      <Button
        onClick={onClick}
        className={`${sizeClasses[size]} rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 active:scale-95`}
        aria-label="Open messaging"
      >
        <MessageCircle className={iconSizes[size]} />
        
        {/* Unread Count Badge */}
        {unreadCount > 0 && (
          <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center font-bold border-2 border-white shadow-md">
            <span className="text-xs">{Math.min(unreadCount, 99)}</span>
          </div>
        )}
      </Button>
    </div>
  );
};

export default ChatButton;