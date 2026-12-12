'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { usePathname, useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useToast } from './ui/use-toast';
import {
  MessageCircle,
  Search,
  Minimize2,
  X,
  Send,
  Plus,
  Star,
  StarOff,
  Settings,
  Circle,
  User
} from 'lucide-react';
import { connectionService, type ChatMessage, type Connection } from '../app/services/connectionService';
import { getCurrentUserCandidateProfile } from '../app/services/candidate/candidateApi';

interface FloatingChatWindow {
  id: string;
  connection: Connection;
  isMinimized: boolean;
  messages: ChatMessage[];
  newMessage: string;
  isLoading: boolean;
}

// Date grouping functions for floating chat
const groupMessagesByDate = (messages: ChatMessage[]) => {
  const groups: { [key: string]: ChatMessage[] } = {};

  messages.forEach(message => {
    const messageDate = new Date(message.created_at);
    const dateKey = messageDate.toDateString();

    if (!groups[dateKey]) {
      groups[dateKey] = [];
    }
    groups[dateKey]!.push(message);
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

  // Format as "SEP 23, 2025"
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).toUpperCase();
};

const FloatingLinkedInChat: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();

  // Mobile detection
  const [isMobile, setIsMobile] = useState(false);

  // Main state
  const [isMainChatOpen, setIsMainChatOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false); // Tracks whether the user has ever opened the chat (lazy init gate)
  const [connections, setConnections] = useState<Connection[]>([]);
  const [activeTab, setActiveTab] = useState<'focused'>('focused');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  const [selectedConnection, setSelectedConnection] = useState<Connection | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);

  // Floating chat windows
  const [floatingChats, setFloatingChats] = useState<FloatingChatWindow[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  // Auto-refresh state
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUserActivity, setLastUserActivity] = useState(Date.now());
  const [burstMode, setBurstMode] = useState(false); // High-frequency updates when actively messaging
  const [superBurstMode, setSuperBurstMode] = useState(false); // Ultra-high frequency for immediate messaging

  // Add useEffect for instant unread count updates via events
  useEffect(() => {
    // Only track unread-count events once the user has opened the chat,
    // so we don't fetch connections on every page for an unopened widget.
    if (!hasOpened) return;

    const handleUnreadCountUpdate = () => {
      // Force refresh of connections to get latest unread count
      if (currentUserId && currentUserRole) {
        loadConnections();
      }
    };

    // Listen for events from header or other components
    // NOTE: Do NOT listen to 'messageReceived' here — loadConnections() dispatches it,
    // which would create an infinite loop (loadConnections → messageReceived → loadConnections)
    window.addEventListener('messageRead', handleUnreadCountUpdate);
    window.addEventListener('messageSent', handleUnreadCountUpdate);
    window.addEventListener('messageCountChanged', handleUnreadCountUpdate);

    return () => {
      window.removeEventListener('messageRead', handleUnreadCountUpdate);
      window.removeEventListener('messageSent', handleUnreadCountUpdate);
      window.removeEventListener('messageCountChanged', handleUnreadCountUpdate);
    };
  }, [currentUserId, currentUserRole, hasOpened]);

  // Initialize component
  useEffect(() => {
    initializeChat();

    // Mobile detection
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  // Auto-refresh effect - updates every 10 seconds
  useEffect(() => {
    // Do not poll until the user has actually opened the chat (hasOpened).
    // Before that, the floating button is the only thing that needs to render.
    if (!hasOpened || !currentUserId || currentUserId <= 0 || !currentUserRole || loading) return;

    const refreshInterval = setInterval(async () => {
      // Use refs-via-closure: isRefreshing and lastUserActivity are read fresh
      // inside the interval so they don't need to be in the dependency array
      // (adding them would restart the interval on every backgroundRefresh call)
      await backgroundRefresh();
    }, 10000); // Fixed 10s interval — burstMode controlled inside backgroundRefresh

    return () => clearInterval(refreshInterval);
  }, [hasOpened, currentUserId, currentUserRole, loading]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Cleanup any ongoing refresh operations
      setIsRefreshing(false);
    };
  }, []);

  // Background refresh function
  const backgroundRefresh = async () => {
    // Guard: skip if already refreshing or not authenticated
    if (isRefreshing || !currentUserId || currentUserId <= 0) return;
    try {
      setIsRefreshing(true);

      // Refresh connections silently
      const connectionsData = await connectionService.getConnections();

      setConnections(prev => {
        // Merge new data with existing state, preserving local modifications
        return connectionsData.map(newConn => {
          const existingConn = prev.find(c => c.id === newConn.id);

          // If we have a local connection and it has been marked as read locally,
          // preserve the local unread_count of 0
          if (existingConn && existingConn.unread_count === 0 && (newConn.unread_count || 0) > 0) {
            return { ...newConn, unread_count: 0 };
          }

          return newConn;
        });
      });

      // Update unread count based on current connections state
      setConnections(prev => {
        const totalUnread = prev.reduce((sum, conn) => sum + (conn.unread_count || 0), 0);
        const oldUnreadCount = unreadCount;

        // If unread count increased, activate burst mode for immediate updates
        if (totalUnread > oldUnreadCount) {
          setBurstMode(true);
          setTimeout(() => setBurstMode(false), 20000); // 20 seconds for new messages

          // Dispatch event for new messages received with details
          window.dispatchEvent(new CustomEvent('messageReceived', {
            detail: { unreadCount: totalUnread, newMessages: totalUnread - oldUnreadCount }
          }));
        }

        // Always dispatch event to keep header in sync
        if (totalUnread !== oldUnreadCount) {
          window.dispatchEvent(new CustomEvent('messageCountChanged', {
            detail: { unreadCount: totalUnread }
          }));
        }

        setUnreadCount(totalUnread);
        return prev;
      });

      // Refresh messages for currently selected connection (only if not typing)
      if (selectedConnection && !newMessage.trim()) {
        try {
          const messagesData = await connectionService.getMessages(selectedConnection.id);
          // Sort messages chronologically (oldest first) for WhatsApp-style flow
          const sortedNewMessages = (messagesData.data || []).sort((a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );

          // Only update if there are new messages to avoid unnecessary re-renders
          setMessages(prev => {
            if (prev.length !== sortedNewMessages.length) {
              // New messages received - activate burst mode for real-time experience
              if (sortedNewMessages.length > prev.length) {
                setBurstMode(true);
                setTimeout(() => setBurstMode(false), 15000); // 15 seconds burst mode for receiving messages
              }
              return sortedNewMessages;
            }
            return prev;
          });
        } catch (error) {
          logger.error('Failed to refresh selected connection messages:', error);
        }
      }

      // Refresh messages for floating chats (only if not typing in any of them)
      if (floatingChats.length > 0) {
        const updatedFloatingChats = await Promise.all(
          floatingChats.map(async (chat) => {
            try {
              // Only update messages if user is not typing in this chat
              if (!chat.newMessage.trim()) {
                const messagesData = await connectionService.getMessages(chat.connection.id);
                // Sort messages chronologically (oldest first) for WhatsApp-style flow
                const sortedNewMessages = (messagesData.data || []).sort((a, b) =>
                  new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
                );

                // Only update if there are new messages
                if (chat.messages.length !== sortedNewMessages.length) {
                  // New messages received - activate burst mode for real-time experience
                  if (sortedNewMessages.length > chat.messages.length) {
                    setBurstMode(true);
                    setTimeout(() => setBurstMode(false), 15000); // 15 seconds burst mode for receiving messages
                  }
                  return {
                    ...chat,
                    messages: sortedNewMessages
                  };
                }
              }
              return chat;
            } catch (error) {
              logger.error('Failed to refresh floating chat messages:', error);
              return chat;
            }
          })
        );
        setFloatingChats(updatedFloatingChats);
      }

    } catch (error) {
      logger.error('Background refresh failed:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Handle click outside to close main chat popup
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      // Don't close if clicking on the chat button itself or inside the popup
      if (target.closest('[data-chat-button]') || target.closest('[data-chat-popup]')) {
        return;
      }

      // Close the main chat popup if it's open
      if (isMainChatOpen) {
        setIsMainChatOpen(false);
      }
    };

    // Only add the event listener when chat is open
    if (isMainChatOpen) {
      // Use a longer delay to prevent immediate closing after button click
      const timeoutId = setTimeout(() => {
        document.addEventListener('mousedown', handleClickOutside);
      }, 500);

      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isMainChatOpen]);

  // Auto-scroll to bottom when messages change (WhatsApp-style behavior)
  useEffect(() => {
    const chatContainers = document.querySelectorAll('[data-chat-messages]');
    chatContainers.forEach(container => {
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    });
  }, [messages, floatingChats]);

  // Auto-scroll when opening a chat window
  useEffect(() => {
    if (isMainChatOpen) {
      setTimeout(() => {
        const chatContainer = document.querySelector('[data-chat-messages]');
        if (chatContainer) {
          chatContainer.scrollTop = chatContainer.scrollHeight;
        }
      }, 100);
    }
  }, [isMainChatOpen]);

  // Auto-scroll for floating chat windows when they open
  useEffect(() => {
    floatingChats.forEach(chat => {
      const chatWindow = chat as FloatingChatWindow & { isOpen?: boolean };
      if (chatWindow.isOpen) {
        setTimeout(() => {
          const chatContainer = document.querySelector(`[data-chat-messages]`);
          if (chatContainer) {
            chatContainer.scrollTop = chatContainer.scrollHeight;
          }
        }, 100);
      }
    });
  }, [floatingChats.map(chat => (chat as FloatingChatWindow & { isOpen?: boolean }).isOpen).join(',')]);

  // Note: Removed automatic navigation-based closing as per user requirement
  // Chat should only close when user clicks outside or clicks close button

  // Note: Removed automatic home navigation closing as per user requirement
  // Chat should only close when user clicks outside or clicks close button

  // Note: Removed additional navigation cleanup as per user requirement
  // Chat should only close when user clicks outside or clicks close button

  // Note: Removed enhanced home navigation detection as per user requirement
  // Chat should only close when user clicks outside or clicks close button

  // Note: Removed comprehensive navigation monitoring as per user requirement
  // Chat should only close when user clicks outside or clicks close button

  const initializeChat = async () => {
    try {
      // Get authentication info
      const userId = parseInt(localStorage.getItem('userId') || '0');
      const userRole = localStorage.getItem('userRole') || '';
      const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';

      if (isAuthenticated && userId > 0) {
        setCurrentUserId(userId);
        setCurrentUserRole(userRole);

        // NOTE: Connection list loading is deferred until the user first opens
        // the chat (hasOpened). The floating button's onClick already calls
        // loadConnections() on open, so nothing heavy runs on mount.
      }
    } catch (error) {
      logger.error('Failed to initialize chat:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadConnections = async () => {
    try {
      const connectionsData = await connectionService.getConnections();
      setConnections(connectionsData);

      // Calculate unread count and update immediately
      const totalUnread = connectionsData.reduce((sum, conn) => sum + (conn.unread_count || 0), 0);
      const oldUnreadCount = unreadCount;
      setUnreadCount(totalUnread);

      // Dispatch messageCountChanged to update header badge — NOT messageReceived,
      // as listening to messageReceived here would create an infinite loop.
      if (totalUnread !== oldUnreadCount) {
        window.dispatchEvent(new CustomEvent('messageCountChanged', {
          detail: { unreadCount: totalUnread }
        }));
      }

    } catch (error) {
      logger.error('Failed to load connections:', error);
    }
  };

  const loadMessages = async (connectionId: number) => {
    try {
      const messagesData = await connectionService.getMessages(connectionId);
      await connectionService.markAsRead(connectionId);
      // Sort messages chronologically (oldest first) for WhatsApp-style flow
      const sortedMessages = (messagesData.data || []).sort((a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      setMessages(sortedMessages);

      // Immediately update connections to clear unread count for this connection
      setConnections(prev => prev.map(conn =>
        conn.id === connectionId ? { ...conn, unread_count: 0 } : conn
      ));

      // Recalculate total unread count and dispatch event immediately
      setConnections(prev => {
        const totalUnread = prev.reduce((sum, conn) => sum + (conn.unread_count || 0), 0);
        setUnreadCount(totalUnread);
        return prev;
      });

      // Dispatch event to update header unread count immediately
      window.dispatchEvent(new CustomEvent('messageRead'));

    } catch (error) {
      logger.error('Failed to load messages:', error);
      setMessages([]);
    }
  };

  const openFloatingChat = async (connection: Connection) => {
    const existingChatIndex = floatingChats.findIndex(chat => chat.connection.id === connection.id);

    if (existingChatIndex >= 0) {
      // Chat already exists, just unminimize it
      setFloatingChats(prev => prev.map((chat, index) =>
        index === existingChatIndex ? { ...chat, isMinimized: false } : chat
      ));
    } else {
      // Mark as read immediately and clear unread count
      try {
        await connectionService.markAsRead(connection.id);

        // Immediately update connections to clear unread count
        setConnections(prev => prev.map(conn =>
          conn.id === connection.id ? { ...conn, unread_count: 0 } : conn
        ));

        // Recalculate total unread count and dispatch event immediately
        setConnections(prev => {
          const totalUnread = prev.reduce((sum, conn) => sum + (conn.unread_count || 0), 0);
          setUnreadCount(totalUnread);
          return prev;
        });

        // Dispatch event to update header unread count immediately
        window.dispatchEvent(new CustomEvent('messageRead'));

      } catch (error) {
        logger.error('Failed to mark messages as read:', error);
      }

      // Load messages for new floating chat
      const messagesData = await connectionService.getMessages(connection.id);
      // Sort messages chronologically (oldest first) for WhatsApp-style flow
      const sortedMessages = (messagesData.data || []).sort((a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      const newChat: FloatingChatWindow = {
        id: `chat-${connection.id}-${Date.now()}`,
        connection,
        isMinimized: false,
        messages: sortedMessages,
        newMessage: '',
        isLoading: false
      };

      setFloatingChats(prev => [...prev, newChat]);
    }

    // Immediate refresh for real-time unread count updates
    setTimeout(() => {
      backgroundRefresh();
    }, 300); // Quick refresh to sync unread counts across all users

    // Close main chat if open
    setIsMainChatOpen(false);
  };

  const closeFloatingChat = (chatId: string) => {
    setFloatingChats(prev => prev.filter(chat => chat.id !== chatId));
  };

  const minimizeFloatingChat = (chatId: string) => {
    setFloatingChats(prev => prev.map(chat =>
      chat.id === chatId ? { ...chat, isMinimized: true } : chat
    ));
  };

  const sendMessageInFloatingChat = async (chatId: string) => {
    const chatIndex = floatingChats.findIndex(chat => chat.id === chatId);
    if (chatIndex === -1) return;

    const chat = floatingChats[chatIndex];
    if (!chat || !chat.newMessage.trim()) return;

    try {
      const message = await connectionService.sendMessage(chat.connection.id, chat.newMessage.trim());

      setFloatingChats(prev => prev.map((c, index) =>
        index === chatIndex
          ? {
            ...c,
            messages: [...c.messages, message],
            newMessage: ''
          }
          : c
      ));

      // Update the connection's latest message in the connections list
      setConnections(prev => prev.map(conn =>
        conn.id === chat.connection.id
          ? { ...conn, latest_message: message }
          : conn
      ));

      // Dispatch event to update header unread count immediately
      window.dispatchEvent(new CustomEvent('messageSent'));

      // Immediate refresh for real-time experience - notify other user instantly
      setTimeout(() => {
        backgroundRefresh();
      }, 500); // Trigger refresh after 500ms for instant delivery

      // Activate burst mode for 30 seconds for real-time updates
      setBurstMode(true);
      setTimeout(() => setBurstMode(false), 30000);

      // Activate super-burst mode for 10 seconds for immediate delivery
      setSuperBurstMode(true);
      setTimeout(() => setSuperBurstMode(false), 10000);

    } catch (error) {
      logger.error('Failed to send message:', error);
      toast({
        title: 'Message Failed',
        description: 'Unable to send message. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const updateFloatingChatMessage = (chatId: string, newMessage: string) => {
    setFloatingChats(prev => prev.map(chat =>
      chat.id === chatId ? { ...chat, newMessage } : chat
    ));
    setLastUserActivity(Date.now());
  };

  // Handle sending profile in floating chat
  const handleSendProfileInFloatingChat = async (chatId: string) => {
    const chatIndex = floatingChats.findIndex(chat => chat.id === chatId);
    if (chatIndex === -1 || currentUserRole !== 'candidate') return;

    const chat = floatingChats[chatIndex];
    if (!chat) return;

    try {
      // Set loading state for this specific chat
      setFloatingChats(prev => prev.map((c, index) =>
        index === chatIndex ? { ...c, isLoading: true } : c
      ));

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

      // Create profile link message with enhanced formatting (same as messaging tab)
      const profileUrl = `${window.location.origin}/user/candidate/${candidateSlug}`;
      const candidateName = (profileData as any)?.name || 'My';

      // Extract comprehensive profile information (same as ChatInterface.tsx)
      const userName = (profileData as any)?.name || localStorage.getItem('userName') || 'Professional';
      const userEmail = (profileData as any)?.email || (profileData as any)?.user?.email || 'Contact via profile';
      const userPhone = (profileData as any)?.phone || (profileData as any)?.user?.phone || 'Phone available on profile';
      const userTitle = (profileData as any)?.current_job_title || (profileData as any)?.headline || 'Professional';
      const userEducation = (profileData as any)?.educations?.[0]?.degree || (profileData as any)?.educations?.[0]?.institution || 'Education details on profile';
      const userBio = (profileData as any)?.about || (profileData as any)?.summary || 'Experienced professional seeking opportunities';
      const userSkills = (profileData as any)?.skills?.map((s: any) => s.skill?.name || s.name).slice(0, 5).join(', ') || 'Technical and professional skills';
      const userLocation = (profileData as any)?.location || 'Location available on profile';
      const userExperience = (profileData as any)?.relevant_experience || 'Professional experience';
      const userCompany = (profileData as any)?.current_company || '';

      // Create comprehensive profile message (exact format from ChatInterface.tsx)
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

      const message = await connectionService.sendMessage(chat.connection.id, profileMessage);

      setFloatingChats(prev => prev.map((c, index) =>
        index === chatIndex
          ? {
            ...c,
            messages: [...c.messages, message],
            isLoading: false
          }
          : c
      ));

      // Immediate refresh for real-time experience - notify other user instantly
      setTimeout(() => {
        backgroundRefresh();
      }, 500); // Trigger refresh after 500ms for instant delivery

      toast({
        title: '✅ Profile Link Sent Successfully!',
        description: 'Your profile link has been shared securely.',
      });

    } catch (error: any) {
      logger.error('Failed to send profile in floating chat:', error);

      let errorMessage = 'Unable to send profile. Please try again.';

      if (error.response?.status === 422) {
        if (error.response?.data?.errors?.message) {
          errorMessage = error.response.data.errors.message[0];
        } else if (error.response?.data?.message) {
          errorMessage = error.response.data.message;
        } else {
          errorMessage = 'Message validation failed. The profile message might be too long.';
        }
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }

      toast({
        title: '❌ Failed to Send Profile',
        description: errorMessage,
        variant: 'destructive',
      });

      // Remove loading state
      setFloatingChats(prev => prev.map((c, index) =>
        index === chatIndex ? { ...c, isLoading: false } : c
      ));
    }
  };

  // Handle sending messages in main chat
  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConnection || sending) return;

    try {
      setSending(true);
      const message = await connectionService.sendMessage(selectedConnection.id, newMessage.trim());
      setMessages(prev => [...prev, message]);
      setNewMessage('');

      // Update the connection's latest message in the connections list
      setConnections(prev => prev.map(conn =>
        conn.id === selectedConnection.id
          ? { ...conn, latest_message: message }
          : conn
      ));

      // Dispatch event to update header unread count immediately
      window.dispatchEvent(new CustomEvent('messageSent'));

      // Immediate refresh for real-time experience - notify other user instantly
      setTimeout(() => {
        backgroundRefresh();
      }, 500); // Trigger refresh after 500ms for instant delivery

      // Activate burst mode for 30 seconds for real-time updates
      setBurstMode(true);
      setTimeout(() => setBurstMode(false), 30000);

    } catch (error) {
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

  // Handle sending profile for candidates
  const handleSendProfile = async () => {
    if (!selectedConnection || currentUserRole !== 'candidate') return;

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

      // Create profile link message with enhanced formatting (same as messaging tab)
      const profileUrl = `${window.location.origin}/user/candidate/${candidateSlug}`;
      const candidateName = (profileData as any)?.name || 'My';

      // Extract comprehensive profile information (same as ChatInterface.tsx)
      const userName = (profileData as any)?.name || localStorage.getItem('userName') || 'Professional';
      const userEmail = (profileData as any)?.email || (profileData as any)?.user?.email || 'Contact via profile';
      const userPhone = (profileData as any)?.phone || (profileData as any)?.user?.phone || 'Phone available on profile';
      const userTitle = (profileData as any)?.current_job_title || (profileData as any)?.headline || 'Professional';
      const userEducation = (profileData as any)?.educations?.[0]?.degree || (profileData as any)?.educations?.[0]?.institution || 'Education details on profile';
      const userBio = (profileData as any)?.about || (profileData as any)?.summary || 'Experienced professional seeking opportunities';
      const userSkills = (profileData as any)?.skills?.map((s: any) => s.skill?.name || s.name).slice(0, 5).join(', ') || 'Technical and professional skills';
      const userLocation = (profileData as any)?.location || 'Location available on profile';
      const userExperience = (profileData as any)?.relevant_experience || 'Professional experience';
      const userCompany = (profileData as any)?.current_company || '';

      // Create comprehensive profile message (exact format from ChatInterface.tsx)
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
      const message = await connectionService.sendMessage(selectedConnection.id, profileMessage);

      // Add message to local state
      setMessages(prev => [...prev, message]);

      // Immediate refresh for real-time experience - notify other user instantly
      setTimeout(() => {
        backgroundRefresh();
      }, 500); // Trigger refresh after 500ms for instant delivery

      toast({
        title: '✅ Profile Link Sent Successfully!',
        description: 'Your profile link has been shared securely.',
      });

      logger.debug('✅ Profile link sent successfully!');

    } catch (error: any) {
      logger.error('❌ Failed to send profile:', error);
      logger.error('❌ Error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });

      let errorMessage = 'Unable to send profile. Please try again.';

      if (error.response?.status === 422) {
        if (error.response?.data?.errors?.message) {
          errorMessage = error.response.data.errors.message[0];
        } else if (error.response?.data?.message) {
          errorMessage = error.response.data.message;
        } else {
          errorMessage = 'Message validation failed. The profile message might be too long.';
        }
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }

      toast({
        title: '❌ Failed to Send Profile',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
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
        designation: (connection.other_user as any).designation || null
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
        designation: receiver?.designation || null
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
        designation: sender?.designation || null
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

    if (diffInMinutes < 1) return 'now';
    if (diffInMinutes < 60) return `${Math.floor(diffInMinutes)}m`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`;
    if (diffInMinutes < 10080) return `${Math.floor(diffInMinutes / 1440)}d`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Helper function to check if message is a profile link
  const isProfileLinkMessage = (message: string): boolean => {
    return (message.includes('🎯 PROFILE SHARED:') || message.includes('Profile Link')) &&
      (message.includes('/user/candidate/') || message.includes('View My Complete Profile:'));
  };

  // Helper function to extract profile URL from message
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

  // Helper function to extract candidate name from profile message
  const extractCandidateName = (message: string): string => {
    const namePattern = /🎯 PROFILE SHARED:\s*([^\n]+)/;
    const match = message.match(namePattern);
    if (match && match[1]) {
      return match[1].trim();
    }
    return 'Professional';
  };

  // Handle viewing profile for employers
  const handleViewProfile = (profileUrl: string) => {
    window.open(profileUrl, '_blank');
  };

  const getLastMessagePreview = (connection: Connection) => {
    if (!connection.latest_message) return 'Start a conversation';
    const message = connection.latest_message.message;
    return message.length > 40 ? message.substring(0, 37) + '...' : message;
  };

  const filteredConnections = connections.filter(conn => {
    const otherUser = getOtherUser(conn);
    const matchesSearch = searchTerm === '' || otherUser.name.toLowerCase().includes(searchTerm.toLowerCase());

    // Show focused connections (those with unread messages or recent messages)
    return matchesSearch && ((conn.unread_count || 0) > 0 || conn.latest_message);
  });

  // Don't render on login pages, admin portal, or signup/profile creation funnels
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

  // Don't render if not authenticated
  if (!currentUserId || currentUserId <= 0 || !currentUserRole) {
    return null;
  }

  return (
    <>
      {/* Main Floating Chat Button - Improved positioning */}
      <div
        className="fixed"
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 50,
          pointerEvents: 'auto'
        }}
        data-chat-button="true"
      >
        <div className="relative">
          <Button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();

              // Immediately refresh unread count when button is clicked
              loadConnections();

              setIsMainChatOpen(prev => {
                // When opening chat, refresh unread count again after a short delay
                if (!prev) {
                  // Mark chat as opened for the first time — enables lazy
                  // init (connection load + 10s polling)
                  setHasOpened(true);

                  setTimeout(() => {
                    loadConnections(); // Double refresh to ensure latest data
                  }, 200);
                }

                return !prev;
              });
            }}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 border-2 border-white"
            title="Open Messages"
          >
            <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" />
          </Button>

          {/* Unread Badge - Improved responsive design */}
          {unreadCount > 0 && (
            <div
              key={`badge-${unreadCount}`} // Force re-render on count change
              className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center font-bold border-2 border-white animate-pulse shadow-lg"
              style={{
                fontSize: '10px',
                animation: 'pulse 2s infinite, bounce 0.5s ease-out' // Enhanced animation
              }}
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Popup */}
      {isMainChatOpen && (
        <div
          className={`fixed bg-white shadow-2xl border border-gray-200 flex overflow-hidden ${isMobile
              ? 'inset-0 rounded-none border-0'
              : 'rounded-2xl border'
            }`}
          style={isMobile ? {
            bottom: 0,
            right: 0,
            left: 0,
            top: 0,
            width: '100vw',
            height: '100vh',
            zIndex: 1001,
            pointerEvents: 'auto'
          } : {
            bottom: '20px',
            right: '20px',
            width: 'min(95vw, 900px)',
            height: 'min(85vh, 600px)',
            maxWidth: '900px',
            maxHeight: '600px',
            zIndex: 1001,
            pointerEvents: 'auto'
          }}
          data-chat-popup="true"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Left Side - Chat List */}
          <div className={`${selectedConnection ? 'hidden sm:flex sm:w-80' : 'w-full sm:w-80'} flex-col border-r border-gray-200`}>
            {/* Header */}
            <div className="p-4 bg-white border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-blue-500 text-white text-sm font-semibold">
                      {currentUserRole === 'candidate' ? 'C' : 'E'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-semibold text-gray-900">Messaging</h3>
                    <div className="flex items-center space-x-1">
                      <Circle className="w-2 h-2 fill-green-500 text-green-500" />
                      <span className="text-xs text-gray-500">Active</span>
                      {/* Real-time status indicators */}
                      {superBurstMode && (
                        <div className="w-2 h-2 bg-red-500 rounded-full animate-ping ml-1" title="Ultra-fast sync active" />
                      )}
                      {burstMode && !superBurstMode && (
                        <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse ml-1" title="High-speed sync active" />
                      )}
                      {isRefreshing && !burstMode && !superBurstMode && (
                        <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse ml-1" />
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-1">
                  {/* Remove Edit3 and MoreHorizontal buttons for mobile, keep only close */}
                  <Button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsMainChatOpen(false);
                    }}
                    variant="ghost"
                    size="sm"
                    className="p-1.5 h-auto hover:bg-gray-100 rounded-full"
                  >
                    <X className="w-4 h-4 text-gray-600" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="bg-white border-b border-gray-100">
              <div className="flex">
                <button
                  onClick={() => setActiveTab('focused')}
                  className={`flex-1 py-2 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'focused'
                      ? 'border-green-500 text-green-600 bg-green-50'
                      : 'border-transparent text-gray-600 hover:text-gray-800'
                    }`}
                >
                  Chat
                </button>
              </div>
            </div>

            {/* Search */}
            <div className="p-3 bg-gray-50">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search messages"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white text-sm rounded-full border-gray-200"
                />
              </div>
            </div>

            {/* Chat List */}
            <div className="flex-1 overflow-y-auto bg-white">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : filteredConnections.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full p-6 text-gray-500">
                  <MessageCircle className="w-12 h-12 mb-3 text-gray-300" />
                  <p className="text-sm text-center">No conversations found</p>
                  <p className="text-xs text-center text-gray-400 mt-1">
                    Start connecting with professionals
                  </p>
                </div>
              ) : (
                filteredConnections.map((connection) => {
                  const otherUser = getOtherUser(connection);
                  const hasUnread = (connection.unread_count || 0) > 0;
                  const isSelected = selectedConnection?.id === connection.id;

                  return (
                    <div
                      key={connection.id}
                      onClick={async (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setLastUserActivity(Date.now());

                        // Check if on mobile screen size
                        const isMobile = window.innerWidth < 640; // sm breakpoint

                        // Always set selected connection (same behavior for mobile and desktop)
                        setSelectedConnection(connection);

                        // Load messages and mark as read
                        await loadMessages(connection.id);

                        // Immediately clear unread count for visual feedback
                        if ((connection.unread_count || 0) > 0) {
                          setConnections(prev => prev.map(conn =>
                            conn.id === connection.id ? { ...conn, unread_count: 0 } : conn
                          ));

                          // Recalculate total unread count
                          const newTotalUnread = connections.reduce((sum, conn) =>
                            sum + (conn.id === connection.id ? 0 : (conn.unread_count || 0)), 0
                          );
                          setUnreadCount(newTotalUnread);

                          // Immediate refresh for real-time unread count sync
                          setTimeout(() => {
                            backgroundRefresh();
                          }, 300);
                        }
                      }}
                      className={`p-3 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors ${isSelected ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''
                        }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className="relative">
                          <Avatar className="w-10 h-10">
                            <AvatarImage src={otherUser.profile_image || ""} />
                            <AvatarFallback className="bg-blue-500 text-white text-sm font-semibold">
                              {getUserInitials(otherUser.name)}
                            </AvatarFallback>
                          </Avatar>
                          {/* Online indicator */}
                          <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h4 className={`text-sm truncate ${hasUnread ? 'font-semibold text-gray-900' : 'font-medium text-gray-800'}`}>
                              {otherUser.name}
                            </h4>
                            <div className="flex items-center space-x-1">
                              {connection.latest_message && (
                                <span className="text-xs text-gray-500">
                                  {formatMessageTime(connection.latest_message.created_at)}
                                </span>
                              )}
                              {hasUnread && (
                                <div className="bg-blue-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-medium ml-2">
                                  {connection.unread_count}
                                </div>
                              )}
                            </div>
                          </div>

                          <p className={`text-xs truncate mt-0.5 ${hasUnread ? 'text-gray-700 font-medium' : 'text-gray-500'}`}>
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

          {/* Right Side - Chat Window */}
          {selectedConnection ? (
            <div className="flex-1 flex flex-col">
              {/* Chat Header */}
              <div className="p-4 bg-white border-b border-gray-200 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  {/* Back button for mobile */}
                  <Button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setSelectedConnection(null);
                    }}
                    variant="ghost"
                    size="sm"
                    className="p-1.5 h-auto sm:hidden hover:bg-gray-100 rounded-full"
                  >
                    <X className="w-4 h-4 text-gray-600" />
                  </Button>

                  <div className="relative">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={getOtherUser(selectedConnection).profile_image || ""} />
                      <AvatarFallback className="bg-blue-500 text-white text-sm font-semibold">
                        {getUserInitials(getOtherUser(selectedConnection).name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900">{getOtherUser(selectedConnection).name}</h4>
                    <p className="text-xs text-green-600 font-medium">Active now</p>
                  </div>
                </div>

                <div className="flex items-center space-x-1">
                  <Button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setSelectedConnection(null);
                    }}
                    variant="ghost"
                    size="sm"
                    className="p-1.5 h-auto hover:bg-gray-100 rounded-full"
                  >
                    <Minimize2 className="w-4 h-4 text-gray-600" />
                  </Button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50" data-chat-messages>
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500">
                    <Avatar className="w-20 h-20 mb-4 border-2 border-white shadow-md">
                      <AvatarImage src={getOtherUser(selectedConnection).profile_image || ""} />
                      <AvatarFallback className="bg-blue-500 text-white font-semibold text-lg">
                        {getUserInitials(getOtherUser(selectedConnection).name)}
                      </AvatarFallback>
                    </Avatar>
                    <p className="text-lg font-medium text-gray-700 mb-2">
                      {getOtherUser(selectedConnection).name}
                    </p>
                    <p className="text-sm text-gray-500 text-center mb-4">
                      {getOtherUser(selectedConnection).designation && getOtherUser(selectedConnection).company
                        ? `${getOtherUser(selectedConnection).designation} at ${getOtherUser(selectedConnection).company}`
                        : getOtherUser(selectedConnection).role === 'employer'
                          ? 'Employer'
                          : 'Job Seeker'
                      }
                    </p>
                    <p className="text-sm text-gray-400 text-center">
                      You're connected on LinkedIn • Start your conversation
                    </p>
                  </div>
                ) : (
                  (() => {
                    const groupedMessages = groupMessagesByDate(messages);
                    return groupedMessages.map(([dateKey, dateMessages]) => (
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
                            const isCurrentUser = message.sender_id === currentUserId;
                            const isProfileLink = isProfileLinkMessage(message.message);
                            const showViewProfileButton = isProfileLink && !isCurrentUser && currentUserRole === 'employer';

                            return (
                              <div key={message.id} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-sm ${isCurrentUser ? 'ml-12' : 'mr-12'}`}>
                                  <div className={`px-4 py-2 rounded-2xl ${isCurrentUser
                                      ? 'bg-blue-600 text-white rounded-br-md'
                                      : 'bg-white text-gray-900 border border-gray-100 rounded-bl-md shadow-sm'
                                    }`}>
                                    {isProfileLink && !isCurrentUser ? (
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
                                          <Button
                                            onClick={() => {
                                              const profileUrl = extractProfileUrl(message.message);
                                              if (profileUrl) {
                                                handleViewProfile(profileUrl);
                                              }
                                            }}
                                            size="sm"
                                            className="w-full bg-white text-blue-600 hover:bg-gray-100 border border-blue-200 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200"
                                          >
                                            <User className="w-4 h-4 mr-2" />
                                            View Profile
                                          </Button>
                                        )}
                                      </div>
                                    ) : isProfileLink && isCurrentUser ? (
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
                                  </div>
                                  <p className={`text-xs mt-1 ${isCurrentUser ? 'text-right text-gray-400' : 'text-left text-gray-500'
                                    }`}>
                                    {formatMessageTime(message.created_at)}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ));
                  })()
                )}
              </div>

              {/* Message Input */}
              <div className="p-4 bg-white border-t border-gray-100">
                <div className="flex items-center space-x-3">
                  {/* Send Resume Button - Only show for candidates */}
                  {currentUserRole === 'candidate' && (
                    <Button
                      onClick={handleSendProfile}
                      disabled={!selectedConnection || sending}
                      variant="outline"
                      size="sm"
                      title="Send Resume"
                      className="px-3 py-2 h-auto rounded-full border-green-200 hover:border-green-300 hover:bg-green-50 bg-green-50 text-xs font-medium"
                    >
                      <User className="w-5 h-5 text-green-600 mr-1" />
                      Send Resume
                    </Button>
                  )}

                  <div className="flex-1 relative">
                    <Input
                      type="text"
                      value={newMessage}
                      onChange={(e) => {
                        setNewMessage(e.target.value);
                        setLastUserActivity(Date.now());
                      }}
                      placeholder="Write a message..."
                      className="w-full px-4 py-2 rounded-full border-gray-200 text-sm focus:ring-2 focus:ring-blue-500"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleSendMessage();
                          setLastUserActivity(Date.now());
                        }
                      }}
                    />
                  </div>

                  <Button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || sending}
                    size="sm"
                    className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            /* No Chat Selected - Right Side Empty State - Hidden on mobile */
            !isMobile ? (
              <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 text-gray-500">
                <MessageCircle className="w-16 h-16 mb-4 text-gray-300" />
                <h3 className="text-lg font-semibold text-gray-700 mb-2">Select a conversation</h3>
                <p className="text-sm text-center text-gray-500 max-w-xs">
                  Choose from your existing conversations, or start a new one
                </p>
              </div>
            ) : null
          )}
        </div>
      )}

      {/* Floating Chat Windows */}
      {floatingChats.map((chat, index) => (
        <div
          key={chat.id}
          className={`fixed bg-white rounded-2xl shadow-2xl border border-gray-200 transition-all duration-300 ${chat.isMinimized ? 'h-12 w-64' : 'h-96 w-80'
            }`}
          style={{
            position: 'fixed',
            right: `${100 + (index * 340)}px`,
            bottom: '20px',
            zIndex: 1002,
            maxWidth: '320px'
          }}
        >
          {/* Chat Header */}
          <div className="p-3 bg-white border-b border-gray-200 rounded-t-2xl flex items-center justify-between">
            <div
              className="flex items-center space-x-2 flex-1 cursor-pointer"
              onClick={() => {
                if (chat.isMinimized) {
                  setFloatingChats(prev => prev.map(c =>
                    c.id === chat.id ? { ...c, isMinimized: false } : c
                  ));
                }
              }}
            >
              <div className="relative">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={getOtherUser(chat.connection).profile_image || ""} />
                  <AvatarFallback className="bg-blue-500 text-white text-sm font-semibold">
                    {getUserInitials(getOtherUser(chat.connection).name)}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
              </div>

              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-semibold text-gray-900 truncate">
                  {getOtherUser(chat.connection).name}
                </h4>
                {!chat.isMinimized && (
                  <p className="text-xs text-green-600 font-medium">Active now</p>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-1">
              <Button
                onClick={() => minimizeFloatingChat(chat.id)}
                variant="ghost"
                size="sm"
                className="p-1 h-auto hover:bg-gray-100 rounded-full"
              >
                <Minimize2 className="w-3.5 h-3.5 text-gray-600" />
              </Button>

              <Button
                onClick={() => closeFloatingChat(chat.id)}
                variant="ghost"
                size="sm"
                className="p-1 h-auto hover:bg-gray-100 rounded-full"
              >
                <X className="w-3.5 h-3.5 text-gray-600" />
              </Button>
            </div>
          </div>

          {/* Chat Content (only show when not minimized) */}
          {!chat.isMinimized && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-gray-50" style={{ height: 'calc(100% - 120px)' }} data-chat-messages>
                {chat.messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500">
                    <Avatar className="w-16 h-16 mb-3 border-2 border-white shadow-md">
                      <AvatarImage src={getOtherUser(chat.connection).profile_image || ""} />
                      <AvatarFallback className="bg-blue-500 text-white font-semibold">
                        {getUserInitials(getOtherUser(chat.connection).name)}
                      </AvatarFallback>
                    </Avatar>
                    <p className="text-sm font-medium text-gray-700 mb-1">
                      {getOtherUser(chat.connection).name}
                    </p>
                    <p className="text-xs text-gray-500 text-center mb-3">
                      {getOtherUser(chat.connection).designation && getOtherUser(chat.connection).company
                        ? `${getOtherUser(chat.connection).designation} at ${getOtherUser(chat.connection).company}`
                        : getOtherUser(chat.connection).role === 'employer'
                          ? 'Employer'
                          : 'Job Seeker'
                      }
                    </p>
                    <p className="text-xs text-gray-400 text-center">
                      Start your conversation
                    </p>
                  </div>
                ) : (
                  (() => {
                    const groupedMessages = groupMessagesByDate(chat.messages);
                    return groupedMessages.map(([dateKey, dateMessages]) => (
                      <div key={dateKey} className="space-y-3">
                        {/* Date Header */}
                        <div className="flex justify-center">
                          <div className="bg-gray-100 text-gray-600 text-xs font-medium px-2 py-1 rounded-full">
                            {formatDateHeader(dateKey)}
                          </div>
                        </div>

                        {/* Messages for this date */}
                        <div className="space-y-2">
                          {dateMessages.map((message) => {
                            const isCurrentUser = message.sender_id === currentUserId;
                            const isProfileLink = isProfileLinkMessage(message.message);
                            const showViewProfileButton = isProfileLink && !isCurrentUser && currentUserRole === 'employer';

                            return (
                              <div key={message.id} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-xs ${isCurrentUser ? 'ml-8' : 'mr-8'}`}>
                                  <div className={`px-3 py-2 rounded-2xl ${isCurrentUser
                                      ? 'bg-blue-600 text-white rounded-br-md'
                                      : 'bg-white text-gray-900 border border-gray-100 rounded-bl-md shadow-sm'
                                    }`}>
                                    {isProfileLink && !isCurrentUser ? (
                                      // Special rendering for received profile link messages
                                      <div>
                                        <div className="flex items-center mb-2">
                                          <User className="w-3 h-3 text-blue-500 mr-1" />
                                          <span className="font-semibold text-blue-600 text-xs">
                                            {extractCandidateName(message.message)} shared profile
                                          </span>
                                        </div>
                                        <p className="text-xs text-gray-600 mb-2">
                                          "Profile includes experience, skills, and contact info."
                                        </p>
                                        {showViewProfileButton && (
                                          <Button
                                            onClick={() => {
                                              const profileUrl = extractProfileUrl(message.message);
                                              if (profileUrl) {
                                                handleViewProfile(profileUrl);
                                              }
                                            }}
                                            size="sm"
                                            className="w-full bg-white text-blue-600 hover:bg-gray-100 border border-blue-200 rounded-md px-2 py-1 text-xs font-medium"
                                          >
                                            <User className="w-3 h-3 mr-1" />
                                            View Profile
                                          </Button>
                                        )}
                                      </div>
                                    ) : isProfileLink && isCurrentUser ? (
                                      // Special rendering for sent profile link messages
                                      <div>
                                        <div className="flex items-center mb-1">
                                          <User className="w-3 h-3 text-green-400 mr-1" />
                                          <span className="font-semibold text-green-200 text-xs">
                                            Resume sent
                                          </span>
                                        </div>
                                        <p className="text-xs text-blue-100">
                                          Profile shared successfully.
                                        </p>
                                      </div>
                                    ) : (
                                      // Regular message rendering
                                      <p className="text-sm leading-relaxed">{message.message}</p>
                                    )}
                                  </div>
                                  <p className={`text-xs mt-1 ${isCurrentUser ? 'text-right text-gray-400' : 'text-left text-gray-500'
                                    }`}>
                                    {formatMessageTime(message.created_at)}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ));
                  })()
                )}
              </div>

              {/* Message Input */}
              <div className="p-3 bg-white border-t border-gray-100 rounded-b-2xl">
                <div className="flex items-center space-x-2">
                  {/* Send Resume Button - Only show for candidates */}
                  {currentUserRole === 'candidate' && (
                    <Button
                      onClick={() => handleSendProfileInFloatingChat(chat.id)}
                      disabled={chat.isLoading}
                      variant="outline"
                      size="sm"
                      title="Send Resume"
                      className="px-2 py-2 rounded-full border-green-200 hover:border-green-300 hover:bg-green-50 bg-green-50"
                    >
                      <User className="w-3.5 h-3.5 text-green-600" />
                    </Button>
                  )}

                  <div className="flex-1 relative">
                    <Input
                      type="text"
                      value={chat.newMessage}
                      onChange={(e) => updateFloatingChatMessage(chat.id, e.target.value)}
                      placeholder="Write a message..."
                      className="w-full px-3 py-2 pr-12 rounded-full border-gray-200 text-sm focus:ring-2 focus:ring-blue-500"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          sendMessageInFloatingChat(chat.id);
                          setLastUserActivity(Date.now());
                        }
                      }}
                    />
                  </div>

                  <Button
                    onClick={() => sendMessageInFloatingChat(chat.id)}
                    disabled={!chat.newMessage.trim()}
                    size="sm"
                    className="p-2 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      ))}

      {/* Minimized Chat Tabs (Bottom Row) - Improved positioning */}
      {floatingChats.some(chat => chat.isMinimized) && (
        <div
          className="fixed flex space-x-2"
          style={{
            bottom: '24px',
            right: '90px',
            zIndex: 49
          }}
        >
          {floatingChats
            .filter(chat => chat.isMinimized)
            .map((chat) => (
              <div
                key={chat.id}
                onClick={() => setFloatingChats(prev => prev.map(c =>
                  c.id === chat.id ? { ...c, isMinimized: false } : c
                ))}
                className="bg-white rounded-full shadow-lg border border-gray-200 p-2 cursor-pointer hover:shadow-xl transition-all duration-200 flex items-center space-x-2 max-w-48"
              >
                <Avatar className="w-8 h-8">
                  <AvatarImage src={getOtherUser(chat.connection).profile_image || ""} />
                  <AvatarFallback className="bg-blue-500 text-white text-xs font-semibold">
                    {getUserInitials(getOtherUser(chat.connection).name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {getOtherUser(chat.connection).name}
                  </p>
                </div>
                <Button
                  onClick={(e) => {
                    e.stopPropagation();
                    closeFloatingChat(chat.id);
                  }}
                  variant="ghost"
                  size="sm"
                  className="p-1 h-auto hover:bg-gray-100 rounded-full"
                >
                  <X className="w-3 h-3 text-gray-500" />
                </Button>
              </div>
            ))}
        </div>
      )}
    </>
  );
};

export default FloatingLinkedInChat;
