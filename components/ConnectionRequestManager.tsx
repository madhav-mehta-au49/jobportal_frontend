'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { FaUserCheck, FaEnvelope, FaTimesCircle, FaUserFriends, FaBuilding } from 'react-icons/fa';
import { MessageCircle } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useToast } from './ui/use-toast';
import { connectionService, type ConnectionRequest } from '../app/services/connectionService';
import { centralizedPollingService } from '@/app/services/centralizedPollingService';
import { useAuth } from '@/app/contexts/AuthContext';

interface ConnectionRequestManagerProps {
  type: 'send' | 'received';
  onRequestUpdate?: () => void;
  onChatOpen?: (userId: number) => void;
}

const ConnectionRequestManager: React.FC<ConnectionRequestManagerProps> = ({ 
  type, 
  onRequestUpdate,
  onChatOpen 
}) => {
  const [requests, setRequests] = useState<ConnectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<number | null>(null);
  const [acceptedConnections, setAcceptedConnections] = useState<any[]>([]);
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();

  // Subscribe to centralized polling service - resubscribe on auth change
  useEffect(() => {
    // Don't subscribe if not authenticated
    if (!isAuthenticated) {
      logger.debug('📡 ConnectionRequestManager: Skipping subscription - not authenticated');
      setLoading(false);
      setRequests([]);
      return;
    }
    
    logger.debug('📡 ConnectionRequestManager: Subscribing to centralized polling service');
    
    const unsubscribe = centralizedPollingService.subscribe('connections', (connectionsData) => {
      logger.debug('📊 ConnectionRequestManager: Received connections data from centralized service', connectionsData);
      
      if (connectionsData) {
        // Extract the appropriate data based on the component type
        if (type === 'send') {
          const sentRequests = connectionsData.sent || [];
          setRequests(sentRequests);
        } else {
          const receivedRequests = connectionsData.received || [];
          setRequests(receivedRequests);
          
          // Also update accepted connections for received type
          const accepted = connectionsData.accepted || [];
          setAcceptedConnections(accepted);
        }
        
        setLoading(false);
      }
    });

    // Cleanup subscription on unmount
    return () => {
      logger.debug('🔌 ConnectionRequestManager: Unsubscribing from centralized polling service');
      unsubscribe();
    };
  }, [isAuthenticated, type]);

  const handleAcceptRequest = async (requestId: number) => {
    try {
      setProcessing(requestId);
      logger.debug('🤝 Accepting connection request:', requestId);
      
      // Find the request details before accepting
      const request = requests.find(req => req.id === requestId);
      
      await connectionService.respondToRequest(requestId, 'accept');
      
      // Dispatch event for connection count update
      if (request) {
        window.dispatchEvent(new CustomEvent('connectionStatusChanged', {
          detail: { 
            type: 'connection_accepted',
            connectionId: requestId,
            targetUserId: request.sender_id,
            targetRole: request.sender_role,
            companyName: request.other_user?.name || 'Unknown'
          }
        }));
      }
      
      // Remove the accepted request from the requests list immediately (optimistic update)
      setRequests(prevRequests => prevRequests.filter(req => req.id !== requestId));
      
      // Trigger burst mode refresh in centralized polling service
      centralizedPollingService.startBurstMode('connections', 'connection accepted');
      
      onRequestUpdate?.();
      logger.debug('✅ Connection request accepted successfully');
      
      toast({
        title: "Connection Accepted!",
        description: "You are now connected and can start chatting.",
        variant: "default"
      });
    } catch (error) {
      logger.error('❌ Error accepting request:', error);
      toast({
        title: "Failed to Accept",
        description: "Could not accept the connection request. Please try again.",
        variant: "destructive"
      });
    } finally {
      setProcessing(null);
    }
  };

  const handleRejectRequest = async (requestId: number) => {
    try {
      setProcessing(requestId);
      logger.debug('❌ Rejecting connection request:', requestId);
      
      // Find the request details before rejecting
      const request = requests.find(req => req.id === requestId);
      
      await connectionService.respondToRequest(requestId, 'reject');
      
      // Dispatch event for connection count update
      if (request) {
        window.dispatchEvent(new CustomEvent('connectionStatusChanged', {
          detail: { 
            type: 'connection_rejected',
            connectionId: requestId,
            targetUserId: request.sender_id,
            targetRole: request.sender_role,
            companyName: request.other_user?.name || 'Unknown'
          }
        }));
      }
      
      // Remove the rejected request from the requests list immediately (optimistic update)
      setRequests(prevRequests => prevRequests.filter(req => req.id !== requestId));
      
      // Trigger burst mode refresh in centralized polling service
      centralizedPollingService.startBurstMode('connections', 'connection rejected');
      
      onRequestUpdate?.();
      logger.debug('✅ Connection request rejected successfully');
      
      toast({
        title: "Request Declined",
        description: "The connection request has been declined.",
        variant: "default"
      });
    } catch (error) {
      logger.error('❌ Error rejecting request:', error);
      toast({
        title: "Failed to Decline",
        description: "Could not decline the connection request. Please try again.",
        variant: "destructive"
      });
    } finally {
      setProcessing(null);
    }
  };

  const getOtherUser = (request: ConnectionRequest) => {
    const currentUserId = parseInt(localStorage.getItem('userId') || '0');
    if (request.other_user) {
      return {
        id: request.other_user.id,
        name: request.other_user.name,
        email: request.other_user.email,
        role: request.other_user.role,
        profile_picture: request.other_user.candidate?.profile_picture || ''
      };
    }
    
    // Fallback to old structure
    const otherUser = request.sender_id === currentUserId ? request.receiver : request.sender;
    return otherUser ? {
      id: otherUser.id,
      name: otherUser.name,
      email: otherUser.email,
      role: request.sender_id === currentUserId ? 'candidate' : 'employer',
      profile_picture: otherUser.profile_picture || ''
    } : {
      id: 0,
      name: 'Unknown User',
      email: '',
      role: 'candidate' as const,
      profile_picture: ''
    };
  };

  const getUserInitials = (name: string): string => {
    return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-500">Loading requests...</span>
      </div>
    );
  }

  // For received requests, show both pending and accepted connections
  if (type === 'received') {
    const hasPendingRequests = requests.length > 0;
    const hasAcceptedConnections = acceptedConnections.length > 0;

    if (!hasPendingRequests && !hasAcceptedConnections) {
      return (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 bg-orange-100">
            <FaEnvelope className="text-2xl text-orange-600" />
          </div>
          <h4 className="text-xl font-semibold text-gray-900 mb-2">
            No Connection Activity
          </h4>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            You don't have any connection requests or established connections yet.
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Pending Requests Section */}
        {hasPendingRequests && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <FaEnvelope className="mr-2 text-orange-500" />
              Pending Requests ({requests.length})
            </h3>
            <div className="space-y-4">
              {requests.map((request) => {
                const otherUser = getOtherUser(request);
                const isProcessing = processing === request.id;
                
                return (
                  <div key={request.id} className="bg-orange-50 border border-orange-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start space-x-4">
                      <Avatar className="w-12 h-12 flex-shrink-0">
                        <AvatarImage src={otherUser.profile_picture || ''} />
                        <AvatarFallback className="bg-orange-200 text-orange-600">
                          {getUserInitials(otherUser.name || 'Unknown')}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div className="min-w-0 flex-1">
                            <h4 className="font-semibold text-gray-900 truncate">
                              {otherUser.name || 'Unknown User'}
                            </h4>
                            <p className="text-sm text-gray-500 truncate">
                              <span className="inline-flex items-center">
                                {otherUser.role === 'employer' ? (
                                  <><FaBuilding className="mr-1" /> Employer</>
                                ) : (
                                  <><FaUserFriends className="mr-1" /> Job Seeker</>
                                )}
                              </span>
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              {request.message && `"${request.message}"`}
                            </p>
                          </div>
                          
                          <div className="flex flex-col items-end space-y-2">
                            <span className="text-xs text-gray-500">
                              {new Date(request.created_at).toLocaleDateString()}
                            </span>
                            
                            <div className="flex space-x-2">
                              <Button
                                size="sm"
                                onClick={() => {
                                  logger.debug('🤝 Accept button clicked for request:', request.id);
                                  handleAcceptRequest(request.id);
                                }}
                                disabled={isProcessing}
                                className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 text-xs"
                              >
                                {isProcessing ? (
                                  <span className="flex items-center">
                                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                                    Accepting...
                                  </span>
                                ) : 'Accept'}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  logger.debug('❌ Reject button clicked for request:', request.id);
                                  handleRejectRequest(request.id);
                                }}
                                disabled={isProcessing}
                                className="border-red-300 text-red-600 hover:bg-red-50 px-3 py-1 text-xs"
                              >
                                {isProcessing ? (
                                  <span className="flex items-center">
                                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-600 mr-1"></div>
                                    Rejecting...
                                  </span>
                                ) : 'Decline'}
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Accepted Connections Section */}
        {hasAcceptedConnections && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <FaUserFriends className="mr-2 text-green-500" />
              My Connections ({acceptedConnections.length})
            </h3>
            <div className="space-y-4">
              {acceptedConnections.map((connection: any) => {
                const otherUser = connection.other_user || connection.user;
                
                return (
                  <div key={connection.id} className="bg-green-50 border border-green-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start space-x-4">
                      <Avatar className="w-12 h-12 flex-shrink-0">
                        <AvatarImage src={otherUser?.candidate?.profile_picture || otherUser?.profile_picture || ''} />
                        <AvatarFallback className="bg-green-200 text-green-600">
                          {getUserInitials(otherUser?.name || 'Unknown')}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div className="min-w-0 flex-1">
                            <h4 className="font-semibold text-gray-900 truncate">
                              {otherUser?.name || 'Unknown User'}
                            </h4>
                            <p className="text-sm text-gray-500 truncate">
                              <span className="inline-flex items-center">
                                {otherUser?.role === 'employer' ? (
                                  <><FaBuilding className="mr-1" /> Employer</>
                                ) : (
                                  <><FaUserFriends className="mr-1" /> Job Seeker</>
                                )}
                              </span>
                            </p>
                            <p className="text-xs text-green-600 mt-1 font-medium">
                              ✓ Connected
                            </p>
                          </div>
                          
                          <div className="flex flex-col items-end space-y-2">
                            <span className="text-xs text-gray-500">
                              Connected on {new Date(connection.created_at || connection.updated_at).toLocaleDateString()}
                            </span>
                            
                            <Button
                              size="sm"
                              onClick={() => onChatOpen?.(otherUser?.id)}
                              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1 text-xs flex items-center"
                            >
                              <MessageCircle className="mr-1 h-3 w-3" />
                              Chat
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // For send requests, show only sent requests
  if (requests.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 bg-blue-100">
          <FaUserCheck className="text-2xl text-blue-600" />
        </div>
        <h4 className="text-xl font-semibold text-gray-900 mb-2">
          No Sent Requests
        </h4>
        <p className="text-gray-600 mb-6 max-w-md mx-auto">
          You haven't sent any connection requests yet. Start networking by finding professionals to connect with.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-sm text-gray-600 mb-4">
        Requests you've sent ({requests.length})
      </div>
      
      {requests.map((request) => {
        const otherUser = getOtherUser(request);
        const isProcessing = processing === request.id;
        
        return (
          <div key={request.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start space-x-4">
              <Avatar className="w-12 h-12 flex-shrink-0">
                <AvatarImage src={otherUser.profile_picture || ''} />
                <AvatarFallback className="bg-gray-200 text-gray-600">
                  {getUserInitials(otherUser.name || 'Unknown')}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <h4 className="font-semibold text-gray-900 truncate">
                      {otherUser.name || 'Unknown User'}
                    </h4>
                    <p className="text-sm text-gray-500 truncate">
                      <span className="inline-flex items-center">
                        {otherUser.role === 'employer' ? (
                          <><FaBuilding className="mr-1" /> Employer</>
                        ) : (
                          <><FaUserFriends className="mr-1" /> Job Seeker</>
                        )}
                      </span>
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {request.message && `"${request.message}"`}
                    </p>
                  </div>
                  
                  <div className="flex flex-col items-end space-y-2">
                    <span className="text-xs text-gray-500">
                      {new Date(request.created_at).toLocaleDateString()}
                    </span>
                    
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                      Pending
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ConnectionRequestManager;
