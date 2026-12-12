'use client';

import React from 'react';

interface OnlineStatusIndicatorProps {
  isOnline: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showText?: boolean;
  lastSeen?: string;
}

export const OnlineStatusIndicator: React.FC<OnlineStatusIndicatorProps> = ({
  isOnline,
  size = 'sm',
  className = '',
  showText = false,
  lastSeen
}) => {
  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4'
  };

  const formatLastSeen = (timestamp?: string): string => {
    if (!timestamp) return '';
    
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = (now.getTime() - date.getTime()) / (1000 * 60);

    if (diffInMinutes < 1) return 'Active now';
    if (diffInMinutes < 60) return `Active ${Math.floor(diffInMinutes)}m ago`;
    if (diffInMinutes < 1440) return `Active ${Math.floor(diffInMinutes / 60)}h ago`;
    if (diffInMinutes < 10080) return `Active ${Math.floor(diffInMinutes / 1440)}d ago`;
    return `Last seen ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  };

  if (showText) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <div
          className={`
            ${sizeClasses[size]} 
            rounded-full 
            ${isOnline ? 'bg-green-500' : 'bg-gray-400'}
            animate-pulse
          `}
        />
        <span className="text-xs text-gray-600">
          {isOnline ? 'Active now' : formatLastSeen(lastSeen)}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`
        ${sizeClasses[size]} 
        rounded-full 
        border-2 
        border-white 
        ${isOnline ? 'bg-green-500' : 'bg-gray-400'}
        ${className}
      `}
      title={isOnline ? 'Online' : formatLastSeen(lastSeen)}
    />
  );
};

export default OnlineStatusIndicator;
