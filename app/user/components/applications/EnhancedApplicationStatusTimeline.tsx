import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { 
  FiCheck, 
  FiClock, 
  FiEye, 
  FiCalendar, 
  FiX, 
  FiAward,
  FiRefreshCw,
  FiAlertCircle
} from 'react-icons/fi';
import { CheckCircle, Circle } from 'lucide-react';
import {
  applicationStatusConfig,
  timelineFlow,
  getNormalizedStatus,
  getStatusConfig,
  isStatusCompleted,
  isStatusActive,
  getVisibleStatuses,
  formatApplicationDate
} from '../../utils/applicationStatusUtils';

interface StatusHistoryItem {
  id: number;
  old_status: string;
  new_status: string;
  notes: string | null;
  changed_by: number;
  created_at: string;
  recruiter_action: string;
  changed_by_user: {
    id: number;
    name: string;
    email: string;
    role: string;
  } | null;
}

interface EnhancedApplicationStatusTimelineProps {
  applicationId: number;
  currentStatus: string;
  appliedDate: string;
  className?: string;
  jobTitle?: string;
  companyName?: string;
}

// Enhanced status configuration matching the exact flow requested
const iconMap = {
  FiCheck,
  FiClock,
  FiEye,
  FiCalendar,
  FiX,
  FiAward
};

