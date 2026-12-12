'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { MessageCircle, X, Minimize2, Maximize2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import LinkedInMessaging from './LinkedInMessaging';
import LinkedInChatWindow from './LinkedInChatWindow';
import { connectionService, type Connection } from '@/app/services/connectionService';
import { centralizedPollingService } from '@/app/services/centralizedPollingService';

interface FloatingChat {
  id: number;
  connection: Connection;
  isMinimized: boolean;
}

interface LinkedInFloatingChatProps {
  className?: string;
}

export const LinkedInFloatingChat: React.FC<LinkedInFloatingChatProps> = ({
  className = ''
}) => {
  const [isMainChatOpen, setIsMainChatOpen] = useState(false);
  const [isMainChatMinimized, setIsMainChatMinimized] = useState(false);
  const [floatingChats, setFloatingChats] = useState<FloatingChat[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [isMobile, setIsMobile] = useState(false);
  const [showConnectionList, setShowConnectionList] = useState(false);

  useEffect(() => {
    // Check if mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Subscribe to centralized polling service for connections data
  useEffect(() => {
    logger.debug('📡 LinkedInFloatingChat: Subscribing to centralized polling service');
    
    const unsubscribe = centralizedPollingService.subscribe('connections', (connectionsData) => {
      logger.debug('📊 LinkedInFloatingChat: Received connections data from centralized service', connectionsData);
      
      if (connectionsData && connectionsData.accepted) {
        // Extract only accepted connections for chat
        const acceptedConnections = connectionsData.accepted || [];
        setConnections(acceptedConnections);
      }
    });

    // Cleanup subscription on unmount
    return () => {
      logger.debug('🔌 LinkedInFloatingChat: Unsubscribing from centralized polling service');
      unsubscribe();
    };
  }, []);

  // Listen for chat open events
  useEffect(() => {
    const handleChatOpen = (event: CustomEvent) => {
      const { connectionId } = event.detail;
      const connection = connections.find(c => c.id === connectionId);
      if (connection) {
        openFloatingChat(connection);
      }
    };

    window.addEventListener('openFloatingChat' as any, handleChatOpen);
    return () => window.removeEventListener('openFloatingChat' as any, handleChatOpen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connections]);

  const openMainChat = () => {
    if (isMobile) {
      // On mobile, open full screen
      setIsMainChatOpen(true);
      setIsMainChatMinimized(false);
    } else {
      // On desktop, show connection list first
      setShowConnectionList(true);
    }
  };

  const openFloatingChat = (connection: Connection) => {
    const existingChat = floatingChats.find(chat => chat.id === connection.id);
    
    if (existingChat) {
      // Maximize existing chat
      setFloatingChats(prev => 
        prev.map(chat => 
          chat.id === connection.id 
            ? { ...chat, isMinimized: false }
            : chat
        )
      );
    } else {
      // Create new floating chat
      const newChat: FloatingChat = {
        id: connection.id,
        connection,
        isMinimized: false
      };
      
      if (isMobile) {
        // On mobile, replace existing chats
        setFloatingChats([newChat]);
        setIsMainChatOpen(false);
      } else {
        // On desktop, add to existing chats (max 3)
        setFloatingChats(prev => {
          const newChats = [...prev, newChat];
          return newChats.slice(-3); // Keep only last 3 chats
        });
      }
      setShowConnectionList(false);
    }
  };

  const minimizeFloatingChat = (chatId: number) => {
    setFloatingChats(prev => 
      prev.map(chat => 
        chat.id === chatId 
          ? { ...chat, isMinimized: true }
          : chat
      )
    );
  };

  const maximizeFloatingChat = (chatId: number) => {
    setFloatingChats(prev => 
      prev.map(chat => 
        chat.id === chatId 
          ? { ...chat, isMinimized: false }
          : chat
      )
    );
  };

  const closeFloatingChat = (chatId: number) => {
    setFloatingChats(prev => prev.filter(chat => chat.id !== chatId));
  };

  const getUserInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getOtherUser = (connection: Connection) => {
    if (connection.other_user) {
      return {
        name: connection.other_user.name || 'Unknown User',
        role: connection.other_user.role
      };
    }
    
    const currentUserId = parseInt(localStorage.getItem('userId') || '0');
    if (connection.sender_id === currentUserId) {
      return {
        name: connection.receiver?.name || 'Unknown User',
        role: connection.receiver_role
      };
    } else {
      return {
        name: connection.sender?.name || 'Unknown User',
        role: connection.sender_role
      };
    }
  };

  return (
    <div className={`fixed bottom-0 right-0 z-40 ${className}`}>
      {/* Main Chat Window */}
      {isMainChatOpen && (
        <LinkedInMessaging
          isPopup={true}
          onClose={() => setIsMainChatOpen(false)}
          onMinimize={() => {
            setIsMainChatMinimized(true);
            setIsMainChatOpen(false);
          }}
        />
      )}

      {/* Connection List Popup */}
      {showConnectionList && !isMobile && (
        <div className="fixed bottom-4 right-4 w-80 bg-white rounded-lg shadow-2xl border border-gray-200 z-50 max-h-96">
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Start a conversation</h3>
            <Button
              onClick={() => setShowConnectionList(false)}
              variant="ghost"
              size="sm"
              className="p-1.5 h-auto"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="max-h-72 overflow-y-auto">
            {connections.slice(0, 8).map(connection => {
              const otherUser = getOtherUser(connection);
              return (
                <div
                  key={connection.id}
                  onClick={() => openFloatingChat(connection)}
                  className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                >
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src="/api/placeholder/40/40" />
                        <AvatarFallback className="bg-blue-100 text-blue-700 font-semibold text-sm">
                          {getUserInitials(otherUser.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm text-gray-900 truncate">{otherUser.name}</h4>
                      <p className="text-xs text-gray-600 capitalize">{otherUser.role}</p>
                      {(connection.unread_count || 0) > 0 && (
                        <div className="inline-flex items-center mt-1">
                          <div className="bg-blue-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                            {connection.unread_count}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          
          {connections.length === 0 && (
            <div className="p-8 text-center text-gray-500">
              <MessageCircle className="w-8 h-8 mx-auto mb-2 text-gray-300" />
              <p className="text-sm">No connections yet</p>
            </div>
          )}
        </div>
      )}

      {/* Floating Chat Windows */}
      {floatingChats.map((chat, index) => (
        <div
          key={chat.id}
          style={{
            right: isMobile ? 0 : `${index * 20 + 16}px`,
            zIndex: 1000 + index
          }}
          className="fixed bottom-0"
        >
          <LinkedInChatWindow
            connectionId={chat.id}
            isMinimized={chat.isMinimized}
            onMinimize={() => minimizeFloatingChat(chat.id)}
            onClose={() => closeFloatingChat(chat.id)}
            onMaximize={() => maximizeFloatingChat(chat.id)}
            isMobile={isMobile}
          />
        </div>
      ))}

      {/* Main Chat Button */}
      {!isMainChatOpen && !showConnectionList && (
        <div className="fixed bottom-4 right-4 z-30">
          {/* Minimized Main Chat Tab */}
          {isMainChatMinimized && (
            <div
              onClick={() => {
                setIsMainChatOpen(true);
                setIsMainChatMinimized(false);
              }}
              className="mb-2 bg-white rounded-t-lg shadow-lg border border-gray-200 px-4 py-2 cursor-pointer hover:shadow-xl transition-shadow"
            >
              <div className="flex items-center space-x-2">
                <MessageCircle className="w-4 h-4 text-blue-600" />
                <span className="text-sm font-medium text-gray-900">Messaging</span>
                <Button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMainChatMinimized(false);
                  }}
                  variant="ghost"
                  size="sm"
                  className="p-1 h-auto"
                >
                  <X className="w-3 h-3 text-gray-400" />
                </Button>
              </div>
            </div>
          )}

          {/* Chat Launcher Button */}
          <Button
            onClick={openMainChat}
            className="w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center"
          >
            <MessageCircle className="w-6 h-6" />
          </Button>

          {/* Unread Messages Badge */}
          {connections.some(c => (c.unread_count || 0) > 0) && (
            <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
              {connections.reduce((total, c) => total + (c.unread_count || 0), 0)}
            </div>
          )}
        </div>
      )}

      {/* Quick Access Minimized Chats */}
      {floatingChats.filter(chat => chat.isMinimized).length > 0 && (
        <div className="fixed bottom-20 right-4 space-y-1">
          {floatingChats
            .filter(chat => chat.isMinimized)
            .slice(-3)
            .map(chat => {
              const otherUser = getOtherUser(chat.connection);
              return (
                <div
                  key={chat.id}
                  onClick={() => maximizeFloatingChat(chat.id)}
                  className="bg-white rounded-full shadow-lg border border-gray-200 p-2 cursor-pointer hover:shadow-xl transition-shadow"
                >
                  <div className="flex items-center space-x-2">
                    <Avatar className="w-8 h-8">
                      <AvatarImage src="/api/placeholder/32/32" />
                      <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-semibold">
                        {getUserInitials(otherUser.name)}
                      </AvatarFallback>
                    </Avatar>
                    {(chat.connection.unread_count || 0) > 0 && (
                      <div className="bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                        {chat.connection.unread_count}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
};

// Helper function to open a floating chat from anywhere in the app
export const openFloatingChat = (connectionId: number) => {
  window.dispatchEvent(new CustomEvent('openFloatingChat', {
    detail: { connectionId }
  }));
};

export default LinkedInFloatingChat;