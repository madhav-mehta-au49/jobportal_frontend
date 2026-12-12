'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { useToast } from './ui/use-toast';
import { 
  Send, 
  Search, 
  Info,
  Star,
  MessageCircle,
  Users,
  Building2,
  User,
  Settings,
  X,
  Minimize2,
  StarOff,
  Check,
  ChevronRight,
  ArrowLeft
} from 'lucide-react';
import { connectionService, type ChatMessage, type Connection, type ConnectionRequest } from '../app/services/connectionService';
import { getCurrentUserCandidateProfile } from '../app/services/candidate/candidateApi';

type TabType = 'connections' | 'sent' | 'received' | 'starred';

interface LinkedInMessagingWorkingProps {
  defaultTab?: TabType;
  hideChat?: boolean;
  connectionsOnly?: boolean;
  messagingMode?: boolean; // New prop to indicate this is primarily for messaging
  onConnectionClick?: (connection: Connection) => void;
  hideTabs?: boolean; // Hide tabs when parent component provides its own tabs
}

// Date grouping functions for LinkedInMessagingWorking
const groupMessagesByDate = (messages: ChatMessage[]) => {
  const groups: { [key: string]: ChatMessage[] } = {};
  
  messages.forEach(message => {
    const messageDate = new Date(message.created_at);
    const dateKey = messageDate.toDateString();
    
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
  
  // Format as "SEP 23, 2025"
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).toUpperCase();
};

const LinkedInMessagingWorking: React.FC<LinkedInMessagingWorkingProps> = ({ 
  defaultTab = 'connections', 
  hideChat = false, 
  connectionsOnly = false, 
  messagingMode = false,
  onConnectionClick,
  hideTabs = false
}) => {
  // State management
  const [connections, setConnections] = useState<Connection[]>([]);
  const [sentRequests, setSentRequests] = useState<ConnectionRequest[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<ConnectionRequest[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedConnection, setSelectedConnection] = useState<Connection | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<ConnectionRequest | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>(defaultTab);
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [connectionsLoading, setConnectionsLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string>('');
  const [isStarred, setIsStarred] = useState(false);
  const [showFloatingDock, setShowFloatingDock] = useState(false);
  const [totalConnectionCount, setTotalConnectionCount] = useState<number>(0);
  
  // Auto-refresh state for real-time messaging
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUserActivity, setLastUserActivity] = useState(Date.now());
  const [burstMode, setBurstMode] = useState(false); // High-frequency updates when actively messaging
  const [superBurstMode, setSuperBurstMode] = useState(false); // Ultra-high frequency for immediate messaging
  
  const { toast } = useToast();

  // Load data on component mount
  useEffect(() => {
    loadAllData();
    
    // Get current user info with authentication check
    const userId = parseInt(localStorage.getItem('userId') || '0');
    const userRole = localStorage.getItem('userRole') || '';
    const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
    
    // Only set user info if authenticated
    if (isAuthenticated && userId > 0) {
      setCurrentUserId(userId);
      setCurrentUserRole(userRole);
    } else {
      setCurrentUserId(null);
      setCurrentUserRole('');
    }
  }, []);

  // Update activeTab when defaultTab changes (for controlled behavior)
  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  // Load all connection data from backend
  const loadAllData = async () => {
    try {
      setLoading(true);
      setConnectionsLoading(true);
      
      // Load all data in parallel
      const [connectionsData, sentRequestsData, receivedRequestsData, totalCount] = await Promise.all([
        connectionService.getConnections(),
        connectionService.getSentRequests(),
        connectionService.getReceivedRequests(),
        connectionService.getTotalConnectionCount()
      ]);
      
      setConnections(connectionsData);
      setSentRequests(sentRequestsData);
      setReceivedRequests(receivedRequestsData);
      setTotalConnectionCount(totalCount);
      
      // Auto-select first connection if available
      if (connectionsData.length > 0 && !selectedConnection && connectionsData[0]) {
        setSelectedConnection(connectionsData[0]);
        loadMessages(connectionsData[0].id);
      }
    } catch (error) {
      logger.error('Failed to load connection data:', error);
      toast({
        title: 'Connection Error',
        description: 'Unable to load connection data. Please try refreshing.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setConnectionsLoading(false);
    }
  };

  // Load messages for a specific connection
  const loadMessages = async (connectionId: number) => {
    if (!connectionId) return;
    try {
      setMessagesLoading(true);
      const messagesData = await connectionService.getMessages(connectionId);
      // Sort messages chronologically (oldest first) for WhatsApp-style flow
      const sortedMessages = (messagesData.data || messagesData as any || []).sort((a: any, b: any) => 
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      setMessages(sortedMessages);
    } catch (error: any) {
      logger.error('Failed to load messages:', error);
      const backendMsg = error?.response?.data?.message || error?.response?.data?.error || '';
      toast({
        title: 'Message Error',
        description: backendMsg || 'Unable to load messages for this conversation.',
        variant: 'destructive',
      });
    } finally {
      setMessagesLoading(false);
    }

    // Mark messages as read independently — must not affect message display
    try {
      await connectionService.markAsRead(connectionId);
      logger.debug('📖 LinkedInMessagingWorking: Messages marked as read');
      window.dispatchEvent(new CustomEvent('messageRead', { detail: { connectionId } }));
    } catch (err) {
      logger.debug('markAsRead failed (non-fatal):', err);
    }
  };

  // Real-time auto-refresh effect for WhatsApp-like experience
  useEffect(() => {
    let refreshInterval: NodeJS.Timeout;

    const startAutoRefresh = () => {
      refreshInterval = setInterval(async () => {
        // Only refresh if authenticated, not currently loading, not recently active, and not refreshing
        const timeSinceLastActivity = Date.now() - lastUserActivity;
        const canRefresh = currentUserId && 
                          currentUserId > 0 && 
                          currentUserRole && 
                          !loading && 
                          !isRefreshing &&
                          timeSinceLastActivity > 500; // Wait only 0.5 seconds after last user activity for instant updates
        
        if (canRefresh) {
          await backgroundRefresh();
        }
      }, superBurstMode ? 500 : burstMode ? 800 : 1500); // Ultra-fast (0.5s) → Fast (0.8s) → Normal (1.5s)
    };

    // Start auto-refresh after initial load
    if (currentUserId && currentUserId > 0 && currentUserRole && !loading) {
      startAutoRefresh();
    }

    return () => {
      if (refreshInterval) {
        clearInterval(refreshInterval);
      }
    };
  }, [currentUserId, currentUserRole, loading, isRefreshing, lastUserActivity, burstMode, superBurstMode]);

  // Auto-scroll to bottom when messages change (WhatsApp-like behavior)
  useEffect(() => {
    const scrollToBottom = () => {
      // Find message containers by their specific classes
      const messageContainers = document.querySelectorAll('[data-chat-messages]');
      messageContainers.forEach(container => {
        if (container) {
          // Use smooth scroll to bottom for better UX
          container.scrollTo({
            top: container.scrollHeight,
            behavior: 'smooth'
          });
        }
      });
    };

    // Scroll to bottom when messages change
    if (messages.length > 0) {
      // Small delay to ensure DOM is updated, then scroll
      setTimeout(scrollToBottom, 50);
    }
  }, [messages]);

  // Also scroll to bottom when a connection is selected
  useEffect(() => {
    if (selectedConnection && messages.length > 0) {
      const scrollToBottom = () => {
        const messageContainers = document.querySelectorAll('[data-chat-messages]');
        messageContainers.forEach(container => {
          if (container) {
            container.scrollTo({
              top: container.scrollHeight,
              behavior: 'auto' // Instant scroll when switching chats
            });
          }
        });
      };
      setTimeout(scrollToBottom, 100);
    }
  }, [selectedConnection]);

  // Background refresh function for real-time updates
  const backgroundRefresh = async () => {
    if (isRefreshing) return; // Prevent concurrent refreshes
    
    try {
      setIsRefreshing(true);
      
      // Refresh connections, requests, and messages silently
      const [connectionsData, sentRequestsData, receivedRequestsData] = await Promise.all([
        connectionService.getConnections(),
        connectionService.getSentRequests(),
        connectionService.getReceivedRequests()
      ]);
      
      // Update connections with smart merging to preserve local state
      setConnections(prev => {
        const updated = connectionsData.map(newConn => {
          const existingConn = prev.find(c => c.id === newConn.id);
          // If we have a local connection and it has been marked as read locally,
          // preserve the local unread_count of 0
          if (existingConn && existingConn.unread_count === 0 && (newConn.unread_count || 0) > 0) {
            return { ...newConn, unread_count: 0 };
          }
          return newConn;
        });
        
        // Check if there are new messages and activate burst mode
        const oldUnreadTotal = prev.reduce((sum, conn) => sum + (conn.unread_count || 0), 0);
        const newUnreadTotal = updated.reduce((sum, conn) => sum + (conn.unread_count || 0), 0);
        if (newUnreadTotal > oldUnreadTotal) {
          setBurstMode(true);
          setTimeout(() => setBurstMode(false), 20000); // 20 seconds for new messages
        }
        
        return updated;
      });
      
      // Update sent and received requests
      setSentRequests(sentRequestsData);
      setReceivedRequests(receivedRequestsData);
      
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
                // Find new messages by comparing with existing ones
                const existingMessageIds = new Set(prev.map(msg => msg.id));
                const newMessages = sortedNewMessages.filter(msg => !existingMessageIds.has(msg.id));
                
                // Append new messages to existing ones (WhatsApp style)
                const updatedMessages = [...prev, ...newMessages];
                
                setBurstMode(true);
                setTimeout(() => setBurstMode(false), 15000); // 15 seconds burst mode for receiving messages
                
                // Activate super-burst mode for 5 seconds for immediate message reception
                setSuperBurstMode(true);
                setTimeout(() => setSuperBurstMode(false), 5000);
                
                return updatedMessages;
              }
              // If messages were deleted or reordered, use the full sorted list
              return sortedNewMessages;
            }
            return prev;
          });
        } catch (error) {
          logger.error('Failed to refresh selected connection messages:', error);
        }
      }
      
    } catch (error) {
      logger.error('Background refresh failed:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Handle connection selection
  const handleConnectionSelect = (connection: Connection, event?: React.MouseEvent) => {
    // If onConnectionClick callback is provided (for connections-only mode), use it instead
    if (onConnectionClick) {
      onConnectionClick(connection);
      return;
    }

    // Check if this is a profile redirect click (right-click or Ctrl+click)
    if (event && (event.ctrlKey || event.metaKey || event.button === 1)) {
      handleProfileRedirect(connection, event);
      return;
    }
    
    setSelectedConnection(connection);
    setSelectedRequest(null);
    loadMessages(connection.id);
    
    // Activate burst mode when selecting a connection for real-time updates
    setBurstMode(true);
    backgroundRefresh();
    
    // Reset burst mode after 15 seconds
    setTimeout(() => setBurstMode(false), 15000);
  };

  // Generate slug from company name (same function as companies page)
  const generateSlug = (name: string): string => {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
      .trim();
  };

  // Helper function to get company slug from company_id
  const getCompanySlugById = async (companyId: number): Promise<string | null> => {
    try {
      logger.debug('🔍 Fetching company slug for company_id:', companyId);
      
      // Use the new endpoint that fetches company by ID (not slug)
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'}/companies/by-id/${companyId}`, {
        method: 'GET',
        credentials: 'include', // Send httpOnly cookies for auth
        headers: {
          'Accept': 'application/json'
        }
      });
      
      if (response.ok) {
        const companyData = await response.json() as any;
        logger.debug('✅ Fetched company data:', companyData);
        
        // Return the slug from companies table
        if (companyData.slug && companyData.slug.trim()) {
          logger.debug('✅ Found company slug:', companyData.slug);
          return companyData.slug.trim();
        } 
        // Fallback: generate slug from company name
        else if (companyData.name && companyData.name.trim()) {
          const generatedSlug = generateSlug(companyData.name);
          logger.debug('✅ Generated slug from company name:', companyData.name, '→', generatedSlug);
          return generatedSlug;
        } 
        else {
          logger.error('❌ No slug or name found in company data');
          return null;
        }
      } else {
        logger.error('❌ Failed to fetch company data, status:', response.status);
        return null;
      }
    } catch (error) {
      logger.error('❌ Error fetching company data:', error);
      return null;
    }
  };

  // Handle profile redirection for connections
  const handleProfileRedirect = async (connection: Connection, event: React.MouseEvent) => {
    event.preventDefault(); // Prevent any default behavior
    
    const otherUser = getOtherUser(connection);
    
    // Redirect based on the connection's role
    if (otherUser.role === 'candidate') {
      // Redirect to candidate profile - use slug if available, otherwise use ID as fallback
      const candidateSlug = (otherUser as any).slug || otherUser.id;
      const profileUrl = `/user/candidate/${candidateSlug}`;
      window.location.href = profileUrl;
      logger.debug(`🔗 Redirecting to candidate profile: ${profileUrl} (using ${(otherUser as any).slug ? 'slug' : 'ID fallback'})`);
    } else if (otherUser.role === 'employer') {
      // Get employer user's company_id and fetch company slug from companies table
      logger.debug('🔍 Employer user data:', otherUser);
      logger.debug('🔍 Looking for company_id for user:', otherUser.name, 'ID:', otherUser.id);
      logger.debug('🔍 Full otherUser object for debugging:', JSON.stringify(otherUser, null, 2));
      logger.debug('🔍 Raw connection data:', JSON.stringify(connection, null, 2));
      
      const companyId = (otherUser as any).company_id;
      logger.debug('🔍 Found company_id in connection data:', companyId);
      
      if (companyId) {
        try {
          // Use helper function to get company slug by ID
          const companySlug = await getCompanySlugById(companyId);
          
          if (companySlug) {
            // Redirect to company profile using the slug
            const profileUrl = `/companies/${companySlug}`;
            window.location.href = profileUrl;
            logger.debug(`🔗 Redirecting to company profile: ${profileUrl}`);
          } else {
            logger.error('❌ Could not retrieve company slug');
            alert(`Company profile not available. Unable to load company information.`);
            return;
          }
        } catch (error) {
          logger.error('❌ Error fetching company slug:', error);
          alert(`Company profile not available. Network error.`);
          return;
        }
      } else {
        logger.error('❌ No company_id found for employer:', otherUser.name);
        logger.error('❌ Available data:', {
          company: otherUser.company,
          company_slug: (otherUser as any).company_slug,
          employer: (otherUser as any).employer,
          company_id: (otherUser as any).company_id
        });
        alert(`Company profile not available for ${otherUser.name}. No company ID found.`);
        return;
      }
    }
    
    logger.debug(`🔗 Profile redirect for ${otherUser.role}: ${otherUser.name}`);
  };

  // Handle request selection (for viewing request details)
  const handleRequestSelect = (request: ConnectionRequest) => {
    setSelectedRequest(request);
    setSelectedConnection(null);
    setMessages([]);
  };

  // Handle accepting connection request
  const handleAcceptRequest = async (requestId: number) => {
    try {
      await connectionService.respondToRequest(requestId, 'accept');
      
      // Immediate real-time refresh after accepting request
      setSuperBurstMode(true);
      setBurstMode(true);
      
      // Reload all data to get updated state
      await loadAllData();
      backgroundRefresh();
      
      // Reset burst modes after 30 seconds
      setTimeout(() => {
        setSuperBurstMode(false);
        setTimeout(() => setBurstMode(false), 10000);
      }, 30000);
      
      toast({
        title: 'Connection Accepted',
        description: 'Connection request has been accepted successfully.',
      });
    } catch (error: any) {
      logger.error('Failed to accept connection:', error);
      const backendMsg = error?.response?.data?.message || error?.response?.data?.error || error?.message || '';
      toast({
        title: 'Error',
        description: backendMsg || 'Failed to accept connection request. Please try again.',
        variant: 'destructive',
      });
    }
  };

  // Handle rejecting connection request
  const handleRejectRequest = async (requestId: number) => {
    try {
      await connectionService.respondToRequest(requestId, 'reject');
      
      // Immediate real-time refresh after rejecting request
      setBurstMode(true);
      
      // Reload all data to get updated state
      await loadAllData();
      backgroundRefresh();
      
      // Reset burst mode after 15 seconds
      setTimeout(() => setBurstMode(false), 15000);
      
      toast({
        title: 'Connection Rejected',
        description: 'Connection request has been rejected.',
      });
    } catch (error) {
      logger.error('Failed to reject connection:', error);
      toast({
        title: 'Error',
        description: 'Failed to reject connection request. Please try again.',
        variant: 'destructive',
      });
    }
  };

  // Handle sending profile (for candidates only)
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
      const message = await connectionService.sendMessage(selectedConnection.id, profileMessage);
      
      // Add message to local state
      setMessages(prev => [...prev, message]);
      
      // Dispatch event to update unread counts across all components
      logger.debug('📤 LinkedInMessagingWorking: Profile sent, dispatching event');
      window.dispatchEvent(new CustomEvent('messageSent', { 
        detail: { connectionId: selectedConnection.id, message } 
      }));
      
      // Immediate real-time refresh after sending profile
      setSuperBurstMode(true);
      setBurstMode(true);
      backgroundRefresh();
      
      // Reset burst modes after 30 seconds
      setTimeout(() => {
        setSuperBurstMode(false);
        setTimeout(() => setBurstMode(false), 10000);
      }, 30000);
      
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
        title: 'Profile Send Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  // Handle sending messages
  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConnection || sending) return;

    try {
      setSending(true);
      const message = await connectionService.sendMessage(selectedConnection.id, newMessage.trim());
      setMessages(prev => [...prev, message]);
      setNewMessage('');
      
      // Immediately scroll to bottom after sending message (WhatsApp behavior)
      setTimeout(() => {
        const messageContainers = document.querySelectorAll('[data-chat-messages]');
        messageContainers.forEach(container => {
          if (container) {
            container.scrollTo({
              top: container.scrollHeight,
              behavior: 'smooth'
            });
          }
        });
      }, 50);
      
      // Dispatch event to update unread counts across all components
      logger.debug('📤 LinkedInMessagingWorking: Message sent, dispatching event');
      window.dispatchEvent(new CustomEvent('messageSent', { 
        detail: { connectionId: selectedConnection.id, message } 
      }));
      
      // Immediate real-time refresh after sending message
      setSuperBurstMode(true);
      setBurstMode(true);
      backgroundRefresh();
      
      // Reset burst modes after 30 seconds
      setTimeout(() => {
        setSuperBurstMode(false);
        setTimeout(() => setBurstMode(false), 10000);
      }, 30000);
      
      // No toast message for successful message send - just silent success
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

  // Helper functions
  const getOtherUser = (connection: Connection) => {
    logger.debug('🔍 DEBUG: getOtherUser called with connection:', JSON.stringify(connection, null, 2));
    
    if (connection.other_user) {
      logger.debug('🔍 DEBUG: Using connection.other_user path');
      logger.debug('🔍 DEBUG: other_user data:', JSON.stringify(connection.other_user, null, 2));
      
      const otherUserData = {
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
      
      logger.debug('🔍 DEBUG: Extracted otherUserData:', JSON.stringify(otherUserData, null, 2));
      logger.debug('🔍 DEBUG: company_id found:', otherUserData.company_id);
      
      return otherUserData;
    }
    
    const currentUserId = parseInt(localStorage.getItem('userId') || '0');
    logger.debug('🔍 DEBUG: Fallback to sender/receiver. currentUserId:', currentUserId);
    logger.debug('🔍 DEBUG: connection.sender_id:', (connection as any).sender_id);
    logger.debug('🔍 DEBUG: connection.receiver_id:', (connection as any).receiver_id);
    
    if ((connection as any).sender_id === currentUserId) {
      const receiver = (connection as any).receiver;
      logger.debug('🔍 DEBUG: Using receiver path. Receiver data:', JSON.stringify(receiver, null, 2));
      
      const receiverData = {
        id: (connection as any).receiver_id,
        name: receiver?.name || 'Unknown User',
        role: (connection as any).receiver_role,
        email: receiver?.email || '',
        profile_image: receiver?.profile_picture || receiver?.profile_image || null,
        company: receiver?.company || receiver?.employer?.company_name || receiver?.company_name || null,
        designation: receiver?.designation || receiver?.job_title || null,
        location: receiver?.location || null,
        slug: receiver?.slug || receiver?.candidate?.slug || null,
        company_id: receiver?.company_id || receiver?.employer?.company_id || null,
        company_slug: receiver?.company_slug || receiver?.employer?.company_slug || receiver?.company?.slug || null
      };
      
      logger.debug('🔍 DEBUG: Final receiver data:', JSON.stringify(receiverData, null, 2));
      return receiverData;
    } else {
      const sender = (connection as any).sender;
      logger.debug('🔍 DEBUG: Using sender path. Sender data:', JSON.stringify(sender, null, 2));
      
      const senderData = {
        id: (connection as any).sender_id,
        name: sender?.name || 'Unknown User',
        role: (connection as any).sender_role,
        email: sender?.email || '',
        profile_image: sender?.profile_picture || sender?.profile_image || null,
        company: sender?.company || sender?.employer?.company_name || sender?.company_name || null,
        designation: sender?.designation || sender?.job_title || null,
        location: sender?.location || null,
        slug: sender?.slug || sender?.candidate?.slug || null,
        company_id: sender?.company_id || sender?.employer?.company_id || null,
        company_slug: sender?.company_slug || sender?.employer?.company_slug || sender?.company?.slug || null
      };
      
      logger.debug('🔍 DEBUG: Final sender data:', JSON.stringify(senderData, null, 2));
      return senderData;
    }
  };

  // Helper function for connection requests
  const getRequestOtherUser = (request: ConnectionRequest) => {
    if (request.other_user) {
      return {
        id: request.other_user.id,
        name: request.other_user.name || 'Unknown User',
        role: request.other_user.role,
        email: request.other_user.email || '',
        profile_image: (request.other_user as any).profile_image || (request.other_user as any).profile_picture || null,
        company: (request.other_user as any).company || (request.other_user as any).employer?.company_name || (request.other_user as any).company_name || null,
        designation: (request.other_user as any).designation || (request.other_user as any).job_title || null,
        location: (request.other_user as any).location || null,
        slug: (request.other_user as any).slug || (request.other_user as any).candidate?.slug || null,
        company_id: (request.other_user as any).company_id || (request.other_user as any).employer?.company_id || null,
        company_slug: (request.other_user as any).company_slug || (request.other_user as any).employer?.company_slug || (request.other_user as any).company?.slug || null
      };
    }
    
    const currentUserId = parseInt(localStorage.getItem('userId') || '0');
    if (request.sender_id === currentUserId) {
      const receiver = (request as any).receiver || (request as any).receiverCandidate || (request as any).receiverCompany;
      return {
        id: request.receiver_id,
        name: receiver?.name || 'Unknown User',
        role: request.receiver_role,
        email: receiver?.email || '',
        profile_image: receiver?.profile_picture || receiver?.profile_image || null,
        company: receiver?.company || null,
        designation: receiver?.designation || null,
        location: receiver?.location || null,
        slug: receiver?.slug || receiver?.candidate?.slug || null,
        company_slug: receiver?.company_slug || receiver?.employer?.company_slug || receiver?.company?.slug || null
      };
    } else {
      const sender = (request as any).sender || (request as any).senderCandidate || (request as any).senderCompany;
      return {
        id: request.sender_id,
        name: sender?.name || 'Unknown User',
        role: request.sender_role,
        email: sender?.email || '',
        profile_image: sender?.profile_picture || sender?.profile_image || null,
        company: sender?.company || null,
        designation: sender?.designation || null,
        location: sender?.location || null,
        slug: sender?.slug || sender?.candidate?.slug || null,
        company_slug: sender?.company_slug || sender?.employer?.company_slug || sender?.company?.slug || null
      };
    }
  };

  const getUserInitials = (name: string) => {
    return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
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



  const filterConnections = () => {
    let filteredConnections: Connection[] = [];
    let filteredRequests: ConnectionRequest[] = [];
    
    // Apply search filter and tab filter
    switch (activeTab) {
      case 'sent':
        filteredRequests = sentRequests.filter(req => {
          const otherUser = getRequestOtherUser(req);
          return searchTerm === '' || otherUser.name.toLowerCase().includes(searchTerm.toLowerCase());
        });
        return { connections: [], requests: filteredRequests };
        
      case 'received':
        filteredRequests = receivedRequests.filter(req => {
          const otherUser = getRequestOtherUser(req);
          return searchTerm === '' || otherUser.name.toLowerCase().includes(searchTerm.toLowerCase());
        });
        return { connections: [], requests: filteredRequests };
        
      case 'starred':
        filteredConnections = connections.filter(conn => {
          const otherUser = getOtherUser(conn);
          const matchesSearch = searchTerm === '' || otherUser.name.toLowerCase().includes(searchTerm.toLowerCase());
          return matchesSearch && (conn as any).is_starred;
        });
        return { connections: filteredConnections, requests: [] };
        
      case 'connections':
      default:
        // Show all connections
        filteredConnections = connections.filter(conn => {
          const otherUser = getOtherUser(conn);
          return searchTerm === '' || otherUser.name.toLowerCase().includes(searchTerm.toLowerCase());
        });
        return { connections: filteredConnections, requests: [] };
    }
  };

  // Loading state - only show for initial component load
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading your workspace......</p>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'connections', label: 'My Connections', count: totalConnectionCount },
    { id: 'sent', label: 'Sent Requests', count: sentRequests.length },
    { id: 'received', label: 'Received Requests', count: receivedRequests.length }
  ];

  return (
    <>
      {/* Connections Only Layout - For dropdowns/modals */}
      {connectionsOnly && hideChat ? (
        <div className="flex flex-col h-full bg-white">
          {/* Connections Only Tabs - Mobile Responsive - Only show if hideTabs is false */}
          {!hideTabs && (
            <div className="border-b border-gray-200 bg-white">
              <div className="flex overflow-x-auto scrollbar-hide">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as TabType)}
                    className={`px-3 sm:px-4 py-3 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-all hover:bg-gray-50 flex-shrink-0 min-w-0 ${
                      activeTab === tab.id
                        ? 'border-blue-600 text-blue-600 bg-blue-50'
                        : 'border-transparent text-gray-600'
                    }`}
                  >
                    <div className="flex items-center justify-center space-x-1 sm:space-x-2">
                      <span className="truncate">{tab.label}</span>
                      {tab.count > 0 && (
                        <span className={`text-xs px-1.5 sm:px-2 py-0.5 rounded-full ${
                          activeTab === tab.id
                            ? 'bg-blue-100 text-blue-700'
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
          )}

          {/* Connections List for dropdown - Mobile Responsive */}
          <div className="flex-1 overflow-y-auto">
            {connectionsLoading ? (
              <div className="flex items-center justify-center h-full p-4">
                <div className="text-center">
                  <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  <p className="text-gray-600 text-xs sm:text-sm">Loading connections...</p>
                </div>
              </div>
            ) : (() => {
              const filtered = filterConnections();
              const allItems = [...filtered.connections, ...filtered.requests];
              
              // Debug logging for connections only mode
              logger.debug('🔍 Connections Only debug:', {
                activeTab,
                connectionsCount: connections.length,
                sentRequestsCount: sentRequests.length,
                receivedRequestsCount: receivedRequests.length,
                filteredConnectionsCount: filtered.connections.length,
                filteredRequestsCount: filtered.requests.length,
                allItemsCount: allItems.length,
                connections: connections
              });
              
              if (allItems.length === 0) {
                return (
                  <div className="flex flex-col items-center justify-center h-full p-4 text-gray-500">
                    <MessageCircle className="w-8 h-8 mb-2 text-gray-300" />
                    <h3 className="text-sm font-medium mb-1">
                      {activeTab === 'connections' ? 'No connections' : 
                       activeTab === 'sent' ? 'No sent requests' : 
                       activeTab === 'received' ? 'No received requests' : 'No items'}
                    </h3>
                    <p className="text-xs text-center">
                      {activeTab === 'connections' ? 'Connect with professionals' :
                       activeTab === 'sent' ? 'Send connection requests' :
                       activeTab === 'received' ? 'Requests will appear here' :
                       'Start connecting'}
                    </p>
                  </div>
                );
              }

              return allItems.map((item) => {
                const isConnection = 'status' in item && item.status === 'accepted';
                const otherUser = isConnection ? getOtherUser(item as Connection) : getRequestOtherUser(item as ConnectionRequest);
                
                return (
                  <div
                    key={item.id}
                    onClick={(e) => {
                      if (isConnection) {
                        if (onConnectionClick) {
                          onConnectionClick(item as Connection);
                        } else {
                          // For connections-only mode (mobile dropdown), redirect to profile instead of opening chat
                          handleProfileRedirect(item as Connection, e);
                        }
                      } else {
                        handleRequestSelect(item as ConnectionRequest);
                      }
                    }}
                    className="p-3 sm:p-4 border-b border-gray-100 hover:bg-gray-50 active:bg-gray-100 cursor-pointer transition-colors touch-manipulation"
                  >
                    <div className="flex items-center space-x-3">
                      <Avatar className="w-8 h-8 flex-shrink-0">
                        <AvatarImage src={otherUser.profile_image || ""} />
                        <AvatarFallback className="bg-blue-500 text-white font-semibold text-xs">
                          {getUserInitials(otherUser.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-medium text-gray-900 truncate">{otherUser.name}</h4>
                            <p className="text-xs text-gray-500 truncate">
                              {otherUser.role === 'employer' ? 'Employer' : 'Job Seeker'} • {otherUser.company || 'Professional'}
                            </p>
                          </div>
                          <div className="flex flex-col items-end space-y-1">
                            {isConnection && ((item as Connection).unread_count || 0) > 0 && (
                              <div className="bg-blue-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-medium">
                                {(item as Connection).unread_count}
                              </div>
                            )}
                            {!isConnection && (
                              <Badge variant="secondary" className="text-xs px-1 py-0">
                                {activeTab === 'sent' ? 'Pending' : 'New'}
                              </Badge>
                            )}
                          </div>
                        </div>
                        
                        {/* Action buttons for received requests - Compact */}
                        {!isConnection && activeTab === 'received' && (
                          <div className="flex space-x-2 mt-2">
                            <Button 
                              size="sm" 
                              className="h-6 text-xs px-2 bg-blue-600 hover:bg-blue-700"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAcceptRequest(item.id);
                              }}
                            >
                              Accept
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-6 text-xs px-2"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRejectRequest(item.id);
                              }}
                            >
                              Ignore
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      ) : null}

      {/* Mobile Layout */}
      {!hideChat && (
      <div className="md:hidden flex flex-col h-screen bg-gray-50">
        {selectedConnection ? (
          /* Mobile Chat View */
          <div className="flex flex-col h-full bg-white">
            {/* Mobile Header */}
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
              <Avatar className="w-10 h-10">
                <AvatarImage src={getOtherUser(selectedConnection).profile_image || ""} />
                <AvatarFallback className="bg-blue-500 text-white font-semibold">
                  {getUserInitials(getOtherUser(selectedConnection).name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h2 className="font-semibold text-gray-900">{getOtherUser(selectedConnection).name}</h2>
                <div className="flex items-center space-x-1">
                  <span className="text-sm text-green-600">Available now</span>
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

            {/* Mobile Messages */}
            <div className="flex-1 overflow-y-auto p-4 bg-gray-50 flex flex-col" data-chat-messages>
              {messagesLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-gray-600 text-sm">Loading your conversation.....</p>
                  </div>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-500">
                  <Avatar className="w-20 h-20 mb-4 border-4 border-white shadow-lg">
                    <AvatarImage src={getOtherUser(selectedConnection).profile_image || ""} />
                    <AvatarFallback className="bg-blue-500 text-white font-semibold text-xl">
                      {getUserInitials(getOtherUser(selectedConnection).name)}
                    </AvatarFallback>
                  </Avatar>
                  <h3 className="text-xl font-semibold mb-2">{getOtherUser(selectedConnection).name}</h3>
                  <p className="text-center mb-4">You're connected! Start your first conversation.</p>
                  <Button 
                    onClick={() => setNewMessage("Hi! Nice to connect with you.")}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Send a greeting
                  </Button>
                </div>
              ) : (
                (() => {
                  const groupedMessages = groupMessagesByDate(messages);
                  return (
                    <div className="flex flex-col space-y-4">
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
                              const isCurrentUser = message.sender_id === currentUserId;
                              const isProfileMessage = message.message.includes('🎯 PROFILE SHARED:') || message.message.includes('**Profile Link**') || message.message.includes('🔗');
                              
                              return (
                                <div
                                  key={message.id}
                                  className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}
                                >
                                  <div
                                    className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                                      isCurrentUser
                                        ? 'bg-blue-600 text-white rounded-br-md'
                                        : 'bg-white text-gray-900 rounded-bl-md border shadow-sm'
                                    } ${isProfileMessage ? 'border-green-200' : ''}`}
                                  >
                                    {isProfileMessage ? (
                                      <div className="space-y-2">
                                        <div className="flex items-center space-x-2 mb-2">
                                          <User className={`w-4 h-4 ${isCurrentUser ? 'text-blue-100' : 'text-blue-500'}`} />
                                          <span className={`font-semibold text-sm ${isCurrentUser ? 'text-blue-100' : 'text-blue-600'}`}>
                                            {extractCandidateName(message.message)} shared their profile
                                          </span>
                                        </div>
                                        <p className={`text-sm mb-3 ${isCurrentUser ? 'text-blue-50' : 'text-gray-600'}`}>
                                          "Professional profile includes work experience, skills, education, and contact information."
                                        </p>
                                        {!isCurrentUser && (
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
                                    ) : (
                                      <p className="text-sm whitespace-pre-wrap break-words">{message.message}</p>
                                    )}
                                    
                                    <div className="flex items-center justify-end space-x-1 mt-1">
                                      <span className={`text-xs ${
                                        isCurrentUser ? 'text-blue-100' : 'text-gray-500'
                                      }`}>
                                        {formatMessageTime(message.created_at)}
                                      </span>
                                      {isCurrentUser && (
                                        <Check className={`w-3 h-3 ${isCurrentUser ? 'text-blue-100' : 'text-gray-400'}`} />
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()
              )}
            </div>

            {/* Mobile Message Input */}
            <div className="p-4 bg-white border-t border-gray-200">
              <div className="flex items-center space-x-3">
                {/* Send Resume Button for Candidates */}
                {currentUserRole === 'candidate' && (
                  <Button
                    type="button"
                    onClick={handleSendProfile}
                    className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-full text-xs font-medium flex-shrink-0"
                    disabled={sending}
                  >
                    <User className="w-4 h-4 mr-1" />
                    Send Resume
                  </Button>
                )}
                
                <div className="flex-1 relative">
                  <Input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Write a message..."
                    className="pr-12 rounded-full"
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    disabled={sending}
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || sending}
                    size="sm"
                    className="absolute right-1 top-1 bottom-1 px-3 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Mobile Connections List View */
          <div className={`flex flex-col h-full ${messagingMode ? 'bg-blue-50' : 'bg-white'}`}>
            <div className={`p-4 border-b border-gray-200 ${messagingMode ? 'bg-blue-100' : ''}`}>
              <div className="flex items-center space-x-2 mb-2">
                <h1 className="text-xl font-bold text-gray-900">
                  {messagingMode ? 'Messages' : 'Connections'}
                </h1>
                {messagingMode && (
                  <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full font-medium">
                    Messaging Mode
                  </span>
                )}
              </div>
              {messagingMode && (
                <p className="text-sm text-gray-600 mb-4">
                  Tap on a conversation to start messaging
                </p>
              )}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <Input
                  type="text"
                  placeholder={messagingMode ? "Search conversations" : "Search connections"}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-gray-50 text-sm"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {messagingMode ? (
                /* Show conversations for messaging mode */
                <div className="space-y-1">
                  {connections.filter(conn => {
                    const otherUser = getOtherUser(conn);
                    return searchTerm === '' || otherUser.name.toLowerCase().includes(searchTerm.toLowerCase());
                  }).map((connection) => {
                    const otherUser = getOtherUser(connection);
                    const unreadCount = (connection as any).unread_count || 0;
                    
                    return (
                      <div
                        key={connection.id}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedConnection(connection);
                          loadMessages(connection.id);
                        }}
                        className="flex items-center p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-100 transition-colors"
                      >
                        <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-medium mr-3 flex-shrink-0">
                          {getUserInitials(otherUser.name)}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-medium text-gray-900 truncate">
                              {otherUser.name}
                            </h3>
                            {unreadCount > 0 && (
                              <span className="bg-blue-600 text-white text-xs px-2 py-1 rounded-full font-medium ml-2">
                                {unreadCount}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mt-1 truncate">
                            {otherUser.role || 'Professional'} • Tap to message
                          </p>
                        </div>
                        
                        <ChevronRight className="w-4 h-4 text-gray-400 ml-2 flex-shrink-0" />
                      </div>
                    );
                  })}
                  
                  {connections.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                      <MessageCircle className="w-16 h-16 mb-4 text-gray-300" />
                      <h3 className="text-lg font-medium mb-2">No conversations yet</h3>
                      <p className="text-sm text-center">Connect with professionals to start messaging</p>
                    </div>
                  )}
                </div>
              ) : (
                /* Show fallback message */
                <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                  <MessageCircle className="w-16 h-16 mb-4 text-gray-300" />
                  <h3 className="text-lg font-medium mb-2">
                    {messagingMode ? 'No conversations yet' : 'No connections yet'}
                  </h3>
                  <p className="text-sm text-center">
                    {messagingMode 
                      ? 'Connect with professionals to start messaging' 
                      : 'Browse your connections'
                    }
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      )}

      {/* Desktop Layout */}
      {!hideChat && (
      <div className="hidden md:flex h-screen bg-gray-50">
        {/* Left Column - Connection List */}
        <div className={`${hideChat ? 'flex-1' : 'w-full md:w-96 lg:w-[30rem]'} bg-white border-r border-gray-200 flex flex-col ${!hideChat && selectedConnection ? 'hidden md:flex' : 'flex'}`}>
          {/* Header */}
          <div className="p-4 border-b border-gray-200" style={{display: 'none'}}>
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-xl font-semibold text-gray-900">Messaging</h1>
              <div className="flex items-center space-x-1">
              </div>
            </div>
            
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <Input
                type="text"
                placeholder="Search messages"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 text-sm"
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
                  className={`px-3 md:px-4 py-3 text-xs md:text-sm font-medium whitespace-nowrap border-b-2 transition-all hover:bg-gray-50 flex-shrink-0 ${
                    activeTab === tab.id
                      ? 'border-green-600 text-green-600 bg-green-50'
                      : 'border-transparent text-gray-600'
                  }`}
                >
                  <div className="flex items-center space-x-1 md:space-x-2">
                    <span className="truncate">{tab.label}</span>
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
          <div className="flex-1 overflow-y-auto">
            {connectionsLoading ? (
              <div className="flex items-center justify-center p-8">
                <div className="text-center">
                  <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                  <p className="text-gray-600 text-sm">Loading your conection ......</p>
                </div>
              </div>
            ) : (() => {
              const filtered = filterConnections();
              const allItems = [...filtered.connections, ...filtered.requests];
              
              if (allItems.length === 0) {
                return (
                  <div className="text-center p-8 text-gray-500">
                    <MessageCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p className="text-lg font-medium mb-2">
                      {activeTab === 'sent' ? 'No sent requests' :
                       activeTab === 'received' ? 'No pending requests' :
                       'No conversations'}
                    </p>
                    <p className="text-sm">
                      {activeTab === 'sent' ? 'Requests you send will appear here' :
                       activeTab === 'received' ? 'Connection requests will appear here' :
                       'Start connecting with professionals'}
                    </p>
                  </div>
                );
              }

              return allItems.map((item) => {
                const isConnection = 'status' in item && item.status === 'accepted';
                const isRequest = 'status' in item && item.status === 'pending';
                const otherUser = isConnection ? getOtherUser(item as Connection) : getRequestOtherUser(item as ConnectionRequest);
                const isActive = selectedConnection?.id === item.id || selectedRequest?.id === item.id;
                
                return (
                  <div
                    key={item.id}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      logger.debug('🔥 Desktop connection clicked:', item.id, {isConnection, connectionsOnly});
                      
                      if (isConnection) {
                        // For regular messaging view (both desktop and mobile), open chat
                        // Only redirect to profile if connectionsOnly is true
                        if (connectionsOnly) {
                          handleProfileRedirect(item as Connection, e);
                        } else {
                          handleConnectionSelect(item as Connection, e);
                        }
                      } else {
                        handleRequestSelect(item as ConnectionRequest);
                      }
                    }}
                    className={`p-3 md:p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 active:bg-gray-100 transition-colors group touch-manipulation select-none ${
                      isActive ? 'bg-blue-50 border-l-4 border-l-blue-600' : ''
                    }`}
                    style={{ WebkitTapHighlightColor: 'transparent' }}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <Avatar className="w-12 h-12">
                          <AvatarImage src={otherUser.profile_image || ""} />
                          <AvatarFallback className="bg-blue-500 text-white font-semibold">
                            {getUserInitials(otherUser.name)}
                          </AvatarFallback>
                        </Avatar>
                        {isConnection && <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between">
                              <h4 className="font-semibold text-gray-900 truncate text-sm">{otherUser.name}</h4>
                            </div>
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
                            {isConnection && ((item as Connection).unread_count || 0) > 0 && (
                              <div className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                                {(item as Connection).unread_count}
                              </div>
                            )}
                            {isRequest && (
                              <Badge variant="secondary" className="text-xs">
                                {activeTab === 'sent' ? 'Pending' : 'New'}
                              </Badge>
                            )}
                          </div>
                        </div>
                        {isRequest && (
                          <p className="text-sm text-gray-600 truncate mt-1">
                            {activeTab === 'sent' 
                              ? 'Connection request sent'
                              : 'Wants to connect with you'
                            }
                          </p>
                        )}
                        
                        {/* Action buttons for received requests */}
                        {isRequest && activeTab === 'received' && (
                          <div className="flex space-x-2 mt-2">
                            <Button 
                              size="sm" 
                              className="h-7 text-xs bg-blue-600 hover:bg-blue-700"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAcceptRequest(item.id);
                              }}
                            >
                              Accept
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-7 text-xs"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRejectRequest(item.id);
                              }}
                            >
                              Ignore
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              });
            })()} 
          </div>
        </div>

        {/* Center Column - Chat */}
        {!hideChat && (
        <div className={`flex-1 flex-col bg-white max-w-full ${selectedConnection ? 'flex' : 'hidden md:flex'}`}>
          {/* Mobile Back Button */}
          {selectedConnection && (
            <div className="md:hidden flex items-center p-3 bg-white border-b border-gray-200">
              <button
                onClick={() => setSelectedConnection(null)}
                className="flex items-center text-gray-600 hover:text-gray-900"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to Messages
              </button>
            </div>
          )}
          
          {selectedConnection ? (
            <>
              {/* Chat Header */}
              <div className="px-4 lg:px-6 py-4 border-b border-gray-200 bg-white shadow-sm">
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
                        <span className="text-sm text-gray-600">
                          {getOtherUser(selectedConnection).designation && getOtherUser(selectedConnection).company 
                            ? `${getOtherUser(selectedConnection).designation} at ${getOtherUser(selectedConnection).company}`
                            : getOtherUser(selectedConnection).role === 'employer' 
                              ? 'Employer'
                              : 'Job Seeker'
                          }
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-green-600 font-medium">
                          Available on mobile
                        </span>
                        {/* Real-time status indicators */}
                        {superBurstMode && (
                          <div className="w-2 h-2 bg-red-500 rounded-full animate-ping" title="Ultra-fast sync active" />
                        )}
                        {burstMode && !superBurstMode && (
                          <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" title="High-speed sync active" />
                        )}
                        {isRefreshing && !burstMode && !superBurstMode && (
                          <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* View Profile Button */}
                  <Button
                    onClick={(e) => handleProfileRedirect(selectedConnection, e)}
                    variant="outline"
                    size="sm"
                    className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-200"
                    title={`View ${getOtherUser(selectedConnection).name}'s ${getOtherUser(selectedConnection).role === 'candidate' ? 'profile' : 'company profile'}`}
                  >
                    <User className="w-4 h-4 mr-2" />
                    View Profile
                  </Button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 lg:p-6 bg-gray-50 flex flex-col" data-chat-messages>
                {messagesLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                      <p className="text-gray-600 text-sm">Loading your conversation.....</p>
                    </div>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500">
                    <Avatar className="w-24 h-24 mb-4 border-4 border-white shadow-lg">
                      <AvatarImage src={getOtherUser(selectedConnection).profile_image || ""} />
                      <AvatarFallback className="bg-blue-500 text-white font-semibold text-2xl">
                        {getUserInitials(getOtherUser(selectedConnection).name)}
                      </AvatarFallback>
                    </Avatar>
                    <h3 className="text-2xl font-semibold mb-2 text-gray-900">{getOtherUser(selectedConnection).name}</h3>
                    <p className="text-center max-w-md text-gray-600 mb-6">
                      You're connected on LinkedIn • {getOtherUser(selectedConnection).role === 'employer' ? 'Employer' : 'Job Seeker'}
                    </p>
                    <p className="text-center max-w-md text-gray-500">
                      Start a conversation to strengthen your professional relationship.
                    </p>
                  </div>
                ) : (
                  (() => {
                    const groupedMessages = groupMessagesByDate(messages);
                    return (
                      <div className="flex flex-col space-y-4 lg:space-y-6">
                        {groupedMessages.map(([dateKey, dateMessages]) => (
                          <div key={dateKey} className="space-y-4 lg:space-y-6">
                            {/* Date Header */}
                            <div className="flex justify-center">
                              <div className="bg-gray-100 text-gray-600 text-xs font-medium px-3 py-1 rounded-full">
                                {formatDateHeader(dateKey)}
                              </div>
                            </div>
                            
                            {/* Messages for this date */}
                            <div className="space-y-4 lg:space-y-6">
                              {dateMessages.map((message) => {
                                const isCurrentUser = message.sender_id === currentUserId;
                                const otherUser = getOtherUser(selectedConnection);
                                const isProfileMessage = message.message.includes('🎯 PROFILE SHARED:') || message.message.includes('**Profile Link**') || message.message.includes('🔗');
                                
                                return (
                                  <div key={message.id} className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`flex space-x-3 max-w-2xl ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}>
                                      {!isCurrentUser && (
                                        <Avatar className="w-10 h-10">
                                          <AvatarImage src={otherUser.profile_image || ""} />
                                          <AvatarFallback className="bg-gray-200 text-gray-600 text-sm font-semibold">
                                            {getUserInitials(otherUser.name)}
                                          </AvatarFallback>
                                        </Avatar>
                                      )}
                                      
                                      <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'}`}>
                                        <div className={`px-4 py-3 rounded-2xl max-w-md ${
                                          isCurrentUser 
                                            ? 'bg-blue-600 text-white rounded-br-md' 
                                            : 'bg-white text-gray-900 border border-gray-200 rounded-bl-md shadow-sm'
                                        }`}>
                                          {/* Profile message with special formatting */}
                                          {isProfileMessage ? (
                                            <div className="space-y-3">
                                              <div className="flex items-center space-x-2 mb-2">
                                                <User className={`w-4 h-4 ${isCurrentUser ? 'text-blue-100' : 'text-blue-500'}`} />
                                                <span className={`font-semibold ${isCurrentUser ? 'text-white' : 'text-blue-600'}`}>
                                                  {extractCandidateName(message.message)} shared their profile
                                                </span>
                                              </div>
                                              
                                              <p className={`text-sm mb-3 ${isCurrentUser ? 'text-blue-50' : 'text-gray-600'}`}>
                                                "Professional profile includes work experience, skills, education, and contact information."
                                              </p>
                                              
                                              {!isCurrentUser && (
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
                                          ) : (
                                            <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.message}</p>
                                          )}
                                        </div>
                                        
                                        <div className="flex items-center space-x-2 mt-1">
                                          <span className="text-xs text-gray-500">
                                            {formatMessageTime(message.created_at)}
                                          </span>
                                          {isCurrentUser && (
                                            <Check className="w-3 h-3 text-gray-400" />
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()
                )}
              </div>

              {/* Message Input */}
              <div className="p-4 lg:p-6 bg-white border-t border-gray-200">
                <div className="flex items-end space-x-4">
                  {/* Send Profile Button for Candidates */}
                  {currentUserRole === 'candidate' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleSendProfile}
                      className="px-3 py-2 h-auto rounded-full border-green-200 hover:border-green-300 hover:bg-green-50 bg-green-50 text-xs font-medium"
                      disabled={sending}
                      title="Send Resume"
                    >
                      <User className="w-5 h-5 text-green-600 mr-1" />
                      Send Resume
                    </Button>
                  )}
                  
                  <div className="flex-1 relative">
                    <Input
                      type="text"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder={currentUserRole === 'candidate' 
                        ? "Write a message… (Click Send Resume to share profile)" 
                        : "Write a message…"
                      }
                      className="w-full px-4 py-3 border border-gray-300 rounded-full focus:ring-2 focus:ring-blue-500"
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      disabled={sending}
                    />
                  </div>
                  
                  <Button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || sending}
                    className="px-6 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-100 disabled:text-gray-400"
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
          ) : selectedRequest ? (
            /* Request View */
            <div className="flex flex-col items-center justify-center h-full text-gray-500 bg-gray-50 p-8">
              <Avatar className="w-24 h-24 mb-4 border-4 border-white shadow-lg">
                <AvatarImage src={getRequestOtherUser(selectedRequest).profile_image || ""} />
                <AvatarFallback className="bg-blue-500 text-white font-semibold text-2xl">
                  {getUserInitials(getRequestOtherUser(selectedRequest).name)}
                </AvatarFallback>
              </Avatar>
              <h3 className="text-2xl font-semibold mb-2 text-gray-900">{getRequestOtherUser(selectedRequest).name}</h3>
              <p className="text-center max-w-md text-gray-600 mb-6">
                {getRequestOtherUser(selectedRequest).role === 'employer' ? 'Employer' : 'Job Seeker'} • 
                {getRequestOtherUser(selectedRequest).designation && getRequestOtherUser(selectedRequest).company 
                  ? ` ${getRequestOtherUser(selectedRequest).designation} at ${getRequestOtherUser(selectedRequest).company}`
                  : ''
                }
              </p>
              
              {selectedRequest.message && (
                <div className="bg-white border border-gray-200 rounded-lg p-4 mb-6 max-w-md">
                  <p className="text-sm text-gray-700 italic">"{selectedRequest.message}"</p>
                </div>
              )}
              
              <div className="text-center mb-8">
                <p className="text-sm text-gray-500 mb-2">
                  Sent {formatMessageTime(selectedRequest.created_at)}
                </p>
                <p className="text-lg text-gray-700">
                  {selectedRequest.sender_id === currentUserId 
                    ? 'You sent a connection request'
                    : 'Wants to connect with you'
                  }
                </p>
              </div>

              {selectedRequest.sender_id !== currentUserId && selectedRequest.status === 'pending' && (
                <div className="flex space-x-4">
                  <Button 
                    className="px-8 py-3 bg-blue-600 hover:bg-blue-700"
                    onClick={() => handleAcceptRequest(selectedRequest.id)}
                  >
                    Accept Connection
                  </Button>
                  <Button 
                    variant="outline"
                    className="px-8 py-3"
                    onClick={() => handleRejectRequest(selectedRequest.id)}
                  >
                    Ignore Request
                  </Button>
                </div>
              )}
              
              {selectedRequest.sender_id === currentUserId && (
                <div className="text-center">
                  <p className="text-sm text-gray-500 mb-4">Waiting for {getRequestOtherUser(selectedRequest).name} to respond</p>
                  <Badge variant="outline" className="text-sm px-4 py-1">
                    Request Pending
                  </Badge>
                </div>
              )}
            </div>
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
        )}
      </div>
      )}

    </>
  );
};

export default LinkedInMessagingWorking;