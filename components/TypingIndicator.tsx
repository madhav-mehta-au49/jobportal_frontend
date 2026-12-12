'use client';

import React, { useState, useEffect } from 'react';

interface TypingIndicatorProps {
  isTyping: boolean;
  userName?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const TypingIndicator: React.FC<TypingIndicatorProps> = ({
  isTyping,
  userName = 'Someone',
  className = '',
  size = 'md'
}) => {
  const [dotAnimation, setDotAnimation] = useState(0);

  useEffect(() => {
    if (!isTyping) return;

    const interval = setInterval(() => {
      setDotAnimation((prev) => (prev + 1) % 4);
    }, 500);

    return () => clearInterval(interval);
  }, [isTyping]);

  if (!isTyping) return null;

  const sizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  };

  const dotSizeClasses = {
    sm: 'w-1 h-1',
    md: 'w-1.5 h-1.5', 
    lg: 'w-2 h-2'
  };

  const renderDots = () => {
    return Array.from({ length: 3 }).map((_, index) => (
      <div
        key={index}
        className={`
          ${dotSizeClasses[size]} 
          rounded-full 
          bg-gray-400 
          mx-0.5
          ${index < dotAnimation ? 'opacity-100' : 'opacity-30'}
          transition-opacity duration-200
        `}
      />
    ));
  };

  return (
    <div className={`flex items-center space-x-1 text-gray-500 ${sizeClasses[size]} ${className}`}>
      <span className="italic">{userName} is typing</span>
      <div className="flex items-center">
        {renderDots()}
      </div>
    </div>
  );
};

// Compact version for chat bubbles
export const TypingBubble: React.FC<{
  isTyping: boolean;
  className?: string;
}> = ({ isTyping, className = '' }) => {
  const [dotAnimation, setDotAnimation] = useState(0);

  useEffect(() => {
    if (!isTyping) return;

    const interval = setInterval(() => {
      setDotAnimation((prev) => (prev + 1) % 4);
    }, 400);

    return () => clearInterval(interval);
  }, [isTyping]);

  if (!isTyping) return null;

  return (
    <div className={`flex items-end space-x-2 mb-2 ${className}`}>
      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
        <div className="w-2 h-2 bg-gray-400 rounded-full" />
      </div>
      <div className="bg-gray-100 rounded-2xl px-4 py-2 max-w-xs">
        <div className="flex items-center space-x-1">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className={`
                w-2 h-2 
                rounded-full 
                bg-gray-400 
                ${index < dotAnimation ? 'opacity-100 animate-bounce' : 'opacity-30'}
                transition-all duration-200
              `}
              style={{
                animationDelay: `${index * 100}ms`,
                animationDuration: '600ms'
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default TypingIndicator;
