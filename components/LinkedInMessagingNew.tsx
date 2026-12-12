'use client';

import React, { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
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
  Minimize2,
  Plus,
  ChevronDown,
  Maximize2,
  Image as ImageIcon,
  FileText,
  Building2,
  User,
  GraduationCap,
  MapPin
} from 'lucide-react';
import { connectionService, type ChatMessage, type Connection } from '../app/services/connectionService';
import { useToast } from './ui/use-toast';

interface LinkedInMessagingNewProps {
  className?: string;
  isPopup?: boolean;
  onClose?: () => void;
  onMinimize?: () => void;
}

type TabType = 'focused' | 'jobs' | 'unread' | 'connections' | 'inmail' | 'starred';

export const LinkedInMessagingNew: React.FC<LinkedInMessagingNewProps> = ({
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
  const [isTyping, setIsTyping] = useState(false);
  const [floatingChats, setFloatingChats] = useState<Connection[]>([]);
  const [showFloatingDock, setShowFloatingDock] = useState(false);
  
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
      
      // Auto-select first connection if available and not in popup mode
      if (!isPopup && connectionsData.length > 0 && !selectedConnection && connectionsData[0]) {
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

  const openFloatingChat = (connection: Connection) => {
    if (!floatingChats.find(c => c.id === connection.id)) {
      setFloatingChats(prev => [...prev.slice(-2), connection]); // Keep max 3 floating chats
    }
  };

  const closeFloatingChat = (connectionId: number) => {
    setFloatingChats(prev => prev.filter(c => c.id !== connectionId));
  };

  // Helper functions
  const getOtherUser = (connection: Connection) => {
    if (connection.other_user) {
      return {
        id: connection.other_user.id,
        name: connection.other_user.name || 'Unknown User',
        role: connection.other_user.role,
        email: connection.other_user.email || '',
        profile_image: (connection.other_user as any).profile_image || (connection.other_user as any).profile_picture || null,
        company: (connection.other_user as any).company || null,
        designation: (connection.other_user as any).designation || null,
        location: (connection.other_user as any).location || null
      };
    }
    
    const currentUserId = parseInt(localStorage.getItem('userId') || '0');
    if ((connection as any).sender_id === currentUserId) {
      const receiver = (connection as any).receiver;
      return {
        id: (connection as any).receiver_id,
        name: receiver?.name || 'Unknown User',
        role: (connection as any).receiver_role,
        email: receiver?.email || '',
        profile_image: receiver?.profile_picture || receiver?.profile_image || null,
        company: receiver?.company || null,
        designation: receiver?.designation || null,
        location: receiver?.location || null
      };
    } else {
      const sender = (connection as any).sender;
      return {
        id: (connection as any).sender_id,
        name: sender?.name || 'Unknown User',
        role: (connection as any).sender_role,
        email: sender?.email || '',
        profile_image: sender?.profile_picture || sender?.profile_image || null,
        company: sender?.company || null,
        designation: sender?.designation || null,
        location: sender?.location || null
      };
    }
  };

  const getUserInitials = (name: string) => {
    return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const formatMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = (now.getTime() - date.getTime()) / (1000 * 60);
    
    if (diffInMinutes < 1) return 'now';
    if (diffInMinutes < 60) return `${Math.floor(diffInMinutes)}m`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`;
    if (diffInMinutes < 10080) return `${Math.floor(diffInMinutes / 1440)}d`;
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
        filtered = filtered.filter(conn => (conn as any).is_starred);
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
    { id: 'focused', label: 'Focused', count: 0 },
    { id: 'jobs', label: 'Jobs', count: connections.filter(c => getOtherUser(c).role === 'employer').length },
    { id: 'unread', label: 'Unread', count: connections.reduce((total, c) => total + (c.unread_count || 0), 0) },
    { id: 'connections', label: 'My Connections', count: connections.length },
    { id: 'inmail', label: 'InMail', count: 0 },
    { id: 'starred', label: 'Starred', count: connections.filter(c => (c as any).is_starred).length }
  ];

  const emojis = [
    '😊', '😄', '😍', '👍', '❤️', '😂', '🔥', '👏', 
    '🎉', '💯', '😎', '🤝', '💪', '🙌', '✨', '💡',
    '🚀', '⭐', '🎯', '💼', '📈', '🏆', '💎', '🌟'
  ];

  const reactionEmojis = ['👍', '❤️', '😂', '😮', '😢', '😡'];

  // Main 3-column layout
  return (
    <>
      {/* Mobile Layout */}
      <div className={`md:hidden flex flex-col h-screen bg-gray-50 ${className}`}>
        {selectedConnection ? (
          /* Mobile Chat View */
          <div className="flex flex-col h-full bg-white">
            {/* Mobile Chat Header */}
            <div className="px-4 py-3 border-b border-gray-200 bg-white flex items-center space-x-3 shadow-sm">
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
                  <AvatarImage src={getOtherUser(selectedConnection).profile_image || "/api/placeholder/40/40"} />
                  <AvatarFallback className="bg-blue-500 text-white font-semibold">
                    {getUserInitials(getOtherUser(selectedConnection).name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h2 className="font-semibold text-gray-900">
                    {getOtherUser(selectedConnection).name}
                  </h2>
                  <span className="text-sm text-green-600">Available now</span>
                </div>
              </div>
              <div className="flex items-center space-x-2 ml-auto">
                <Button variant="ghost" size="sm" className="p-2 h-auto">
                  <Phone className="w-5 h-5 text-gray-600" />
                </Button>
                <Button variant="ghost" size="sm" className="p-2 h-auto">
                  <Video className="w-5 h-5 text-gray-600" />
                </Button>
              </div>
            </div>

            {/* Mobile Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-500">
                  <Avatar className="w-20 h-20 mb-4 border-4 border-white shadow-lg">
                    <AvatarImage src={getOtherUser(selectedConnection).profile_image || "/api/placeholder/80/80"} />
                    <AvatarFallback className="bg-blue-500 text-white font-semibold text-xl">
                      {getUserInitials(getOtherUser(selectedConnection).name)}
                    </AvatarFallback>
                  </Avatar>
                  <h3 className="text-xl font-semibold mb-2">
                    {getOtherUser(selectedConnection).name}
                  </h3>
                  <p className="text-center text-sm text-gray-600 mb-4">
                    Connected on LinkedIn • {getOtherUser(selectedConnection).role}
                  </p>
                  <p className="text-center text-sm text-gray-500">
                    Start your professional conversation
                  </p>
                </div>
              ) : (
                <>
                  {messages.map((message, index) => {
                    const isCurrentUser = message.sender_id === currentUserId;
                    return (
                      <div key={message.id} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} group`}>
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
                <div className="flex-1 relative">
                  <Input
                    ref={inputRef}
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Write a message…"
                    className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-full focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={sending}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 h-auto"
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  >
                    <Smile className="w-4 h-4 text-gray-400" />
                  </Button>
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
                <Input
                  type="text"
                  placeholder="Search messages"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-gray-50 border-gray-200 rounded-full focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                        ? 'border-green-600 text-green-600'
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
                        <Avatar className="w-14 h-14">
                          <AvatarImage src={otherUser.profile_image || "/api/placeholder/56/56"} />
                          <AvatarFallback className="bg-blue-500 text-white font-semibold">
                            {getUserInitials(otherUser.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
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

      {/* Desktop Layout */}
      <div className={`hidden md:flex h-screen bg-gray-50 ${className}`}>
        {/* Left Column - Chat List (320px) */}
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-gray-200 bg-white">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-xl font-semibold text-gray-900">Messaging</h1>
              <div className="flex items-center space-x-1">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="p-2 h-auto hover:bg-gray-100 rounded-full"
                  onClick={() => setShowFloatingDock(true)}
                >
                  <MoreHorizontal className="w-4 h-4 text-gray-600" />
                </Button>
                <Button variant="ghost" size="sm" className="p-2 h-auto hover:bg-gray-100 rounded-full">
                  <Settings className="w-4 h-4 text-gray-600" />
                </Button>
              </div>
            </div>
            
            {/* Search Bar */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <Input
                type="text"
                placeholder="Search messages"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border-gray-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              />
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-200 overflow-x-auto bg-white">
            <div className="flex">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-all hover:bg-gray-50 ${
                    activeTab === tab.id
                      ? 'border-green-600 text-green-600 bg-green-50'
                      : 'border-transparent text-gray-600'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <span>{tab.label}</span>
                    {tab.count > 0 && (
                      <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                        activeTab === tab.id
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}>
                        {tab.count}
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Connections List */}
          <div className="flex-1 overflow-y-auto bg-white">
            {loading ? (
              <div className="flex justify-center items-center p-8">
                <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : filterConnections().length === 0 ? (
              <div className="text-center p-8 text-gray-500">
                <MessageCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p className="text-lg font-medium mb-2">No conversations</p>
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
                      <div className="relative flex-shrink-0">
                        <Avatar className="w-14 h-14 border-2 border-white shadow-sm">
                          <AvatarImage src={otherUser.profile_image || "/api/placeholder/56/56"} />
                          <AvatarFallback className="bg-blue-500 text-white font-semibold text-lg">
                            {getUserInitials(otherUser.name)}
                          </AvatarFallback>
                        </Avatar>
                        {/* Online status indicator */}
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div className="min-w-0 flex-1">
                            <h4 className="font-semibold text-gray-900 truncate text-sm">{otherUser.name}</h4>
                            <p className="text-xs text-gray-500 truncate">
                              {otherUser.designation && otherUser.company 
                                ? `${otherUser.designation} at ${otherUser.company}`
                                : otherUser.role === 'employer' 
                                  ? 'Employer'
                                  : 'Job Seeker'
                              }
                            </p>
                          </div>
                          <div className="flex flex-col items-end space-y-1">
                            {connection.latest_message && (
                              <span className="text-xs text-gray-500">
                                {formatMessageTime(connection.latest_message.created_at)}
                              </span>
                            )}
                            {(connection.unread_count || 0) > 0 && (
                              <div className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                                {connection.unread_count}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <p className="text-sm text-gray-600 truncate mt-1">
                          {getLastMessagePreview(connection)}
                        </p>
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
              <div className="px-6 py-4 border-b border-gray-200 bg-white shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="relative">
                      <Avatar className="w-12 h-12 border-2 border-white shadow-sm">
                        <AvatarImage src={getOtherUser(selectedConnection).profile_image || "/api/placeholder/48/48"} />
                        <AvatarFallback className="bg-blue-500 text-white font-semibold">
                          {getUserInitials(getOtherUser(selectedConnection).name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                    </div>
                    
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">
                        {getOtherUser(selectedConnection).name}
                      </h2>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-600">
                          {getOtherUser(selectedConnection).designation || 'Professional'}
                        </span>
                        {getOtherUser(selectedConnection).company && (
                          <>
                            <span className="text-sm text-gray-400">•</span>
                            <span className="text-sm text-gray-600">
                              {getOtherUser(selectedConnection).company}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-sm text-green-600 font-medium">Available on mobile</span>
                        <span className="text-sm text-gray-400">•</span>
                        <span className="text-sm text-gray-500 capitalize">
                          {getOtherUser(selectedConnection).role}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="p-2 h-auto hover:bg-gray-100 rounded-full"
                    >
                      <Phone className="w-5 h-5 text-gray-600" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="p-2 h-auto hover:bg-gray-100 rounded-full"
                    >
                      <Video className="w-5 h-5 text-gray-600" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="p-2 h-auto hover:bg-gray-100 rounded-full"
                    >
                      <Info className="w-5 h-5 text-gray-600" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="p-2 h-auto hover:bg-gray-100 rounded-full"
                      onClick={() => setIsStarred(!isStarred)}
                    >
                      {isStarred ? (
                        <Star className="w-5 h-5 text-yellow-500 fill-current" />
                      ) : (
                        <StarOff className="w-5 h-5 text-gray-600" />
                      )}
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="p-2 h-auto hover:bg-gray-100 rounded-full"
                    >
                      <MoreHorizontal className="w-5 h-5 text-gray-600" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500">
                    <Avatar className="w-24 h-24 mb-4 border-4 border-white shadow-lg">
                      <AvatarImage src={getOtherUser(selectedConnection).profile_image || "/api/placeholder/96/96"} />
                      <AvatarFallback className="bg-blue-500 text-white font-semibold text-2xl">
                        {getUserInitials(getOtherUser(selectedConnection).name)}
                      </AvatarFallback>
                    </Avatar>
                    <h3 className="text-2xl font-semibold mb-2 text-gray-900">
                      {getOtherUser(selectedConnection).name}
                    </h3>
                    <p className="text-center max-w-md text-gray-600 mb-6">
                      You're connected on LinkedIn • {getOtherUser(selectedConnection).role}
                    </p>
                    <p className="text-center max-w-md text-gray-500">
                      Start a conversation to strengthen your professional relationship.
                    </p>
                  </div>
                ) : (
                  <>
                    {messages.map((message, index) => {
                      const isCurrentUser = message.sender_id === currentUserId;
                      const prevMessage = messages[index - 1];
                      const showAvatar = index === 0 || !prevMessage || prevMessage.sender_id !== message.sender_id;
                      const showTime = index === messages.length - 1 || 
                        (messages[index + 1] && messages[index + 1] && new Date(messages[index + 1]!.created_at).getTime() - new Date(message.created_at).getTime() > 300000);
                      
                      return (
                        <div key={message.id} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} group`}>
                          <div className={`flex space-x-3 max-w-2xl ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}>
                            {!isCurrentUser && (
                              <div className="flex-shrink-0">
                                {showAvatar ? (
                                  <Avatar className="w-10 h-10 border-2 border-white shadow-sm">
                                    <AvatarImage src={getOtherUser(selectedConnection).profile_image || "/api/placeholder/40/40"} />
                                    <AvatarFallback className="bg-gray-200 text-gray-600 text-sm font-semibold">
                                      {getUserInitials(getOtherUser(selectedConnection).name)}
                                    </AvatarFallback>
                                  </Avatar>
                                ) : (
                                  <div className="w-10 h-10" />
                                )}
                              </div>
                            )}
                            
                            <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'}`}>
                              <div className={`px-4 py-3 rounded-2xl max-w-md ${
                                isCurrentUser 
                                  ? 'bg-blue-600 text-white rounded-br-md' 
                                  : 'bg-white text-gray-900 border border-gray-200 rounded-bl-md shadow-sm'
                              }`}>
                                <p className="text-sm leading-relaxed break-words">{message.message}</p>
                              </div>
                              
                              {/* Message reactions and timestamp */}
                              <div className={`flex items-center mt-2 space-x-3 opacity-0 group-hover:opacity-100 transition-opacity ${
                                isCurrentUser ? 'flex-row-reverse' : 'flex-row'
                              }`}>
                                <span className="text-xs text-gray-500">
                                  {formatMessageTime(message.created_at)}
                                </span>
                                <div className="flex items-center space-x-1">
                                  {reactionEmojis.slice(0, 3).map((emoji, emojiIndex) => (
                                    <Button 
                                      key={emojiIndex}
                                      variant="ghost" 
                                      size="sm" 
                                      className="p-1 h-auto hover:bg-gray-200 rounded-full text-sm"
                                      onClick={() => {
                                        // Add reaction logic here
                                        logger.debug(`Reacted with ${emoji} to message ${message.id}`);
                                      }}
                                    >
                                      {emoji}
                                    </Button>
                                  ))}
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="p-1 h-auto hover:bg-gray-200 rounded-full"
                                  >
                                    <MoreHorizontal className="w-3 h-3 text-gray-400" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    
                    {/* Typing indicator */}
                    {isTyping && (
                      <div className="flex justify-start">
                        <div className="flex space-x-3 max-w-md">
                          <Avatar className="w-10 h-10 border-2 border-white shadow-sm">
                            <AvatarImage src={getOtherUser(selectedConnection).profile_image || "/api/placeholder/40/40"} />
                            <AvatarFallback className="bg-gray-200 text-gray-600 text-sm font-semibold">
                              {getUserInitials(getOtherUser(selectedConnection).name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                            <div className="flex space-x-1">
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              {/* Message Input */}
              <div className="p-6 bg-white border-t border-gray-200">
                <div className="flex items-end space-x-4">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="p-2 h-auto hover:bg-gray-100 rounded-full"
                  >
                    <Plus className="w-5 h-5 text-gray-600" />
                  </Button>
                  
                  <div className="flex-1 relative">
                    <Input
                      ref={inputRef}
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Write a message…"
                      className="w-full px-4 py-3 pr-24 border border-gray-300 rounded-full focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                      disabled={sending}
                    />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center space-x-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="p-2 h-auto hover:bg-gray-100 rounded-full"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      >
                        <Smile className="w-4 h-4 text-gray-400" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="p-2 h-auto hover:bg-gray-100 rounded-full"
                      >
                        <Paperclip className="w-4 h-4 text-gray-400" />
                      </Button>
                    </div>
                    
                    {/* Emoji Picker */}
                    {showEmojiPicker && (
                      <div className="absolute bottom-16 right-0 bg-white border border-gray-200 rounded-xl shadow-xl p-4 z-10 w-80">
                        <div className="mb-3">
                          <h4 className="text-sm font-semibold text-gray-900 mb-2">Frequently used</h4>
                          <div className="grid grid-cols-8 gap-2">
                            {reactionEmojis.map((emoji, index) => (
                              <button
                                key={index}
                                onClick={() => {
                                  setNewMessage(prev => prev + emoji);
                                  setShowEmojiPicker(false);
                                  inputRef.current?.focus();
                                }}
                                className="p-2 hover:bg-gray-100 rounded-lg text-lg transition-colors"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-gray-900 mb-2">All emojis</h4>
                          <div className="grid grid-cols-8 gap-2 max-h-48 overflow-y-auto">
                            {emojis.map((emoji, index) => (
                              <button
                                key={index}
                                onClick={() => {
                                  setNewMessage(prev => prev + emoji);
                                  setShowEmojiPicker(false);
                                  inputRef.current?.focus();
                                }}
                                className="p-2 hover:bg-gray-100 rounded-lg text-lg transition-colors"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <Button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || sending}
                    className={`px-6 py-3 rounded-full flex items-center space-x-2 font-medium transition-all ${
                      newMessage.trim() 
                        ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl' 
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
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
            </>
          ) : (
            /* No chat selected */
            <div className="flex flex-col items-center justify-center h-full text-gray-500 bg-gray-50">
              <MessageCircle className="w-20 h-20 mb-6 text-gray-300" />
              <h2 className="text-2xl font-semibold mb-4 text-gray-900">Your conversations</h2>
              <p className="text-lg text-center max-w-md text-gray-600 mb-8">
                Select a conversation from the list to start messaging with your professional network.
              </p>
              <div className="flex items-center space-x-8 text-sm text-gray-400">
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

        {/* Right Column - Sidebar (320px) */}
        <div className="w-80 bg-gray-50 border-l border-gray-200 p-6 space-y-6 overflow-y-auto">
          {/* State Bank of India Ad Card */}
          <Card className="bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-blue-900">State Bank of India</h3>
                  <p className="text-xs text-blue-700">Promoted</p>
                </div>
              </div>
              <p className="text-sm text-blue-700 mb-3 leading-relaxed">
                Join India's largest public sector bank. Explore career opportunities in banking and finance.
              </p>
              <Button size="sm" className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                Learn More
              </Button>
            </CardContent>
          </Card>

          {/* Premium Investment Banner */}
          <Card className="bg-gradient-to-br from-yellow-50 to-amber-100 border-yellow-200">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center">
                  <Star className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-yellow-900">Premium</h3>
                  <p className="text-xs text-yellow-700">Investment in your career</p>
                </div>
              </div>
              <p className="text-sm text-yellow-800 mb-3 font-medium">
                Your career is worth the investment
              </p>
              <p className="text-xs text-yellow-700 mb-4 leading-relaxed">
                See who's viewed your profile and unlock premium messaging features.
              </p>
              <Button size="sm" className="w-full bg-yellow-600 hover:bg-yellow-700 text-white">
                Try Premium Free
              </Button>
            </CardContent>
          </Card>

          {/* Profile Growth Card */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3 mb-4">
                <User className="w-5 h-5 text-blue-600" />
                <h3 className="font-semibold text-gray-900">Profile Growth</h3>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-sm text-green-900">Profile Views</h4>
                    <p className="text-xs text-green-700">+12 this week</p>
                  </div>
                  <div className="text-2xl font-bold text-green-600">47</div>
                </div>
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div>
                    <h4 className="font-medium text-sm text-blue-900">Connection Requests</h4>
                    <p className="text-xs text-blue-700">+3 pending</p>
                  </div>
                  <div className="text-2xl font-bold text-blue-600">8</div>
                </div>
              </div>
              <Button variant="outline" size="sm" className="w-full mt-4">
                View Profile Analytics
              </Button>
            </CardContent>
          </Card>

          {/* Recommended Jobs */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <Briefcase className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-900">Job Opportunities</h3>
                </div>
                <Button variant="ghost" size="sm" className="text-xs text-blue-600">
                  View all
                </Button>
              </div>
              <div className="space-y-3">
                {[
                  { title: "Senior Full Stack Developer", company: "Tech Corp", location: "Remote", salary: "$90k - $130k", posted: "2d" },
                  { title: "Product Manager", company: "StartupXYZ", location: "Bangalore", salary: "₹25L - ₹40L", posted: "4d" },
                  { title: "UI/UX Designer", company: "Design Studio", location: "Mumbai", salary: "₹12L - ₹18L", posted: "1w" }
                ].map((job, i) => (
                  <div key={i} className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors">
                    <h4 className="font-medium text-sm text-gray-900 mb-1 truncate">
                      {job.title}
                    </h4>
                    <p className="text-xs text-gray-600 mb-2">{job.company} • {job.location}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-green-600 font-medium">{job.salary}</span>
                      <span className="text-xs text-gray-500">{job.posted} ago</span>
                    </div>
                  </div>
                ))}
              </div>
              <Button variant="outline" size="sm" className="w-full mt-4">
                Find More Jobs
              </Button>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-2">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="w-full justify-start hover:bg-gray-100"
                >
                  <Users className="w-4 h-4 mr-3 text-blue-600" />
                  Discover Connections
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="w-full justify-start hover:bg-gray-100"
                >
                  <MessageCircle className="w-4 h-4 mr-3 text-green-600" />
                  Start New Conversation
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="w-full justify-start hover:bg-gray-100"
                >
                  <Settings className="w-4 h-4 mr-3 text-gray-600" />
                  Message Preferences
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Footer Links */}
          <div className="text-xs text-gray-500 space-y-3 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-2 gap-2">
              <a href="#" className="hover:text-blue-600 transition-colors">About</a>
              <a href="#" className="hover:text-blue-600 transition-colors">Accessibility</a>
              <a href="#" className="hover:text-blue-600 transition-colors">Help Center</a>
              <a href="#" className="hover:text-blue-600 transition-colors">Privacy & Terms</a>
              <a href="#" className="hover:text-blue-600 transition-colors">Ad Choices</a>
              <a href="#" className="hover:text-blue-600 transition-colors">Advertising</a>
              <a href="#" className="hover:text-blue-600 transition-colors">Business Services</a>
              <a href="#" className="hover:text-blue-600 transition-colors">Get the app</a>
            </div>
            <div className="pt-3 border-t border-gray-200">
              <p className="flex items-center space-x-1">
                <span>LinkedIn Corporation</span>
                <span>© 2025</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Chat Dock (Bottom Right) */}
      {showFloatingDock && (
        <FloatingChatDock 
          connections={connections}
          onChatSelect={openFloatingChat}
          onClose={() => setShowFloatingDock(false)}
        />
      )}

      {/* Floating Chat Windows */}
      {floatingChats.map((connection, index) => (
        <FloatingChatWindow
          key={connection.id}
          connection={connection}
          style={{
            right: `${16 + index * 20}px`,
            zIndex: 1000 + index
          }}
          onClose={() => closeFloatingChat(connection.id)}
        />
      ))}
    </>
  );
};

// Floating Chat Dock Component
const FloatingChatDock: React.FC<{
  connections: Connection[];
  onChatSelect: (connection: Connection) => void;
  onClose: () => void;
}> = ({ connections, onChatSelect, onClose }) => {
  return (
    <div className="fixed bottom-20 right-4 w-80 bg-white rounded-xl shadow-2xl border border-gray-200 z-50">
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <MessageCircle className="w-5 h-5 text-blue-600" />
          <h3 className="font-semibold text-gray-900">Messaging</h3>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose} className="p-1.5 h-auto hover:bg-gray-100 rounded-full">
          <X className="w-4 h-4 text-gray-600" />
        </Button>
      </div>
      
      {/* Quick Search */}
      <div className="p-3 border-b border-gray-100">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search conversations"
            className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 border-gray-200 rounded-full"
          />
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto">
        {connections.slice(0, 6).map((connection) => {
          const otherUser = (() => {
            if (connection.other_user) {
              return {
                id: connection.other_user.id,
                name: connection.other_user.name || 'Unknown User',
                role: connection.other_user.role,
                profile_image: (connection.other_user as any).profile_image || (connection.other_user as any).profile_picture || null,
              };
            }
            
            const currentUserId = parseInt(localStorage.getItem('userId') || '0');
            if ((connection as any).sender_id === currentUserId) {
              const receiver = (connection as any).receiver;
              return {
                id: (connection as any).receiver_id,
                name: receiver?.name || 'Unknown User',
                role: (connection as any).receiver_role,
                profile_image: receiver?.profile_picture || receiver?.profile_image || null,
              };
            } else {
              const sender = (connection as any).sender;
              return {
                id: (connection as any).sender_id,
                name: sender?.name || 'Unknown User',
                role: (connection as any).sender_role,
                profile_image: sender?.profile_picture || sender?.profile_image || null,
              };
            }
          })();

          return (
            <div
              key={connection.id}
              onClick={() => {
                onChatSelect(connection);
                onClose();
              }}
              className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors"
            >
              <div className="flex items-center space-x-3">
                <div className="relative flex-shrink-0">
                  <Avatar className="w-11 h-11">
                    <AvatarImage src={otherUser.profile_image || "/api/placeholder/44/44"} />
                    <AvatarFallback className="bg-blue-100 text-blue-700 font-semibold text-sm">
                      {otherUser.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  {(connection.unread_count || 0) > 0 && (
                    <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                      {connection.unread_count}
                    </div>
                  )}
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-sm text-gray-900 truncate">{otherUser.name}</h4>
                    {connection.latest_message && (
                      <span className="text-xs text-gray-500">
                        {(() => {
                          const date = new Date(connection.latest_message.created_at);
                          const now = new Date();
                          const diffInMinutes = (now.getTime() - date.getTime()) / (1000 * 60);
                          
                          if (diffInMinutes < 1) return 'now';
                          if (diffInMinutes < 60) return `${Math.floor(diffInMinutes)}m`;
                          if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`;
                          return `${Math.floor(diffInMinutes / 1440)}d`;
                        })()}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-600 truncate mt-1">
                    {connection.latest_message?.message || 'Start a conversation'}
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <Badge variant="outline" className="text-xs px-1.5 py-0.5 capitalize">
                      {otherUser.role}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      {connections.length === 0 && (
        <div className="p-8 text-center text-gray-500">
          <MessageCircle className="w-8 h-8 mx-auto mb-2 text-gray-300" />
          <p className="text-sm">No conversations yet</p>
        </div>
      )}
      
      {connections.length > 6 && (
        <div className="p-3 border-t border-gray-100">
          <Button variant="ghost" size="sm" className="w-full text-blue-600 hover:bg-blue-50">
            View all conversations ({connections.length})
          </Button>
        </div>
      )}
    </div>
  );
};

// Floating Chat Window Component
const FloatingChatWindow: React.FC<{
  connection: Connection;
  style: React.CSSProperties;
  onClose: () => void;
}> = ({ connection, style, onClose }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isMinimized, setIsMinimized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const otherUser = (() => {
    if (connection.other_user) {
      return {
        name: connection.other_user.name || 'Unknown User',
        profile_image: (connection.other_user as any).profile_image || (connection.other_user as any).profile_picture || null,
        role: connection.other_user.role,
      };
    }
    
    const currentUserId = parseInt(localStorage.getItem('userId') || '0');
    if ((connection as any).sender_id === currentUserId) {
      const receiver = (connection as any).receiver;
      return {
        name: receiver?.name || 'Unknown User',
        profile_image: receiver?.profile_picture || receiver?.profile_image || null,
        role: (connection as any).receiver_role,
      };
    } else {
      const sender = (connection as any).sender;
      return {
        name: sender?.name || 'Unknown User',
        profile_image: sender?.profile_picture || sender?.profile_image || null,
        role: (connection as any).sender_role,
      };
    }
  })();

  useEffect(() => {
    loadMessages();
  }, [connection.id]);

  useEffect(() => {
    if (messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      const messagesData = await connectionService.getMessages(connection.id);
      setMessages(messagesData.data || []);
    } catch (error) {
      logger.error('Failed to load messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || sending) return;

    try {
      setSending(true);
      const message = await connectionService.sendMessage(connection.id, newMessage.trim());
      setMessages(prev => [...prev, message]);
      setNewMessage('');
    } catch (error) {
      logger.error('Failed to send message:', error);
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

  return (
    <div 
      className={`fixed bottom-0 bg-white rounded-t-xl shadow-2xl border border-gray-200 transition-all duration-300 ${
        isMinimized ? 'w-64 h-16' : 'w-80 h-[500px]'
      }`}
      style={style}
    >
      {/* Header */}
      <div 
        className="p-4 border-b border-gray-200 flex items-center justify-between cursor-pointer rounded-t-xl bg-white hover:bg-gray-50 transition-colors"
        onClick={() => setIsMinimized(!isMinimized)}
      >
        <div className="flex items-center space-x-3 min-w-0 flex-1">
          <div className="relative flex-shrink-0">
            <Avatar className="w-9 h-9">
              <AvatarImage src={otherUser.profile_image || "/api/placeholder/36/36"} />
              <AvatarFallback className="bg-blue-500 text-white text-sm font-semibold">
                {otherUser.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="font-semibold text-sm text-gray-900 truncate">{otherUser.name}</h4>
            <p className="text-xs text-green-600">Active now</p>
          </div>
        </div>
        <div className="flex items-center space-x-1 flex-shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setIsMinimized(!isMinimized);
            }}
            className="p-1.5 h-auto hover:bg-gray-200 rounded-full"
          >
            {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="p-1.5 h-auto hover:bg-gray-200 rounded-full"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Content */}
      {!isMinimized && (
        <>
          {/* Messages */}
          <div className="h-80 overflow-y-auto p-4 space-y-3 bg-gray-50">
            {loading ? (
              <div className="flex justify-center items-center h-full">
                <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500">
                <Avatar className="w-16 h-16 mb-3 border-2 border-white shadow-lg">
                  <AvatarImage src={otherUser.profile_image || "/api/placeholder/64/64"} />
                  <AvatarFallback className="bg-blue-500 text-white text-lg font-semibold">
                    {otherUser.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <h4 className="font-semibold text-gray-900 mb-1">{otherUser.name}</h4>
                <p className="text-sm text-gray-600 text-center">Connected on LinkedIn</p>
                <p className="text-xs text-gray-500 mt-2">Start your conversation</p>
              </div>
            ) : (
              <>
                {messages.map((message) => {
                  const isCurrentUser = message.sender_id === parseInt(localStorage.getItem('userId') || '0');
                  return (
                    <div key={message.id} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} group`}>
                      <div className={`max-w-xs px-3 py-2 rounded-2xl text-sm break-words ${
                        isCurrentUser 
                          ? 'bg-blue-600 text-white rounded-br-md' 
                          : 'bg-white text-gray-900 border border-gray-200 rounded-bl-md shadow-sm'
                      }`}>
                        {message.message}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Input */}
          <div className="p-4 border-t border-gray-200 bg-white rounded-b-xl">
            <div className="flex items-center space-x-2">
              <div className="flex-1 relative">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Write a message…"
                  className="w-full pr-10 py-2 text-sm border-gray-300 rounded-full focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={sending}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 p-1.5 h-auto hover:bg-gray-100 rounded-full"
                >
                  <Smile className="w-4 h-4 text-gray-400" />
                </Button>
              </div>
              <Button
                onClick={handleSendMessage}
                size="sm"
                className={`p-2.5 rounded-full ${
                  newMessage.trim() 
                    ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
                disabled={!newMessage.trim() || sending}
              >
                {sending ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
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

export default LinkedInMessagingNew;
