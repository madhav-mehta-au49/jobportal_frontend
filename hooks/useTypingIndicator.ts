'use client';

import { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import userStatusService from '@/app/services/userStatusService';
import { webSocketService } from '@/app/services/webSocketService';

export const useTypingIndicator = (connectionId: number) => {
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Start typing indicator
  const startTyping = () => {
    if (!isTyping) {
      setIsTyping(true);
      userStatusService.setTypingIndicator(connectionId, true);
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set timeout to stop typing after 3 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      stopTyping();
    }, 3000);
  };

  // Stop typing indicator
  const stopTyping = () => {
    if (isTyping) {
      setIsTyping(false);
      userStatusService.setTypingIndicator(connectionId, false);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
  };

  // Poll for other user's typing status and listen for WebSocket events
  useEffect(() => {
    const pollTypingStatus = async () => {
      // Skip polling if WebSocket is connected (it will handle real-time updates)
      if (webSocketService.isConnected()) return;
      
      try {
        const typingStatus = await userStatusService.getTypingStatus(connectionId);
        setOtherUserTyping(typingStatus?.is_typing || false);
      } catch (error) {
        logger.error('Failed to check typing status:', error);
      }
    };

    // WebSocket event listener for typing indicators
    const handleTypingIndicator = (payload: any) => {
      if (payload.connection_id === connectionId) {
        setOtherUserTyping(payload.is_typing);
      }
    };

    // Register WebSocket listener
    webSocketService.on('typingIndicator', handleTypingIndicator);

    // Poll every 2 seconds (fallback when WebSocket is not available)
    pollingIntervalRef.current = setInterval(pollTypingStatus, 2000);

    return () => {
      // Cleanup WebSocket listener
      webSocketService.off('typingIndicator', handleTypingIndicator);
      
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [connectionId]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTyping();
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  return {
    isTyping,
    otherUserTyping,
    startTyping,
    stopTyping
  };
};

export default useTypingIndicator;