const EnhancedApplicationStatusTimeline: React.FC<EnhancedApplicationStatusTimelineProps> = ({
  applicationId,
  currentStatus,
  appliedDate,
  className = '',
  jobTitle = '',
  companyName = ''
}) => {
  const [statusHistory, setStatusHistory] = useState<StatusHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  useEffect(() => {
    fetchStatusHistory();
    // Set up auto-refresh every 30 seconds for real-time updates
    const interval = setInterval(fetchStatusHistory, 30000);
    return () => clearInterval(interval);
  }, [applicationId]);

  const fetchStatusHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const { JobApplicationService } = await import('../../../services/jobs/jobApplicationService');
      
      try {
        const data = await JobApplicationService.getApplicationStatusHistory(applicationId);
        
        if (data && Array.isArray(data)) {
          const typedData = data as StatusHistoryItem[];
          setStatusHistory(typedData);
          setLastUpdated(new Date().toLocaleString());
        } else {
          throw new Error('Invalid data format received from server');
        }
      } catch (primaryError) {
        // Try alternative method
        try {
          const altData = await JobApplicationService.getApplicationStatusHistoryAlternative(applicationId);
          if (altData && Array.isArray(altData)) {
            const typedData = altData as StatusHistoryItem[];
            setStatusHistory(typedData);
            setLastUpdated(new Date().toLocaleString());
          }
        } catch (altError) {
          throw primaryError;
        }
      }
    } catch (err: any) {
      logger.error('Error fetching status history:', err);
      setError('Failed to load status history');
    } finally {
      setLoading(false);
    }
  };

  const getCurrentStatusIndex = () => {
    const normalizedStatus = getNormalizedStatus(currentStatus);
    const relevantStatuses = getVisibleStatuses(currentStatus);
    return relevantStatuses.indexOf(normalizedStatus);
  };

  const getStatusDate = (status: string) => {
    if (status === 'pending') {
      return formatApplicationDate(appliedDate);
    }
    
    const historyItem = statusHistory.find(item => {
      // Map backend status to timeline status
      const statusMap: { [key: string]: string } = {
        'reviewing': 'reviewing',
        'interviewed': 'interview_scheduled',
        'offered': 'offered',
        'hired': 'hired',
        'rejected': 'rejected'
      };
      return statusMap[item.new_status] === status;
    });
    
    if (historyItem) {
      return formatApplicationDate(historyItem.created_at);
    }
    
    return null;
  };

  const getStatusNotes = (status: string) => {
    const historyItem = statusHistory.find(item => {
      const statusMap: { [key: string]: string } = {
        'reviewing': 'reviewing',
        'interviewed': 'interview_scheduled',
        'offered': 'offered',
        'hired': 'hired',
        'rejected': 'rejected'
      };
      return statusMap[item.new_status] === status;
    });
    return historyItem?.notes || null;
  };

  if (loading) {
    return (
      <div className={`bg-white p-6 rounded-lg border border-gray-200 ${className}`}>
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-8 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-red-50 p-6 rounded-lg border border-red-200 ${className}`}>
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center mb-2">
              <FiAlertCircle className="h-5 w-5 text-red-500 mr-2" />
              <p className="text-red-600 font-medium">Error loading status timeline</p>
            </div>
            <p className="text-red-500 text-sm mb-3">{error}</p>
          </div>
          <button 
            onClick={fetchStatusHistory} 
            className="bg-red-100 hover:bg-red-200 text-red-800 py-1 px-3 rounded text-sm flex items-center gap-1"
          >
            <FiRefreshCw size={14} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  const relevantStatuses = getVisibleStatuses(currentStatus);
  const currentStatusIndex = getCurrentStatusIndex();

  return (
    <div className={`bg-white p-4 sm:p-6 rounded-lg border border-gray-200 ${className}`}>
      {/* Header - Mobile Responsive */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 gap-2">
        <h3 className="font-semibold text-gray-800 text-lg">Application Status Timeline</h3>
        <div className="flex items-center text-xs text-gray-500">
          <FiRefreshCw className="mr-2" size={12} />
          <span>Updated: {lastUpdated}</span>
        </div>
      </div>

      {/* Job Info - Mobile Responsive */}
      {(jobTitle || companyName) && (
        <div className="mb-4 sm:mb-6 p-3 bg-gray-50 rounded-lg border">
          <p className="text-sm text-gray-600">
            <span className="font-medium text-gray-800 break-words">{jobTitle}</span>
            {jobTitle && companyName && ' at '}
            <span className="font-medium text-gray-800 break-words">{companyName}</span>
          </p>
        </div>
      )}

      {/* Progress Summary */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="text-2xl font-bold text-blue-600">
              {Math.round((currentStatusIndex / (relevantStatuses.length - 1)) * 100)}%
            </div>
            <div className="text-sm text-gray-500">Progress</div>
          </div>
          <div className="text-sm text-gray-600">
            Step {currentStatusIndex + 1} of {relevantStatuses.length}
          </div>
        </div>
      </div>

      {/* Desktop Timeline - Horizontal (Fixed Alignment) */}
      <div className="hidden md:flex items-start mb-8 px-2 overflow-hidden">
        {relevantStatuses.map((status: string, index: number) => {
          const config = getStatusConfig(status);
          const isCompleted = isStatusCompleted(status, currentStatus);
          const isActive = isStatusActive(status, currentStatus);
          const statusDate = getStatusDate(status);
          const statusNotes = getStatusNotes(status);
          const isLast = index === relevantStatuses.length - 1;

          return (
            <div key={status} className="flex items-center flex-1 min-w-0">
              <div className="flex flex-col items-center flex-shrink-0 w-full">
                {/* Status Circle */}
                <div 
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isCompleted ? 'bg-green-500 text-white' : 
                    isActive ? 'bg-blue-500 text-white ring-2 ring-blue-200' : 
                    'bg-gray-300 text-gray-500'
                  }`}
                  title={`${config.label}: ${config.description}`}
                >
                  {isCompleted ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : isActive ? (
                    <Circle className="h-4 w-4 fill-current" />
                  ) : (
                    <Circle className="h-4 w-4" />
                  )}
                </div>
                
                {/* Status Label */}
                <div className="text-center w-full mt-2">
                  <div className="flex items-center justify-center mb-1">
                    <span className="text-sm">{config.emoji}</span>
                  </div>
                  <p className={`text-xs font-medium leading-tight ${
                    isCompleted ? 'text-green-600' : 
                    isActive ? 'text-blue-600' : 
                    'text-gray-500'
                  }`}>
                    {/* Use shorter labels for better fit */}
                    {status === 'interview_scheduled' ? 'Interview Scheduled' :
                     status === 'interviewed' ? 'Interview Done' :
                     status === 'reviewing' ? 'Under Review' :
                     config.label}
                  </p>
                  
                  {statusDate && (
                    <p className="text-xs text-gray-500 mt-1">
                      {statusDate}
                    </p>
                  )}

                  {isActive && (
                    <div className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full mt-1 inline-block">
                      Current
                    </div>
                  )}
                </div>
              </div>
              
              {/* Connector line */}
              {!isLast && (
                <div className={`flex-1 h-0.5 min-w-4 max-w-12 ${
                  isCompleted ? 'bg-green-400' : 'bg-gray-300'
                } mx-2`} 
                style={{ marginTop: '-3rem' }} />
              )}
            </div>
          );
        })}
      </div>

      {/* Mobile Timeline - Vertical */}
      <div className="md:hidden space-y-4">
        {relevantStatuses.map((status: string, index: number) => {
          const config = getStatusConfig(status);
          const isCompleted = isStatusCompleted(status, currentStatus);
          const isActive = isStatusActive(status, currentStatus);
          const statusDate = getStatusDate(status);
          const statusNotes = getStatusNotes(status);

          return (
            <div key={status} className="flex items-start space-x-4 relative">
              {/* Connector Line - only show if not last item */}
              {index < relevantStatuses.length - 1 && (
                <div className="absolute left-4 top-8 w-0.5 h-16 z-0">
                  {/* Background line */}
                  <div className="w-full h-full bg-gray-300"></div>
                  {/* Progress line */}
                  {isCompleted && (
                    <div className="absolute top-0 left-0 w-full h-full bg-green-500"></div>
                  )}
                </div>
              )}

              {/* Status Circle */}
              <div 
                className={`w-8 h-8 rounded-full flex items-center justify-center shadow-lg flex-shrink-0 transition-all duration-300 relative z-10 ${
                  isCompleted ? 'bg-green-500 border-2 border-green-600' : 
                  isActive ? 'bg-blue-500 border-2 border-blue-600 ring-4 ring-blue-100' : 
                  'bg-gray-300 border-2 border-gray-400'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle className="h-4 w-4 text-white" />
                ) : isActive ? (
                  <Circle className="h-4 w-4 text-white fill-current" />
                ) : (
                  <Circle className="h-4 w-4 text-gray-500" />
                )}
              </div>

              {/* Status Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center mb-1">
                  <span className="text-base mr-2">{config.emoji}</span>
                  <p className={`font-medium ${
                    isCompleted || isActive ? config.textColor : 'text-gray-500'
                  }`}>
                    {config.label}
                  </p>
                  {isActive && (
                    <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                      Current
                    </span>
                  )}
                </div>
                
                <p className="text-sm text-gray-600 mb-2">{config.description}</p>
                
                {statusDate && (
                  <p className="text-xs text-gray-500 mb-2">
                    📅 {statusDate}
                  </p>
                )}

                {statusNotes && (
                  <div className="mt-2 p-3 bg-gray-50 border rounded text-sm">
                    <p className="font-medium text-gray-800 mb-1">Update Notes:</p>
                    <p className="text-gray-600">{statusNotes}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Current Status Summary */}
      <div className={`mt-8 p-4 rounded-lg ${getStatusConfig(currentStatus).bgColor}`}>
        <div className="flex items-start">
          <div className={`p-2 rounded-full mr-3 ${getStatusConfig(currentStatus).color}`}>
            {React.createElement(iconMap[getStatusConfig(currentStatus).icon as keyof typeof iconMap] || FiClock, {
              size: 16,
              className: 'text-white'
            })}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xl">{getStatusConfig(currentStatus).emoji}</span>
              <h4 className={`font-medium ${getStatusConfig(currentStatus).textColor}`}>
                {getStatusConfig(currentStatus).label}
              </h4>
            </div>
            <p className="text-gray-600 text-sm">
              {getStatusConfig(currentStatus).description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnhancedApplicationStatusTimeline;
