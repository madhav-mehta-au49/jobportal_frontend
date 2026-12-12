'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { MessageCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { usePathname } from 'next/navigation';
import ChatSidebar, { type ChatContact } from './ChatSidebar';
import ChatWindow, { type ChatMessage } from './ChatWindow';
import { connectionService } from '../../app/services/connectionService';
import { getCurrentUserCandidateProfile } from '../../app/services/candidate/candidateApi';
import { useToast } from '@/components/ui/use-toast';
import { centralizedPollingService } from '../../app/services/centralizedPollingService';

interface GlobalChatButtonProps {
  className?: string;
}

const GlobalChatButton: React.FC<GlobalChatButtonProps> = ({
  className = ""
}) => {
  // Get current pathname to conditionally hide chat on funnel pages
  const pathname = usePathname();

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
  const [showChatWindow, setShowChatWindow] = useState(false);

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

  // Subscribe to centralized polling service for connections data
  useEffect(() => {
    if (!currentUserId || loading) return;

    logger.debug('📡 GlobalChatButton: Subscribing to centralized polling service');
    
    const unsubscribe = centralizedPollingService.subscribe('connections', (connectionsData) => {
      logger.debug('📊 GlobalChatButton: Received connections data from centralized service', connectionsData);
      
      if (connectionsData && connectionsData.accepted) {
        const acceptedConnections = connectionsData.accepted || [];

        const transformedContacts: ChatContact[] = acceptedConnections.map((connection: any) => {
          const otherUser = connection.other_user ||
            (connection.sender_id === currentUserId ? connection.receiver : connection.sender);

          return {
            id: otherUser?.id || 0,
            name: otherUser?.name || 'Unknown User',
            profileImage: (otherUser as any)?.candidate?.profile_picture || (otherUser as any)?.profile_picture || '',
            isOnline: true,
            lastMessage: connection.latest_message?.message || '',
            lastMessageTime: connection.latest_message?.created_at || '',
            unreadCount: connection.unread_count || 0,
            designation: (otherUser as any)?.candidate?.designation || '',
            company: (otherUser as any)?.candidate?.company || '',
            role: (otherUser as any)?.role || 'candidate'
          };
        });

        setContacts(transformedContacts);
      }
    });

    // Cleanup subscription on unmount
    return () => {
      logger.debug('🔌 GlobalChatButton: Unsubscribing from centralized polling service');
      unsubscribe();
    };
  }, [currentUserId, loading]);

  // Load messages for selected contact
  const loadMessages = async (contactId: number) => {
    try {
      // Get connection from cached data instead of API call
      const cachedConnectionsData = centralizedPollingService.getCachedData('connections');
      let targetConnection = null;
      
      if (cachedConnectionsData && cachedConnectionsData.accepted) {
        targetConnection = cachedConnectionsData.accepted.find((c: any) =>
          (c.other_user?.id === contactId) ||
          (c.sender_id === contactId || c.receiver_id === contactId)
        );
      }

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
      setShowChatWindow(true);
    }
  };

  // Handle sending message
  const handleSendMessage = async (messageText: string) => {
    if (!selectedContact || !currentUserId) return;

    try {
      setSending(true);

      // Find the connection from cached data instead of API call
      const cachedConnectionsData = centralizedPollingService.getCachedData('connections');
      let targetConnection = null;
      
      if (cachedConnectionsData && cachedConnectionsData.accepted) {
        targetConnection = cachedConnectionsData.accepted.find((c: any) =>
          (c.other_user?.id === selectedContact.id) ||
          (c.sender_id === selectedContact.id || c.receiver_id === selectedContact.id)
        );
      }

      if (targetConnection) {
        await connectionService.sendMessage(targetConnection.id, messageText);

        // Add message to local state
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

  // Get total unread count
  const totalUnreadCount = contacts.reduce((total, c) => total + (c.unreadCount || 0), 0);

  // Don't render on signup/profile creation funnels, admin pages, or login
  if (
    pathname === '/login' ||
    pathname === '/admin-auth/login' ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/for-candidates') ||
    pathname.startsWith('/for-employers') ||
    pathname.startsWith('/user/candidate/create') ||
    pathname.startsWith('/companies/create')
  ) {
    return null;
  }

  // Don't render if user is not authenticated
  if (!currentUserId || !currentUserRole || loading) {
    return null;
  }

  return (
    <>
      {/* Fixed Global Chat Button - Bottom Right Corner */}
      <div className={`fixed bottom-4 right-4 z-50 ${className}`}>
        <Button
          onClick={() => setIsOpen(true)}
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 active:scale-95"
          aria-label="Open messaging"
        >
          <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" />

          {/* Unread Count Badge */}
          {totalUnreadCount > 0 && (
            <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center font-bold border-2 border-white shadow-md">
              <span className="text-xs">{Math.min(totalUnreadCount, 99)}</span>
            </div>
          )}
        </Button>
      </div>

      {/* Chat Interface Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end justify-end p-4">
          {/* Mobile: Full Screen Chat */}
          {isMobile ? (
            <div className="bg-white rounded-t-3xl w-full h-[90vh] flex flex-col animate-slide-up">
              {selectedContact && showChatWindow ? (
                /* Mobile Chat Window */
                <ChatWindow
                  contact={selectedContact}
                  messages={messages}
                  currentUserId={currentUserId}
                  currentUserRole={currentUserRole}
                  onSendMessage={handleSendMessage}
                  onSendProfile={currentUserRole === 'candidate' ? handleSendProfile : undefined}
                  onViewProfile={currentUserRole === 'employer' ? handleViewProfile : undefined}
                  onClose={() => {
                    setShowChatWindow(false);
                    setSelectedContact(null);
                    setMessages([]);
                  }}
                  isMobile={true}
                  sending={sending}
                />
              ) : (
                /* Mobile Sidebar */
                <div className="h-full flex flex-col">
                  {/* Mobile Header */}
                  <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                        <MessageCircle className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <h1 className="text-lg font-semibold text-gray-900">Messages</h1>
                        <p className="text-xs text-gray-500">{contacts.length} connections</p>
                      </div>
                    </div>
                    <Button
                      onClick={() => setIsOpen(false)}
                      variant="ghost"
                      size="sm"
                      className="rounded-full p-2"
                    >
                      <X className="w-5 h-5" />
                    </Button>
                  </div>

                  {/* Mobile Chat Sidebar */}
                  <div className="flex-1">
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
              )}
            </div>
          ) : (
            /* Desktop: Side-by-Side Layout */
            <div className="bg-white rounded-lg shadow-2xl flex overflow-hidden animate-slide-up" style={{ width: selectedContact ? '800px' : '400px', height: '600px' }}>
              {/* Desktop Sidebar */}
              <div className="w-80 border-r border-gray-200 flex flex-col">
                {/* Desktop Header */}
                <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                      <MessageCircle className="w-4 h-4 text-white" />
                    </div>
                    <h1 className="text-lg font-semibold text-gray-900">Messaging</h1>
                  </div>
                  <Button
                    onClick={() => setIsOpen(false)}
                    variant="ghost"
                    size="sm"
                    className="rounded-full p-2"
                  >
                    <X className="w-5 h-5" />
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

              {/* Desktop Chat Window */}
              {selectedContact && (
                <div className="w-96 flex flex-col">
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
        </div>
      )}
    </>
  );
};

export default GlobalChatButton;