import React, { useState, useEffect, useCallback } from 'react';
import { 
  FiClock, 
  FiCheckCircle, 
  FiActivity, 
  FiAlertCircle, 
  FiInfo, 
  FiCalendar, 
  FiX,
  FiExternalLink,
  FiRefreshCw,
  FiEye
} from 'react-icons/fi';
import { useJobApplications } from '@/hooks/useJobApplications';
import { JobApplication } from '@/app/user/types/jobs';
import EnhancedApplicationStatusTimeline from '../../applications/EnhancedApplicationStatusTimeline';

interface ApplicationStatusOverviewProps {
  className?: string;
}

const ApplicationStatusOverview: React.FC<ApplicationStatusOverviewProps> = ({ className = '' }) => {
  const { applications, loading, error, fetchApplications } = useJobApplications();
  const [expandedApplications, setExpandedApplications] = useState<Set<number>>(new Set());

  const handleRetry = useCallback(() => {
    fetchApplications();
  }, [fetchApplications]);

  useEffect(() => {
    fetchApplications();
    // Set up auto-refresh every 60 seconds for real-time updates
    const interval = setInterval(fetchApplications, 60000);
    return () => clearInterval(interval);
  }, [fetchApplications]);

  const toggleExpanded = (applicationId: number) => {
    const newExpanded = new Set(expandedApplications);
    if (newExpanded.has(applicationId)) {
      newExpanded.delete(applicationId);
    } else {
      newExpanded.add(applicationId);
    }
    setExpandedApplications(newExpanded);
  };

  const getStatusIcon = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return <FiClock className="w-5 h-5 text-yellow-500" />;
      case 'reviewing':
        return <FiEye className="w-5 h-5 text-blue-500" />;
      case 'interviewed':
        return <FiCalendar className="w-5 h-5 text-purple-500" />;
      case 'offered':
        return <FiCheckCircle className="w-5 h-5 text-green-500" />;
      case 'hired':
        return <FiCheckCircle className="w-5 h-5 text-emerald-500" />;
      case 'rejected':
        return <FiX className="w-5 h-5 text-red-500" />;
      default:
        return <FiInfo className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'reviewing':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'interviewed':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'offered':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'hired':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'rejected':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const createJobUrl = (jobId: string, jobTitle: string): string => {
    const slug = jobTitle
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-');
    return `/jobs/${jobId}/${slug}`;
  };

  if (loading) {
    return (
      <div className={`p-6 ${className}`}>
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <span className="ml-3 text-gray-600">Loading application status...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`p-6 ${className}`}>
        <div className="rounded-lg bg-red-50 p-4 border border-red-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <FiAlertCircle className="h-5 w-5 text-red-500 mr-3" />
              <div>
                <p className="text-sm text-red-700 font-medium">Error loading applications</p>
                <p className="text-sm text-red-600 mt-1">{error}</p>
              </div>
            </div>
            <button 
              onClick={handleRetry}
              className="flex items-center gap-2 bg-red-100 hover:bg-red-200 text-red-800 py-2 px-3 rounded text-sm"
            >
              <FiRefreshCw size={14} />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${className}`}>
      <div className="flow-root">
        {applications.length === 0 ? (
          <div className="text-center py-8">
            <FiClock className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No Applications Yet</h3>
            <p className="mt-1 text-sm text-gray-500">
              Your job applications and their status timelines will appear here.
            </p>
            <div className="mt-4">
              <a 
                href="/jobs"
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Browse Jobs
              </a>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Summary */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-100">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-1">Application Status Overview</h3>
                  <p className="text-sm text-gray-600">
                    Track the progress of your {applications.length} job application{applications.length > 1 ? 's' : ''}
                  </p>
                </div>
                <div className="flex items-center text-xs text-gray-500">
                  <FiRefreshCw className="mr-1" size={12} />
                  <span>Auto-updated every minute</span>
                </div>
              </div>
            </div>

            {/* Applications List */}
            <div className="space-y-4">
              {applications.map((application: JobApplication) => (
                <div 
                  key={application.id} 
                  className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden"
                >
                  {/* Application Header */}
                  <div className="p-4 border-b border-gray-100">
                    <div className="flex items-center justify-between">
                      <div className="flex items-start gap-3">
                        {/* Company Logo */}
                        <div className="w-12 h-12 bg-gray-100 rounded-lg flex-shrink-0 overflow-hidden border border-gray-200">
                          <img 
                            src={application.job_listing?.company?.logo || 'https://via.placeholder.com/48'} 
                            alt={`${application.job_listing?.company?.name} logo`} 
                            className="w-full h-full object-contain"
                          />
                        </div>
                        
                        {/* Job Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="text-lg font-semibold text-gray-800 truncate">
                              {application.job_listing?.title || 'Unknown Position'}
                            </h4>
                            <a 
                              href={createJobUrl(
                                application.job_listing?.id?.toString() || '0', 
                                application.job_listing?.title || 'job'
                              )}
                              className="text-blue-500 hover:text-blue-700 flex-shrink-0"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <FiExternalLink size={16} />
                            </a>
                          </div>
                          <p className="text-gray-600 mb-2">
                            {application.job_listing?.company?.name || 'Unknown Company'}
                          </p>
                          <p className="text-xs text-gray-500">
                            Applied on {formatDate(application.applied_at || '')}
                          </p>
                        </div>
                      </div>

                      {/* Status Badge & Toggle */}
                      <div className="flex items-center gap-3">
                        <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(application.status || 'pending')}`}>
                          {getStatusIcon(application.status || 'pending')}
                          <span className="capitalize">{application.status || 'Pending'}</span>
                        </div>
                        <button
                          onClick={() => toggleExpanded(application.id || 0)}
                          className="text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          {expandedApplications.has(application.id || 0) ? (
                            <span className="text-xs">Hide Timeline</span>
                          ) : (
                            <span className="text-xs">View Timeline</span>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Timeline */}
                  {expandedApplications.has(application.id || 0) && (
                    <div className="p-4 bg-gray-50">
                      <EnhancedApplicationStatusTimeline
                        applicationId={application.id || 0}
                        currentStatus={application.status || 'pending'}
                        appliedDate={application.applied_at || ''}
                        jobTitle={application.job_listing?.title || ''}
                        companyName={application.job_listing?.company?.name || ''}
                        className="bg-white"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              <div className="bg-white p-3 rounded-lg border border-gray-200 text-center">
                <p className="text-xl font-bold text-blue-600">
                  {applications.filter(app => app.status === 'pending').length}
                </p>
                <p className="text-xs text-gray-500">Pending</p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-gray-200 text-center">
                <p className="text-xl font-bold text-purple-600">
                  {applications.filter(app => ['reviewing', 'interviewed'].includes(app.status || '')).length}
                </p>
                <p className="text-xs text-gray-500">In Progress</p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-gray-200 text-center">
                <p className="text-xl font-bold text-green-600">
                  {applications.filter(app => ['offered', 'hired'].includes(app.status || '')).length}
                </p>
                <p className="text-xs text-gray-500">Positive</p>
              </div>
              <div className="bg-white p-3 rounded-lg border border-gray-200 text-center">
                <p className="text-xl font-bold text-red-600">
                  {applications.filter(app => app.status === 'rejected').length}
                </p>
                <p className="text-xs text-gray-500">Rejected</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ApplicationStatusOverview;
