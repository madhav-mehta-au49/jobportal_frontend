import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { Tabs, Tab, Box, Typography, Button, Card, CardContent, Avatar, Grid, Chip } from '@mui/material';
import { useSelector } from 'react-redux';
import simpleConnectionService from '../services/simpleConnectionService';
import LoadingButton from '@mui/lab/LoadingButton';
import { formatDistance } from 'date-fns';

/**
 * ConnectionTabs component for displaying and managing connection requests
 * in both candidate and employer dashboards
 */
const ConnectionTabs = () => {
  const [tabValue, setTabValue] = useState(0);
  const [connections, setConnections] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [receivedRequests, setReceivedRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const userData = useSelector((state) => state.auth.userData);

  useEffect(() => {
    fetchConnectionData();
  }, [userData]);

  const fetchConnectionData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Fetch accepted connections
      const connectionsResponse = await simpleConnectionService.getConnections(userData, 'accepted');
      if (connectionsResponse.status === 'success') {
        setConnections(connectionsResponse.data || []);
      }

      // Fetch sent requests
      const sentResponse = await simpleConnectionService.getConnectionRequests(userData, 'sent');
      if (sentResponse.status === 'success') {
        setSentRequests(sentResponse.data || []);
      }

      // Fetch received requests
      const receivedResponse = await simpleConnectionService.getConnectionRequests(userData, 'received');
      if (receivedResponse.status === 'success') {
        setReceivedRequests(receivedResponse.data || []);
      }
    } catch (err) {
      logger.error('Error fetching connection data:', err);
      setError('Failed to load connection data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handleAcceptRequest = async (connectionId) => {
    setActionLoading(true);
    try {
      const response = await simpleConnectionService.respondToRequest(connectionId, 'accepted');
      if (response.status === 'success') {
        // Refresh data
        fetchConnectionData();
      } else {
        setError(response.message || 'Failed to accept request');
      }
    } catch (err) {
      logger.error('Error accepting request:', err);
      setError('Failed to accept request. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectRequest = async (connectionId) => {
    setActionLoading(true);
    try {
      const response = await simpleConnectionService.respondToRequest(connectionId, 'rejected');
      if (response.status === 'success') {
        // Refresh data
        fetchConnectionData();
      } else {
        setError(response.message || 'Failed to reject request');
      }
    } catch (err) {
      logger.error('Error rejecting request:', err);
      setError('Failed to reject request. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const renderConnectionCard = (connection, type) => {
    const { other_user, created_at, status, id } = connection;
    const timeAgo = formatDistance(new Date(created_at), new Date(), { addSuffix: true });
    
    return (
      <Card key={id} sx={{ mb: 2, boxShadow: 2 }}>
        <CardContent>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={2}>
              <Avatar 
                src={other_user.profile_image || '/default-avatar.png'} 
                sx={{ width: 60, height: 60 }}
              />
            </Grid>
            <Grid item xs={12} sm={7}>
              <Typography variant="h6">{other_user.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {other_user.role === 'employer' ? 'Employer' : 'Candidate'}
                {other_user.company_name && ` at ${other_user.company_name}`}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {other_user.email}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {type === 'received' ? 'Request received' : type === 'sent' ? 'Request sent' : 'Connected'} {timeAgo}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={3} sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              {type === 'received' && (
                <>
                  <LoadingButton
                    variant="contained"
                    color="primary"
                    onClick={() => handleAcceptRequest(id)}
                    loading={actionLoading}
                    disabled={actionLoading}
                    sx={{ mb: 1 }}
                  >
                    Accept
                  </LoadingButton>
                  <LoadingButton
                    variant="outlined"
                    color="secondary"
                    onClick={() => handleRejectRequest(id)}
                    loading={actionLoading}
                    disabled={actionLoading}
                  >
                    Reject
                  </LoadingButton>
                </>
              )}
              {type === 'sent' && (
                <Chip label="Pending" color="warning" />
              )}
              {type === 'connected' && (
                <Chip label="Connected" color="success" />
              )}
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography>Loading connections...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography color="error">{error}</Typography>
        <Button variant="contained" onClick={fetchConnectionData} sx={{ mt: 2 }}>
          Try Again
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tabValue} onChange={handleTabChange} aria-label="connection tabs">
          <Tab label={`Connections (${connections.length})`} />
          <Tab label={`Received Requests (${receivedRequests.length})`} />
          <Tab label={`Sent Requests (${sentRequests.length})`} />
        </Tabs>
      </Box>
      
      {/* Connections Tab */}
      <TabPanel value={tabValue} index={0}>
        {connections.length > 0 ? (
          connections.map(connection => renderConnectionCard(connection, 'connected'))
        ) : (
          <Typography variant="body1" sx={{ p: 2 }}>You don't have any connections yet.</Typography>
        )}
      </TabPanel>
      
      {/* Received Requests Tab */}
      <TabPanel value={tabValue} index={1}>
        {receivedRequests.length > 0 ? (
          receivedRequests.map(request => renderConnectionCard(request, 'received'))
        ) : (
          <Typography variant="body1" sx={{ p: 2 }}>You don't have any pending connection requests.</Typography>
        )}
      </TabPanel>
      
      {/* Sent Requests Tab */}
      <TabPanel value={tabValue} index={2}>
        {sentRequests.length > 0 ? (
          sentRequests.map(request => renderConnectionCard(request, 'sent'))
        ) : (
          <Typography variant="body1" sx={{ p: 2 }}>You haven't sent any connection requests yet.</Typography>
        )}
      </TabPanel>
    </Box>
  );
};

// TabPanel component for handling tab content
function TabPanel(props) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`connection-tabpanel-${index}`}
      aria-labelledby={`connection-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

export default ConnectionTabs;