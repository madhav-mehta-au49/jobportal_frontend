'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { MessageCircle, X, Search, Send, User, Smile, Paperclip, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { connectionService, type ChatMessage, type Connection } from '../app/services/connectionService';
import { getCurrentUserCandidateProfile } from '../app/services/candidate/candidateApi';
import { useToast } from '@/components/ui/use-toast';

interface LinkedInStyleMessagingProps {
  targetUserId?: number;
  onConnectionClick?: (connection: Connection) => void;
}

const LinkedInStyleMessaging: React.FC<LinkedInStyleMessagingProps> = ({
  targetUserId,
  onConnectionClick
}) => {
  // State management
  const [connections, setConnections] = useState<Connection[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedConnection, setSelectedConnection] = useState<Connection | null>(null);
  const [activeTab, setActiveTab] = useState<'focused' | 'other'>('focused');
  const [searchTerm, setSearchTerm] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  
  // LinkedIn-style interface states
  const [isChatWindowOpen, setIsChatWindowOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const { toast } = useToast();

  // Utility functions
  const getOtherUser = (connection: Connection) => {
    if (connection.other_user) {
      return {
        id: connection.other_user.id,
        name: connection.other_user.name,
        email: connection.other_user.email,
        role: connection.other_user.role,
        profile_image: connection.other_user.candidate?.profile_picture || '',
        designation: connection.other_user.candidate?.designation || '',
        company: connection.other_user.candidate?.company || ''
      };
    }
    
    const otherUser = connection.sender_id === currentUserId ? connection.receiver : connection.sender;
    return otherUser ? {
      id: otherUser.id,
      name: otherUser.name,
      email: otherUser.email,
      role: connection.sender_id === currentUserId ? connection.receiver_role : connection.sender_role,
      profile_image: otherUser.profile_picture || '',
      designation: '',
      company: ''
    } : {
      id: 0,
      name: 'Unknown User',
      email: '',
      role: 'candidate',
      profile_image: '',
      designation: '',
      company: ''
    };
  };

  const getUserInitials = (name: string): string => {
    return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const formatMessageTime = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = (now.getTime() - date.getTime()) / (1000 * 60);

    if (diffInMinutes < 1) return 'now';
    if (diffInMinutes < 60) return `${Math.floor(diffInMinutes)}m`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`;
    if (diffInMinutes < 10080) return `${Math.floor(diffInMinutes / 1440)}d`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getMessagePreview = (connection: Connection): string => {
    if (!connection.latest_message) return 'Start a conversation';
    const message = connection.latest_message.message || '';
    return message.length > 50 ? message.substring(0, 47) + '...' : message;
  };

  const isProfileLinkMessage = (message: string): boolean => {
    return (message.includes('**Profile Link**') || message.includes('Profile Link')) && 
           (message.includes('/user/candidate/') || message.includes('View My Complete Profile:'));
  };

  // Handle connection selection (LinkedIn-style: sidebar stays, chat window opens)
  const handleConnectionSelect = (connection: Connection) => {
    logger.debug('🔗 LinkedIn-style: Contact selected, opening chat window');
    
    if (onConnectionClick) {
      onConnectionClick(connection);
      return;
    }
    
    setSelectedConnection(connection);
    setIsChatWindowOpen(true);
    loadMessages(connection.id);
  };

  // Load messages for selected connection
  const loadMessages = async (connectionId: number) => {
    try {
      const messagesData = await connectionService.getMessages(connectionId);
      setMessages(messagesData.data || []);
      logger.debug('💬 Messages loaded for connection:', connectionId, messagesData.data?.length || 0);
    } catch (error) {
      logger.error('❌ Error loading messages:', error);
    }
  };

  // Send message
  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConnection || sending) return;

    setSending(true);
    try {
      const message = await connectionService.sendMessage(selectedConnection.id, newMessage.trim());
      setMessages(prev => [...prev, message]);
      setNewMessage('');
      
      // Update connection's latest message in the sidebar
      setConnections(prev => prev.map(conn => 
        conn.id === selectedConnection.id 
          ? { ...conn, latest_message: message }
          : conn
      ));
      
      logger.debug('✅ Message sent successfully');
    } catch (error) {
      logger.error('❌ Error sending message:', error);
      toast({
        title: 'Message Failed',
        description: 'Unable to send message. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  // Send Resume function (candidates only)
  const handleSendResume = async () => {
    if (!selectedConnection || currentUserRole !== 'candidate') return;
    
    try {
      setSending(true);
      
      const userId = localStorage.getItem('userId');
      let candidateSlug = userId;
      let profileData = {};
      
      try {
        const candidateResponse = await getCurrentUserCandidateProfile();
        if (candidateResponse?.candidate) {
          profileData = candidateResponse.candidate;
          candidateSlug = candidateResponse.candidate.slug || userId;
        }
      } catch (error) {
        logger.warn('Could not fetch candidate profile');
      }
      
      const profileUrl = `${window.location.origin}/user/candidate/${candidateSlug}`;
      const candidateName = (profileData as any)?.name || 'My';
      
      const profileMessage = `🔗 **${candidateName} Profile Link**\n\nHi! I'd like to share my professional profile with you.\n\n📋 **View My Complete Profile:** ${profileUrl}\n\nThis includes my work experience, skills, education, and contact information.\n\nLooking forward to connecting with you! 🤝`;
      
      const message = await connectionService.sendMessage(selectedConnection.id, profileMessage);
      setMessages(prev => [...prev, message]);
      
      toast({
        title: '✅ Resume Sent Successfully!',
        description: 'Your profile has been shared.',
      });
      
    } catch (error) {
      logger.error('Failed to send resume:', error);
      toast({
        title: 'Resume Send Failed',
        description: 'Unable to send resume. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  // Filter connections based on active tab
  const filterConnections = () => {
    return connections.filter(conn => {
      const otherUser = getOtherUser(conn);
      const matchesSearch = searchTerm === '' || otherUser.name.toLowerCase().includes(searchTerm.toLowerCase());
      
      if (activeTab === 'focused') {
        return matchesSearch && (conn.latest_message || (conn.unread_count || 0) > 0);
      }
      
      return matchesSearch; // 'other' tab shows all
    });
  };

  // Load data
  const loadData = async () => {
    try {
      setLoading(true);
      
      const savedUserId = localStorage.getItem('userId');
      const savedUserRole = localStorage.getItem('userRole');
      
      if (savedUserId && savedUserRole) {
        setCurrentUserId(parseInt(savedUserId));
        setCurrentUserRole(savedUserRole);
      } else {
        try {
          const profile = await getCurrentUserCandidateProfile();
          if (profile?.candidate) {
            setCurrentUserId(profile.candidate.id);
            setCurrentUserRole('candidate');
          }
        } catch (error) {
          logger.debug('Could not determine user role');
        }
      }

      const connectionsData = await connectionService.getConnections();
      setConnections(connectionsData);
    } catch (error) {
      logger.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Initialize
  useEffect(() => {
    loadData();
  }, []);

  // Handle targetUserId
  useEffect(() => {
    if (targetUserId && connections.length > 0) {
      const targetConnection = connections.find(conn => {
        const otherUser = getOtherUser(conn);
        return otherUser.id === targetUserId;
      });
      
      if (targetConnection) {
        handleConnectionSelect(targetConnection);
      }
    }
  }, [targetUserId, connections]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading messaging...</p>
        </div>
      </div>
    );
  }

  if (!currentUserId || !currentUserRole) {
    return null;
  }

  const filteredConnections = filterConnections();

  return (
    <>
      {/* Desktop Layout - LinkedIn Style: Sidebar + Chat Window */}
      <div className="hidden md:flex h-screen bg-gray-50">
        {/* Left Panel - Chat Sidebar (Always visible) */}
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
          {/* Sidebar Header */}
          <div className="p-4 border-b border-gray-200 bg-white">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-xl font-semibold text-gray-900">Messaging</h1>
              <Button variant="ghost" size="sm" className="p-2 h-auto">
                <MessageCircle className="w-5 h-5 text-gray-600" />
              </Button>
            </div>
            
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <Input
                type="text"
                placeholder="Search conversations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 text-sm focus:bg-white"
              />
            </div>
          </div>

          {/* LinkedIn-style Tabs */}
          <div className="border-b border-gray-200 bg-white">
            <div className="flex">
              <button
                onClick={() => setActiveTab('focused')}
                className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'focused'
                    ? 'border-blue-600 text-blue-600 bg-blue-50'
                    : 'border-transparent text-gray-600 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-center space-x-2">
                  <span>Focused</span>
                  {connections.filter(c => c.latest_message || (c.unread_count || 0) > 0).length > 0 && (
                    <Badge variant="secondary" className="bg-gray-100 text-gray-600 text-xs">
                      {connections.filter(c => c.latest_message || (c.unread_count || 0) > 0).length}
                    </Badge>
                  )}
                </div>
              </button>
              
              <button
                onClick={() => setActiveTab('other')}
                className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === 'other'
                    ? 'border-blue-600 text-blue-600 bg-blue-50'
                    : 'border-transparent text-gray-600 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-center space-x-2">
                  <span>Other</span>
                  <Badge variant="secondary" className="bg-gray-100 text-gray-600 text-xs">
                    {connections.length}
                  </Badge>
                </div>
              </button>
            </div>
          </div>

          {/* Connections List */}
          <div className="flex-1 overflow-y-auto">
            {filteredConnections.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full p-8 text-gray-500">
                <MessageCircle className="w-12 h-12 mb-4 text-gray-300" />
                <h3 className="text-lg font-medium mb-2">
                  {activeTab === 'focused' ? 'No recent conversations' : 'No connections yet'}
                </h3>
                <p className="text-sm text-center">
                  {activeTab === 'focused' 
                    ? 'Your active conversations will appear here' 
                    : 'Start connecting to begin messaging'
                  }
                </p>
              </div>
            ) : (
              filteredConnections.map((connection) => {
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
                          <AvatarImage src={otherUser.profile_image || ""} />
                          <AvatarFallback className="bg-blue-500 text-white font-semibold">
                            {getUserInitials(otherUser.name)}
                          </AvatarFallback>
                        </Avatar>
                        {/* Online indicator */}
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div className="min-w-0 flex-1">
                            <h4 className="font-semibold text-gray-900 truncate text-sm">{otherUser.name}</h4>
                            <p className="text-xs text-gray-500 truncate">
                              {otherUser.designation && otherUser.company 
                                ? `${otherUser.designation} at ${otherUser.company}`
                                : otherUser.role === 'employer' ? 'Employer' : 'Job Seeker'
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
                        <div className="mt-1">
                          <p className="text-xs text-gray-500 truncate">
                            {getMessagePreview(connection)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Panel - Chat Window (Opens when contact selected) */}
        <div className={`flex-1 bg-white transition-all duration-300 ease-out ${
          isChatWindowOpen && selectedConnection ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0 pointer-events-none'
        }`}>
          {selectedConnection ? (
            <>
              {/* Chat Header */}
              <div className="px-6 py-4 border-b border-gray-200 bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="relative">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={getOtherUser(selectedConnection).profile_image || ""} />
                        <AvatarFallback className="bg-blue-500 text-white font-semibold">
                          {getUserInitials(getOtherUser(selectedConnection).name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                    </div>
                    
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">{getOtherUser(selectedConnection).name}</h2>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-sm text-green-600 font-medium">Active now</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsChatWindowOpen(false)}
                      className="p-2 h-auto hover:bg-gray-100 rounded-full"
                    >
                      <X className="w-5 h-5 text-gray-500" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50" style={{ height: 'calc(100vh - 140px)' }}>
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500">
                    <Avatar className="w-24 h-24 mb-4">
                      <AvatarImage src={getOtherUser(selectedConnection).profile_image || ""} />
                      <AvatarFallback className="bg-blue-500 text-white font-semibold text-2xl">
                        {getUserInitials(getOtherUser(selectedConnection).name)}
                      </AvatarFallback>
                    </Avatar>
                    <h3 className="text-xl font-semibold mb-2">{getOtherUser(selectedConnection).name}</h3>
                    <p className="text-center mb-4">Start a conversation with {getOtherUser(selectedConnection).name}</p>
                    <Button 
                      onClick={() => setNewMessage("Hi! Nice to connect with you.")}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      Send greeting
                    </Button>
                  </div>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.sender_id === currentUserId ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
                          message.sender_id === currentUserId
                            ? 'bg-blue-600 text-white rounded-br-md'
                            : 'bg-white text-gray-900 rounded-bl-md border'
                        }`}
                      >
                        <p className="text-sm">{message.message}</p>
                        <p className={`text-xs mt-1 ${
                          message.sender_id === currentUserId ? 'text-blue-100' : 'text-gray-500'
                        }`}>
                          {formatMessageTime(message.created_at)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Message Input Area */}
              <div className="p-6 bg-white border-t border-gray-200">
                <div className="flex items-center space-x-4">
                  {/* Send Resume Button - Candidates Only */}
                  {currentUserRole === 'candidate' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleSendResume}
                      className="px-3 py-2 h-auto rounded-full border-green-200 hover:border-green-300 hover:bg-green-50 bg-green-50 text-xs font-medium flex-shrink-0"
                      disabled={sending}
                    >
                      <User className="w-4 h-4 text-green-600 mr-1" />
                      Send Resume
                    </Button>
                  )}
                  
                  {/* Message Input */}
                  <div className="flex-1 relative">
                    <div className="flex items-center space-x-3 bg-gray-50 rounded-full px-4 py-2 border border-gray-200 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500">
                      {/* LinkedIn-style Input Icons */}
                      <Button variant="ghost" size="sm" className="p-1 h-auto hover:bg-gray-100 rounded-full">
                        <Smile className="w-4 h-4 text-gray-500" />
                      </Button>
                      <Button variant="ghost" size="sm" className="p-1 h-auto hover:bg-gray-100 rounded-full">
                        <Paperclip className="w-4 h-4 text-gray-500" />
                      </Button>
                      <Button variant="ghost" size="sm" className="p-1 h-auto hover:bg-gray-100 rounded-full">
                        <ImageIcon className="w-4 h-4 text-gray-500" />
                      </Button>
                      
                      <Input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Write a message..."
                        className="border-none bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-sm flex-1"
                        onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                        disabled={sending}
                      />
                      
                      <Button
                        onClick={sendMessage}
                        disabled={!newMessage.trim() || sending}
                        size="sm"
                        className="px-3 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300"
                      >
                        {sending ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Empty Chat State */
            <div className="flex-1 flex items-center justify-center text-gray-500 bg-gray-50">
              <div className="text-center">
                <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-xl font-semibold mb-2">Select a conversation</h3>
                <p className="text-sm max-w-md">Choose a contact from the sidebar to start messaging</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Layout - Full Screen Experience */}
      <div className="md:hidden">
        {!selectedConnection || !isChatWindowOpen ? (
          /* Mobile Sidebar View */
          <div className="h-screen bg-white">
            {/* Mobile Header */}
            <div className="p-4 border-b border-gray-200 bg-white">
              <h1 className="text-xl font-semibold text-gray-900 mb-4">Messages</h1>
              
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-gray-50 text-sm"
                />
              </div>
            </div>

            {/* Mobile Tabs */}
            <div className="border-b border-gray-200 bg-white">
              <div className="flex">
                <button
                  onClick={() => setActiveTab('focused')}
                  className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 ${
                    activeTab === 'focused'
                      ? 'border-blue-600 text-blue-600 bg-blue-50'
                      : 'border-transparent text-gray-600'
                  }`}
                >
                  Focused
                </button>
                <button
                  onClick={() => setActiveTab('other')}
                  className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 ${
                    activeTab === 'other'
                      ? 'border-blue-600 text-blue-600 bg-blue-50'
                      : 'border-transparent text-gray-600'
                  }`}
                >
                  Other
                </button>
              </div>
            </div>

            {/* Mobile Connections List */}
            <div className="flex-1 overflow-y-auto">
              {filteredConnections.map((connection) => {
                const otherUser = getOtherUser(connection);
                
                return (
                  <div
                    key={connection.id}
                    onClick={() => handleConnectionSelect(connection)}
                    className="p-4 border-b border-gray-100 active:bg-gray-50"
                  >
                    <div className="flex items-center space-x-3">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={otherUser.profile_image || ""} />
                        <AvatarFallback className="bg-blue-500 text-white font-semibold">
                          {getUserInitials(otherUser.name)}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-gray-900 truncate">{otherUser.name}</h4>
                        <p className="text-sm text-gray-500 truncate">{getMessagePreview(connection)}</p>
                        {connection.latest_message && (
                          <span className="text-xs text-gray-400">
                            {formatMessageTime(connection.latest_message.created_at)}
                          </span>
                        )}
                      </div>
                      
                      {(connection.unread_count || 0) > 0 && (
                        <div className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                          {connection.unread_count}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Mobile Chat Window - Full Screen */
          <div className="h-screen bg-white flex flex-col">
            {/* Mobile Chat Header */}
            <div className="px-4 py-3 border-b border-gray-200 bg-white">
              <div className="flex items-center space-x-3">
                <Button
                  onClick={() => {
                    setIsChatWindowOpen(false);
                    setSelectedConnection(null);
                  }}
                  variant="ghost"
                  size="sm"
                  className="p-2 h-auto"
                >
                  ←
                </Button>
                
                <div className="relative">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={getOtherUser(selectedConnection).profile_image || ""} />
                    <AvatarFallback className="bg-blue-500 text-white font-semibold">
                      {getUserInitials(getOtherUser(selectedConnection).name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                </div>
                
                <div className="flex-1">
                  <h2 className="font-semibold text-gray-900">{getOtherUser(selectedConnection).name}</h2>
                  <p className="text-sm text-green-600">Active now</p>
                </div>
              </div>
            </div>

            {/* Mobile Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.sender_id === currentUserId ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs px-4 py-3 rounded-2xl ${
                      message.sender_id === currentUserId
                        ? 'bg-blue-600 text-white rounded-br-md'
                        : 'bg-white text-gray-900 rounded-bl-md border'
                    }`}
                  >
                    <p className="text-sm">{message.message}</p>
                    <p className={`text-xs mt-1 ${
                      message.sender_id === currentUserId ? 'text-blue-100' : 'text-gray-500'
                    }`}>
                      {formatMessageTime(message.created_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Mobile Message Input */}
            <div className="p-4 bg-white border-t border-gray-200">
              <div className="flex items-center space-x-2">
                {/* Send Resume Button - Mobile */}
                {currentUserRole === 'candidate' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSendResume}
                    className="px-2 py-2 h-auto rounded-full border-green-200 hover:bg-green-50 bg-green-50 flex-shrink-0"
                    disabled={sending}
                  >
                    <User className="w-4 h-4 text-green-600 mr-1" />
                    <span className="text-xs">Resume</span>
                  </Button>
                )}
                
                <div className="flex-1 relative">
                  <Input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="pr-12 rounded-full border-gray-300"
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                    disabled={sending}
                  />
                  <Button
                    onClick={sendMessage}
                    disabled={!newMessage.trim() || sending}
                    size="sm"
                    className="absolute right-1 top-1 bottom-1 px-3 rounded-full bg-blue-600 hover:bg-blue-700"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default LinkedInStyleMessaging;