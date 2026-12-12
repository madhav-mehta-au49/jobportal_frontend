'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { MessageCircle, X } from 'lucide-react';
import LinkedInChatWindow from './LinkedInChatWindow';
import { connectionService, type Connection } from '@/app/services/connectionService';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

interface ChatTab {
  id: number;
  connection: Connection;
  isMinimized: boolean;
  unreadCount: number;
}

interface LinkedInChatManagerProps {
  className?: string;
}

export const LinkedInChatManager: React.FC<LinkedInChatManagerProps> = ({
  className = ''
}) => {
  const [chatTabs, setChatTabs] = useState<ChatTab[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [isMobile, setIsMobile] = useState(false);
  const [activeChatId, setActiveChatId] = useState<number | null>(null);

  useEffect(() => {
    // Check if mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    // Load connections
    loadConnections();
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const loadConnections = async () => {
    try {
      const connectionsData = await connectionService.getConnections();
      setConnections(connectionsData);
    } catch (error) {
      logger.error('Failed to load connections:', error);
    }
  };

  const openChat = (connection: Connection) => {
    const existingTab = chatTabs.find(tab => tab.id === connection.id);
    
    if (existingTab) {
      // If tab exists, just maximize it
      setChatTabs(prev => 
        prev.map(tab => 
          tab.id === connection.id 
            ? { ...tab, isMinimized: false }
            : tab
        )
      );
      setActiveChatId(connection.id);
    } else {
      // Create new tab
      const newTab: ChatTab = {
        id: connection.id,
        connection,
        isMinimized: false,
        unreadCount: connection.unread_count || 0
      };
      
      if (isMobile) {
        // On mobile, only allow one active chat
        setChatTabs([newTab]);
      } else {
        // On desktop, allow multiple chats (max 3 for UI reasons)
        setChatTabs(prev => {
          const newTabs = [...prev, newTab];
          return newTabs.slice(-3); // Keep only last 3 chats
        });
      }
      setActiveChatId(connection.id);
    }
  };

  const closeChat = (chatId: number) => {
    setChatTabs(prev => prev.filter(tab => tab.id !== chatId));
    if (activeChatId === chatId) {
      setActiveChatId(null);
    }
  };

  const minimizeChat = (chatId: number) => {
    setChatTabs(prev => 
      prev.map(tab => 
        tab.id === chatId 
          ? { ...tab, isMinimized: true }
          : tab
      )
    );
  };

  const maximizeChat = (chatId: number) => {
    setChatTabs(prev => 
      prev.map(tab => 
        tab.id === chatId 
          ? { ...tab, isMinimized: false }
          : tab
      )
    );
    setActiveChatId(chatId);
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

  // Global click handler to open chats from anywhere
  useEffect(() => {
    const handleChatOpen = (event: CustomEvent) => {
      const { connectionId } = event.detail;
      const connection = connections.find(c => c.id === connectionId);
      if (connection) {
        openChat(connection);
      }
    };

    window.addEventListener('openChat' as any, handleChatOpen);
    return () => window.removeEventListener('openChat' as any, handleChatOpen);
  }, [connections, chatTabs]);

  return (
    <div className={`fixed bottom-0 right-0 z-40 ${className}`}>
      {/* Chat Windows */}
      {chatTabs.map((tab, index) => (
        <div
          key={tab.id}
          style={{
            right: isMobile ? 0 : `${index * 20 + 16}px`,
            zIndex: activeChatId === tab.id ? 50 : 40 + index
          }}
        >
          <LinkedInChatWindow
            connectionId={tab.id}
            isMinimized={tab.isMinimized}
            onMinimize={() => minimizeChat(tab.id)}
            onClose={() => closeChat(tab.id)}
            onMaximize={() => maximizeChat(tab.id)}
            isMobile={isMobile}
            zIndex={activeChatId === tab.id ? 1050 : 1000 + index}
          />
        </div>
      ))}

      {/* Chat Launcher Button - Only show when no chats are open on desktop */}
      {!isMobile && chatTabs.length === 0 && connections.length > 0 && (
        <div className="fixed bottom-4 right-4 z-30">
          <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-3 max-w-xs">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-semibold text-gray-900">Recent Conversations</h4>
              <MessageCircle className="w-4 h-4 text-blue-600" />
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {connections.slice(0, 3).map(connection => {
                const otherUser = getOtherUser(connection);
                return (
                  <button
                    key={connection.id}
                    onClick={() => openChat(connection)}
                    className="w-full flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 text-left"
                  >
                    <Avatar className="w-8 h-8">
                      <AvatarImage src="/api/placeholder/32/32" />
                      <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-semibold">
                        {getUserInitials(otherUser.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {otherUser.name}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {connection.latest_message?.message || 'Start conversation'}
                      </p>
                    </div>
                    {(connection.unread_count || 0) > 0 && (
                      <div className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0">
                        {connection.unread_count}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper function to open a chat from anywhere in the app
export const openChat = (connectionId: number) => {
  window.dispatchEvent(new CustomEvent('openChat', {
    detail: { connectionId }
  }));
};

export default LinkedInChatManager;