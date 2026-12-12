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

interface FloatingLinkedInChatProps {
  className?: string;
}

const FloatingLinkedInChat: React.FC<FloatingLinkedInChatProps> = ({
  className = ""
}) => {
  // State management
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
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
      } finally {
        setLoading(false);
      }
    };

    initializeUser();
  }, []);

  // Load connections
  useEffect(() => {
    const loadContacts = async () => {
      if (!currentUserId) return;
      
      try {
        const connectionsData = await connectionService.getConnections();
        
        const transformedContacts: ChatContact[] = connectionsData.map(connection => {
          const otherUser = connection.other_user || 
            (connection.sender_id === currentUserId ? connection.receiver : connection.sender);
          
          return {
            id: otherUser?.id || 0,
            name: otherUser?.name || 'Unknown User',
            profileImage: otherUser?.candidate?.profile_picture || '',
            isOnline: Math.random() > 0.3, // Random for demo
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
      }
    };

    if (currentUserId) {
      loadContacts();
    }
  }, [currentUserId]);

  // Load messages for selected contact
  const loadMessages = async (contactId: number) => {
    try {
      const connectionsData = await connectionService.getConnections();
      const targetConnection = connectionsData.find(c => {
        const otherUserId = c.other_user?.id || 
          (c.sender_id === currentUserId ? c.receiver_id : c.sender_id);
        return otherUserId === contactId;
      });
      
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
  };

  // Handle sending message
  const handleSendMessage = async (messageText: string) => {
    if (!selectedContact || !currentUserId || sending) return;
    
    try {
      setSending(true);
      
      const connectionsData = await connectionService.getConnections();
      const targetConnection = connectionsData.find(c => {
        const otherUserId = c.other_user?.id || 
          (c.sender_id === currentUserId ? c.receiver_id : c.sender_id);
        return otherUserId === selectedContact.id;
      });
      
      if (targetConnection) {
        await connectionService.sendMessage(targetConnection.id, messageText);
        
        const newMessage: ChatMessage = {
          id: Date.now(),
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

  // Handle sending profile
  const handleSendProfile = async () => {
    if (!selectedContact || currentUserRole !== 'candidate') return;
    
    try {
      setSending(true);
      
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

  const handleViewProfile = (profileUrl: string) => {
    window.open(profileUrl, '_blank');
  };

  // Don't render if user is not authenticated
  if (!currentUserId || !currentUserRole || loading) {
    return null;
  }

  const totalUnread = contacts.reduce((total, c) => total + (c.unreadCount || 0), 0);

  return (
    <>
      {/* Floating Chat Button */}
      {!isOpen && (
        <div className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 z-50">
          <Button
            onClick={() => setIsOpen(true)}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
            aria-label="Open messaging"
          >
            <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" />
            {totalUnread > 0 && (
              <div className="absolute -top-1 sm:-top-2 -right-1 sm:-right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center font-bold border-2 border-white shadow-md">
                <span className="text-xs">{Math.min(totalUnread, 99)}</span>
              </div>
            )}
          </Button>
        </div>
      )}

      {/* Chat Interface */}
      {isOpen && (
        <div className={`fixed z-50 ${
          isMobile 
            ? 'inset-0 bg-white' 
            : 'bottom-4 right-4 w-96 h-[32rem] bg-white border border-gray-200 rounded-lg shadow-2xl'
        }`}>
          <div className="h-full flex">
            {/* Mobile: Full screen, Desktop: Sidebar + Chat */}
            {isMobile ? (
              selectedContact ? (
                <ChatWindow
                  contact={selectedContact}
                  messages={messages}
                  currentUserId={currentUserId}
                  currentUserRole={currentUserRole}
                  onSendMessage={handleSendMessage}
                  onSendProfile={currentUserRole === 'candidate' ? handleSendProfile : undefined}
                  onViewProfile={currentUserRole === 'employer' ? handleViewProfile : undefined}
                  onClose={() => setSelectedContact(null)}
                  isMobile={true}
                  sending={sending}
                />
              ) : (
                <div className="w-full">
                  <div className="flex items-center justify-between p-4 border-b border-gray-200">
                    <h1 className="text-lg font-semibold">Messages</h1>
                    <Button
                      onClick={() => setIsOpen(false)}
                      variant="ghost"
                      size="sm"
                      className="text-gray-600"
                    >
                      ✕
                    </Button>
                  </div>
                  <div className="h-full">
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
                </div>
              )
            ) : (
              <>
                {/* Desktop Sidebar */}
                <div className="w-full">
                  <div className="flex items-center justify-between p-4 border-b border-gray-200">
                    <h1 className="text-lg font-semibold">Messages</h1>
                    <Button
                      onClick={() => setIsOpen(false)}
                      variant="ghost"
                      size="sm"
                      className="text-gray-600"
                    >
                      ✕
                    </Button>
                  </div>
                  <div className="h-[28rem]">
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
                </div>
              </>
            )}
          </div>

          {/* Desktop Chat Window - Opens as separate panel */}
          {!isMobile && selectedContact && (
            <div className="absolute bottom-0 left-full ml-2 w-80 h-[32rem] bg-white border border-gray-200 rounded-lg shadow-2xl">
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
      )}
    </>
  );
};

export default FloatingLinkedInChat;