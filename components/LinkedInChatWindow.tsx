'use client';

import React, { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { 
  Minimize2, 
  Maximize2, 
  X, 
  Send, 
  Paperclip, 
  MoreHorizontal,
  Phone,
  VideoIcon,
  Info,
  Smile
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { connectionService, type ChatMessage, type ConnectionRequest } from '@/app/services/connectionService';
import { useToast } from '@/components/ui/use-toast';

export interface LinkedInChatWindowProps {
  connectionId: number;
  isMinimized: boolean;
  onMinimize: () => void;
  onClose: () => void;
  onMaximize: () => void;
  isMobile?: boolean;
  zIndex?: number;
}

export const LinkedInChatWindow: React.FC<LinkedInChatWindowProps> = ({
  connectionId,
  isMinimized,
  onMinimize,
  onClose,
  onMaximize,
  isMobile = false,
  zIndex = 1000
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [connection, setConnection] = useState<ConnectionRequest | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  const [isTyping, setIsTyping] = useState(false);
  const [isOnline, setIsOnline] = useState(true); // Mock online status
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadChatData();
    
    // Get current user info
    const userId = localStorage.getItem('userId');
    const userRole = localStorage.getItem('user_role') || localStorage.getItem('role') || 'candidate';
    
    if (userId) {
      setCurrentUserId(parseInt(userId));
      setCurrentUserRole(userRole);
    }
  }, [connectionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-focus input when maximized
  useEffect(() => {
    if (!isMinimized && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isMinimized]);

  const loadChatData = async () => {
    try {
      setLoading(true);
      
      const [connectionsData, messagesData] = await Promise.all([
        connectionService.getConnections(),
        connectionService.getMessages(connectionId)
      ]);

      const connectionData = connectionsData.find(c => c.id === connectionId);
      setConnection(connectionData || null);
      setMessages(messagesData.data || []);
      
      // Mark messages as read
      await connectionService.markAsRead(connectionId);
      
    } catch (error) {
      logger.error('Failed to load chat data:', error);
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || sending) return;

    try {
      setSending(true);
      
      const message = await connectionService.sendMessage(connectionId, newMessage.trim());
      setMessages(prev => [...prev, message]);
      setNewMessage('');
      
    } catch (error: any) {
      logger.error('Failed to send message:', error);
      toast({
        title: 'Message Failed',
        description: 'Unable to send message. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Helper functions
  const getOtherUser = (connection: ConnectionRequest) => {
    if (connection.other_user) {
      return {
        id: connection.other_user.id,
        name: connection.other_user.name || 'Unknown User',
        role: connection.other_user.role
      };
    }
    
    const currentUserId = parseInt(localStorage.getItem('userId') || '0');
    if (connection.sender_id === currentUserId) {
      return {
        id: connection.receiver_id,
        name: connection.receiver?.name || 'Unknown User',
        role: connection.receiver_role
      };
    } else {
      return {
        id: connection.sender_id,
        name: connection.sender?.name || 'Unknown User',
        role: connection.sender_role
      };
    }
  };

  const getUserInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    }
  };

  if (!connection) {
    return null;
  }

  const otherUser = getOtherUser(connection);

  // Mobile full-screen mode
  if (isMobile) {
    return (
      <div className="fixed inset-0 bg-white z-50 flex flex-col">
        {/* Mobile Header */}
        <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between shadow-sm">
          <div className="flex items-center space-x-3">
            <Button
              onClick={onClose}
              variant="ghost"
              size="sm"
              className="p-1 h-auto"
            >
              <X className="w-5 h-5 text-gray-600" />
            </Button>
            <Avatar className="w-10 h-10">
              <AvatarImage src="/api/placeholder/40/40" />
              <AvatarFallback className="bg-blue-100 text-blue-700 font-semibold">
                {getUserInitials(otherUser.name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-semibold text-gray-900">{otherUser.name}</h3>
              <div className="flex items-center space-x-1">
                <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-gray-400'}`} />
                <span className="text-xs text-gray-500">
                  {isOnline ? 'Online' : 'Offline'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="sm" className="p-2 h-auto">
              <Phone className="w-5 h-5 text-gray-600" />
            </Button>
            <Button variant="ghost" size="sm" className="p-2 h-auto">
              <VideoIcon className="w-5 h-5 text-gray-600" />
            </Button>
            <Button variant="ghost" size="sm" className="p-2 h-auto">
              <Info className="w-5 h-5 text-gray-600" />
            </Button>
          </div>
        </div>

        {/* Mobile Messages */}
        <div className="flex-1 overflow-y-auto bg-gray-50 px-4 py-2">
          {loading ? (
            <div className="flex justify-center items-center h-32">
              <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message, index) => {
                const isCurrentUser = message.sender_id === currentUserId;
                const showTime = index === 0 || 
                  new Date(message.created_at).getTime() - new Date(messages[index - 1].created_at).getTime() > 300000;

                return (
                  <div key={message.id} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs lg:max-w-sm ${isCurrentUser ? 'order-2' : 'order-1'}`}>
                      <div className={`px-4 py-2 rounded-2xl ${
                        isCurrentUser 
                          ? 'bg-blue-600 text-white ml-auto' 
                          : 'bg-white text-gray-900 border border-gray-200'
                      } ${
                        isCurrentUser ? 'rounded-br-md' : 'rounded-bl-md'
                      }`}>
                        <p className="text-sm">{message.message}</p>
                      </div>
                      {showTime && (
                        <p className={`text-xs text-gray-500 mt-1 ${isCurrentUser ? 'text-right' : 'text-left'}`}>
                          {formatMessageTime(message.created_at)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Mobile Input */}
        <div className="bg-white border-t border-gray-200 px-4 py-3">
          <div className="flex items-center space-x-2">
            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Write a message..."
                className="w-full px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={sending}
              />
            </div>
            <Button
              onClick={handleSendMessage}
              disabled={!newMessage.trim() || sending}
              className={`p-2 h-10 w-10 rounded-full ${
                newMessage.trim() 
                  ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                  : 'bg-gray-100 text-gray-400'
              }`}
            >
              {sending ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Desktop floating window
  return (
    <div 
      className={`fixed bottom-0 right-4 w-80 bg-white rounded-t-lg shadow-2xl border border-gray-200 transition-all duration-300 ease-in-out ${
        isMinimized ? 'h-14' : 'h-96'
      }`}
      style={{ zIndex }}
    >
      {/* Chat Header */}
      <div className="bg-white rounded-t-lg border-b border-gray-200 px-4 py-3 flex items-center justify-between cursor-pointer"
           onClick={isMinimized ? onMaximize : undefined}>
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          <Avatar className="w-8 h-8 flex-shrink-0">
            <AvatarImage src="/api/placeholder/32/32" />
            <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-semibold">
              {getUserInitials(otherUser.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-sm text-gray-900 truncate">{otherUser.name}</h3>
            <div className="flex items-center space-x-1">
              <div className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-green-500' : 'bg-gray-400'}`} />
              <span className="text-xs text-gray-500">
                {isOnline ? 'Active now' : 'Offline'}
              </span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-1 flex-shrink-0">
          <Button
            onClick={(e) => {
              e.stopPropagation();
              isMinimized ? onMaximize() : onMinimize();
            }}
            variant="ghost"
            size="sm"
            className="p-1.5 h-auto hover:bg-gray-100 rounded-full"
          >
            {isMinimized ? (
              <Maximize2 className="w-4 h-4 text-gray-600" />
            ) : (
              <Minimize2 className="w-4 h-4 text-gray-600" />
            )}
          </Button>
          <Button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            variant="ghost"
            size="sm"
            className="p-1.5 h-auto hover:bg-gray-100 rounded-full"
          >
            <X className="w-4 h-4 text-gray-600" />
          </Button>
        </div>
      </div>

      {/* Chat Content - Only show when not minimized */}
      {!isMinimized && (
        <>
          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto bg-gray-50 px-3 py-2 h-72">
            {loading ? (
              <div className="flex justify-center items-center h-full">
                <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500">
                <div className="text-3xl mb-2">👋</div>
                <p className="text-sm text-center">Start your conversation with {otherUser.name}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {messages.map((message, index) => {
                  const isCurrentUser = message.sender_id === currentUserId;
                  const prevMessage = messages[index - 1];
                  const showAvatar = index === 0 || !prevMessage || prevMessage.sender_id !== message.sender_id;
                  const showTime = index === messages.length - 1 || 
                    new Date(messages[index + 1]?.created_at).getTime() - new Date(message.created_at).getTime() > 300000;

                  return (
                    <div key={message.id} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} space-x-2`}>
                      {!isCurrentUser && (
                        <div className="flex-shrink-0">
                          {showAvatar ? (
                            <Avatar className="w-6 h-6">
                              <AvatarImage src="/api/placeholder/24/24" />
                              <AvatarFallback className="bg-gray-200 text-gray-600 text-xs">
                                {getUserInitials(otherUser.name)}
                              </AvatarFallback>
                            </Avatar>
                          ) : (
                            <div className="w-6 h-6" />
                          )}
                        </div>
                      )}
                      
                      <div className={`max-w-xs ${isCurrentUser ? 'order-2' : 'order-1'}`}>
                        <div className={`px-3 py-2 rounded-2xl text-sm ${
                          isCurrentUser 
                            ? 'bg-blue-600 text-white ml-auto rounded-br-md' 
                            : 'bg-white text-gray-900 border border-gray-200 rounded-bl-md'
                        }`}>
                          <p className="break-words">{message.message}</p>
                        </div>
                        {showTime && (
                          <p className={`text-xs text-gray-500 mt-1 ${isCurrentUser ? 'text-right' : 'text-left'}`}>
                            {formatMessageTime(message.created_at)}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
                {isTyping && (
                  <div className="flex justify-start space-x-2">
                    <Avatar className="w-6 h-6">
                      <AvatarImage src="/api/placeholder/24/24" />
                      <AvatarFallback className="bg-gray-200 text-gray-600 text-xs">
                        {getUserInitials(otherUser.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-md px-3 py-2">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Message Input */}
          <div className="bg-white border-t border-gray-200 px-3 py-3 rounded-b-lg">
            <div className="flex items-center space-x-2">
              <div className="flex-1 relative">
                <input
                  ref={inputRef}
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Write a message..."
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50"
                  disabled={sending}
                />
              </div>
              
              <Button
                onClick={handleSendMessage}
                disabled={!newMessage.trim() || sending}
                variant="ghost"
                size="sm"
                className={`p-2 h-8 w-8 rounded-full flex-shrink-0 ${
                  newMessage.trim() 
                    ? 'text-blue-600 hover:bg-blue-50' 
                    : 'text-gray-400 cursor-not-allowed'
                }`}
              >
                {sending ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default LinkedInChatWindow;