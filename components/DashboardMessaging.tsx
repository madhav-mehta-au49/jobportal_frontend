'use client';

import React, { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { ArrowLeft, MessageCircle, Send, Users, Plus, ChevronLeftIcon, User } from 'lucide-react';
import LinkedInMessagingWorking from './LinkedInMessagingWorking';
import { connectionService, Connection, ChatMessage } from '../services/connectionService';
import { getCurrentUserCandidateProfile } from '../app/services/candidate/candidateApi';

type TabType = 'connections' | 'sent' | 'received' | 'starred';

// Helper functions for profile message detection and rendering
const isProfileLinkMessage = (message: string): boolean => {
  return (message.includes('🎯 PROFILE SHARED:') || message.includes('Profile Link')) && 
         (message.includes('/user/candidate/') || message.includes('View My Complete Profile:'));
};

const extractProfileUrl = (message: string): string | null => {
  const patterns = [
    /https?:\/\/[^\s]+\/user\/candidate\/[^\s\n]+/,
    /📋\s*\*\*View My Complete Profile:\*\*\s*(https?:\/\/[^\s\n]+)/,
    /View My Complete Profile:\s*(https?:\/\/[^\s\n]+)/,
    /╚═══════════════════════════════════╝\s*(https?:\/\/[^\s\n]+)/
  ];
  
  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match) {
      return match[1] || match[0];
    }
  }
  return null;
};

const extractCandidateName = (message: string): string => {
  const namePattern = /🎯 PROFILE SHARED:\s*([^\n]+)/;
  const match = message.match(namePattern);
  if (match && match[1]) {
    return match[1].trim();
  }
  return 'Professional';
};

