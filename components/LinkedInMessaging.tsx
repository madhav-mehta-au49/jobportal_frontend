'use client';

import React, { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { 
  Send, 
  Search, 
  MoreHorizontal,
  Phone,
  Video,
  Info,
  Star,
  StarOff,
  ThumbsUp,
  Smile,
  Paperclip,
  Settings,
  Filter,
  Clock,
  MessageCircle,
  Users,
  Mail,
  Briefcase,
  X,
  Minimize2
} from 'lucide-react';
import { connectionService, type ChatMessage, type Connection } from '@/app/services/connectionService';
import { useToast } from '@/components/ui/use-toast';

interface LinkedInMessagingProps {
  className?: string;
  isPopup?: boolean;
  onClose?: () => void;
  onMinimize?: () => void;
}

type TabType = 'focused' | 'jobs' | 'unread' | 'connections' | 'inmail' | 'starred';

export const LinkedInMessaging: React.FC<LinkedInMessagingProps> = ({
  className = '',
  isPopup = false,
  onClose,
  onMinimize
}) => {
  // State management
  const [connections, setConnections] = useState<Connection[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedConnection, setSelectedConnection] = useState<Connection | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('focused');
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  const [isStarred, setIsStarred] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Initialize data
  useEffect(() => {
    loadConnections();
    
    const userId = localStorage.getItem('userId');
    const userRole = localStorage.getItem('user_role') || localStorage.getItem('role') || 'candidate';
    
    if (userId) {
      setCurrentUserId(parseInt(userId));
      setCurrentUserRole(userRole);
    }
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadConnections = async () => {
    try {
      setLoading(true);
      const connectionsData = await connectionService.getConnections();
      setConnections(connectionsData);
      
      // Auto-select first connection if available
      if (connectionsData.length > 0 && !selectedConnection) {
        setSelectedConnection(connectionsData[0]);
        loadMessages(connectionsData[0].id);
      }
    } catch (error) {
      logger.error('Failed to load connections:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (connectionId: number) => {
    try {
      const messagesData = await connectionService.getMessages(connectionId);
      setMessages(messagesData.data || []);
      
      // Mark messages as read
      await connectionService.markAsRead(connectionId);
    } catch (error) {
      logger.error('Failed to load messages:', error);
    }
  };

  const handleConnectionSelect = (connection: Connection) => {
    setSelectedConnection(connection);
    loadMessages(connection.id);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConnection || sending) return;

    try {
      setSending(true);
      const message = await connectionService.sendMessage(selectedConnection.id, newMessage.trim());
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

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Helper functions
  const getOtherUser = (connection: Connection) => {
    if (connection.other_user) {
      return {
        id: connection.other_user.id,
        name: connection.other_user.name || 'Unknown User',
        role: connection.other_user.role,
        email: connection.other_user.email || ''
      };
    }
    
    const currentUserId = parseInt(localStorage.getItem('userId') || '0');
    if (connection.sender_id === currentUserId) {
      return {
        id: connection.receiver_id,
        name: connection.receiver?.name || 'Unknown User',
        role: connection.receiver_role,
        email: connection.receiver?.email || ''
      };
    } else {
      return {
        id: connection.sender_id,
        name: connection.sender?.name || 'Unknown User',
        role: connection.sender_role,
        email: connection.sender?.email || ''
      };
    }
  };

  const getUserInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const formatMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = (now.getTime() - date.getTime()) / (1000 * 60);
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${Math.floor(diffInMinutes)}m`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getLastMessagePreview = (connection: Connection) => {
    if (!connection.latest_message) return 'Start a conversation';
    const message = connection.latest_message.message;
    return message.length > 50 ? message.substring(0, 47) + '...' : message;
  };

  const filterConnections = () => {
    let filtered = connections;
    
    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(conn => {
        const otherUser = getOtherUser(conn);
        return otherUser.name.toLowerCase().includes(searchTerm.toLowerCase());
      });
    }
    
    // Apply tab filter
    switch (activeTab) {
      case 'unread':
        filtered = filtered.filter(conn => (conn.unread_count || 0) > 0);
        break;
      case 'starred':
        filtered = filtered.filter(conn => conn.is_starred); // Assuming this field exists
        break;
      case 'jobs':
        filtered = filtered.filter(conn => getOtherUser(conn).role === 'employer');
        break;
      case 'connections':
        // All connections
        break;
      case 'inmail':
        // Filter for InMail (premium messages) - placeholder
        break;
      case 'focused':
      default:
        // Show recent/important conversations
        break;
    }
    
    return filtered;
  };

  const tabs = [
    { id: 'focused', label: 'Focused', icon: Star },
    { id: 'jobs', label: 'Jobs', icon: Briefcase },
    { id: 'unread', label: 'Unread', icon: MessageCircle },
    { id: 'connections', label: 'My Connections', icon: Users },
    { id: 'inmail', label: 'InMail', icon: Mail },
    { id: 'starred', label: 'Starred', icon: Star }
  ];

  const emojis = ['😊', '😄', '😍', '👍', '❤️', '😂', '🔥', '👏', '🎉', '💯'];

  // Popup mode rendering
  if (isPopup) {
    return (
      <div className={`fixed bottom-0 right-4 w-96 h-[500px] bg-white rounded-t-lg shadow-2xl border border-gray-200 z-50 ${className}`}>
        {/* Popup Header */}
        <div className="bg-white rounded-t-lg border-b border-gray-200 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <MessageCircle className="w-5 h-5 text-blue-600" />
            <h3 className="font-semibold text-gray-900">Messaging</h3>
          </div>
          <div className="flex items-center space-x-1">
            <Button variant="ghost" size="sm" onClick={onMinimize} className="p-1.5 h-auto">
              <Minimize2 className="w-4 h-4 text-gray-600" />
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose} className="p-1.5 h-auto">
              <X className="w-4 h-4 text-gray-600" />
            </Button>
          </div>
        </div>

        {/* Popup Content - Simplified version */}
        <div className="flex flex-col h-[456px]">
          {/* Search */}
          <div className="p-3 border-b border-gray-200">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search conversations"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
            </div>
          </div>

          {/* Connections List */}
          <div className="flex-1 overflow-y-auto">
            {filterConnections().map((connection) => {
              const otherUser = getOtherUser(connection);
              const isActive = selectedConnection?.id === connection.id;
              
              return (
                <div
                  key={connection.id}
                  onClick={() => handleConnectionSelect(connection)}
                  className={`p-3 border-b border-gray-100 cursor-pointer hover:bg-gray-50 ${
                    isActive ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''
                  }`}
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
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold text-sm text-gray-900 truncate">{otherUser.name}</h4>
                        {connection.latest_message && (
                          <span className="text-xs text-gray-500">
                            {formatMessageTime(connection.latest_message.created_at)}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 truncate mt-0.5">
                        {getLastMessagePreview(connection)}
                      </p>
                      <div className="flex items-center justify-between mt-1">
                        <Badge variant="outline" className="text-xs px-2 py-0.5">
                          {otherUser.role}
                        </Badge>
                        {(connection.unread_count || 0) > 0 && (
                          <div className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                            {connection.unread_count}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Full page mode rendering (Mobile + Desktop)
  return (
    <div className={`flex h-screen bg-gray-50 ${className}`}>
      {/* Mobile Layout: Single column navigation */}
      <div className="md:hidden w-full">
        {selectedConnection ? (
          /* Mobile Chat View */
          <div className="flex flex-col h-full bg-white">
            {/* Mobile Chat Header */}
            <div className="px-4 py-3 border-b border-gray-200 bg-white flex items-center space-x-3">
              <Button
                onClick={() => setSelectedConnection(null)}
                variant="ghost"
                size="sm"
                className="p-1.5 h-auto"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </Button>
              <div className="flex items-center space-x-3">
                <Avatar className="w-10 h-10">
                  <AvatarImage src="/api/placeholder/40/40" />
                  <AvatarFallback className="bg-blue-100 text-blue-700 font-semibold">
                    {getUserInitials(getOtherUser(selectedConnection).name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h2 className="font-semibold text-gray-900">
                    {getOtherUser(selectedConnection).name}
                  </h2>
                  <span className="text-sm text-green-600">Online</span>
                </div>
              </div>
            </div>

            {/* Mobile Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-500">
                  <div className="text-6xl mb-4">💬</div>
                  <h3 className="text-lg font-semibold mb-2">Start your conversation</h3>
                  <p className="text-center text-sm">
                    Send a message to {getOtherUser(selectedConnection).name}
                  </p>
                </div>
              ) : (
                <>
                  {messages.map((message, index) => {
                    const isCurrentUser = message.sender_id === currentUserId;
                    return (
                      <div key={message.id} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-xs ${isCurrentUser ? 'order-2' : 'order-1'}`}>
                          <div className={`px-4 py-3 rounded-2xl ${
                            isCurrentUser 
                              ? 'bg-blue-600 text-white ml-auto rounded-br-md' 
                              : 'bg-white text-gray-900 border border-gray-200 rounded-bl-md shadow-sm'
                          }`}>
                            <p className="text-sm">{message.message}</p>
                          </div>
                          <span className={`text-xs text-gray-500 mt-1 block ${
                            isCurrentUser ? 'text-right' : 'text-left'
                          }`}>
                            {formatMessageTime(message.created_at)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* Mobile Input */}
            <div className="p-4 bg-white border-t border-gray-200">
              <div className="flex items-center space-x-3">
                <div className="flex-1">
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
                  className={`p-3 rounded-full ${
                    newMessage.trim() 
                      ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                      : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  {sending ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          /* Mobile Connections List */
          <div className="flex flex-col h-full bg-white">
            {/* Mobile Header */}
            <div className="p-4 border-b border-gray-200">
              <h1 className="text-xl font-semibold text-gray-900 mb-4">Messaging</h1>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search conversations"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Mobile Tabs */}
            <div className="border-b border-gray-200 overflow-x-auto">
              <div className="flex space-x-0 min-w-max px-4">
                {tabs.slice(0, 4).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as TabType)}
                    className={`px-3 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                      activeTab === tab.id
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mobile Connections List */}
            <div className="flex-1 overflow-y-auto">
              {filterConnections().map((connection) => {
                const otherUser = getOtherUser(connection);
                return (
                  <div
                    key={connection.id}
                    onClick={() => handleConnectionSelect(connection)}
                    className="p-4 border-b border-gray-100 active:bg-gray-50"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <Avatar className="w-12 h-12">
                          <AvatarImage src="/api/placeholder/48/48" />
                          <AvatarFallback className="bg-blue-100 text-blue-700 font-semibold">
                            {getUserInitials(otherUser.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold text-gray-900 truncate">{otherUser.name}</h4>
                          {connection.latest_message && (
                            <span className="text-xs text-gray-500">
                              {formatMessageTime(connection.latest_message.created_at)}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 truncate mt-1">
                          {getLastMessagePreview(connection)}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <Badge variant="outline" className="text-xs px-2 py-0.5 capitalize">
                            {otherUser.role}
                          </Badge>
                          {(connection.unread_count || 0) > 0 && (
                            <div className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                              {connection.unread_count}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Desktop Layout: 3-column LinkedIn style */}
      <div className="hidden md:flex w-full">
        {/* Left Column - Chat List */}
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-xl font-semibold text-gray-900">Messaging</h1>
              <div className="flex items-center space-x-2">
                <Button variant="ghost" size="sm" className="p-2 h-auto">
                  <Settings className="w-4 h-4 text-gray-600" />
                </Button>
                <Button variant="ghost" size="sm" className="p-2 h-auto">
                  <Filter className="w-4 h-4 text-gray-600" />
                </Button>
              </div>
            </div>
            
            {/* Search Bar */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search conversations"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-200 overflow-x-auto">
            <div className="flex space-x-0 min-w-max">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600 bg-blue-50'
                      : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <tab.icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Connections List */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center items-center p-8">
                <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : filterConnections().length === 0 ? (
              <div className="text-center p-8 text-gray-500">
                <MessageCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p className="text-lg font-medium">No conversations</p>
                <p className="text-sm">Start connecting with professionals</p>
              </div>
            ) : (
              filterConnections().map((connection) => {
                const otherUser = getOtherUser(connection);
                const isActive = selectedConnection?.id === connection.id;
                
                return (
                  <div
                    key={connection.id}
                    onClick={() => handleConnectionSelect(connection)}
                    className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
                      isActive ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <Avatar className="w-12 h-12">
                          <AvatarImage src="/api/placeholder/48/48" />
                          <AvatarFallback className="bg-blue-100 text-blue-700 font-semibold">
                            {getUserInitials(otherUser.name)}
                          </AvatarFallback>
                        </Avatar>
                        {/* Online status indicator */}
                        <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="font-semibold text-gray-900 truncate">{otherUser.name}</h4>
                          {connection.latest_message && (
                            <span className="text-xs text-gray-500">
                              {formatMessageTime(connection.latest_message.created_at)}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 truncate mt-1">
                          {getLastMessagePreview(connection)}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <Badge variant="outline" className="text-xs px-2 py-0.5 capitalize">
                            {otherUser.role}
                          </Badge>
                          {(connection.unread_count || 0) > 0 && (
                            <div className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                              {connection.unread_count}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Center Column - Active Chat */}
        <div className="flex-1 flex flex-col bg-white">
          {selectedConnection ? (
            <>
              {/* Chat Header */}
              <div className="px-6 py-4 border-b border-gray-200 bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="relative">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src="/api/placeholder/48/48" />
                        <AvatarFallback className="bg-blue-100 text-blue-700 font-semibold">
                          {getUserInitials(getOtherUser(selectedConnection).name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                    </div>
                    
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">
                        {getOtherUser(selectedConnection).name}
                      </h2>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-600 capitalize">
                          {getOtherUser(selectedConnection).role}
                        </span>
                        <span className="text-sm text-gray-400">•</span>
                        <span className="text-sm text-green-600 font-medium">Available on mobile</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Button variant="ghost" size="sm" className="p-2 h-auto">
                      <Phone className="w-5 h-5 text-gray-600" />
                    </Button>
                    <Button variant="ghost" size="sm" className="p-2 h-auto">
                      <Video className="w-5 h-5 text-gray-600" />
                    </Button>
                    <Button variant="ghost" size="sm" className="p-2 h-auto">
                      <Info className="w-5 h-5 text-gray-600" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="p-2 h-auto"
                      onClick={() => setIsStarred(!isStarred)}
                    >
                      {isStarred ? (
                        <Star className="w-5 h-5 text-yellow-500 fill-current" />
                      ) : (
                        <StarOff className="w-5 h-5 text-gray-600" />
                      )}
                    </Button>
                    <Button variant="ghost" size="sm" className="p-2 h-auto">
                      <MoreHorizontal className="w-5 h-5 text-gray-600" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500">
                    <div className="text-8xl mb-6">💬</div>
                    <h3 className="text-2xl font-semibold mb-4">Start your conversation</h3>
                    <p className="text-center max-w-md">
                      Send a message to {getOtherUser(selectedConnection).name} to get the conversation started.
                    </p>
                  </div>
                ) : (
                  <>
                    {messages.map((message, index) => {
                      const isCurrentUser = message.sender_id === currentUserId;
                      const prevMessage = messages[index - 1];
                      const showAvatar = index === 0 || !prevMessage || prevMessage.sender_id !== message.sender_id;
                      
                      return (
                        <div key={message.id} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} space-x-3`}>
                          {!isCurrentUser && (
                            <div className="flex-shrink-0">
                              {showAvatar ? (
                                <Avatar className="w-9 h-9">
                                  <AvatarImage src="/api/placeholder/36/36" />
                                  <AvatarFallback className="bg-gray-200 text-gray-600 text-sm">
                                    {getUserInitials(getOtherUser(selectedConnection).name)}
                                  </AvatarFallback>
                                </Avatar>
                              ) : (
                                <div className="w-9 h-9" />
                              )}
                            </div>
                          )}
                          
                          <div className={`max-w-sm lg:max-w-md ${isCurrentUser ? 'order-2' : 'order-1'}`}>
                            <div className={`px-4 py-3 rounded-2xl ${
                              isCurrentUser 
                                ? 'bg-blue-600 text-white ml-auto rounded-br-md' 
                                : 'bg-white text-gray-900 border border-gray-200 rounded-bl-md shadow-sm'
                            }`}>
                              <p className="text-sm leading-relaxed">{message.message}</p>
                            </div>
                            
                            {/* Message reactions and timestamp */}
                            <div className={`flex items-center mt-1 space-x-2 ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
                              <span className="text-xs text-gray-500">
                                {formatMessageTime(message.created_at)}
                              </span>
                              {!isCurrentUser && (
                                <Button variant="ghost" size="sm" className="p-1 h-auto opacity-0 group-hover:opacity-100">
                                  <ThumbsUp className="w-3 h-3 text-gray-400" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              {/* Message Input */}
              <div className="p-6 bg-white border-t border-gray-200">
                <div className="flex items-end space-x-3">
                  <div className="flex-1">
                    <div className="relative">
                      <input
                        ref={inputRef}
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Write a message..."
                        className="w-full px-4 py-3 pr-20 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        disabled={sending}
                      />
                      <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center space-x-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="p-2 h-auto"
                          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                        >
                          <Smile className="w-4 h-4 text-gray-400" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="p-2 h-auto"
                        >
                          <Paperclip className="w-4 h-4 text-gray-400" />
                        </Button>
                      </div>
                    </div>
                    
                    {/* Emoji Picker */}
                    {showEmojiPicker && (
                      <div className="absolute bottom-16 right-0 bg-white border border-gray-200 rounded-lg shadow-lg p-3 z-10">
                        <div className="grid grid-cols-5 gap-2">
                          {emojis.map((emoji, index) => (
                            <button
                              key={index}
                              onClick={() => {
                                setNewMessage(prev => prev + emoji);
                                setShowEmojiPicker(false);
                              }}
                              className="p-2 hover:bg-gray-100 rounded text-lg"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <Button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || sending}
                    className={`px-6 py-3 rounded-full flex items-center space-x-2 font-medium ${
                      newMessage.trim() 
                        ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl' 
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    {sending ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Send</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </>
          ) : (
            /* No chat selected */
            <div className="flex flex-col items-center justify-center h-full text-gray-500 bg-gray-50">
              <div className="text-8xl mb-6">💬</div>
              <h2 className="text-2xl font-semibold mb-4">Choose a conversation</h2>
              <p className="text-lg text-center max-w-md">
                Select a conversation from the list to start messaging with your connections.
              </p>
              <div className="mt-8 flex items-center space-x-6 text-sm text-gray-400">
                <div className="flex items-center space-x-2">
                  <MessageCircle className="w-4 h-4" />
                  <span>{connections.length} conversations</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Users className="w-4 h-4" />
                  <span>Professional networking</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Sidebar */}
        <div className="w-80 bg-gray-50 border-l border-gray-200 p-6 space-y-6">
          {/* LinkedIn Premium Ad */}
          <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-8 h-8 bg-yellow-400 rounded-lg flex items-center justify-center">
                  <Star className="w-4 h-4 text-yellow-800" />
                </div>
                <div>
                  <h3 className="font-semibold text-yellow-800">Premium Features</h3>
                  <p className="text-xs text-yellow-700">Stand out to employers</p>
                </div>
              </div>
              <p className="text-sm text-yellow-700 mb-3">
                See who's viewed your profile and send InMail to anyone on LinkedIn.
              </p>
              <Button size="sm" className="w-full bg-yellow-600 hover:bg-yellow-700 text-white">
                Try Premium Free
              </Button>
            </CardContent>
          </Card>

          {/* Job Suggestions */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3 mb-4">
                <Briefcase className="w-5 h-5 text-blue-600" />
                <h3 className="font-semibold text-gray-900">Recommended Jobs</h3>
              </div>
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                    <h4 className="font-medium text-sm text-gray-900 mb-1">
                      Senior Developer {i}
                    </h4>
                    <p className="text-xs text-gray-600 mb-2">Tech Company • Remote</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-green-600 font-medium">$80k - $120k</span>
                      <span className="text-xs text-gray-500">2 days ago</span>
                    </div>
                  </div>
                ))}
              </div>
              <Button variant="outline" size="sm" className="w-full mt-4">
                View All Jobs
              </Button>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Button variant="ghost" size="sm" className="w-full justify-start">
                  <Users className="w-4 h-4 mr-3" />
                  Find Connections
                </Button>
                <Button variant="ghost" size="sm" className="w-full justify-start">
                  <MessageCircle className="w-4 h-4 mr-3" />
                  Start New Chat
                </Button>
                <Button variant="ghost" size="sm" className="w-full justify-start">
                  <Settings className="w-4 h-4 mr-3" />
                  Message Settings
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Footer Links */}
          <div className="text-xs text-gray-500 space-y-2">
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              <a href="#" className="hover:text-blue-600">About</a>
              <a href="#" className="hover:text-blue-600">Accessibility</a>
              <a href="#" className="hover:text-blue-600">Help Center</a>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              <a href="#" className="hover:text-blue-600">Privacy & Terms</a>
              <a href="#" className="hover:text-blue-600">Ad Choices</a>
              <a href="#" className="hover:text-blue-600">Advertising</a>
            </div>
            <div className="pt-2 border-t border-gray-200">
              <p>LinkedIn Corporation © 2025</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LinkedInMessaging;