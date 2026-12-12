'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import ChatSidebar, { type ChatContact } from './ChatSidebar';
import ChatWindow from './ChatWindow';
import MessageInput from './MessageInput';
import { connectionService, type ChatMessage } from '../../app/services/connectionService';
import { getCurrentUserCandidateProfile } from '../../app/services/candidate/candidateApi';
import { useToast } from '@/components/ui/use-toast';
import { userStatusService, userStatusManager } from '../../app/services/userStatusService';
import { centralizedPollingService } from '../../app/services/centralizedPollingService';

interface LinkedInMessagingPageProps {
  className?: string;
}

const LinkedInMessagingPage: React.FC<LinkedInMessagingPageProps> = ({
  className = ""
}) => {
  // State management
  const [activeTab, setActiveTab] = useState<'focused' | 'other'>('focused');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedContact, setSelectedContact] = useState<ChatContact | null>(null);
  const [contacts, setContacts] = useState<ChatContact[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [selectedConnectionId, setSelectedConnectionId] = useState<number | null>(null);
  const [userStatuses, setUserStatuses] = useState<{[key: number]: {isOnline: boolean, lastSeen: string}}>({})
  
  // Auto-refresh state
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUserActivity, setLastUserActivity] = useState(Date.now());
  const [burstMode, setBurstMode] = useState(false); // High-frequency updates when actively messaging
  const [superBurstMode, setSuperBurstMode] = useState(false); // Ultra-high frequency for immediate messaging

  const { toast } = useToast();

  // Authentication and role detection
  useEffect(() => {
    const initializeUser = async () => {
      try {
        const savedUserId = localStorage.getItem('userId');
        const savedUserRole = localStorage.getItem('userRole');
        
        if (savedUserId && savedUserRole) {
          setCurrentUserId(parseInt(savedUserId));
          setCurrentUserRole(savedUserRole);
        } else {
          // Fallback: Try to get candidate profile
          try {
            const profile = await getCurrentUserCandidateProfile();
            if (profile && profile.candidate) {
              setCurrentUserId(profile.candidate.id);
              setCurrentUserRole('candidate');
            }
          } catch (error) {
            logger.debug('Could not determine user role from API');
          }
        }
      } catch (error) {
        logger.error('Error initializing user:', error);
      }
    };

    initializeUser();
  }, []);

  // Initialize user status manager and polling
  useEffect(() => {
    if (!currentUserId) return;
    
    // Initialize status manager
    userStatusManager.initialize(currentUserId);
    
    // Function to update all contact statuses
    const updateContactStatuses = async () => {
      const contactIds = contacts.map(contact => contact.id);
      if (contactIds.length === 0) return;
      
      try {
        const statuses = await userStatusService.getUsersStatus(contactIds);
        const statusMap: {[key: number]: {isOnline: boolean, lastSeen: string}} = {};
        
        statuses.forEach(status => {
          statusMap[status.user_id] = {
            isOnline: status.is_online,
            lastSeen: status.last_seen
          };
        });
        
        setUserStatuses(statusMap);
        
        // Update contacts with real status data
        setContacts(prevContacts => 
          prevContacts.map(contact => ({
            ...contact,
            isOnline: statusMap[contact.id]?.isOnline || false
          }))
        );
      } catch (error) {
        logger.error('Failed to update contact statuses:', error);
      }
    };
    
    // Initial status update
    if (contacts.length > 0) {
      updateContactStatuses();
    }
    
    // Poll for status updates every 15 seconds
    const statusInterval = setInterval(updateContactStatuses, 15000);
    
    return () => {
      clearInterval(statusInterval);
      userStatusManager.cleanup();
    };
  }, [currentUserId, contacts]);

  // Auto-refresh effect - updates every 1.5 seconds for real-time messaging like WhatsApp
  useEffect(() => {
    let refreshInterval: NodeJS.Timeout;

    const startAutoRefresh = () => {
      refreshInterval = setInterval(async () => {
        // Only refresh if user is authenticated and not recently active
        const timeSinceLastActivity = Date.now() - lastUserActivity;
        const canRefresh = currentUserId && 
                          !loading && 
                          !isRefreshing &&
                          timeSinceLastActivity > 500; // Wait only 0.5 seconds after last user activity for instant updates
        
        if (canRefresh) {
          await backgroundRefresh();
        }
      }, superBurstMode ? 500 : burstMode ? 800 : 1500); // Ultra-fast (0.5s) → Fast (0.8s) → Normal (1.5s)
    };

    // Start auto-refresh after initial load
    if (currentUserId && !loading) {
      startAutoRefresh();
    }

    return () => {
      if (refreshInterval) {
        clearInterval(refreshInterval);
      }
    };
  }, [currentUserId, loading, isRefreshing, lastUserActivity]);

  // Background refresh function for messaging tab
  const backgroundRefresh = async () => {
    try {
      setIsRefreshing(true);
      
      // Get cached connections from centralized polling service instead of API call
      const cachedConnectionsData = centralizedPollingService.getCachedData('connections');
      const connectionsData = cachedConnectionsData?.accepted || [];
      
      const transformedContacts: ChatContact[] = connectionsData.map(connection => {
        const otherUser = connection.other_user || 
          (connection.sender_id === currentUserId ? connection.receiver : connection.sender);
        
        return {
          id: otherUser?.id || 0,
          name: otherUser?.name || 'Unknown User',
          profileImage: (otherUser as any)?.candidate?.profile_picture || '',
          isOnline: false, // Will be updated by status polling
          lastMessage: connection.latest_message?.message || '',
          lastMessageTime: connection.latest_message?.created_at || '',
          unreadCount: connection.unread_count || 0,
          designation: (otherUser as any)?.candidate?.designation || '',
          company: (otherUser as any)?.candidate?.company || '',
          role: (otherUser as any)?.role || 'candidate'
        };
      });

      // Merge with existing status data
      setContacts(prev => {
        return transformedContacts.map(newContact => {
          const existingContact = prev.find(c => c.id === newContact.id);
          return {
            ...newContact,
            isOnline: userStatuses[newContact.id]?.isOnline || false
          };
        });
      });
      
      // Refresh messages for currently selected contact (only if not typing)
      if (selectedContact && selectedConnectionId) {
        try {
          const messagesResponse = await connectionService.getMessages(selectedConnectionId);
          const newMessages = messagesResponse.data || [];
          
          // Only update if there are new messages to avoid unnecessary re-renders
          setMessages(prev => {
            if (prev.length !== newMessages.length) {
              // New messages received - activate burst mode for real-time experience
              if (newMessages.length > prev.length) {
                setBurstMode(true);
                setTimeout(() => setBurstMode(false), 15000); // 15 seconds burst mode for receiving messages
                
                // Activate super-burst mode for 5 seconds for immediate message reception
                setSuperBurstMode(true);
                setTimeout(() => setSuperBurstMode(false), 5000);
              }
              return newMessages;
            }
            return prev;
          });
        } catch (error) {
          // Silent error handling for polling
        }
      }
      
    } catch (error) {
      // Silent error handling for polling
    } finally {
      setIsRefreshing(false);
    }
  };

  // Subscribe to centralized polling service for connections data
  useEffect(() => {
    if (!currentUserId) return;
    
    logger.debug('📡 LinkedInMessagingPage: Subscribing to centralized polling service');
    
    const unsubscribe = centralizedPollingService.subscribe('connections', (connectionsData) => {
      logger.debug('📊 LinkedInMessagingPage: Received connections data from centralized service', connectionsData);
      
      if (connectionsData && connectionsData.accepted) {
        const acceptedConnections = connectionsData.accepted || [];
        
        const transformedContacts: ChatContact[] = acceptedConnections.map((connection: any) => {
          const otherUser = connection.other_user || 
            (connection.sender_id === currentUserId ? connection.receiver : connection.sender);
          
          return {
            id: otherUser?.id || 0,
            name: otherUser?.name || 'Unknown User',
            profileImage: (otherUser as any)?.candidate?.profile_picture || '',
            isOnline: false, // Will be updated by status polling
            lastMessage: connection.latest_message?.message || '',
            lastMessageTime: connection.latest_message?.created_at || '',
            unreadCount: connection.unread_count || 0,
            designation: (otherUser as any)?.candidate?.designation || '',
            company: (otherUser as any)?.candidate?.company || '',
            role: (otherUser as any)?.role || 'candidate'
          };
        });
        
        setContacts(transformedContacts);
        
        // Fetch initial status data for all contacts
        if (transformedContacts.length > 0) {
          const contactIds = transformedContacts.map(contact => contact.id);
          userStatusService.getUsersStatus(contactIds).then(statuses => {
            const statusMap: {[key: number]: {isOnline: boolean, lastSeen: string}} = {};
            
            statuses.forEach(status => {
              statusMap[status.user_id] = {
                isOnline: status.is_online,
                lastSeen: status.last_seen
              };
            });
            
            setUserStatuses(statusMap);
            
            // Update contacts with real status data
            setContacts(prevContacts => 
              prevContacts.map(contact => ({
                ...contact,
                isOnline: statusMap[contact.id]?.isOnline || false
              }))
            );
          }).catch(() => {
            // Silent error handling for status
          });
        }
        
        setLoading(false);
      }
    });

    // Cleanup subscription on unmount
    return () => {
      logger.debug('🔌 LinkedInMessagingPage: Unsubscribing from centralized polling service');
      unsubscribe();
    };
  }, [currentUserId]);

  // Load messages for selected contact
  const loadMessages = async (contactId: number) => {
    try {
      // Get connection ID from cached data instead of API call
      const cachedConnectionsData = centralizedPollingService.getCachedData('connections');
      let connection = null;
      
      if (cachedConnectionsData && cachedConnectionsData.accepted) {
        connection = cachedConnectionsData.accepted.find((conn: any) => {
          const otherUser = conn.other_user || 
            (conn.sender_id === currentUserId ? conn.receiver : conn.sender);
          return otherUser?.id === contactId;
        });
      }

      if (connection) {
        const messagesResponse = await connectionService.getMessages(connection.id);
        
        // Mark as read immediately
        await connectionService.markAsRead(connection.id);
        
        // Messages already come in the correct ChatMessage format from the API
        const transformedMessages: ChatMessage[] = messagesResponse.data;
        
        setMessages(transformedMessages);
        setSelectedConnectionId(connection.id);
        
        // Immediately clear unread count for this contact in UI
        setContacts(prev => prev.map(contact => 
          contact.id === contactId ? { ...contact, unreadCount: 0 } : contact
        ));
        
      } else {
        setMessages([]);
        setSelectedConnectionId(null);
      }
    } catch (error) {
      // Silent error handling
      setMessages([]);
      setSelectedConnectionId(null);
    }
  };

  // Handle contact selection
  const handleContactSelect = (contact: ChatContact) => {
    setSelectedContact(contact);
    setLastUserActivity(Date.now()); // Track user activity
    loadMessages(contact.id);
    
    // Immediate refresh for real-time unread count sync
    setTimeout(() => {
      backgroundRefresh();
    }, 300);
    
    // Activate super-burst mode for 8 seconds when opening chat
    setSuperBurstMode(true);
    setTimeout(() => setSuperBurstMode(false), 8000);
  };

  // Handle sending message
  const handleSendMessage = async (messageText: string) => {
    if (!selectedContact || !currentUserId) return;
    
    try {
      setSending(true);
      setLastUserActivity(Date.now()); // Track user activity
      
      // Find connection for this contact from cached data instead of API call
      const cachedConnectionsData = centralizedPollingService.getCachedData('connections');
      let connection = null;
      
      if (cachedConnectionsData && cachedConnectionsData.accepted) {
        connection = cachedConnectionsData.accepted.find((c: any) => {
          const otherUserId = 
            (c.sender_id === currentUserId ? c.receiver_id : c.sender_id);
          return otherUserId === selectedContact.id;
        });
      }
      
      if (connection) {
        await connectionService.sendMessage(connection.id, messageText);
        
        // Add message to local state
        const newMessage: ChatMessage = {
          id: Date.now(),
          connection_id: connection.id,
          sender_id: currentUserId,
          receiver_id: selectedContact.id,
          message: messageText,
          is_read: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        
        setMessages(prev => [...prev, newMessage]);
        
        // Trigger burst mode in centralized polling for real-time updates
        centralizedPollingService.startBurstMode('connections', 'message sent');
        
        // Activate burst mode for 30 seconds for real-time updates
        setBurstMode(true);
        setTimeout(() => setBurstMode(false), 30000);
        
        // Activate super-burst mode for 10 seconds for immediate delivery
        setSuperBurstMode(true);
        setTimeout(() => setSuperBurstMode(false), 10000);
        
        // Update contact's last message
        setContacts(prev => prev.map(contact => 
          contact.id === selectedContact.id 
            ? { ...contact, lastMessage: messageText, lastMessageTime: new Date().toISOString() }
            : contact
        ));
      }
    } catch (error) {
      // Error handling with user notification only
      toast({
        title: 'Message Failed',
        description: 'Unable to send message. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  // Handle sending profile (candidates only)
  const handleSendProfile = async () => {
    if (!selectedContact || currentUserRole !== 'candidate') return;
    
    try {
      setSending(true);
      
      // Get candidate profile data
      const candidateResponse = await getCurrentUserCandidateProfile();
      const candidateSlug = candidateResponse?.candidate?.slug || currentUserId;
      const candidateName = candidateResponse?.candidate?.name || 'My';
      
      const profileUrl = `${window.location.origin}/user/candidate/${candidateSlug}`;
      const profileMessage = `🔗 **${candidateName} Profile Link**\n\n` +
        `Hi! I'd like to share my professional profile with you.\n\n` +
        `📋 **View My Complete Profile:** ${profileUrl}\n\n` +
        `This includes my:\n` +
        `• 💼 Work Experience & Skills\n` +
        `• 🎓 Education & Certifications\n` +
        `• 📱 Contact Information\n` +
        `• 📄 Resume & Portfolio\n\n` +
        `Looking forward to connecting with you! 🤝`;
      
      await handleSendMessage(profileMessage);
      
      toast({
        title: '✅ Profile Link Sent Successfully!',
        description: 'Your profile link has been shared securely.',
      });
    } catch (error) {
      // Error handling with user notification only
      toast({
        title: 'Profile Send Failed',
        description: 'Unable to send profile. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  // Don't render if user is not authenticated
  if (!currentUserId || !currentUserRole) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Please log in to access messaging</h2>
          <p className="text-gray-600">You need to be logged in as a candidate or employer to use the chat feature.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading conversations...</p>
        </div>
      </div>
    );
  }

  // Desktop Layout
  return (
    <div className={`h-screen bg-gray-50 flex ${className}`}>
      <ChatSidebar
        contacts={contacts}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onContactSelect={handleContactSelect}
        selectedContactId={selectedContact?.id}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        currentUserRole={currentUserRole}
        loading={loading}
        isRefreshing={isRefreshing}
      />
      
      <ChatWindow
        contact={selectedContact}
        messages={messages}
        currentUserId={currentUserId}
        currentUserRole={currentUserRole}
        connectionId={selectedConnectionId || undefined}
        renderMessageInput={() => (
          <MessageInput
            value=""
            onSendMessage={handleSendMessage}
            onSendProfile={currentUserRole === 'candidate' ? handleSendProfile : undefined}
            onUserActivity={() => setLastUserActivity(Date.now())}
            currentUserRole={currentUserRole}
            connectionId={selectedConnectionId || undefined}
            sending={sending}
          />
        )}
      />
    </div>
  );
};

export default LinkedInMessagingPage;
