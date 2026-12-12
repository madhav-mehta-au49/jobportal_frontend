import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { Button } from '@mui/material';
import { useSelector } from 'react-redux';
import simpleConnectionService from '../services/simpleConnectionService';
import LoadingButton from '@mui/lab/LoadingButton';

/**
 * ConnectButton component for sending connection requests
 * Used in both candidate and employer profiles
 */
const ConnectButton = ({ otherUserId, otherUserRole }) => {
  const [connectionStatus, setConnectionStatus] = useState('none');
  const [isSender, setIsSender] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const userData = useSelector((state) => state.auth.userData);
  
  useEffect(() => {
    if (userData && otherUserId && otherUserRole) {
      fetchConnectionStatus();
    }
  }, [userData, otherUserId, otherUserRole]);
  
  const fetchConnectionStatus = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await simpleConnectionService.getConnectionStatus(
        userData, 
        otherUserId, 
        otherUserRole
      );
      
      if (response.status === 'success' && response.data) {
        setConnectionStatus(response.data.connection_status);
        setIsSender(response.data.is_sender);
      } else {
        setError('Failed to get connection status');
      }
    } catch (err) {
      logger.error('Error fetching connection status:', err);
      setError('Failed to load connection status');
    } finally {
      setLoading(false);
    }
  };
  
  const handleConnect = async () => {
    setActionLoading(true);
    
    try {
      const response = await simpleConnectionService.sendRequest(
        userData,
        otherUserId,
        otherUserRole
      );
      
      if (response.status === 'success') {
        setConnectionStatus('pending');
        setIsSender(true);
      } else {
        setError(response.message || 'Failed to send connection request');
      }
    } catch (err) {
      logger.error('Error sending connection request:', err);
      setError('Failed to send connection request');
    } finally {
      setActionLoading(false);
    }
  };
  
  // Don't render button if viewing own profile
  const user = userData?.user || userData?.data || userData;
  if (user?.id === otherUserId && user?.role === otherUserRole) {
    return null;
  }
  
  if (loading) {
    return <LoadingButton loading variant="outlined">Connect</LoadingButton>;
  }
  
  if (error) {
    return <Button variant="outlined" color="error" onClick={fetchConnectionStatus}>Retry</Button>;
  }
  
  if (connectionStatus === 'accepted') {
    return <Button variant="contained" color="success" disabled>Connected</Button>;
  }
  
  if (connectionStatus === 'pending') {
    if (isSender) {
      return <Button variant="outlined" disabled>Request Sent</Button>;
    } else {
      // This is a received request - you would typically handle this in the ConnectionTabs component
      return <Button variant="outlined" color="warning">Respond to Request</Button>;
    }
  }
  
  // Default case: No connection
  return (
    <LoadingButton
      variant="contained"
      color="primary"
      onClick={handleConnect}
      loading={actionLoading}
      disabled={actionLoading}
    >
      Connect
    </LoadingButton>
  );
};

export default ConnectButton;