// Mobile Chat Messages Component
const MobileChatMessages: React.FC<{ connectionId?: number }> = ({ connectionId }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const userId = parseInt(localStorage.getItem('userId') || '0');
    setCurrentUserId(userId);
    logger.debug('Current User ID from localStorage:', userId);
  }, []);

  useEffect(() => {
    if (connectionId) {
      loadMessages();
    }
  }, [connectionId]);

  // Auto scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadMessages = async () => {
    if (!connectionId) return;
    
    try {
      setLoading(true);
      const response = await connectionService.getMessages(connectionId);
      // Sort messages by creation time (oldest first for WhatsApp-like display)
      const sortedMessages = (response.data || []).sort((a, b) => 
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      
      logger.debug('Current User ID:', currentUserId);
      logger.debug('Messages:', sortedMessages.map(m => ({ 
        id: m.id, 
        sender_id: m.sender_id, 
        message: m.message.substring(0, 30) + '...', 
        isMyMessage: m.sender_id === currentUserId 
      })));
      
      setMessages(sortedMessages);
    } catch (error) {
      logger.error('Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-gray-500">Loading messages...</div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8">
        <MessageCircle className="mx-auto h-12 w-12 text-gray-300 mb-4" />
        <p className="text-gray-500">No messages yet</p>
        <p className="text-sm text-gray-400 mt-2">Start the conversation!</p>
      </div>
    );
  }

  // Group messages by date
  const groupMessagesByDate = (messages: ChatMessage[]) => {
    const groups: { [key: string]: ChatMessage[] } = {};
    
    messages.forEach(message => {
      const messageDate = new Date(message.created_at);
      const dateKey = messageDate.toDateString(); // This gives us "Mon Sep 09 2024"
      
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(message);
    });
    
    return Object.entries(groups).sort(([dateA], [dateB]) => 
      new Date(dateA).getTime() - new Date(dateB).getTime()
    );
  };

  const formatDateHeader = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    // Check if it's today
    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    }
    
    // Check if it's yesterday
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }
    
    // Format as "SEP 9, 2024"
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).toUpperCase();
  };

  const groupedMessages = groupMessagesByDate(messages);

  return (
    <div className="space-y-4">
      {groupedMessages.map(([dateKey, dateMessages]) => (
        <div key={dateKey} className="space-y-4">
          {/* Date Header */}
          <div className="flex justify-center">
            <div className="bg-gray-100 text-gray-600 text-xs font-medium px-3 py-1 rounded-full">
              {formatDateHeader(dateKey)}
            </div>
          </div>
          
          {/* Messages for this date */}
          <div className="space-y-3">
            {dateMessages.map((message) => {
              const isMyMessage = message.sender_id === currentUserId;
              const isProfileLink = isProfileLinkMessage(message.message);
              const currentUserRole = localStorage.getItem('userRole') || '';
              const showViewProfileButton = isProfileLink && !isMyMessage && currentUserRole === 'employer';
              
              logger.debug(`Message ${message.id}: sender_id=${message.sender_id}, currentUserId=${currentUserId}, isMyMessage=${isMyMessage}`);
              
              return (
                <div key={message.id} className={`flex ${isMyMessage ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg shadow-sm ${
                      isMyMessage
                        ? 'bg-blue-500 text-white rounded-br-sm'
                        : 'bg-white text-gray-900 border border-gray-200 rounded-bl-sm'
                    }`}
                  >
                    {isProfileLink && !isMyMessage ? (
                      // Special rendering for received profile link messages
                      <div>
                        <div className="flex items-center mb-2">
                          <User className="w-4 h-4 text-blue-500 mr-2" />
                          <span className="font-semibold text-blue-600 text-sm">
                            {extractCandidateName(message.message)} shared their profile
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mb-3">
                          "Professional profile includes work experience, skills, education, and contact information."
                        </p>
                        {showViewProfileButton && (
                          <button
                            onClick={() => {
                              const profileUrl = extractProfileUrl(message.message);
                              if (profileUrl) {
                                window.open(profileUrl, '_blank');
                              }
                            }}
                            className="w-full bg-white text-blue-600 hover:bg-gray-100 border border-blue-200 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200 flex items-center justify-center"
                          >
                            <User className="w-4 h-4 mr-2" />
                            View Profile
                          </button>
                        )}
                      </div>
                    ) : isProfileLink && isMyMessage ? (
                      // Special rendering for sent profile link messages
                      <div>
                        <div className="flex items-center mb-2">
                          <User className="w-4 h-4 text-green-400 mr-2" />
                          <span className="font-semibold text-green-200 text-sm">
                            Resume sent successfully
                          </span>
                        </div>
                        <p className="text-sm text-blue-100">
                          Your professional profile has been shared.
                        </p>
                      </div>
                    ) : (
                      // Regular message rendering
                      <p className="text-sm leading-relaxed">{message.message}</p>
                    )}
                    <p className={`text-xs mt-1 ${isMyMessage ? 'text-blue-100' : 'text-gray-500'}`}>
                      {new Date(message.created_at).toLocaleTimeString([], { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <div ref={messagesEndRef} />
    </div>
  );
};

// Mobile Chat Input Component
const MobileChatInput: React.FC<{ connectionId?: number; onMessageSent?: () => void }> = ({ connectionId, onMessageSent }) => {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');

  useEffect(() => {
    // Get current user role from localStorage
    const userRole = localStorage.getItem('userRole') || '';
    setCurrentUserRole(userRole);
  }, []);

  const handleSendProfile = async () => {
    if (!connectionId || currentUserRole !== 'candidate') return;
    
    logger.debug('🚀 Send Profile clicked! Current role:', currentUserRole);
    
    try {
      setSending(true);
      
      // Get current user ID for fallback
      const currentUserId = localStorage.getItem('userId');
      
      // Fetch actual candidate profile data from API
      let candidateSlug = currentUserId; // Fallback to userId if slug not found
      let actualCandidateId = currentUserId; // Default fallback
      let profileData = {}; // Will hold actual profile data
      
      try {
        logger.debug('🔍 Fetching complete candidate profile data...');
        const candidateResponse = await getCurrentUserCandidateProfile();
        
        if (candidateResponse && candidateResponse.candidate) {
          profileData = candidateResponse.candidate;
          logger.debug('✅ Retrieved candidate profile data:', profileData);
          
          if (candidateResponse.candidate.slug) {
            candidateSlug = candidateResponse.candidate.slug;
            logger.debug('✅ Found candidate slug:', candidateSlug);
          }
          
          if (candidateResponse.candidate.id) {
            actualCandidateId = candidateResponse.candidate.id;
            logger.debug('✅ Found actual candidate ID:', actualCandidateId);
          }
        }
      } catch (profileError) {
        logger.warn('⚠️  Could not fetch candidate profile, using fallback:', profileError);
      }
      
      // Create profile link message with enhanced formatting  
      // Add special parameter to indicate access from chat for employer restriction
      const profileUrl = `${window.location.origin}/user/candidate/${candidateSlug}?from_chat=true&employer_id=${localStorage.getItem('userId')}`;
      const candidateName = (profileData as any)?.name || 'My';
      
      // Extract comprehensive profile information (same as FloatingLinkedInChat.tsx)
      const userName = (profileData as any)?.name || localStorage.getItem('userName') || 'Professional';
      const userEmail = (profileData as any)?.email || (profileData as any)?.user?.email || 'Contact via profile';
      const userPhone = (profileData as any)?.phone || (profileData as any)?.user?.phone || 'Phone available on profile';
      const userTitle = (profileData as any)?.current_job_title || (profileData as any)?.headline || 'Job Seeker';
      const userEducation = (profileData as any)?.educations?.[0]?.degree || (profileData as any)?.educations?.[0]?.institution || 'Education details on profile';
      const userBio = (profileData as any)?.about || (profileData as any)?.summary || 'Experienced professional seeking opportunities';
      const userSkills = (profileData as any)?.skills?.map((s: any) => s.skill?.name || s.name).slice(0, 5).join(', ') || 'Technical and professional skills';
      const userLocation = (profileData as any)?.location || 'Location available on profile';
      const userExperience = (profileData as any)?.relevant_experience || 'Professional experience';
      const userCompany = (profileData as any)?.current_company || '';
      
      // Create comprehensive profile message (exact format from FloatingLinkedInChat.tsx)
      const profileMessage = `🎯 PROFILE SHARED: ${userName}
💼 ${userTitle}${userCompany ? ' at ' + userCompany : ''}
🎓 ${userEducation}
📍 ${userLocation}
⏱️ ${userExperience}
📧 ${userEmail}
📱 ${userPhone}
💻 ${userSkills}
🌟 ${userBio}

╔═══════════════════════════════════╗
║  👤 CLICK TO VIEW COMPLETE PROFILE ║
╚═══════════════════════════════════╝
${profileUrl}
🔐 Secure Access • Expires in 24 hours`;
      
      logger.debug('📤 Sending profile link with real data...');
      
      // Send the profile message
      await connectionService.sendMessage(connectionId, profileMessage);
      
      // Trigger refresh of messages
      if (onMessageSent) {
        onMessageSent();
      }
      
      logger.debug('✅ Profile sent successfully');
    } catch (error) {
      logger.error('❌ Error sending profile:', error);
    } finally {
      setSending(false);
    }
  };

  const sendMessage = async () => {
    if (!message.trim() || !connectionId || sending) return;

    try {
      setSending(true);
      await connectionService.sendMessage(connectionId, message.trim());
      setMessage('');
      // Trigger refresh of messages
      if (onMessageSent) {
        onMessageSent();
      }
    } catch (error) {
      logger.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex items-center space-x-3 w-full">
      {/* Send Resume Button for Candidates */}
      {currentUserRole === 'candidate' && (
        <button
          type="button"
          onClick={handleSendProfile}
          className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-full text-xs font-medium flex-shrink-0 flex items-center"
          disabled={sending}
        >
          <User className="w-4 h-4 mr-1" />
          Send Resume
        </button>
      )}
      
      <div className="flex-1 relative">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={currentUserRole === 'candidate' ? "Write a message… (Click Send Resume to share profile)" : "Type a message..."}
          className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
          disabled={sending}
        />
        <button
          onClick={sendMessage}
          disabled={sending || !message.trim()}
          className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 text-blue-500 hover:text-blue-600 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

interface DashboardMessagingProps {
  defaultTab?: TabType;
}

const DashboardMessaging: React.FC<DashboardMessagingProps> = ({ defaultTab = "connections" }) => {
  const [isMobile, setIsMobile] = useState(false);
  const [showChatList, setShowChatList] = useState(true);
  const [selectedConnection, setSelectedConnection] = useState<Connection | null>(null);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Message sent handler for both mobile and desktop
  const handleMessageSent = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  // Helper function to get company slug by ID
  const getCompanySlugById = async (companyId: number) => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'}/companies/${companyId}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return data.data?.slug || null;
    } catch (error) {
      logger.error('❌ Error fetching company data:', error);
      return null;
    }
  };

  // Helper function to get other user data from connection
  const getOtherUser = (connection: Connection) => {
    if (connection.other_user) {
      return {
        id: connection.other_user.id,
        name: connection.other_user.name || 'Unknown User',
        role: connection.other_user.role,
        email: connection.other_user.email || '',
        profile_image: (connection.other_user as any).profile_image || (connection.other_user as any).profile_picture || null,
        company: (connection.other_user as any).company || (connection.other_user as any).employer?.company_name || (connection.other_user as any).company_name || null,
        designation: (connection.other_user as any).designation || (connection.other_user as any).job_title || null,
        location: (connection.other_user as any).location || null,
        slug: (connection.other_user as any).slug || (connection.other_user as any).candidate?.slug || null,
        company_id: (connection.other_user as any).company_id || (connection.other_user as any).employer?.company_id || null,
        company_slug: (connection.other_user as any).company_slug || (connection.other_user as any).employer?.company_slug || (connection.other_user as any).company?.slug || null
      };
    }
    return null;
  };

  // Handle profile redirection for connections
  const handleProfileRedirect = async (connection: Connection, event: React.MouseEvent) => {
    event.preventDefault();
    
    const otherUser = getOtherUser(connection);
    if (!otherUser) return;
    
    // Redirect based on the connection's role
    if (otherUser.role === 'candidate') {
      // Redirect to candidate profile - use slug if available, otherwise use ID as fallback
      const candidateSlug = (otherUser as any).slug || otherUser.id;
      const profileUrl = `/user/candidate/${candidateSlug}`;
      window.location.href = profileUrl;
      logger.debug(`🔗 Redirecting to candidate profile: ${profileUrl}`);
    } else if (otherUser.role === 'employer') {
      const companyId = (otherUser as any).company_id;
      
      if (companyId) {
        try {
          const companySlug = await getCompanySlugById(companyId);
          
          if (companySlug) {
            const profileUrl = `/companies/${companySlug}`;
            window.location.href = profileUrl;
            logger.debug(`🔗 Redirecting to company profile: ${profileUrl}`);
          } else {
            alert(`Company profile not available. Unable to load company information.`);
          }
        } catch (error) {
          logger.error('❌ Error fetching company slug:', error);
          alert(`Company profile not available. Network error.`);
        }
      } else {
        alert(`Company profile not available for ${otherUser.name}. No company ID found.`);
      }
    }
  };

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    loadConnections();
  }, []);

  const loadConnections = async () => {
    try {
      logger.debug('Loading connections...');
      
      // Check authentication
      const isAuth = localStorage.getItem('isAuthenticated') === 'true';
      const userId = localStorage.getItem('userId');
      logger.debug('Is authenticated:', isAuth);
      logger.debug('User ID:', userId);
      
      if (!isAuth) {
        logger.error('Not authenticated');
        return;
      }
      
      // Try to get chat rooms first (includes latest messages)
      let connections = [];
      try {
        connections = await connectionService.getChatRooms();
        logger.debug('Chat rooms response:', connections);
      } catch (chatRoomError) {
        logger.debug('Chat rooms failed, trying regular connections:', chatRoomError);
        connections = await connectionService.getConnections();
        logger.debug('Regular connections response:', connections);
      }
      
      logger.debug('Number of connections:', connections?.length || 0);
      setConnections(connections || []);
    } catch (error) {
      logger.error('Error loading connections:', error);
      logger.error('Error details:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBackToChatList = () => {
    setShowChatList(true);
    setSelectedConnection(null);
  };

  const handleConnectionSelect = (connection: Connection) => {
    setSelectedConnection(connection);
    if (isMobile) {
      setShowChatList(false);
    }
  };

  // Desktop view - show messaging interface directly
  if (!isMobile) {
    return (
      <div className="h-[600px] bg-white flex">
        {/* Desktop: Side panel with connections list */}
        <div className="w-1/3 border-r border-gray-200 flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Messages</h2>
          </div>
          
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-gray-500">Loading connections...</div>
              </div>
            ) : connections.length === 0 ? (
              <div className="text-center py-8">
                <MessageCircle className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                <p className="text-gray-500">No connections yet</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {connections.map((connection) => (
                  <div
                    key={connection.id}
                    onClick={() => setSelectedConnection(connection)}
                    className={`p-4 hover:bg-gray-50 cursor-pointer flex items-center space-x-3 ${
                      selectedConnection?.id === connection.id ? 'bg-blue-50 border-r-2 border-blue-500' : ''
                    }`}
                  >
                    <div className="flex-shrink-0">
                      <div className="h-12 w-12 rounded-full bg-blue-500 flex items-center justify-center text-white font-medium">
                        {(connection.other_user?.name || 'U').charAt(0).toUpperCase()}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {connection.other_user?.name || 'Unknown User'}
                        </p>
                        {connection.unread_count > 0 && (
                          <span className="ml-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-red-500 rounded-full">
                            {connection.unread_count}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 truncate">
                        {connection.latest_message?.message || 'No messages yet'}
                      </p>
                      {connection.latest_message?.created_at && (
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(connection.latest_message.created_at).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Desktop: Main chat area */}
        <div className="flex-1 flex flex-col">
          {selectedConnection ? (
            <>
              {/* Desktop Chat Header */}
              <div className="flex items-center p-4 border-b border-gray-200 bg-white">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-semibold text-sm">
                      {(selectedConnection?.other_user?.name || 'U').charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>
                <div className="ml-3">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {selectedConnection?.other_user?.name || 'Unknown User'}
                  </h3>
                  <p className="text-sm text-gray-600">Available now</p>
                </div>
              </div>

              {/* Desktop Chat Messages and Input */}
              <div className="flex-1 flex flex-col bg-gray-50 min-h-0">
                <div className="flex-1 overflow-y-auto p-4 min-h-0">
                  <MobileChatMessages connectionId={selectedConnection?.id} key={refreshTrigger} />
                </div>
                <div className="flex-shrink-0 p-4 bg-white border-t border-gray-200 shadow-sm">
                  <MobileChatInput 
                    connectionId={selectedConnection?.id}
                    onMessageSent={handleMessageSent}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
              <div className="text-center">
                <MessageCircle className="mx-auto h-16 w-16 text-gray-300 mb-4" />
                <p className="text-gray-500 text-lg">Select a conversation</p>
                <p className="text-sm text-gray-400 mt-2">Choose a connection to start messaging</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Mobile view - chat list
  if (showChatList || !selectedConnection) {
    return (
      <div className="h-[600px] bg-white">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Messages</h2>
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-gray-500">Loading connections...</div>
            </div>
          ) : connections.length === 0 ? (
            <div className="text-center py-8">
              <MessageCircle className="mx-auto h-12 w-12 text-gray-300 mb-4" />
              <p className="text-gray-500">No connections yet</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {connections.map((connection) => (
                <div
                  key={connection.id}
                  onClick={() => handleConnectionSelect(connection)}
                  className="p-4 hover:bg-gray-50 cursor-pointer flex items-center space-x-3"
                >
                  <div className="flex-shrink-0">
                    <div className="h-12 w-12 rounded-full bg-blue-500 flex items-center justify-center text-white font-medium">
                      {(connection.other_user?.name || 'U').charAt(0).toUpperCase()}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {connection.other_user?.name || 'Unknown User'}
                      </p>
                      {connection.unread_count > 0 && (
                        <span className="ml-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-red-500 rounded-full">
                          {connection.unread_count}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 truncate">
                      {connection.latest_message?.message || 'No messages yet'}
                    </p>
                    {connection.latest_message?.created_at && (
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(connection.latest_message.created_at).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-[600px] bg-white flex flex-col">
      {/* Mobile Chat Header with Back Button */}
      <div className="flex items-center p-4 border-b border-gray-200 flex-shrink-0">
        <button
          onClick={handleBackToChatList}
          className="mr-3 p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <div className="flex-shrink-0">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
            <span className="text-white font-semibold text-sm">
              {(selectedConnection?.other_user?.name || 'U').charAt(0).toUpperCase()}
            </span>
          </div>
        </div>
        <div className="ml-3">
          <h3 className="text-lg font-semibold text-gray-900">
            {selectedConnection?.other_user?.name || 'Unknown User'}
          </h3>
          <p className="text-sm text-gray-600">Available now</p>
        </div>
      </div>

      {/* Integrated Chat Section */}
      <div className="flex-1 flex flex-col bg-gray-50 min-h-0">
        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 min-h-0">
          <MobileChatMessages connectionId={selectedConnection?.id} key={refreshTrigger} />
        </div>
        
        {/* Chat Input - Integrated at bottom */}
        <div className="flex-shrink-0 p-4 bg-white border-t border-gray-200 shadow-sm">
          <MobileChatInput 
            connectionId={selectedConnection?.id}
            onMessageSent={handleMessageSent}
          />
        </div>
      </div>
    </div>
  );
};

export default DashboardMessaging;