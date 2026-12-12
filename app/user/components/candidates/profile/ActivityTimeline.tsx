"use client";
import { useState, useEffect, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { useJobApplications } from '@/hooks/useJobApplications';
import { JobApplication } from '@/app/services/jobs';

interface ActivityTimelineProps {
  className?: string;
}

interface TimelineStep {
  icon: string;
  title: string;
  date: string;
  status: 'completed' | 'current' | 'upcoming';
  normalizedStatus: string;
}

const ActivityTimeline: React.FC<ActivityTimelineProps> = ({ className = '' }) => {
  const [selectedApplication, setSelectedApplication] = useState<JobApplication | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Use applications instead of notifications
  const { applications, loading: appsLoading, error: appsError, fetchApplications } = useJobApplications();

  // Callback for retry button
  const handleRetry = useCallback(() => {
    setError(null);
    fetchApplications();
  }, [fetchApplications]);

  // Callback for navigate to jobs
  const handleNavigateToJobs = useCallback(() => {
    window.location.href = '/jobs';
  }, []);

  useEffect(() => {
    const loadActivities = async () => {
      try {
        setIsLoading(true);
        
        // Set candidate ID for user 27 to ensure it's available
        const userId = localStorage.getItem('userId');
        if (userId === '27') {
          localStorage.setItem('candidateId', '5');
        }
        
        await fetchApplications();
        setError(null);
      } catch (err) {
        logger.error('Error loading activities:', err);
        setError('Failed to load application activities');
      } finally {
        setIsLoading(false);
      }
    };

    loadActivities();
  }, [fetchApplications]);

  // Set the first application as selected by default
  useEffect(() => {
    if (applications.length > 0 && !selectedApplication) {
      setSelectedApplication(applications[0] || null);
    }
  }, [applications, selectedApplication]);

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit'
    }).format(date);
  };

  if (isLoading || appsLoading) {
    return (
      <div className={`p-6 ${className}`}>
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          <span className="ml-3 text-sm text-gray-600">Loading application timeline...</span>
        </div>
      </div>
    );
  }

  if (error || appsError) {
    return (
      <div className={`p-6 ${className}`}>
        <div className="rounded-lg bg-red-50 p-4 border border-red-100">
          <div className="flex">
            <div className="flex-1">
              <p className="text-sm text-red-700">{error || appsError}</p>
              <button
                onClick={handleRetry}
                className="mt-2 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <div className={`${className}`}>
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="p-6 text-center py-12">
            <div className="mx-auto w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
              <span className="text-2xl">📄</span>
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">No Applications Yet</h4>
            <p className="text-sm text-gray-600 mb-4 max-w-sm mx-auto">
              Start your career journey by applying to jobs that match your skills and interests.
            </p>
            <button 
              onClick={handleNavigateToJobs}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors duration-200"
            >
              Explore Jobs
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${className}`}>
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-gray-100 px-6 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Application Timeline</h3>
              <p className="text-sm text-gray-600">Track your job application progress</p>
            </div>
            <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-full shadow-sm border">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="text-sm font-medium text-gray-700">
                {applications.length} {applications.length === 1 ? 'Application' : 'Applications'}
              </span>
            </div>
          </div>
        </div>

        {/* Application Selector */}
        {applications.length > 1 && (
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Application:
            </label>
            <select
              value={selectedApplication?.id || ''}
              onChange={(e) => {
                const app = applications.find(a => a.id === parseInt(e.target.value));
                setSelectedApplication(app || null);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
            >
              {applications.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.job_listing?.title || 'Unknown Position'} at {app.job_listing?.company?.name || 'Unknown Company'}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Timeline Section */}
        {selectedApplication && (
          <div className="p-8">
            <div className="mb-6">
              <h4 className="text-lg font-semibold text-gray-900">
                {selectedApplication.job_listing?.title || 'Unknown Position'}
              </h4>
              <p className="text-sm text-gray-600">
                at {selectedApplication.job_listing?.company?.name || 'Unknown Company'}
              </p>
            </div>

            {/* Timeline */}
            <ApplicationTimeline application={selectedApplication} />
          </div>
        )}
      </div>
    </div>
  );
};

// Separate component for the timeline visualization
const ApplicationTimeline: React.FC<{ application: JobApplication }> = ({ application }) => {
  const getApplicationTimeline = (application: JobApplication): TimelineStep[] => {
    const currentStatus = application.status?.toLowerCase() || 'pending';
    const appliedDate = application.applied_at || application.created_at;
    const formattedDate = appliedDate ? new Date(appliedDate).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    }) : '';

    // Define the complete flow
    const standardFlow = [
      {
        icon: '✅',
        title: 'Applied',
        normalizedStatus: 'applied',
        date: formattedDate,
        status: 'completed' as const
      },
      {
        icon: '👁️‍🗨️',
        title: 'Under Review',
        normalizedStatus: 'under_review',
        date: '',
        status: 'upcoming' as const
      },
      {
        icon: '📅',
        title: 'Interview Scheduled',
        normalizedStatus: 'interview_scheduled',
        date: '',
        status: 'upcoming' as const
      },
      {
        icon: '✅',
        title: 'Interview Completed',
        normalizedStatus: 'interview_completed',
        date: '',
        status: 'upcoming' as const
      },
      {
        icon: '🎉',
        title: 'Accepted',
        normalizedStatus: 'accepted',
        date: '',
        status: 'upcoming' as const
      },
      {
        icon: '👔',
        title: 'Hired',
        normalizedStatus: 'hired',
        date: '',
        status: 'upcoming' as const
      }
    ];

    // Map current status to our flow
    const statusMapping: { [key: string]: string } = {
      'pending': 'applied',
      'submitted': 'applied', 
      'under_review': 'under_review',
      'reviewing': 'under_review',
      'shortlisted': 'under_review',
      'interview_scheduled': 'interview_scheduled',
      'interview_completed': 'interview_completed',
      'accepted': 'accepted',
      'hired': 'hired',
      'rejected': 'rejected',
      'declined': 'rejected',
      'withdrawn': 'withdrawn'
    };

    const normalizedCurrentStatus = statusMapping[currentStatus] || 'applied';
    let foundCurrent = false;

    // Update timeline based on current status
    const timeline = standardFlow.map((step, index) => {
      const isCurrentStep = step.normalizedStatus === normalizedCurrentStatus;
      const isPastStep = !foundCurrent && step.normalizedStatus !== normalizedCurrentStatus;
      
      if (isCurrentStep) {
        foundCurrent = true;
        return {
          ...step,
          status: 'current' as const,
          date: step.normalizedStatus === 'applied' ? formattedDate : ''
        };
      }
      
      if (isPastStep || step.normalizedStatus === 'applied') {
        return {
          ...step,
          status: 'completed' as const,
          date: step.normalizedStatus === 'applied' ? formattedDate : ''
        };
      }
      
      return {
        ...step,
        status: 'upcoming' as const
      };
    });

    // Handle special cases for rejected/withdrawn
    if (currentStatus === 'rejected' || currentStatus === 'declined') {
      // Add rejected status at the end
      timeline.push({
        icon: '❌',
        title: 'Rejected',
        normalizedStatus: 'rejected',
        date: '',
        status: 'current' as const
      });
    } else if (currentStatus === 'withdrawn') {
      // Add withdrawn status at the end
      timeline.push({
        icon: '🔄',
        title: 'Withdrawn',
        normalizedStatus: 'withdrawn', 
        date: '',
        status: 'current' as const
      });
    }

    return timeline;
  };

  const applicationTimeline = getApplicationTimeline(application);

  return (
    <div className="relative p-8">
      <div className="relative">
        {/* Connecting Line Background */}
        <div className="absolute top-5 left-8 right-8 h-0.5 bg-gray-300 z-0"></div>
        
        {/* Progress Line */}
        <div 
          className="absolute top-5 left-8 h-0.5 bg-green-500 z-0 transition-all duration-700"
          style={{ 
            width: `${Math.max(0, Math.min(100, ((applicationTimeline.findIndex(item => item.status === 'current') + 1) / applicationTimeline.length) * 100)) - (100 / applicationTimeline.length / 2)}%`
          }}
        ></div>

        {/* Timeline Steps */}
        <div className="relative flex justify-between items-start z-10">
          {applicationTimeline.map((item, index) => (
            <div key={index} className="flex flex-col items-center text-center">
              <div
                className={`w-10 h-10 flex items-center justify-center rounded-full border-4 bg-white shadow-lg
                  ${item.status === 'completed' ? 'border-green-500 text-green-500' : 
                    item.status === 'current' ? 'border-blue-500 text-blue-500 ring-4 ring-blue-100' : 
                    'border-gray-300 text-gray-400'}`}
              >
                <span className="text-lg">{item.icon}</span>
              </div>
              <div className={`text-sm font-semibold mt-2 px-1 ${
                item.status === 'completed' ? 'text-green-600' : 
                item.status === 'current' ? 'text-blue-600' : 
                'text-gray-500'
              }`}>
                {item.title}
              </div>
              {item.date && (
                <div className="text-xs text-gray-500 mt-1">{item.date}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ActivityTimeline;