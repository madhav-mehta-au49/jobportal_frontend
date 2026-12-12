'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import ChatSidebar, { type ChatContact } from './ChatSidebar';
import ChatWindow from './ChatWindow';
import MessageInput from './MessageInput';
import { connectionService } from '../../app/services/connectionService';
import { getCurrentUserCandidateProfile } from '../../app/services/candidate/candidateApi';
import { useToast } from '@/components/ui/use-toast';

// Define ChatMessage interface locally since it's not exported from ChatWindow
interface ChatMessage {
  id: number;
  senderId: number;
  message: string;
  timestamp: string;
}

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

  // Load connections and convert to contacts
  useEffect(() => {
    const loadContacts = async () => {
      if (!currentUserId) return;
      
      try {
        setLoading(true);
        const connectionsData = await connectionService.getConnections();
        
        const transformedContacts: ChatContact[] = connectionsData.map(connection => {
          const otherUser = connection.other_user || 
            (connection.sender_id === currentUserId ? connection.receiver : connection.sender);
          
          return {
            id: otherUser?.id || 0,
            name: otherUser?.name || 'Unknown User',
            profileImage: (otherUser as any)?.candidate?.profile_picture || '',
            isOnline: Math.random() > 0.3, // Will be replaced with real status
            lastMessage: connection.latest_message?.message || '',
            lastMessageTime: connection.latest_message?.created_at || '',
            unreadCount: connection.unread_count || 0,
            designation: (otherUser as any)?.candidate?.designation || '',
            company: (otherUser as any)?.candidate?.company || '',
            role: (otherUser as any)?.role || 'candidate'
          };
        });
        
        setContacts(transformedContacts);
      } catch (error) {
        logger.error('Error loading contacts:', error);
      } finally {
        setLoading(false);
      }
    };

    loadContacts();
  }, [currentUserId]);

  // Load messages for selected contact
  const loadMessages = async (contactId: number) => {
    try {
      // First get connection ID by finding the connection for this contact
      const connectionsData = await connectionService.getConnections();
      const connection = connectionsData.find(conn => {
        const otherUser = conn.other_user || 
          (conn.sender_id === currentUserId ? conn.receiver : conn.sender);
        return otherUser?.id === contactId;
      });

      if (connection) {
        const messagesResponse = await connectionService.getMessages(connection.id);
        
        // Transform messages to match the expected ChatMessage format
        const transformedMessages: ChatMessage[] = messagesResponse.data.map(msg => ({
          id: msg.id,
          senderId: msg.sender_id,
          message: msg.message,
          timestamp: msg.created_at
        }));
        
        setMessages(transformedMessages);
        setSelectedConnectionId(connection.id);
      } else {
        setMessages([]);
        setSelectedConnectionId(null);
      }
    } catch (error) {
      logger.error('Error loading messages:', error);
      setMessages([]);
      setSelectedConnectionId(null);
    }
  };

  // Handle contact selection
  const handleContactSelect = (contact: ChatContact) => {
    setSelectedContact(contact);
    loadMessages(contact.id);
  };

  // Handle sending message
  const handleSendMessage = async (messageText: string) => {
    if (!selectedContact || !currentUserId) return;
    
    try {
      setSending(true);
      // Find connection for this contact
      const connectionsData = await connectionService.getConnections();
      const connection = connectionsData.find(c => {
        const otherUserId = 
          (c.sender_id === currentUserId ? c.receiver_id : c.sender_id);
        return otherUserId === selectedContact.id;
      });
      
      if (connection) {
        await connectionService.sendMessage(connection.id, messageText);
        
        // Add message to local state
        const newMessage: ChatMessage = {
          id: Date.now(),
          senderId: currentUserId,
          message: messageText,
          timestamp: new Date().toISOString()
        };
        
        setMessages(prev => [...prev, newMessage]);
        
        // Update contact's last message
        setContacts(prev => prev.map(contact => 
          contact.id === selectedContact.id 
            ? { ...contact, lastMessage: messageText, lastMessageTime: new Date().toISOString() }
            : contact
        ));
      }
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
      logger.error('Error sending profile:', error);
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
