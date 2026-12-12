'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { UserPlus, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { connectionService } from '@/app/services/connectionService';
import ConnectionRequestModal from './ConnectionRequestModal';
import { generateProfileBasedMessage } from '@/utils/profileMessageGenerator';
import { trackMetaContact } from '@/app/lib/analytics';

interface ConnectButtonProps {
  targetUserId: number;
  targetRole: 'candidate' | 'employer';
  className?: string;
  companyName?: string;
}

interface DailyStats {
  requests_sent_today: number;
  daily_limit: number;
  remaining_requests: number;
  can_send_request: boolean;
  reset_time: string;
}

export default function ConnectButton({ targetUserId, targetRole, className = '', companyName }: ConnectButtonProps) {
  const [status, setStatus] = useState<'not_connected' | 'pending_sent' | 'pending_received' | 'connected'>('not_connected');
  const [loading, setLoading] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [dailyStats, setDailyStats] = useState<DailyStats | null>(null);
  const [showLimitWarning, setShowLimitWarning] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [connectionId, setConnectionId] = useState<number | null>(null);

  // Get current user role from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const userRole = localStorage.getItem('userRole');
      setCurrentUserRole(userRole);
      
      // Fetch daily stats when component mounts
      fetchDailyStats();
      
      // Check existing connection status
      checkConnectionStatus();
    }
  }, [targetUserId]);

  // Check if already connected with this user
  const checkConnectionStatus = async () => {
    try {
      const isAuth = localStorage.getItem('isAuthenticated') === 'true';
      
      if (!isAuth || !targetUserId) return;

      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/connections/status?other_user_id=${targetUserId}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        credentials: 'include', // Include httpOnly cookies
      });

      if (response.ok) {
        const result = await response.json() as any;
        
        // Update status based on API response
        if (result && result.status && result.status !== 'none') {
          const connectionStatus = result.status;
          
          switch (connectionStatus) {
            case 'accepted':
            case 'connected':
              setStatus('connected');
              setConnectionId(result.connection_id || null);
              break;
            case 'pending':
              // Check if current user sent the request or received it
              if (result.is_sender) {
                setStatus('pending_sent');
              } else {
                setStatus('pending_received');
              }
              setConnectionId(result.connection_id || null);
              break;
            case 'rejected':
              // If connection was rejected, allow new requests
              setStatus('not_connected');
              setConnectionId(null);
              break;
            case 'none':
            case 'not_connected':
            default:
              setStatus('not_connected');
              setConnectionId(null);
              break;
          }
        } else {
          setStatus('not_connected');
        }
      } else {
        // If API call fails, keep default status
        logger.debug('Connection status API call failed:', response.status);
      }
    } catch (error) {
      logger.error('Failed to check connection status:', error);
      // Keep default status as not_connected if API fails
    }
  };

  // Fetch daily connection request stats
  const fetchDailyStats = async () => {
    try {
      const isAuth = localStorage.getItem('isAuthenticated') === 'true';
      
      if (!isAuth) return;

      const response = await fetch('http://localhost:8000/api/connections/daily-stats', {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        credentials: 'include', // Include httpOnly cookies
      });

      if (response.ok) {
        const result = await response.json() as any;
        setDailyStats(result.data);
        
        // Show warning if close to limit
        if (result.data.remaining_requests <= 1 && result.data.remaining_requests > 0) {
          setShowLimitWarning(true);
        }
      }
    } catch (error) {
      logger.error('Failed to fetch daily stats:', error);
    }
  };

  // Don't show connect button if both users are employers (companies)
  if (currentUserRole === 'employer' && targetRole === 'employer') {
    return null;
  }

  const sendConnectionRequest = async (message: string = '') => {
    try {
      setLoading(true);
      
      // Check authentication
      const isAuth = localStorage.getItem('isAuthenticated') === 'true';
      
      if (!isAuth) {
        alert('Please log in to send connection requests.');
        return;
      }

      // Check daily limit before sending request
      if (dailyStats && !dailyStats.can_send_request) {
        alert(`You have reached your daily limit of ${dailyStats.daily_limit} connection requests. You can send more requests after ${dailyStats.reset_time}.`);
        return;
      }

      // Validate targetUserId
      if (!targetUserId || targetUserId <= 0) {
        logger.error('Invalid targetUserId:', targetUserId);
        alert('Invalid company data. Please refresh the page.');
        return;
      }

      // Make API call to send connection request
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/connections/send`, {
        method: 'POST',
        credentials: 'include', // Send httpOnly cookies for auth
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          receiver_id: targetUserId,
          receiver_role: targetRole,
          message: message || ''
        }),
      });

      logger.debug('API Response:', {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      });

      if (response.ok) {
        const data = await response.json() as any;
        logger.debug('Success response:', data);
        setStatus('pending_sent');
        trackMetaContact({ content_name: 'Connection Request - ' + (companyName || ''), content_category: targetRole === 'employer' ? 'company' : 'candidate' });
        
        // Dispatch event for connection count update
        window.dispatchEvent(new CustomEvent('connectionStatusChanged', {
          detail: { 
            type: 'request_sent',
            targetUserId: targetUserId,
            targetRole: targetRole,
            companyName: companyName
          }
        }));
        
        // Update daily stats if included in response
        if (data.daily_stats) {
          setDailyStats({
            requests_sent_today: data.daily_stats.requests_sent_today,
            daily_limit: data.daily_stats.daily_limit,
            remaining_requests: data.daily_stats.remaining_requests,
            can_send_request: data.daily_stats.remaining_requests > 0,
            reset_time: '12:00 AM server time'
          });
        }
        
        const remainingRequests = (data as any).daily_stats?.remaining_requests ?? 'unknown';
        alert(`Connection request sent to ${companyName}! 🚀\n\nRemaining requests today: ${remainingRequests}`);
        setShowModal(false); // Close modal after successful request
      } else {
        let errorMessage = 'Failed to send connection request';
        try {
          const error = await response.json() as any;
          logger.error('API Error Response:', error);
          
          if (response.status === 429) {
            // Rate limit exceeded
            errorMessage = error.error || 'Daily connection request limit reached. Please try again tomorrow.';
            if (error.daily_stats) {
              setDailyStats({
                requests_sent_today: error.daily_stats.requests_sent_today,
                daily_limit: error.daily_stats.daily_limit,
                remaining_requests: error.daily_stats.remaining_requests,
                can_send_request: false,
                reset_time: error.daily_stats.resets_at || '12:00 AM server time'
              });
            }
          } else if (response.status === 422 && error.errors) {
            // Validation errors
            const validationErrors = Object.values(error.errors).flat();
            errorMessage = validationErrors.join(', ');
          } else if (error.message) {
            errorMessage = error.message;
          }
        } catch (e) {
          logger.error('Failed to parse error response:', e);
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        alert(`Error: ${errorMessage}`);
      }
    } catch (error) {
      logger.error('Connection request error:', error);
      if (error instanceof TypeError && error.message.includes('fetch')) {
        alert('Network connection failed. Please check if the backend server is running.');
      } else {
        alert('Network error. Please try again.');
      }
    } finally {
      setLoading(false);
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
      
      logger.debug('✅ Direct connection request sent successfully!');
      
    } catch (error) {
      logger.error('❌ Failed to send direct connection request:', error);
    }
  };

  const handleConnectClick = () => {
    // Different flows based on user roles:
    // 1. Candidate → Employer: Send direct request with auto-generated message (NO POPUP)
    // 2. Employer → Candidate: Show modal popup (UNCHANGED)
    if (currentUserRole === 'candidate' && targetRole === 'employer') {
      // Direct connection request for candidates - no popup
      sendCandidateConnectionRequestDirect();
    } else if (currentUserRole === 'employer' && targetRole === 'candidate') {
      // Show modal for employers connecting to candidates
      setShowModal(true);
    } else {
      // For other cases, send request directly (backward compatibility)
      sendConnectionRequest();
    }
  };

  const handleAccept = async () => {
    if (!connectionId) return;
    try {
      setLoading(true);
      await connectionService.respondToRequest(connectionId, 'accept');
      setStatus('connected');
      
      // Dispatch event for connection count update
      window.dispatchEvent(new CustomEvent('connectionStatusChanged', {
        detail: { 
          type: 'connection_accepted',
          connectionId: connectionId,
          targetUserId: targetUserId,
          targetRole: targetRole,
          companyName: companyName
        }
      }));
      
      // Optionally refresh connection status to get updated data
      await checkConnectionStatus();
    } catch (error) {
      logger.error('Error accepting connection:', error);
      alert('Failed to accept connection. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!connectionId) return;
    try {
      setLoading(true);
      await connectionService.respondToRequest(connectionId, 'reject');
      setStatus('not_connected');
      setConnectionId(null);
      
      // Dispatch event for connection count update
      window.dispatchEvent(new CustomEvent('connectionStatusChanged', {
        detail: { 
          type: 'connection_rejected',
          connectionId: connectionId,
          targetUserId: targetUserId,
          targetRole: targetRole,
          companyName: companyName
        }
      }));
      
      // Optionally refresh connection status to get updated data
      await checkConnectionStatus();
    } catch (error) {
      logger.error('Error rejecting connection:', error);
      alert('Failed to reject connection. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleModalSubmit = async (message: string) => {
    await sendConnectionRequest(message);
  };

  // Daily stats display removed - only show in toast messages
  const renderDailyStatsDisplay = () => {
    // Always return null to hide the display completely
    return null;
  };

  // Not connected - show connect button
  if (status === 'not_connected') {
    const canSendRequest = dailyStats ? dailyStats.can_send_request : true;
    
    return (
      <div className={className}>
        {renderDailyStatsDisplay()}
        <button 
          onClick={handleConnectClick} 
          disabled={loading}
          className={`flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold shadow-lg transition-all duration-300 transform hover:scale-105 w-full ${
            loading
              ? 'bg-gradient-to-r from-blue-400 to-blue-500 text-white'
              : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white hover:shadow-xl'
          }`}
        >
          {loading ? (
            <Clock className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          {loading 
            ? 'Connecting...' 
            : 'Connect'
          }
        </button>
        
        <ConnectionRequestModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          onSubmit={handleModalSubmit}
          targetName={companyName}
          isLoading={loading}
          senderRole={currentUserRole as 'candidate' | 'employer'}
          targetRole={targetRole}
        />
      </div>
    );
  }

  // Request sent - show pending state
  if (status === 'pending_sent') {
    return (
      <div className={className}>
        {renderDailyStatsDisplay()}
        <button 
          disabled 
          className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-orange-100 to-orange-50 border-2 border-orange-300 text-orange-700 rounded-xl text-sm font-semibold w-full shadow-sm"
        >
          <Clock className="h-4 w-4" />
          Request Sent
        </button>
      </div>
    );
  }

  // Request received - show accept/reject buttons
  if (status === 'pending_received') {
    return (
      <div className={className}>
        {renderDailyStatsDisplay()}
        <div className="flex gap-2">
          <button 
            onClick={handleAccept}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white rounded-xl text-sm font-semibold transition-all duration-200 hover:shadow-lg disabled:opacity-50"
          >
            <CheckCircle className="h-4 w-4" />
            {loading ? 'Accepting...' : 'Accept'}
          </button>
          <button 
            onClick={handleReject}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-gray-100 to-gray-50 border-2 border-red-300 text-red-600 rounded-xl text-sm font-semibold hover:from-gray-200 hover:to-gray-100 transition-all duration-200 disabled:opacity-50"
          >
            {loading ? 'Rejecting...' : 'Reject'}
          </button>
        </div>
      </div>
    );
  }

  // Connected - show connected state only
  if (status === 'connected') {
    return (
      <div className={className}>
        {renderDailyStatsDisplay()}
        <button 
          disabled 
          className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl text-sm font-semibold shadow-sm w-full"
        >
          <CheckCircle className="h-4 w-4" />
          Connected
        </button>
      </div>
    );
  }

  return (
    <>
      <ConnectionRequestModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleModalSubmit}
        targetName={companyName}
        isLoading={loading}
        senderRole={currentUserRole as 'candidate' | 'employer'}
        targetRole={targetRole}
      />
    </>
  );
}