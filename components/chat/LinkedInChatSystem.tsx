'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ChatSidebar, { type ChatContact } from './ChatSidebar';
import ChatWindow, { type ChatMessage } from './ChatWindow';
import { connectionService } from '../../app/services/connectionService';
import { getCurrentUserCandidateProfile } from '../../app/services/candidate/candidateApi';
import { useToast } from '@/components/ui/use-toast';
import { centralizedPollingService } from '../../app/services/centralizedPollingService';

interface LinkedInChatSystemProps {
  className?: string;
  defaultExpanded?: boolean;
}

const LinkedInChatSystem: React.FC<LinkedInChatSystemProps> = ({
  className = "",
  defaultExpanded = false
}) => {
  // State management
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [activeTab, setActiveTab] = useState<'focused' | 'other'>('focused');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedContact, setSelectedContact] = useState<ChatContact | null>(null);
  const [contacts, setContacts] = useState<ChatContact[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const { toast } = useToast();

  // Detect mobile screen
  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkIsMobile();
    window.addEventListener('resize', checkIsMobile);
    return () => window.removeEventListener('resize', checkIsMobile);
  }, []);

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
            profileImage: otherUser?.candidate?.profile_picture || '',
            isOnline: true, // You can implement actual online status logic
            lastMessage: connection.latest_message?.message || '',
            lastMessageTime: connection.latest_message?.created_at || '',
            unreadCount: connection.unread_count || 0,
            designation: otherUser?.candidate?.designation || '',
            company: otherUser?.candidate?.company || '',
            role: otherUser?.role || 'candidate'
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
      const connection = await connectionService.getConnections();
      const targetConnection = connection.find(c => 
        (c.other_user?.id === contactId) || 
        (c.sender_id === contactId || c.receiver_id === contactId)
      );
      
      if (targetConnection) {
        const messagesData = await connectionService.getMessages(targetConnection.id);
        const transformedMessages: ChatMessage[] = (messagesData.data || []).map(msg => ({
          id: msg.id,
          senderId: msg.sender_id,
          message: msg.message,
          timestamp: msg.created_at,
          isProfileLink: msg.message.includes('**Profile Link**')
        }));
        
        setMessages(transformedMessages);
      }
    } catch (error) {
      logger.error('Error loading messages:', error);
    }
  };

  // Handle contact selection
  const handleContactSelect = (contact: ChatContact) => {
    setSelectedContact(contact);
    loadMessages(contact.id);
    
    if (isMobile) {
      setShowMobileChat(true);
    }
  };

  // Handle sending message
  const handleSendMessage = async (messageText: string) => {
    if (!selectedContact || !currentUserId) return;
    
    try {
      setSending(true);
      
      // Find the connection
      const connection = await connectionService.getConnections();
      const targetConnection = connection.find(c => 
        (c.other_user?.id === selectedContact.id) || 
        (c.sender_id === selectedContact.id || c.receiver_id === selectedContact.id)
      );
      
      if (targetConnection) {
        await connectionService.sendMessage(targetConnection.id, messageText);
        
        // Add message to local state
        const newMessage: ChatMessage = {
          id: Date.now(), // Temporary ID
          senderId: currentUserId,
          message: messageText,
          timestamp: new Date().toISOString()
        };
        
        setMessages(prev => [...prev, newMessage]);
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

  // Handle viewing profile (employers only)
  const handleViewProfile = (profileUrl: string) => {
    window.open(profileUrl, '_blank');
  };

  // Don't render if user is not authenticated
  if (!currentUserId || !currentUserRole) {
    return null;
  }

  // Mobile Layout
  if (isMobile) {
    return (
      <>
        {/* Mobile Chat Button */}
        <div className="fixed bottom-4 right-4 z-50">
          <Button
            onClick={() => setShowMobileChat(true)}
            className="w-12 h-12 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
            aria-label="Open messaging"
          >
            <MessageCircle className="w-6 h-6" />
            {contacts.reduce((total, c) => total + (c.unreadCount || 0), 0) > 0 && (
              <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold border-2 border-white">
                {Math.min(contacts.reduce((total, c) => total + (c.unreadCount || 0), 0), 99)}
              </div>
            )}
          </Button>
        </div>

        {/* Mobile Chat Interface */}
        {showMobileChat && (
          <div className="fixed inset-0 bg-white z-50 flex flex-col">
            {selectedContact ? (
              <ChatWindow
                contact={selectedContact}
                messages={messages}
                currentUserId={currentUserId}
                currentUserRole={currentUserRole}
                onSendMessage={handleSendMessage}
                onSendProfile={currentUserRole === 'candidate' ? handleSendProfile : undefined}
                onViewProfile={currentUserRole === 'employer' ? handleViewProfile : undefined}
                onClose={() => {
                  setSelectedContact(null);
                  setMessages([]);
                }}
                isMobile={true}
                sending={sending}
              />
            ) : (
              <div className="h-full">
                <div className="flex items-center justify-between p-4 border-b border-gray-200">
                  <h1 className="text-lg font-semibold">Messages</h1>
                  <Button
                    onClick={() => setShowMobileChat(false)}
                    variant="ghost"
                    size="sm"
                    className="text-gray-600"
                  >
                    ✕
                  </Button>
                </div>
                <ChatSidebar
                  contacts={contacts}
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  onContactSelect={handleContactSelect}
                  selectedContactId={selectedContact?.id}
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                  currentUserRole={currentUserRole}
                />
              </div>
            )}
          </div>
        )}
      </>
    );
  }

  // Desktop Layout
  return (
    <div className={`fixed bottom-0 right-4 z-40 ${className}`}>
      {isExpanded ? (
        <div className="bg-white border border-gray-200 rounded-t-lg shadow-2xl w-96 h-[32rem] flex">
          <ChatSidebar
            contacts={contacts}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onContactSelect={handleContactSelect}
            selectedContactId={selectedContact?.id}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            isCollapsed={false}
            onToggleCollapse={() => setIsExpanded(false)}
            currentUserRole={currentUserRole}
          />
        </div>
      ) : (
        /* Floating Chat Button */
        <div className="mb-4">
          <Button
            onClick={() => setIsExpanded(true)}
            className="w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
            aria-label="Open messaging"
          >
            <MessageCircle className="w-6 h-6" />
            {contacts.reduce((total, c) => total + (c.unreadCount || 0), 0) > 0 && (
              <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold border-2 border-white">
                {Math.min(contacts.reduce((total, c) => total + (c.unreadCount || 0), 0), 99)}
              </div>
            )}
          </Button>
        </div>
      )}

      {/* Desktop Chat Window - Opens separately when contact is selected */}
      {isExpanded && selectedContact && (
        <div className="absolute bottom-0 right-96 bg-white border border-gray-200 rounded-t-lg shadow-2xl w-80 h-[32rem] flex flex-col">
          <ChatWindow
            contact={selectedContact}
            messages={messages}
            currentUserId={currentUserId}
            currentUserRole={currentUserRole}
            onSendMessage={handleSendMessage}
            onSendProfile={currentUserRole === 'candidate' ? handleSendProfile : undefined}
            onViewProfile={currentUserRole === 'employer' ? handleViewProfile : undefined}
            onClose={() => {
              setSelectedContact(null);
              setMessages([]);
            }}
            sending={sending}
          />
        </div>
      )}
    </div>
  );
};

export default LinkedInChatSystem;