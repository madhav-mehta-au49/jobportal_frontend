"use client"

import React, { useState, useEffect, memo } from 'react';
import { logger } from '@/app/lib/logger';
import { FiMapPin, FiUsers, FiBriefcase, FiBook, FiUserPlus } from 'react-icons/fi';
import { formatImageUrl } from '@/app/utils/url-helpers';
import { connectionService } from '@/app/services/connectionService';
import { useToast } from '@/app/components/Toast';
import { trackMetaContact } from '@/app/lib/analytics';
import ConnectionRequestModal from '@/components/ConnectionRequestModal';

interface CandidateCardProps {
  id?: number;
  candidateId?: number;
  name: string;
  headline: string;
  location: string;
  connections: number;
  skills: string[];
  experience: string;
  education: string;
  profilePicture: string;
  availability: string;
  isAuthenticated?: boolean;
  currentUserRole?: string;
}

export const CandidateCard: React.FC<CandidateCardProps> = ({
  id,
  candidateId,
  name,
  headline,
  location,
  connections,
  skills,
  experience,
  education,
  profilePicture,
  availability,
  isAuthenticated = false,
  currentUserRole = 'candidate'
}) => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [realConnectionCount, setRealConnectionCount] = useState<number>(connections);
  const [showModal, setShowModal] = useState(false);
  const { addToast } = useToast();

  // Fetch real connection count for this candidate
  useEffect(() => {
    const fetchConnectionCount = async () => {
      try {
        // For now, we'll use the total connection count from the service
        // In a real scenario, you'd want to fetch count for specific candidate
        const totalCount = await connectionService.getTotalConnectionCount();
        setRealConnectionCount(totalCount);
      } catch (error) {
        logger.error('Failed to fetch connection count:', error);
        // Keep the original count if fetch fails
        setRealConnectionCount(connections);
      }
    };

    fetchConnectionCount();
  }, [connections]);

  const handleConnect = async () => {
    if (!isAuthenticated) {
      addToast({
        type: 'error',
        title: 'Authentication Required',
        message: 'Please login to connect with candidates'
      });
      return;
    }

    if (!candidateId && !id) {
      addToast({
        type: 'error',
        title: 'Error',
        message: 'Cannot connect: Candidate ID not found'
      });
      return;
    }

    // Open modal for employers connecting to candidates
    if (currentUserRole === 'employer') {
      setShowModal(true);
      return;
    }

    // For other roles, use the existing direct connection logic
    setIsConnecting(true);
    
    try {
      await connectionService.sendConnectionRequest(candidateId || id!, 'candidate', 'Hi! I would like to connect with you to discuss potential opportunities.');
      
      addToast({
        type: 'success',
        title: 'Connection Request Sent',
        message: `Connection request sent to ${name}`
      });
      
      setIsConnected(true);
      trackMetaContact({ content_name: `Candidate Connect - ${name}`, content_category: 'candidate' });
    } catch (error: any) {
      logger.error('Error sending connection request:', error);
      addToast({
        type: 'error',
        title: 'Error',
        message: error.response?.data?.message || 'Failed to send connection request'
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const handleModalSubmit = async (message: string) => {
    setIsConnecting(true);
    
    try {
      await connectionService.sendConnectionRequest(candidateId || id!, 'candidate', message);
      
      addToast({
        type: 'success',
        title: 'Connection Request Sent',
        message: `Connection request sent to ${name} with your personalized message`
      });
      
      setIsConnected(true);
      setShowModal(false);
      trackMetaContact({ content_name: `Candidate Connect - ${name}`, content_category: 'candidate' });
    } catch (error: any) {
      logger.error('Error sending connection request:', error);
      addToast({
        type: 'error',
        title: 'Error',
        message: error.response?.data?.message || 'Failed to send connection request'
      });
    } finally {
      setIsConnecting(false);
    }
  };
  const getAvailabilityColor = (status: string) => {
    switch (status) {
      case 'Actively looking':
        return 'bg-green-100 text-green-800';
      case 'Open to opportunities':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Debug logging for Connect button visibility
  logger.debug(`🔍 CandidateCard for ${name}: isAuth=${isAuthenticated}, role="${currentUserRole}", willShow=${isAuthenticated && currentUserRole === 'employer'}`);

  // Additional safety check for role detection
  const shouldShowConnectButton = Boolean(
    isAuthenticated && 
    currentUserRole && 
    (currentUserRole === 'employer' || currentUserRole === 'company')
  );
  
  logger.debug(`🔍 shouldShowConnectButton for ${name}:`, shouldShowConnectButton);

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-shadow duration-200 p-5 transform hover:-translate-y-1 hover:border-blue-200">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-shrink-0">
          <img 
            src={formatImageUrl(profilePicture)} 
            alt={name} 
            className="w-20 h-20 rounded-full object-cover border-2 border-gray-100"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.src = 'https://via.placeholder.com/80?text=' + name.charAt(0);
            }}
          />
        </div>

        <div className="flex-grow">
          <div className="flex flex-col sm:flex-row justify-between mb-2">
            <div>
              <h3 className="text-xl font-bold text-gray-900">{name}</h3>
              <p className="text-gray-600 mb-2">{headline}</p>
            </div>
            <div className={`px-3 py-1 rounded-full text-xs font-medium ${getAvailabilityColor(availability)} self-start sm:self-center mt-2 sm:mt-0`}>
              {availability}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2 gap-x-4 mb-4">
            <div className="flex items-center text-gray-600">
              <FiMapPin className="mr-2 text-blue-500" />
              <span className="text-sm">{location}</span>
            </div>
            <div className="flex items-center text-gray-600">
              <FiUsers className="mr-2 text-blue-500" />
              <span className="text-sm">{realConnectionCount}+ connections</span>
            </div>
            <div className="flex items-center text-gray-600">
              <FiBriefcase className="mr-2 text-blue-500" />
              <span className="text-sm">{experience}</span>
            </div>
            <div className="flex items-center text-gray-600">
              <FiBook className="mr-2 text-blue-500" />
              <span className="text-sm">{education}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {skills.map((skill, index) => (
              <span 
                key={index} 
                className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full text-xs font-medium"
              >
                {skill}
              </span>
            ))}
          </div>

          {/* Connect Button - Only show for employers */}
          {shouldShowConnectButton && (
            <div className="flex gap-2 mt-4">
              <button
                onClick={handleConnect}
                disabled={isConnecting || isConnected}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                  isConnected 
                    ? 'bg-green-100 text-green-700 cursor-not-allowed'
                    : isConnecting
                    ? 'bg-gray-100 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                <FiUserPlus className="w-4 h-4" />
                {isConnected ? 'Request Sent' : isConnecting ? 'Connecting...' : 'Connect'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Connection Request Modal for Employers */}
      <ConnectionRequestModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleModalSubmit}
        targetName={name}
        isLoading={isConnecting}
        senderRole={currentUserRole as 'candidate' | 'employer'}
        targetRole="candidate"
      />
    </div>
  );
};

// Custom comparison function for React.memo
const arePropsEqual = (prevProps: CandidateCardProps, nextProps: CandidateCardProps): boolean => {
  return (
    prevProps.id === nextProps.id &&
    prevProps.candidateId === nextProps.candidateId &&
    prevProps.name === nextProps.name &&
    prevProps.connections === nextProps.connections &&
    prevProps.isConnected === nextProps.isConnected &&
    prevProps.isAuthenticated === nextProps.isAuthenticated &&
    prevProps.currentUserRole === nextProps.currentUserRole
  );
};

export default memo(CandidateCard, arePropsEqual);
