'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { 
  MessageCircle, 
  X, 
  Search, 
  Send, 
  User, 
  Smile, 
  Paperclip, 
  Image as ImageIcon,
  Users,
  MoreHorizontal 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { connectionService, type ChatMessage, type Connection } from '../app/services/connectionService';
import { getCurrentUserCandidateProfile } from '../app/services/candidate/candidateApi';
import { useToast } from '@/components/ui/use-toast';

interface PerfectLinkedInChatProps {
  targetUserId?: number;
  className?: string;
}

const PerfectLinkedInChat: React.FC<PerfectLinkedInChatProps> = ({
  targetUserId,
  className = ''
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
  
  // LinkedIn-style interface state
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

  // LinkedIn-style: Handle connection selection (sidebar stays, chat opens)
  const handleConnectionSelect = (connection: Connection) => {
    logger.debug('🔗 LinkedIn-style: Contact selected, opening chat window');
    
    setSelectedConnection(connection);
    setIsChatWindowOpen(true);
    loadMessages(connection.id);
    
    // For mobile, we'll handle the transition differently
    if (isMobile) {
      // On mobile, we transition to full-screen chat
      logger.debug('📱 Mobile: Transitioning to full-screen chat');
    } else {
      // On desktop, sidebar stays visible and chat window slides in
      logger.debug('💻 Desktop: Chat window sliding in from right');
    }
  };

  // Load messages
  const loadMessages = async (connectionId: number) => {
    try {
      const messagesData = await connectionService.getMessages(connectionId);
      setMessages(messagesData.data || []);
    } catch (error) {
      logger.error('Error loading messages:', error);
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
      
      // Update sidebar preview
      setConnections(prev => prev.map(conn => 
        conn.id === selectedConnection.id 
          ? { ...conn, latest_message: message }
          : conn
      ));
    } catch (error) {
      logger.error('Error sending message:', error);
      toast({
        title: 'Message Failed',
        description: 'Unable to send message. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  // Send Resume (candidates only)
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
        description: 'Unable to send resume.',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  // Filter connections
  const filterConnections = () => {
    return connections.filter(conn => {
      const otherUser = getOtherUser(conn);
      const matchesSearch = searchTerm === '' || otherUser.name.toLowerCase().includes(searchTerm.toLowerCase());
      
      if (activeTab === 'focused') {
        return matchesSearch && (conn.latest_message || (conn.unread_count || 0) > 0);
      }
      
      return matchesSearch;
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

  // Detect screen size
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

  // Auto-select target user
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
          <p className="mt-4 text-gray-500">Loading LinkedIn messaging...</p>
        </div>
      </div>
    );
  }

  if (!currentUserId || !currentUserRole) {
    return null;
  }

  const filteredConnections = filterConnections();

  return (
    <div className={`h-screen bg-gray-50 ${className}`}>
      {/* Desktop Layout - Perfect LinkedIn Replication */}
      <div className="hidden md:flex h-full">
        {/* Left Panel - Sidebar (Always Visible) */}
        <div className="w-80 bg-white border-r border-gray-200 flex flex-col shadow-sm">
          {/* Sidebar Header - LinkedIn Style */}
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-xl font-semibold text-gray-900">Messaging</h1>
              <div className="flex items-center space-x-1">
                <Button variant="ghost" size="sm" className="p-2 h-auto hover:bg-gray-100 rounded-full">
                  <MoreHorizontal className="w-4 h-4 text-gray-600" />
                </Button>
              </div>
            </div>
            
            {/* Search Bar - LinkedIn Style */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <Input
                type="text"
                placeholder="Search messages"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 text-sm focus:bg-white focus:ring-2 focus:ring-blue-500 border-gray-200 rounded-md"
              />
            </div>
          </div>

          {/* LinkedIn Tabs - Exact Style */}
          <div className="border-b border-gray-200 bg-white">
            <div className="flex">
              <button
                onClick={() => setActiveTab('focused')}
                className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-all ${
                  activeTab === 'focused'
                    ? 'border-green-600 text-green-600 bg-green-50'
                    : 'border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-800'
                }`}
              >
                <div className="flex items-center justify-center space-x-2">
                  <span>Focused</span>
                  {connections.filter(c => c.latest_message || (c.unread_count || 0) > 0).length > 0 && (
                    <Badge 
                      variant="secondary" 
                      className={`text-xs ${
                        activeTab === 'focused' 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {connections.filter(c => c.latest_message || (c.unread_count || 0) > 0).length}
                    </Badge>
                  )}
                </div>
              </button>
              
              <button
                onClick={() => setActiveTab('other')}
                className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-all ${
                  activeTab === 'other'
                    ? 'border-green-600 text-green-600 bg-green-50'
                    : 'border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-800'
                }`}
              >
                <div className="flex items-center justify-center space-x-2">
                  <span>Other</span>
                  <Badge 
                    variant="secondary" 
                    className={`text-xs ${
                      activeTab === 'other' 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {connections.length}
                  </Badge>
                </div>
              </button>
            </div>
          </div>

          {/* Contact List - LinkedIn Style */}
          <div className="flex-1 overflow-y-auto">
            {filteredConnections.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full p-8 text-gray-500">
                <MessageCircle className="w-12 h-12 mb-4 text-gray-300" />
                <h3 className="text-lg font-medium mb-2">
                  {activeTab === 'focused' ? 'No recent conversations' : 'No connections found'}
                </h3>
                <p className="text-sm text-center text-gray-400">
                  {activeTab === 'focused' 
                    ? 'Your active conversations will appear here' 
                    : searchTerm 
                      ? 'Try a different search term'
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
                    className={`p-3 cursor-pointer transition-all duration-200 hover:bg-gray-50 border-l-4 ${
                      isActive 
                        ? 'bg-blue-50 border-l-blue-600 shadow-sm' 
                        : 'border-l-transparent'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <Avatar className="w-14 h-14 border-2 border-gray-100">
                          <AvatarImage src={otherUser.profile_image || ""} />
                          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white font-semibold text-sm">
                            {getUserInitials(otherUser.name)}
                          </AvatarFallback>
                        </Avatar>
                        {/* LinkedIn-style online indicator */}
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full shadow-sm"></div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-1">
                          <h4 className="font-semibold text-gray-900 truncate text-sm leading-tight">
                            {otherUser.name}
                          </h4>
                          <div className="flex flex-col items-end space-y-1 ml-2">
                            {connection.latest_message && (
                              <span className="text-xs text-gray-500 font-medium">
                                {formatMessageTime(connection.latest_message.created_at)}
                              </span>
                            )}
                            {(connection.unread_count || 0) > 0 && (
                              <div className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold shadow-sm">
                                {Math.min(connection.unread_count || 0, 99)}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <p className="text-xs text-gray-500 mb-1 truncate">
                          {otherUser.designation && otherUser.company 
                            ? `${otherUser.designation} at ${otherUser.company}`
                            : otherUser.role === 'employer' ? 'Employer • Hiring Manager' : 'Job Seeker • Professional'
                          }
                        </p>
                        
                        <p className="text-xs text-gray-600 truncate font-medium">
                          {getMessagePreview(connection)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Panel - Chat Window (LinkedIn-style sliding behavior) */}
        <div className={`flex-1 bg-white transition-all duration-300 ease-out transform ${
          isChatWindowOpen && selectedConnection 
            ? 'translate-x-0 opacity-100 scale-100' 
            : 'translate-x-full opacity-0 scale-95 pointer-events-none'
        }`}>
          {selectedConnection ? (
            <div className="h-full flex flex-col">
              {/* Chat Header - LinkedIn Style */}
              <div className="px-6 py-4 border-b border-gray-200 bg-white shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="relative">
                      <Avatar className="w-12 h-12 border-2 border-gray-100">
                        <AvatarImage src={getOtherUser(selectedConnection).profile_image || ""} />
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white font-semibold">
                          {getUserInitials(getOtherUser(selectedConnection).name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full shadow-sm"></div>
                    </div>
                    
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">{getOtherUser(selectedConnection).name}</h2>
                      <div className="flex items-center space-x-2 text-sm">
                        <span className="text-gray-600">
                          {getOtherUser(selectedConnection).designation && getOtherUser(selectedConnection).company 
                            ? `${getOtherUser(selectedConnection).designation} at ${getOtherUser(selectedConnection).company}`
                            : getOtherUser(selectedConnection).role === 'employer' 
                              ? 'Employer • Hiring Manager'
                              : 'Job Seeker • Professional'
                          }
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 mt-1">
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
                      className="p-2 h-auto hover:bg-gray-100 rounded-full transition-colors"
                    >
                      <X className="w-5 h-5 text-gray-500" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Messages Area - LinkedIn Style */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500">
                    <Avatar className="w-20 h-20 mb-4 border-4 border-white shadow-lg">
                      <AvatarImage src={getOtherUser(selectedConnection).profile_image || ""} />
                      <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white font-semibold text-xl">
                        {getUserInitials(getOtherUser(selectedConnection).name)}
                      </AvatarFallback>
                    </Avatar>
                    <h3 className="text-xl font-semibold mb-2 text-gray-700">{getOtherUser(selectedConnection).name}</h3>
                    <p className="text-center mb-4 text-gray-500 max-w-md">
                      You're connected with {getOtherUser(selectedConnection).name}. Start a conversation to begin your professional discussion.
                    </p>
                    <div className="flex space-x-3">
                      <Button 
                        onClick={() => setNewMessage("Hi! Nice to connect with you.")}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full font-medium"
                      >
                        Send greeting
                      </Button>
                      <Button 
                        variant="outline"
                        onClick={() => setNewMessage("Thank you for connecting!")}
                        className="border-gray-300 hover:bg-gray-50 px-4 py-2 rounded-full font-medium"
                      >
                        Say thanks
                      </Button>
                    </div>
                  </div>
                ) : (
                  messages.map((message) => {
                    const isOwn = message.sender_id === currentUserId;
                    const isProfileLink = isProfileLinkMessage(message.message);
                    
                    return (
                      <div
                        key={message.id}
                        className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl shadow-sm ${
                            isOwn
                              ? 'bg-blue-600 text-white rounded-br-md'
                              : 'bg-white text-gray-900 rounded-bl-md border border-gray-200'
                          }`}
                        >
                          {isProfileLink && !isOwn ? (
                            <div>
                              <div className="flex items-center mb-2">
                                <User className="w-4 h-4 text-blue-500 mr-2" />
                                <span className="font-semibold text-blue-600 text-sm">
                                  Profile shared
                                </span>
                              </div>
                              <p className="text-sm text-gray-600 mb-3">
                                "Hi! I'd like to share my professional profile with you."
                              </p>
                              {currentUserRole === 'employer' && (
                                <Button
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700 text-white rounded-full px-3 py-1 text-xs font-medium"
                                >
                                  <User className="w-3 h-3 mr-1" />
                                  View Profile
                                </Button>
                              )}
                            </div>
                          ) : (
                            <p className="text-sm leading-relaxed">{message.message}</p>
                          )}
                          <p className={`text-xs mt-2 font-medium ${
                            isOwn ? 'text-blue-100' : 'text-gray-500'
                          }`}>
                            {formatMessageTime(message.created_at)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Message Input - LinkedIn Style */}
              <div className="p-6 bg-white border-t border-gray-200">
                <div className="flex items-center space-x-4">
                  {/* Send Resume - Candidates Only */}
                  {currentUserRole === 'candidate' && (
                    <Button
                      type="button"
                      onClick={handleSendResume}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-full text-sm font-medium transition-all duration-200 shadow-md hover:shadow-lg flex-shrink-0"
                      disabled={sending}
                    >
                      <User className="w-4 h-4 mr-2" />
                      Send Resume
                    </Button>
                  )}
                  
                  {/* LinkedIn-style Message Input */}
                  <div className="flex-1 relative">
                    <div className="flex items-center space-x-3 bg-white border border-gray-300 rounded-full px-4 py-2 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all">
                      {/* Input Icons - LinkedIn Style */}
                      <Button variant="ghost" size="sm" className="p-1 h-auto hover:bg-gray-100 rounded-full">
                        <Smile className="w-5 h-5 text-gray-500" />
                      </Button>
                      <Button variant="ghost" size="sm" className="p-1 h-auto hover:bg-gray-100 rounded-full">
                        <Paperclip className="w-5 h-5 text-gray-500" />
                      </Button>
                      <Button variant="ghost" size="sm" className="p-1 h-auto hover:bg-gray-100 rounded-full">
                        <ImageIcon className="w-5 h-5 text-gray-500" />
                      </Button>
                      
                      <Input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Write a message..."
                        className="border-none bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-sm flex-1 placeholder-gray-400"
                        onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                        disabled={sending}
                      />
                      
                      <Button
                        onClick={sendMessage}
                        disabled={!newMessage.trim() || sending}
                        className={`px-4 py-2 rounded-full font-medium transition-all duration-200 ${
                          newMessage.trim() 
                            ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg' 
                            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        {sending ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                    
                    <p className="text-xs text-gray-500 mt-2 ml-4">
                      Press Enter to send
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Empty State - LinkedIn Style */
            <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
              <div className="text-center max-w-md">
                <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <MessageCircle className="w-12 h-12 text-white" />
                </div>
                <h3 className="text-2xl font-semibold mb-3 text-gray-800">Select a conversation</h3>
                <p className="text-gray-600 leading-relaxed">
                  Choose a contact from your messaging sidebar to start or continue your professional conversation.
                </p>
                <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-700">
                    <strong>💡 Tip:</strong> Click any contact on the left to open their chat window here.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Layout - Full Screen Transitions */}
      <div className="md:hidden h-full">
        {!selectedConnection || !isChatWindowOpen ? (
          /* Mobile Sidebar */
          <div className="h-full bg-white flex flex-col">
            {/* Mobile Header */}
            <div className="p-4 border-b border-gray-200 bg-white">
              <div className="flex items-center justify-between mb-4">
                <h1 className="text-xl font-bold text-gray-900">Messages</h1>
                <div className="bg-blue-100 p-2 rounded-lg">
                  <MessageCircle className="w-5 h-5 text-blue-600" />
                </div>
              </div>
              
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 text-sm rounded-lg border-gray-200"
                />
              </div>
            </div>

            {/* Mobile Tabs */}
            <div className="border-b border-gray-200 bg-white">
              <div className="flex">
                <button
                  onClick={() => setActiveTab('focused')}
                  className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-all ${
                    activeTab === 'focused'
                      ? 'border-green-600 text-green-600 bg-green-50'
                      : 'border-transparent text-gray-600'
                  }`}
                >
                  Focused
                </button>
                <button
                  onClick={() => setActiveTab('other')}
                  className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-all ${
                    activeTab === 'other'
                      ? 'border-green-600 text-green-600 bg-green-50'
                      : 'border-transparent text-gray-600'
                  }`}
                >
                  Other
                </button>
              </div>
            </div>

            {/* Mobile Contact List */}
            <div className="flex-1 overflow-y-auto">
              {filteredConnections.map((connection) => {
                const otherUser = getOtherUser(connection);
                
                return (
                  <div
                    key={connection.id}
                    onClick={() => handleConnectionSelect(connection)}
                    className="p-4 border-b border-gray-100 active:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <Avatar className="w-14 h-14">
                          <AvatarImage src={otherUser.profile_image || ""} />
                          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white font-semibold">
                            {getUserInitials(otherUser.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-1">
                          <h4 className="font-semibold text-gray-900 truncate">{otherUser.name}</h4>
                          <div className="flex flex-col items-end space-y-1">
                            {connection.latest_message && (
                              <span className="text-xs text-gray-500">
                                {formatMessageTime(connection.latest_message.created_at)}
                              </span>
                            )}
                            {(connection.unread_count || 0) > 0 && (
                              <div className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                                {connection.unread_count}
                              </div>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-gray-500 truncate mb-1">{getMessagePreview(connection)}</p>
                        <p className="text-xs text-green-600 font-medium">Tap to open chat</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Mobile Chat Window - Full Screen */
          <div className="h-full bg-white flex flex-col animate-slide-in">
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
                  className="p-2 h-auto hover:bg-gray-100 rounded-full"
                >
                  ← Back
                </Button>
                
                <div className="relative">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={getOtherUser(selectedConnection).profile_image || ""} />
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white font-semibold">
                      {getUserInitials(getOtherUser(selectedConnection).name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                </div>
                
                <div className="flex-1">
                  <h2 className="font-semibold text-gray-900">{getOtherUser(selectedConnection).name}</h2>
                  <p className="text-sm text-green-600 font-medium">Active now</p>
                </div>
              </div>
            </div>

            {/* Mobile Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
              {messages.map((message) => {
                const isOwn = message.sender_id === currentUserId;
                
                return (
                  <div
                    key={message.id}
                    className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs px-4 py-3 rounded-2xl ${
                        isOwn
                          ? 'bg-blue-600 text-white rounded-br-md'
                          : 'bg-white text-gray-900 rounded-bl-md border border-gray-200'
                      }`}
                    >
                      <p className="text-sm">{message.message}</p>
                      <p className={`text-xs mt-1 ${
                        isOwn ? 'text-blue-100' : 'text-gray-500'
                      }`}>
                        {formatMessageTime(message.created_at)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mobile Message Input */}
            <div className="p-4 bg-white border-t border-gray-200">
              <div className="flex items-center space-x-2">
                {/* Mobile Send Resume */}
                {currentUserRole === 'candidate' && (
                  <Button
                    onClick={handleSendResume}
                    className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-full text-xs font-medium flex-shrink-0"
                    disabled={sending}
                  >
                    <User className="w-4 h-4 mr-1" />
                    Resume
                  </Button>
                )}
                
                <div className="flex-1 relative">
                  <Input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="pr-12 rounded-full border-gray-300 focus:ring-2 focus:ring-blue-500"
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                    disabled={sending}
                  />
                  <Button
                    onClick={sendMessage}
                    disabled={!newMessage.trim() || sending}
                    className={`absolute right-1 top-1 bottom-1 px-3 rounded-full transition-all ${
                      newMessage.trim() 
                        ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                        : 'bg-gray-200 text-gray-400'
                    }`}
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PerfectLinkedInChat;