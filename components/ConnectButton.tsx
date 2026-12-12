'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { Button } from '@/components/ui/button';
import { UserPlus, Clock, CheckCircle } from 'lucide-react';
import { connectionService } from '@/app/services/connectionService';
import ConnectionRequestModal from './ConnectionRequestModal';
import { generateProfileBasedMessage } from '@/utils/profileMessageGenerator';
import { useConnectionStatus } from '@/hooks/useConnectionStatus';
import { trackMetaContact } from '@/app/lib/analytics';

interface ConnectButtonProps {
  targetUserId: number;
  targetUserRole: 'candidate' | 'employer';
  targetUserName?: string;
  className?: string;
  showChatButton?: boolean;
}

export default function ConnectButton({ targetUserId, targetUserRole, targetUserName, className = '' }: ConnectButtonProps) {
  const [loading, setLoading] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  
  // Use the custom hook for connection status management
  const { connectionStatus, refreshStatus } = useConnectionStatus(targetUserId, targetUserRole);

  // Get current user role from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const userRole = localStorage.getItem('userRole');
      setCurrentUserRole(userRole);
    }
  }, []);

  // 🚀 REAL-TIME STATUS UPDATES: Listen for connection status changes
  useEffect(() => {
    const handleConnectionStatusChange = (event: CustomEvent) => {
      logger.debug('🔄 ConnectButton: Connection status change detected:', event.detail);
      
      // Check if this event is relevant to this button
      const { targetUserId: eventTargetId, senderId, connectionId } = event.detail;
      
      if (eventTargetId === targetUserId || senderId === targetUserId) {
        logger.debug('🎯 ConnectButton: Status change is relevant to this button, refreshing...');
        setTimeout(() => {
          refreshStatus();
        }, 500); // Small delay to allow backend processing
      }
    };

    const handleConnectionAccepted = (event: CustomEvent) => {
      logger.debug('✅ ConnectButton: Connection accepted event:', event.detail);
      
      // Check if this acceptance is relevant to this button
      const { connectionId, senderId } = event.detail;
      
      // If current user sent the request (senderId matches current user) or
      // if the connection involves the target user, refresh status
      const currentUserId = parseInt(localStorage.getItem('userId') || '0');
      
      if (senderId === currentUserId || senderId === targetUserId) {
        logger.debug('✅ ConnectButton: Connection acceptance is relevant, updating to Connected...');
        setTimeout(() => {
          refreshStatus();
        }, 500);
      }
    };

    const handleRefreshNotifications = (event: CustomEvent) => {
      logger.debug('🔔 ConnectButton: Notification refresh triggered:', event.detail);
      
      if (event.detail.type === 'connection_accepted' || 
          event.detail.triggeredBy === 'connection_accept') {
        logger.debug('🔄 ConnectButton: Connection-related notification, refreshing status...');
        setTimeout(() => {
          refreshStatus();
        }, 1000); // Slightly longer delay for notification-triggered refreshes
      }
    };

    // Add event listeners for real-time updates
    window.addEventListener('connectionStatusChanged', handleConnectionStatusChange as EventListener);
    window.addEventListener('connectionRequestAccepted', handleConnectionAccepted as EventListener);
    window.addEventListener('refresh-notifications', handleRefreshNotifications as EventListener);

    return () => {
      window.removeEventListener('connectionStatusChanged', handleConnectionStatusChange as EventListener);
      window.removeEventListener('connectionRequestAccepted', handleConnectionAccepted as EventListener);
      window.removeEventListener('refresh-notifications', handleRefreshNotifications as EventListener);
    };
  }, [targetUserId, connectionStatus?.status, refreshStatus]);

  // Don't show connect button if both users are employers (companies) - AFTER all hooks
  if (currentUserRole === 'employer' && targetUserRole === 'employer') {
    return null;
  }

  // ✅ REMOVED: Manual polling - now handled by centralized polling service via useConnectionStatus hook
  // The useConnectionStatus hook subscribes to centralizedPollingService for efficient updates

  const sendConnectionRequest = async (message: string = '') => {
    try {
      setLoading(true);
      await connectionService.sendConnectionRequest(targetUserId, targetUserRole, message);
      await refreshStatus(); // Refresh status using the hook
      trackMetaContact({ content_name: 'Connection Request - ' + (targetUserName || ''), content_category: targetUserRole === 'employer' ? 'company' : 'candidate' });
      
      // Dispatch event for connection count update
      window.dispatchEvent(new CustomEvent('connectionStatusChanged', {
        detail: { 
          type: 'request_sent',
          targetUserId: targetUserId,
          targetRole: targetUserRole,
          targetUserName: targetUserName
        }
      }));
      
      setShowModal(false); // Close modal after successful request
    } catch (error) {
      logger.error('Error sending connection request:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnectClick = () => {
    // Different flows based on user roles:
    // 1. Candidate → Employer: Send direct request with auto-generated message (NO POPUP)
    // 2. Employer → Candidate: Show modal popup (UNCHANGED)
    if (currentUserRole === 'candidate' && targetUserRole === 'employer') {
      // Direct connection request for candidates - no popup
      sendCandidateConnectionRequestDirect();
    } else if (currentUserRole === 'employer' && targetUserRole === 'candidate') {
      // Show modal for employers connecting to candidates
      setShowModal(true);
    } else {
      // For other cases, send request directly (backward compatibility)
      sendConnectionRequest();
    }
  };

  // Direct connection request for candidates (no popup)
  const sendCandidateConnectionRequestDirect = async () => {
    try {
      setLoading(true);
      
      logger.debug('🚀 Candidate sending direct connection request to employer...');
      
      // Generate personalized message automatically
      let personalizedMessage: string;
      
      try {
        logger.debug('📝 Generating profile-based message...');
        personalizedMessage = await generateProfileBasedMessage();
        logger.debug('✅ Generated message:', personalizedMessage.substring(0, 100) + '...');
      } catch (error) {
        logger.warn('⚠️ Failed to generate personalized message, using fallback:', error);
        // Fallback message if profile generation fails
        personalizedMessage = `Hello,
This is [HR Team] from [Our Company]. We're currently looking for [skilled Java Developers] to join our team. Are you looking for a new opportunity or considering a job change? I'd love to discuss how your expertise could fit with our organization.
Regards,
[HR Team]`;
      }
      
      // Send connection request with auto-generated message
      await sendConnectionRequest(personalizedMessage);
      await refreshStatus(); // Refresh status
      
      logger.debug('✅ Direct connection request sent successfully!');
      
    } catch (error) {
      logger.error('❌ Failed to send direct connection request:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleModalSubmit = async (message: string) => {
    await sendConnectionRequest(message);
  };

  const handleAccept = async () => {
    if (!connectionStatus?.connection?.id) return;
    try {
      setLoading(true);
      await connectionService.acceptConnection(connectionStatus.connection.id);
      await refreshStatus();
    } catch (error) {
      logger.error('Error accepting connection:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!connectionStatus?.connection?.id) return;
    try {
      setLoading(true);
      await connectionService.rejectConnection(connectionStatus.connection.id);
      await refreshStatus();
    } catch (error) {
      logger.error('Error rejecting connection:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !connectionStatus) {
    return (
      <Button disabled className={className}>
        <Clock className="mr-2 h-4 w-4 animate-spin" />
        Loading...
      </Button>
    );
  }

  // Not connected - show connect button
  if (connectionStatus?.status === 'not_connected') {
    return (
      <>
        <Button 
          onClick={handleConnectClick} 
          disabled={loading}
          className={`bg-blue-600 hover:bg-blue-700 text-white ${className}`}
        >
          <UserPlus className="mr-2 h-4 w-4" />
          {loading ? 'Connecting...' : 'Connect'}
        </Button>
        
        <ConnectionRequestModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSubmit={handleModalSubmit}
          targetName={targetUserName}
          isLoading={loading}
          senderRole={currentUserRole as 'candidate' | 'employer'}
          targetRole={targetUserRole}
        />
      </>
    );
  }

  // Request sent - show pending state
  if (connectionStatus?.status === 'pending_sent') {
    return (
      <Button 
        disabled 
        variant="outline"
        className={`border-orange-300 text-orange-600 ${className}`}
      >
        <Clock className="mr-2 h-4 w-4" />
        Request Sent
      </Button>
    );
  }

  // Request received - show accept/reject buttons
  if (connectionStatus?.status === 'pending_received') {
    return (
      <div className={`flex gap-2 ${className}`}>
        <Button 
          onClick={handleAccept}
          disabled={loading}
          className="bg-green-600 hover:bg-green-700 text-white flex-1"
        >
          <CheckCircle className="mr-2 h-4 w-4" />
          Accept
        </Button>
        <Button 
          onClick={handleReject}
          disabled={loading}
          variant="outline"
          className="border-red-300 text-red-600 flex-1"
        >
          Reject
        </Button>
      </div>
    );
  }

  // Connected - show connected state only (message button removed)
  if (connectionStatus?.status === 'connected') {
    return (
      <Button 
        disabled 
        className={`bg-green-600 text-white w-full ${className}`}
      >
        <CheckCircle className="mr-2 h-4 w-4" />
        Connected
      </Button>
    );
  }

  // Fallback
  return (
    <>
      <Button 
        onClick={handleConnectClick} 
        disabled={loading}
        className={`bg-blue-600 hover:bg-blue-700 text-white ${className}`}
      >
        <UserPlus className="mr-2 h-4 w-4" />
        Connect
      </Button>
      
      <ConnectionRequestModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleModalSubmit}
        targetName={targetUserName}
        isLoading={loading}
        senderRole={currentUserRole as 'candidate' | 'employer'}
        targetRole={targetUserRole}
      />
    </>
  );
}