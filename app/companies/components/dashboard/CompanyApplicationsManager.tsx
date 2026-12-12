'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { toast } from 'react-hot-toast';
import { JobApplicationService } from '@/app/services/jobs';
import { JobApplication } from '@/app/user/types/jobs';
import { getFormattedFileName } from '@/utils/fileUtils';
import { downloadCandidateResume, downloadFileSecure } from '@/app/utils/downloadHelpers';
import resumeDownloadService from '@/services/resumeDownloadService';
import ExperienceBadge from '@/components/ExperienceBadge';
import { formatImageUrl } from '@/app/utils/url-helpers';
import DownloadConfirmationModal from '@/components/DownloadConfirmationModal';
import { 
  FiUser, 
  FiEye, 
  FiCheck, 
  FiX, 
  FiClock, 
  FiMail, 
  FiPhone, 
  FiDownload, 
  FiFilter,
  FiSearch,
  FiCalendar,
  FiMessageSquare,
  FiBriefcase,
  FiMapPin,
  FiGlobe,
  FiTrendingUp,
  FiDollarSign,
  FiStar,
  FiTarget,
  FiHeart,
  FiFileText,
  FiPaperclip,
  FiFile,
  FiInfo
} from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';
import InterviewSchedulingModal from './InterviewSchedulingModal';
import InterviewManagement from './InterviewManagement';
import BulkApplicationActions from './BulkApplicationActions';

interface CompanyApplicationsManagerProps {
  companyId?: number | null;
  onStatsUpdate?: () => Promise<void> | void;
  highlightedApplicationId?: string | null;
}

const CompanyApplicationsManager: React.FC<CompanyApplicationsManagerProps> = ({ 
  companyId, 
  onStatsUpdate, 
  highlightedApplicationId 
}) => {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedApplications, setSelectedApplications] = useState<JobApplication[]>([]);  const [selectedApplication, setSelectedApplication] = useState<JobApplication | null>(null);
  const [loadingActions, setLoadingActions] = useState<{ [key: number]: boolean }>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isInterviewModalOpen, setIsInterviewModalOpen] = useState(false);
  const [applicationToSchedule, setApplicationToSchedule] = useState<JobApplication | null>(null);
  
  // Download confirmation modal state
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [downloadOptions, setDownloadOptions] = useState<any>(null);
  const [downloadingApplication, setDownloadingApplication] = useState<JobApplication | null>(null);

  useEffect(() => {
    loadApplications();
  }, [statusFilter, companyId, currentPage]);

  // Handle highlighted application from notification redirects
  useEffect(() => {
    if (highlightedApplicationId && applications && applications.length > 0) {
      logger.debug('🎯 Processing highlighted application for employer:', highlightedApplicationId);
      
      // Find the application with the matching ID
      const targetApplication = applications.find(app => 
        app.id?.toString() === highlightedApplicationId
      );
      
      if (targetApplication) {
        logger.debug('✅ Found highlighted application for employer:', targetApplication);
        setSelectedApplication(targetApplication);
        
        // Scroll to application in list if needed
        const applicationElement = document.getElementById(`application-${targetApplication.id}`);
        if (applicationElement) {
          applicationElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        
        // Clear sessionStorage after using the highlight
        sessionStorage.removeItem('highlight_application_id');
      } else {
        logger.debug('⚠️ Highlighted application not found for employer, showing first application');
        // If specific application not found, select the first one
        if (applications.length > 0 && applications[0]) {
          setSelectedApplication(applications[0]);
        }
      }
    } else if (applications && applications.length > 0 && !selectedApplication && applications[0]) {
      // Default behavior: select first application if none is selected
      setSelectedApplication(applications[0]);
    }
  }, [highlightedApplicationId, applications, selectedApplication]);

  const loadApplications = async () => {
    try {
      setLoading(true);
      setError(null);      const filters = {
        status: statusFilter === 'all' ? undefined : statusFilter,
        company_id: companyId || undefined, // Convert null to undefined for the API
        page: currentPage,
        per_page: 10,
        search: searchTerm || undefined
      };

      // Use company applications endpoint for employers
      const result = await JobApplicationService.getJobApplications(0, filters);
      setApplications(result.data);
      setTotalPages(result.meta.last_page);
    } catch (err) {
      logger.error('Error loading applications:', err);
      setError('Failed to load applications');
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };  const handleStatusUpdate = async (applicationId: number, newStatus: string) => {
    try {
      setLoadingActions(prev => ({ ...prev, [applicationId]: true }));
      const notes = `Status updated to ${newStatus} by employer via company dashboard`;
      await JobApplicationService.updateApplicationStatus(applicationId, newStatus, notes);

      // Cast newStatus to the proper type
      const validStatus = newStatus as 'pending' | 'reviewing' | 'interview_scheduled' | 'interviewed' | 'offered' | 'hired' | 'rejected';

      // Update local state
      setApplications(prev =>
        prev.map(app =>
          app.id === applicationId
            ? { ...app, status: validStatus, status_updated_at: new Date().toISOString() }
            : app
        )
      );

      // Update selected application if it's the same one
      if (selectedApplication && selectedApplication.id === applicationId) {
        setSelectedApplication(prev => prev ? { ...prev, status: validStatus, status_updated_at: new Date().toISOString() } : null);
      }

      // Update dashboard stats
      if (onStatsUpdate) {
        await onStatsUpdate();
      }

      toast.success(`Application ${newStatus} successfully`);
    } catch (error) {
      logger.error('Error updating application status:', error);
      toast.error('Failed to update application status');
    } finally {
      setLoadingActions(prev => ({ ...prev, [applicationId]: false }));
    }  };
  
  const handleScheduleInterview = (application: JobApplication) => {
    setApplicationToSchedule(application);
    setIsInterviewModalOpen(true);
  };

  const handleInterviewScheduled = async () => {
    if (applicationToSchedule) {
      // Immediately update the local state to show the status change
      const updatedApplicationId = applicationToSchedule.id;
      
      // Update applications list
      setApplications(prev =>
        prev.map(app =>
          app.id === updatedApplicationId
            ? { ...app, status: 'interview_scheduled' as any, status_updated_at: new Date().toISOString() }
            : app
        )
      );

      // Update selected application if it's the same one
      if (selectedApplication && selectedApplication.id === updatedApplicationId) {
        setSelectedApplication(prev => prev ? { ...prev, status: 'interview_scheduled' as any, status_updated_at: new Date().toISOString() } : null);
      }
    }
    
    // Refresh applications list to ensure data consistency
    await loadApplications();
    
    // Update dashboard stats
    if (onStatsUpdate) {
      await onStatsUpdate();
    }
    
    // Close modal
    setIsInterviewModalOpen(false);
    setApplicationToSchedule(null);
  };
  
  const handleSearch = () => {
    setCurrentPage(1);
    loadApplications();
  };

  // Bulk operations handlers
  const handleSelectApplication = (application: JobApplication, checked: boolean) => {
    if (checked) {
      setSelectedApplications(prev => [...prev, application]);
    } else {
      setSelectedApplications(prev => prev.filter(app => app.id !== application.id));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedApplications([...filteredApplications]);
    } else {
      setSelectedApplications([]);
    }
  };

  const handleBulkApplicationsUpdated = (updatedApplications: JobApplication[]) => {
    // Update the main applications state with the updated applications
    setApplications(prev => 
      prev.map(app => {
        const updated = updatedApplications.find(updatedApp => updatedApp.id === app.id);
        return updated || app;
      })
    );

    // Update dashboard stats
    if (onStatsUpdate) {
      onStatsUpdate();
    }
  };

  const handleBulkSelectionCleared = () => {
    setSelectedApplications([]);
  };  const handleBulkScheduleInterview = (applications: JobApplication[]) => {
    // For bulk interview scheduling, we'll open the modal for the first application
    // and provide a way to apply to all selected applications
    if (applications.length > 0 && applications[0]) {
      setApplicationToSchedule(applications[0]);
      setIsInterviewModalOpen(true);
      // Store the bulk applications for potential batch scheduling
      // This can be enhanced later to handle true bulk scheduling
    }
  };

  const handleResumeDownload = async (candidateId: number, candidateName: string) => {
    try {
      logger.debug('🔽 Starting wallet-integrated resume download for candidate:', candidateId);
      
      // Find the application for this candidate to get experience data
      const application = applications.find(app => 
        (app.candidate && (app.candidate as any).id === candidateId) || 
        app.candidate_id === candidateId
      );
      
      // First check download options with fresh data (force refresh to avoid cache issues)
      logger.debug('📊 Getting fresh download options for candidate:', candidateId);
      const options = await resumeDownloadService.getDownloadOptions(candidateId);
      logger.debug('📊 Download options received:', options.data);
      
      // Show toast message if already downloaded
      if (options.data.already_downloaded && options.data.toast_message) {
        toast.success(options.data.toast_message, { duration: 4000, icon: 'ℹ️' });
      }

      // Store options and application, then show modal instead of window.confirm
      setDownloadOptions(options.data);
      setDownloadingApplication(application || null);
      setShowDownloadModal(true);

    } catch (error: any) {
      logger.error('💥 Resume download failed:', error);
      toast.error(error.message || 'Failed to load download options. Please try again.');
    }
  };

  // Function to confirm and proceed with download
  const confirmDownload = async () => {
    if (!downloadingApplication) return;
    
    const candidateId = (downloadingApplication.candidate && (downloadingApplication.candidate as any).id) || 
                       downloadingApplication.candidate_id;
    const candidateName = (downloadingApplication.candidate && (downloadingApplication.candidate as any).name) ||
                         downloadingApplication.first_name + ' ' + downloadingApplication.last_name ||
                         'candidate';
    
    try {
      setShowDownloadModal(false);
      
      // Proceed with download
      const result = await resumeDownloadService.downloadResume(candidateId, 'application');
      
      if (result.success && result.data) {
        // Show success message with appropriate icon
        if (result.data.is_free_reaccess) {
          toast.success(`Resume re-accessed - No additional charges`, {
            duration: 4000,
            icon: '🔄',
          });
        } else if (result.data.download_type === 'free') {
          toast.success(`Free download used (${result.data.remaining_free_downloads} remaining)`, {
            duration: 4000,
            icon: '🆓',
          });
        } else {
          toast.success(`Resume downloaded for ${result.data.points_deducted} points`, {
            duration: 4000,
            icon: '💎',
          });
        }

        // Download the actual file
        const filename = `${candidateName.replace(/[^a-zA-Z0-9]/g, '_')}_resume.pdf`;
        await resumeDownloadService.downloadFile(result.data.resume_url, filename);
        
        logger.debug('✅ Resume download completed successfully');
      } else {
        toast.error(result.message || 'Failed to download resume');
      }
      
    } catch (error: any) {
      logger.error('💥 Resume download failed:', error);
      toast.error(error.message || 'Failed to download resume. Please try again.');
    } finally {
      setDownloadingApplication(null);
    }
  };

  // Generic file download handler
  const handleFileDownload = async (fileUrl: string, filename: string = 'download', candidateId?: number) => {
    try {
      logger.debug('🔽 Company dashboard downloading file:', fileUrl);
      
      // Use our new secure download functionality
      await downloadFileSecure(fileUrl, filename, candidateId);
      
      toast.success('File downloaded successfully');
    } catch (error: any) {
      logger.error('❌ Company dashboard file download error:', error);
      toast.error(error.message || 'Failed to download file. Please try again.');
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'reviewing':
        return 'bg-blue-100 text-blue-800';
      case 'interview_scheduled':
        return 'bg-indigo-100 text-indigo-800';
      case 'interviewed':
        return 'bg-purple-100 text-purple-800';
      case 'offered':
        return 'bg-green-100 text-green-800';
      case 'hired':
        return 'bg-emerald-100 text-emerald-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'withdrawn':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <FiClock className="w-4 h-4" />;
      case 'reviewing':
        return <FiEye className="w-4 h-4" />;
      case 'interview_scheduled':
        return <FiCalendar className="w-4 h-4" />;
      case 'interviewed':
        return <FiMessageSquare className="w-4 h-4" />;
      case 'offered':
      case 'hired':
        return <FiCheck className="w-4 h-4" />;
      case 'rejected':
      case 'withdrawn':
        return <FiX className="w-4 h-4" />;
      default:
        return <FiClock className="w-4 h-4" />;
    }
  };

  const filteredApplications = applications.filter(app => {    const matchesSearch = !searchTerm || 
      app.candidate?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.job_listing?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.job_listing?.company?.name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  const statusCounts = {
    all: applications.length,
    pending: applications.filter(app => app.status === 'pending').length,
    reviewing: applications.filter(app => app.status === 'reviewing').length,
    interview_scheduled: applications.filter(app => app.status === 'interview_scheduled').length,
    interviewed: applications.filter(app => app.status === 'interviewed').length,
    offered: applications.filter(app => app.status === 'offered').length,
    hired: applications.filter(app => app.status === 'hired').length,
    rejected: applications.filter(app => app.status === 'rejected').length,
  };

  if (error && !loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="text-center">
          <FiX className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Applications</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => loadApplications()}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">      {/* Header with search and filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col gap-4">
          {/* Header with title and search */}
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900">Applications Management</h2>
              <p className="text-sm text-gray-600 mt-1">
                {applications.length} total applications
                {selectedApplications.length > 0 && (
                  <span className="ml-2 text-teal-600 font-medium">
                    • {selectedApplications.length} selected
                  </span>
                )}
              </p>
            </div>
            
            {/* Search - Right side on desktop, below title on mobile */}
            <div className="flex flex-col sm:flex-row gap-3 lg:max-w-md">
              <div className="relative flex-1">
                <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search applications..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500 text-sm"
                />
              </div>
              <button
                onClick={handleSearch}
                className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm whitespace-nowrap"
              >
                Search
              </button>
            </div>
          </div>
        </div>        {/* Status Filter Tabs */}
        <div className="mt-6 border-b border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 mb-4">
            {/* Bulk Selection Controls - First on left side */}
            {filteredApplications.length > 0 && (
              <div className="flex items-center gap-3">
                <label className="flex items-center space-x-2 text-sm text-gray-600">
                  <input
                    type="checkbox"
                    checked={selectedApplications.length === filteredApplications.length && filteredApplications.length > 0}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                  />
                  <span>Select All</span>
                </label>
                {selectedApplications.length > 0 && (
                  <button
                    onClick={() => setSelectedApplications([])}
                    className="text-sm text-gray-500 hover:text-gray-700"
                  >
                    Clear Selection
                  </button>
                )}
              </div>
            )}

            <nav className="-mb-px flex flex-wrap sm:flex-nowrap gap-2 sm:gap-0 sm:space-x-8">
              {[
                { key: 'all', label: 'All', count: statusCounts.all },
                { key: 'pending', label: 'Pending', count: statusCounts.pending },
                { key: 'reviewing', label: 'Reviewing', count: statusCounts.reviewing },
                { key: 'interview_scheduled', label: 'Interview', count: statusCounts.interview_scheduled },
                { key: 'interviewed', label: 'Interviewed', count: statusCounts.interviewed },
                { key: 'offered', label: 'Offered', count: statusCounts.offered },
                { key: 'hired', label: 'Hired', count: statusCounts.hired },
                { key: 'rejected', label: 'Rejected', count: statusCounts.rejected },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setCurrentPage(1);
                    setSelectedApplications([]); // Clear selection when changing filters
                  }}
                  className={`py-2 px-1 sm:px-2 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap ${
                    statusFilter === tab.key
                      ? 'border-teal-500 text-teal-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.label.length > 8 ? tab.label.substring(0, 6) + '..' : tab.label}</span>
                  <span className="ml-1">({tab.count})</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      </div>      {/* Applications List */}
      <div className="flex flex-col xl:grid xl:grid-cols-5 gap-6">
        {/* Left Panel - Applications List */}
        <div className="xl:col-span-3">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            {loading ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-500 mx-auto"></div>
                <p className="mt-2 text-gray-600">Loading applications...</p>
              </div>
            ) : filteredApplications.length === 0 ? (
              <div className="p-8 text-center">
                <FiUser className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No applications found</h3>
                <p className="text-gray-600">
                  {statusFilter !== 'all' 
                    ? `No applications with status "${statusFilter}"`
                    : 'No applications have been submitted yet'
                  }
                </p>
              </div>
            ) : (
              <>
                {/* Instructions Header */}
                <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
                  <p className="text-sm text-gray-600 flex items-center">
                    <FiInfo className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" />
                    <span className="hidden sm:inline">Click on any application to view candidate details in the side panel</span>
                    <span className="sm:hidden">Tap application to view details</span>
                  </p>
                </div>
                
                <div className="divide-y divide-gray-200 max-h-[calc(100vh-12rem)] overflow-y-auto">{/* Applications List with scrolling */}
                {filteredApplications.map((application) => (                  <div
                    key={application.id}
                    id={`application-${application.id}`}
                    className={`group p-4 hover:bg-gray-50 hover:shadow-sm transition-all duration-200 cursor-pointer ${
                      selectedApplication?.id === application.id ? 'bg-teal-50 border-l-4 border-teal-500 shadow-sm' : 'border-l-4 border-transparent'
                    }`}
                    onClick={() => {
                      logger.debug('📋 Application clicked:', application.candidate?.name || `${application.first_name} ${application.last_name}`);
                      setSelectedApplication(application);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedApplication(application);
                      }
                    }}
                    aria-label={`View application from ${application.candidate?.name || `${application.first_name} ${application.last_name}`} for ${application.job_listing?.title}`}
                  >
                    <div className="flex items-start space-x-4">
                      {/* Selection Checkbox */}
                      <div className="flex-shrink-0 pt-1">
                        <input
                          type="checkbox"
                          checked={selectedApplications.some(app => app.id === application.id)}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleSelectApplication(application, e.target.checked);
                          }}
                          className="rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                        />
                      </div>

                      {/* Candidate Avatar */}
                      <div className="flex-shrink-0">
                        <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                          <FiUser className="w-6 h-6 text-gray-600" />
                        </div>
                      </div>

                      {/* Application Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-0">
                          <h4 className="text-sm font-medium text-gray-900 truncate">
                            {application.candidate?.name || application.first_name + ' ' + application.last_name}
                          </h4>
                          <span className={`inline-flex items-center px-2 sm:px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadgeColor(application.status)} w-fit`}>
                            {getStatusIcon(application.status)}
                            <span className="ml-1 capitalize hidden sm:inline">{application.status}</span>
                            <span className="ml-1 capitalize sm:hidden">{application.status.substring(0, 8)}</span>
                          </span>
                        </div>
                        
                        <p className="text-xs sm:text-sm text-gray-600 mt-1 truncate">
                          {application.job_listing?.title}
                        </p>
                        
                        <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-4 mt-2 text-xs text-gray-500 gap-1 sm:gap-0">
                          <span>{formatDistanceToNow(new Date(application.applied_at))} ago</span>
                          {application.email && (
                            <span className="flex items-center truncate max-w-[200px]">
                              <FiMail className="w-3 h-3 mr-1 flex-shrink-0" />
                              <span className="truncate">{application.email}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* View Indicator - Hidden on mobile */}
                      <div className="hidden sm:flex flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 mr-2">
                        <FiEye className="w-4 h-4 text-gray-400" />
                      </div>

                      {/* Quick Actions */}
                      <div className="flex-shrink-0 flex flex-col sm:flex-row items-end sm:items-center gap-1 sm:gap-2">
                        {application.status === 'pending' && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStatusUpdate(application.id, 'reviewing');
                              }}
                              disabled={loadingActions[application.id]}
                              className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 min-h-[28px]"
                            >
                              <FiEye className="w-3 h-3 mr-1" />
                              <span className="hidden sm:inline">Review</span>
                              <span className="sm:hidden">✓</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStatusUpdate(application.id, 'rejected');
                              }}
                              disabled={loadingActions[application.id]}
                              className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 min-h-[28px]"
                            >
                              <FiX className="w-3 h-3 mr-1" />
                              <span className="hidden sm:inline">Reject</span>
                              <span className="sm:hidden">✗</span>
                            </button>
                          </>
                        )}
                        
                        {application.status === 'reviewing' && (
                          <>                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleScheduleInterview(application);
                              }}
                              disabled={loadingActions[application.id]}
                              className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-purple-700 bg-purple-100 hover:bg-purple-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 min-h-[28px]"
                            >
                              <FiCalendar className="w-3 h-3 mr-1" />
                              <span className="hidden sm:inline">Schedule</span>
                              <span className="sm:hidden">📅</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStatusUpdate(application.id, 'rejected');
                              }}
                              disabled={loadingActions[application.id]}
                              className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 min-h-[28px]"
                            >
                              <FiX className="w-3 h-3 mr-1" />
                              <span className="hidden sm:inline">Reject</span>
                              <span className="sm:hidden">✗</span>
                            </button>
                          </>
                        )}

                        {application.status === 'interview_scheduled' && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedApplication(application);
                              }}
                              className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 min-h-[28px]"
                            >
                              <FiCalendar className="w-3 h-3 mr-1" />
                              <span className="hidden sm:inline">View</span>
                              <span className="sm:hidden">👁</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStatusUpdate(application.id, 'offered');
                              }}
                              disabled={loadingActions[application.id]}
                              className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-green-700 bg-green-100 hover:bg-green-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 min-h-[28px]"
                            >
                              <FiCheck className="w-3 h-3 mr-1" />
                              <span className="hidden sm:inline">Offer</span>
                              <span className="sm:hidden">🎯</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStatusUpdate(application.id, 'rejected');
                              }}
                              disabled={loadingActions[application.id]}
                              className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 min-h-[28px]"
                            >
                              <FiX className="w-3 h-3 mr-1" />
                              <span className="hidden sm:inline">Reject</span>
                              <span className="sm:hidden">✗</span>
                            </button>
                          </>
                        )}
                        
                        {application.status === 'interviewed' && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedApplication(application);
                              }}
                              className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 min-h-[28px]"
                            >
                              <FiCalendar className="w-3 h-3 mr-1" />
                              <span className="hidden sm:inline">View</span>
                              <span className="sm:hidden">👁</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStatusUpdate(application.id, 'offered');
                              }}
                              disabled={loadingActions[application.id]}
                              className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-green-700 bg-green-100 hover:bg-green-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 min-h-[28px]"
                            >
                              <FiCheck className="w-3 h-3 mr-1" />
                              <span className="hidden sm:inline">Offer</span>
                              <span className="sm:hidden">🎯</span>
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStatusUpdate(application.id, 'rejected');
                              }}
                              disabled={loadingActions[application.id]}
                              className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 min-h-[28px]"
                            >
                              <FiX className="w-3 h-3 mr-1" />
                              <span className="hidden sm:inline">Reject</span>
                              <span className="sm:hidden">✗</span>
                            </button>
                          </>
                        )}

                        {application.status === 'offered' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStatusUpdate(application.id, 'hired');
                            }}
                            disabled={loadingActions[application.id]}
                            className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-emerald-700 bg-emerald-100 hover:bg-emerald-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 min-h-[28px]"
                          >
                            <FiCheck className="w-3 h-3 mr-1" />
                            <span className="hidden sm:inline">Hire</span>
                            <span className="sm:hidden">✅</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              </>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-3 border-t border-gray-200">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center">
                    <p className="text-sm text-gray-700">
                      Page {currentPage} of {totalPages}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
                    >
                      <span className="hidden sm:inline">Previous</span>
                      <span className="sm:hidden">←</span>
                    </button>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
                    >
                      <span className="hidden sm:inline">Next</span>
                      <span className="sm:hidden">→</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>        {/* Right Panel - Application Details */}
        <div className="xl:col-span-2">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 xl:sticky xl:top-6 max-h-none xl:max-h-[calc(100vh-2rem)] overflow-y-auto">
            {selectedApplication ? (
              <div className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0 mb-6">
                  <h3 className="text-base sm:text-lg font-medium text-gray-900">Application Details</h3>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadgeColor(selectedApplication.status)} w-fit`}>
                    {getStatusIcon(selectedApplication.status)}
                    <span className="ml-1 capitalize">{selectedApplication.status}</span>
                  </span>
                </div>                {/* Candidate Information */}
                <div className="space-y-6">
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                      <FiUser className="w-4 h-4 mr-2" />
                      Candidate Information
                    </h4>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      {/* Profile Header */}
                      <div className="flex items-start gap-4 mb-4">
                        {(selectedApplication.candidate?.profile_picture || selectedApplication.candidate?.profile_image) && (
                          <img 
                            src={formatImageUrl(selectedApplication.candidate.profile_picture || selectedApplication.candidate.profile_image)} 
                            alt="Profile" 
                            className="w-12 h-12 rounded-full object-cover border-2 border-gray-200 flex-shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          {/* Name and Experience Badge on same line */}
                          <div className="flex items-center justify-between gap-3 mb-1">
                            <h5 className="text-lg font-semibold text-gray-900 truncate">
                              {selectedApplication.candidate?.name || `${selectedApplication.first_name} ${selectedApplication.last_name}`}
                            </h5>
                            <ExperienceBadge 
                              experience={selectedApplication.candidate?.relevant_experience}
                              className="text-xs flex-shrink-0"
                            />
                          </div>
                          
                          {/* Headline from Profile */}
                          {selectedApplication.candidate?.headline && (
                            <p className="text-sm text-gray-600 italic">{selectedApplication.candidate.headline}</p>
                          )}
                        </div>
                      </div>
                      
                      {/* Contact Details Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      
                        {/* Email */}
                        {(selectedApplication.email || selectedApplication.candidate?.email) && (
                          <div className="flex items-center min-w-0">
                            <FiMail className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" />
                            <a href={`mailto:${selectedApplication.email || selectedApplication.candidate?.email}`} className="text-teal-600 hover:text-teal-500 truncate">
                              {selectedApplication.email || selectedApplication.candidate?.email}
                            </a>
                          </div>
                        )}
                        
                        {/* Phone */}
                        {(selectedApplication.phone || selectedApplication.candidate?.phone) && (
                          <div className="flex items-center">
                            <FiPhone className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" />
                            <a href={`tel:${selectedApplication.phone || selectedApplication.candidate?.phone}`} className="text-teal-600 hover:text-teal-500">
                              {selectedApplication.phone || selectedApplication.candidate?.phone}
                            </a>
                          </div>
                        )}
                        
                        {/* Location */}
                        {(selectedApplication.current_location || selectedApplication.candidate?.location) && (
                          <div className="flex items-center min-w-0">
                            <FiMapPin className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" />
                            <span className="truncate">{selectedApplication.current_location || selectedApplication.candidate?.location}</span>
                          </div>
                        )}
                        
                        {/* LinkedIn */}
                        {(selectedApplication.linkedin_url || selectedApplication.candidate?.linkedin_url) && (
                          <div className="flex items-center min-w-0">
                            <svg className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                            </svg>
                            <a href={selectedApplication.linkedin_url || selectedApplication.candidate?.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-500 truncate">
                              LinkedIn
                            </a>
                          </div>
                        )}

                        {/* Portfolio/Website */}
                        {(selectedApplication.portfolio_url || selectedApplication.candidate?.portfolio_url || selectedApplication.candidate?.website) && (
                          <div className="flex items-center min-w-0">
                            <FiGlobe className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" />
                            <a href={selectedApplication.portfolio_url || selectedApplication.candidate?.portfolio_url || selectedApplication.candidate?.website} target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:text-teal-500 truncate">
                              Portfolio
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>{/* Job Information */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                      <FiBriefcase className="w-4 h-4 mr-2" />
                      Job Information
                    </h4>
                    <div className="space-y-3 text-sm bg-gray-50 p-4 rounded-lg">
                      <div>
                        <span className="font-medium text-gray-700">Position:</span> 
                        <span className="ml-2">{selectedApplication.job_listing?.title}</span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Company:</span> 
                        <span className="ml-2">{selectedApplication.job_listing?.company?.name}</span>
                      </div>
                      <div className="flex items-center">
                        <FiCalendar className="w-4 h-4 mr-2 text-gray-400" />
                        <span className="font-medium text-gray-700">Applied:</span> 
                        <span className="ml-2">{formatDistanceToNow(new Date(selectedApplication.applied_at))} ago</span>
                      </div>
                      {selectedApplication.status_updated_at && (
                        <div className="flex items-center">
                          <FiClock className="w-4 h-4 mr-2 text-gray-400" />
                          <span className="font-medium text-gray-700">Last Updated:</span> 
                          <span className="ml-2">{formatDistanceToNow(new Date(selectedApplication.status_updated_at))} ago</span>
                        </div>
                      )}
                    </div>
                  </div>                  {/* Professional Information */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                      <FiTrendingUp className="w-4 h-4 mr-2" />
                      Professional Background
                    </h4>
                    <div className="space-y-3 text-sm bg-gray-50 p-4 rounded-lg">
                      {/* Current Role from Application or Profile */}
                      {(selectedApplication.current_job_title || selectedApplication.candidate?.current_job_title) && (
                        <div>
                          <span className="font-medium text-gray-700">Current Role:</span>
                          <div className="mt-1 text-gray-900">
                            {selectedApplication.current_job_title || selectedApplication.candidate?.current_job_title}
                            {(selectedApplication.current_company || selectedApplication.candidate?.current_company) && 
                              ` at ${selectedApplication.current_company || selectedApplication.candidate?.current_company}`}
                          </div>
                        </div>
                      )}
                      
                      {/* Experience Information */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {(selectedApplication.total_experience || selectedApplication.relevant_experience || selectedApplication.candidate?.relevant_experience || selectedApplication.candidate?.total_experience_years) && (
                          <div>
                            <span className="font-medium text-gray-700">Total Experience:</span>
                            <div className="mt-1">
                              {selectedApplication.total_experience || 
                               selectedApplication.relevant_experience || 
                               selectedApplication.candidate?.relevant_experience || 
                               `${selectedApplication.candidate?.total_experience_years} years`}
                            </div>
                          </div>
                        )}
                        
                        {(selectedApplication.current_salary || selectedApplication.candidate?.current_salary) && (
                          <div>
                            <span className="font-medium text-gray-700">Current Salary:</span>
                            <div className="mt-1">
                              {selectedApplication.salary_currency || 'INR'} {(selectedApplication.current_salary || selectedApplication.candidate?.current_salary)?.toLocaleString()}
                            </div>
                          </div>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {(selectedApplication.work_type_preference || selectedApplication.candidate?.work_type_preference) && (
                          <div>
                            <span className="font-medium text-gray-700">Work Preference:</span>
                            <div className="mt-1 capitalize">{selectedApplication.work_type_preference || selectedApplication.candidate?.work_type_preference}</div>
                          </div>
                        )}
                        
                        {(selectedApplication.notice_period || selectedApplication.candidate?.notice_period) && (
                          <div>
                            <span className="font-medium text-gray-700">Notice Period:</span>
                            <div className="mt-1">{selectedApplication.notice_period || selectedApplication.candidate?.notice_period}</div>
                          </div>
                        )}
                      </div>
                      
                      {/* Career Preferences from Profile */}
                      {(selectedApplication.candidate?.desired_job_title || selectedApplication.candidate?.desired_salary || selectedApplication.candidate?.desired_location) && (
                        <div className="pt-3 border-t border-gray-200">
                          <span className="font-medium text-gray-700 block mb-2">Career Preferences:</span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {selectedApplication.candidate?.desired_job_title && (
                              <div>
                                <span className="text-xs text-gray-500">Preferred Job Title:</span>
                                <div className="text-sm">{selectedApplication.candidate.desired_job_title}</div>
                              </div>
                            )}
                            {selectedApplication.candidate?.desired_salary && (
                              <div>
                                <span className="text-xs text-gray-500">Expected Salary (Annual):</span>
                                <div className="text-sm">₹{selectedApplication.candidate.desired_salary.toLocaleString()}</div>
                              </div>
                            )}
                            {selectedApplication.candidate?.desired_location && (
                              <div>
                                <span className="text-xs text-gray-500">Preferred Work Location:</span>
                                <div className="text-sm">{selectedApplication.candidate.desired_location}</div>
                              </div>
                            )}
                            {selectedApplication.candidate?.availability && (
                              <div>
                                <span className="text-xs text-gray-500">Availability:</span>
                                <div className="text-sm capitalize">{selectedApplication.candidate.availability}</div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>                  {/* Availability */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                      <FiClock className="w-4 h-4 mr-2" />
                      Availability
                    </h4>
                    <div className="space-y-3 text-sm bg-gray-50 p-4 rounded-lg">
                      {(selectedApplication.willing_to_relocate !== undefined || selectedApplication.candidate?.willing_to_relocate !== undefined) && (
                        <div>
                          <span className="font-medium text-gray-700">Willing to Relocate:</span>
                          <span className={`ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            (selectedApplication.willing_to_relocate || selectedApplication.candidate?.willing_to_relocate)
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {(selectedApplication.willing_to_relocate || selectedApplication.candidate?.willing_to_relocate) ? 'Yes' : 'No'}
                          </span>
                        </div>
                      )}
                      
                      {(selectedApplication.visa_status || selectedApplication.candidate?.visa_status) && (
                        <div>
                          <span className="font-medium text-gray-700">Visa Status:</span>
                          <div className="mt-1 capitalize">{(selectedApplication.visa_status || selectedApplication.candidate?.visa_status)?.replace('_', ' ')}</div>
                        </div>
                      )}
                    </div>
                  </div>                  

                  {/* Skills & Strengths */}
                  {(() => {
                    let strengths: string[] = [];
                    if (selectedApplication.key_strengths) {
                      if (Array.isArray(selectedApplication.key_strengths)) {
                        strengths = selectedApplication.key_strengths;
                      } else if (typeof selectedApplication.key_strengths === 'string') {
                        try {
                          const parsed = JSON.parse(selectedApplication.key_strengths as string);
                          strengths = Array.isArray(parsed) ? parsed as string[] : [selectedApplication.key_strengths as string];
                        } catch {
                          strengths = selectedApplication.key_strengths.split(',').map((s: string) => s.trim());
                        }
                      }
                    }
                    
                    return strengths.length > 0 ? (
                      <div>
                        <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                          <FiStar className="w-4 h-4 mr-2" />
                          Key Strengths
                        </h4>
                        <div className="bg-gray-50 p-4 rounded-lg">
                          {/* Key Strengths from Application */}
                          <div>
                            <span className="text-xs font-medium text-gray-600 mb-2 block">Key Strengths (From Application)</span>
                            <div className="flex flex-wrap gap-1 sm:gap-2">
                              {strengths.map((strength: string, index: number) => (
                                <span 
                                  key={index}
                                  className="inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs font-medium bg-teal-100 text-teal-700"
                                >
                                  {strength}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null;
                  })()}

                  {/* Skills & Endorsements */}
                  {selectedApplication.candidate?.skills && selectedApplication.candidate.skills.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                        <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Skills & Endorsements
                      </h4>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex flex-wrap gap-1 sm:gap-2">
                          {selectedApplication.candidate.skills.map((skill: any, index: number) => (
                            <span 
                              key={skill.id || index}
                              className="inline-flex items-center px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-medium bg-blue-100 text-blue-800 border border-blue-200"
                            >
                              <span className="truncate max-w-[100px] sm:max-w-none">{skill.name}</span>
                              {skill.level && (
                                <span className="ml-1 sm:ml-2 text-xs bg-blue-200 text-blue-700 px-1 sm:px-2 py-0.5 rounded-full">
                                  {skill.level}
                                </span>
                              )}
                              {skill.years_of_experience && (
                                <span className="ml-1 sm:ml-2 text-xs bg-blue-200 text-blue-700 px-1 sm:px-2 py-0.5 rounded-full">
                                  {skill.years_of_experience}y
                                </span>
                              )}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Education Background */}
                  {selectedApplication.candidate?.educations && selectedApplication.candidate.educations.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                        </svg>
                        Education Background
                      </h4>
                      <div className="space-y-3">
                        {selectedApplication.candidate.educations.map((education: any, index: number) => (
                          <div key={education.id || index} className="bg-gray-50 p-4 rounded-lg">
                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-2">
                              <div className="flex-1">
                                <h5 className="text-sm font-medium text-gray-900">{education.degree}</h5>
                                <p className="text-sm text-gray-600">{education.institution}</p>
                                {education.field_of_study && (
                                  <p className="text-xs text-gray-500">{education.field_of_study}</p>
                                )}
                              </div>
                              <div className="text-xs text-gray-500 sm:text-right">
                                {education.start_date && new Date(education.start_date).getFullYear()} - {education.end_date && new Date(education.end_date).getFullYear()}
                              </div>
                            </div>
                            {education.description && (
                              <p className="text-sm text-gray-700 mt-2">{education.description}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Work Experience */}
                  {selectedApplication.candidate?.experiences && selectedApplication.candidate.experiences.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                        <FiBriefcase className="w-4 h-4 mr-2" />
                        Work Experience
                      </h4>
                      <div className="space-y-3">
                        {selectedApplication.candidate.experiences.map((experience: any, index: number) => (
                          <div key={experience.id || index} className="bg-gray-50 p-4 rounded-lg">
                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-2">
                              <div className="flex-1">
                                <h5 className="text-sm font-medium text-gray-900">{experience.title}</h5>
                                <p className="text-sm text-gray-600">{experience.company}</p>
                                {experience.location && (
                                  <p className="text-xs text-gray-500 flex items-center mt-1">
                                    <FiMapPin className="w-3 h-3 mr-1 flex-shrink-0" />
                                    <span className="truncate">{experience.location}</span>
                                  </p>
                                )}
                              </div>
                              <div className="text-xs text-gray-500 sm:text-right">
                                <div>
                                  {experience.start_date && new Date(experience.start_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} - {
                                    experience.is_current 
                                      ? 'Present' 
                                      : experience.end_date && new Date(experience.end_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
                                  }
                                </div>
                                {experience.is_current && (
                                  <span className="mt-1 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                    Current
                                  </span>
                                )}
                              </div>
                            </div>
                            {experience.description && (
                              <p className="text-sm text-gray-700 mt-2">{experience.description}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Profile Summary/About */}
                  {selectedApplication.candidate?.about && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                        <FiInfo className="w-4 h-4 mr-2" />
                        Profile Summary
                      </h4>
                      <div className="text-sm text-gray-700 bg-gray-50 p-4 rounded-lg break-words">
                        {selectedApplication.candidate.about}
                      </div>
                    </div>
                  )}

                  {/* Motivation Letter */}
                  {selectedApplication.motivation_letter && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                        <FiHeart className="w-4 h-4 mr-2" />
                        Motivation Letter
                      </h4>
                      <div className="text-sm text-gray-700 bg-gray-50 p-4 rounded-lg break-words">
                        {selectedApplication.motivation_letter}
                      </div>
                    </div>
                  )}

                  {/* Cover Letter */}
                  {selectedApplication.cover_letter && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                        <FiFileText className="w-4 h-4 mr-2" />
                        Cover Letter
                      </h4>
                      <div className="text-sm text-gray-700 bg-gray-50 p-4 rounded-lg break-words">
                        {selectedApplication.cover_letter}
                      </div>
                    </div>
                  )}                  {/* Company Questions & Answers */}
                  {selectedApplication.answers && selectedApplication.answers.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                        <FiMessageSquare className="w-4 h-4 mr-2" />
                        Company Questions
                      </h4>
                      <div className="space-y-4">
                        {selectedApplication.answers.map((answer: any, index: number) => (
                          <div key={answer.id || index} className="bg-gray-50 p-4 rounded-lg">
                            <div className="text-sm font-medium text-gray-700 mb-2 break-words">
                              {answer.question_text}
                            </div>
                            <div className="text-sm text-gray-900 break-words">
                              {answer.answer}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Documents & Files */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                      <FiPaperclip className="w-4 h-4 mr-2" />
                      Documents & Files
                    </h4>
                    <div className="space-y-3 bg-gray-50 p-4 rounded-lg">
                      {selectedApplication.resume_url && (
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 bg-white rounded border">
                          <div className="flex items-center flex-1 min-w-0">
                            <FiFile className="w-4 sm:w-5 h-4 sm:h-5 mr-2 sm:mr-3 text-red-500 flex-shrink-0" />
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-gray-900 truncate">Resume</div>
                              <div className="text-xs text-gray-500">PDF Document</div>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              // Get candidate ID and name for the download
                              const candidateId = selectedApplication.candidate?.id || selectedApplication.candidate_id;
                              const candidateName = selectedApplication.candidate?.name || 
                                `${selectedApplication.first_name || ''}_${selectedApplication.last_name || ''}`;
                              
                              if (candidateId) {
                                handleResumeDownload(candidateId, candidateName);
                              } else {
                                // Fallback to file URL if no candidate ID
                                const fileName = selectedApplication.resume_filename || (() => {
                                  return getFormattedFileName(candidateName, 'Resume');
                                })();
                                
                                if (selectedApplication.resume_url) {
                                  handleFileDownload(selectedApplication.resume_url, fileName);
                                }
                              }
                            }}
                            className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md text-sm text-gray-700 bg-white hover:bg-gray-50 transition-colors flex-shrink-0"
                          >
                            <FiDownload className="w-4 h-4 mr-1.5" />
                            Download
                          </button>
                        </div>
                      )}
                      {selectedApplication.cover_letter_file_url && (
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 bg-white rounded border">
                          <div className="flex items-center flex-1 min-w-0">
                            <FiFile className="w-4 sm:w-5 h-4 sm:h-5 mr-2 sm:mr-3 text-blue-500 flex-shrink-0" />
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-gray-900 truncate">Cover Letter</div>
                              <div className="text-xs text-gray-500">Document</div>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              const candidateName = selectedApplication.candidate?.name || 
                                `${selectedApplication.first_name || ''}_${selectedApplication.last_name || ''}`;
                              const fileName = getFormattedFileName(candidateName, 'Cover_Letter');
                              const candidateId = selectedApplication.candidate?.id || selectedApplication.candidate_id;
                              
                              if (selectedApplication.cover_letter_file_url) {
                                handleFileDownload(selectedApplication.cover_letter_file_url, fileName, candidateId);
                              }
                            }}
                            className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md text-sm text-gray-700 bg-white hover:bg-gray-50 transition-colors flex-shrink-0"
                          >
                            <FiDownload className="w-4 h-4 mr-1.5" />
                            Download
                          </button>
                        </div>
                      )}                      {(() => {
                        let additionalFiles: string[] = [];
                        if (selectedApplication.additional_files_urls) {
                          if (Array.isArray(selectedApplication.additional_files_urls)) {
                            additionalFiles = selectedApplication.additional_files_urls;
                          } else if (typeof selectedApplication.additional_files_urls === 'string') {
                            try {
                              const parsed = JSON.parse(selectedApplication.additional_files_urls);
                              additionalFiles = Array.isArray(parsed) ? parsed as string[] : [selectedApplication.additional_files_urls];
                            } catch {
                              additionalFiles = [selectedApplication.additional_files_urls];
                            }
                          }
                        }
                        
                        return additionalFiles.length > 0 ? (
                          <div>
                            <div className="text-sm font-medium text-gray-700 mb-2">Additional Documents</div>
                            {additionalFiles.map((fileUrl: string, index: number) => (
                              <div key={index} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 bg-white rounded border mb-2">
                                <div className="flex items-center flex-1 min-w-0">
                                  <FiFile className="w-4 sm:w-5 h-4 sm:h-5 mr-2 sm:mr-3 text-green-500 flex-shrink-0" />
                                  <div className="min-w-0">
                                    <div className="text-sm font-medium text-gray-900 truncate">
                                      {fileUrl.split('/').pop() || `Document ${index + 1}`}
                                    </div>
                                    <div className="text-xs text-gray-500">Additional File</div>
                                  </div>
                                </div>
                                <button
                                  onClick={() => {
                                    const fileName = fileUrl.split('/').pop() || `Document_${index + 1}`;
                                    const candidateId = selectedApplication.candidate?.id || selectedApplication.candidate_id;
                                    handleFileDownload(fileUrl, fileName, candidateId);
                                  }}
                                  className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md text-sm text-gray-700 bg-white hover:bg-gray-50 transition-colors flex-shrink-0"
                                >
                                  <FiDownload className="w-4 h-4 mr-1.5" />
                                  Download
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : null;
                      })()}

                      {(() => {
                        const hasDocuments = selectedApplication.resume_url || 
                                           selectedApplication.cover_letter_file_url || 
                                           (selectedApplication.additional_files_urls && 
                                            ((Array.isArray(selectedApplication.additional_files_urls) && selectedApplication.additional_files_urls.length > 0) ||
                                             (typeof selectedApplication.additional_files_urls === 'string' && selectedApplication.additional_files_urls.length > 0)));
                        
                        return !hasDocuments ? (
                          <div className="text-sm text-gray-500 text-center py-4">
                            No documents uploaded
                          </div>
                        ) : null;
                      })()}
                    </div>
                  </div>

                  {/* Additional Information */}
                  {(selectedApplication.additional_notes || selectedApplication.referral_source) && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 mb-3 flex items-center">
                        <FiInfo className="w-4 h-4 mr-2" />
                        Additional Information
                      </h4>
                      <div className="space-y-3 text-sm bg-gray-50 p-4 rounded-lg">
                        {selectedApplication.referral_source && (
                          <div>
                            <span className="font-medium text-gray-700">How did you hear about us:</span>
                            <div className="mt-1 break-words">{selectedApplication.referral_source}</div>
                          </div>
                        )}
                        {selectedApplication.additional_notes && (
                          <div>
                            <span className="font-medium text-gray-700">Additional Notes:</span>
                            <div className="mt-1 break-words">{selectedApplication.additional_notes}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="pt-4 border-t border-gray-200">
                    <h4 className="text-sm font-medium text-gray-900 mb-3">Actions</h4>
                    <div className="space-y-2">
                      {selectedApplication.status === 'pending' && (
                        <div className="flex flex-col sm:flex-row gap-2 sm:gap-2">
                          <button
                            onClick={() => handleStatusUpdate(selectedApplication.id, 'reviewing')}
                            disabled={loadingActions[selectedApplication.id]}
                            className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 min-h-[40px] touch-manipulation"
                          >
                            <FiEye className="w-4 h-4 mr-2" />
                            Start Review
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(selectedApplication.id, 'rejected')}
                            disabled={loadingActions[selectedApplication.id]}
                            className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 min-h-[40px] touch-manipulation"
                          >
                            <FiX className="w-4 h-4 mr-2" />
                            Reject
                          </button>
                        </div>
                      )}                      {selectedApplication.status === 'reviewing' && (
                        <div className="flex flex-col sm:flex-row gap-2 sm:gap-2">
                          <button
                            onClick={() => handleScheduleInterview(selectedApplication)}
                            disabled={loadingActions[selectedApplication.id]}
                            className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 min-h-[40px] touch-manipulation"
                          >
                            <FiCalendar className="w-4 h-4 mr-2" />
                            Schedule Interview
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(selectedApplication.id, 'rejected')}
                            disabled={loadingActions[selectedApplication.id]}
                            className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 min-h-[40px] touch-manipulation"
                          >
                            <FiX className="w-4 h-4 mr-2" />
                            Reject
                          </button>
                        </div>
                      )}
                      
                      {selectedApplication.status === 'interview_scheduled' && (
                        <div className="flex flex-col sm:flex-row gap-2 sm:gap-2">
                          <button
                            onClick={() => handleStatusUpdate(selectedApplication.id, 'offered')}
                            disabled={loadingActions[selectedApplication.id]}
                            className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 min-h-[40px] touch-manipulation"
                          >
                            <FiCheck className="w-4 h-4 mr-2" />
                            Make Offer
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(selectedApplication.id, 'rejected')}
                            disabled={loadingActions[selectedApplication.id]}
                            className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 min-h-[40px] touch-manipulation"
                          >
                            <FiX className="w-4 h-4 mr-2" />
                            Reject
                          </button>
                        </div>
                      )}

                      {selectedApplication.status === 'interviewed' && (
                        <div className="flex flex-col sm:flex-row gap-2 sm:gap-2">
                          <button
                            onClick={() => handleStatusUpdate(selectedApplication.id, 'offered')}
                            disabled={loadingActions[selectedApplication.id]}
                            className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 min-h-[40px] touch-manipulation"
                          >
                            <FiCheck className="w-4 h-4 mr-2" />
                            Make Offer
                          </button>
                          <button
                            onClick={() => handleStatusUpdate(selectedApplication.id, 'rejected')}
                            disabled={loadingActions[selectedApplication.id]}
                            className="flex-1 inline-flex justify-center items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 min-h-[40px] touch-manipulation"
                          >
                            <FiX className="w-4 h-4 mr-2" />
                            Reject
                          </button>
                        </div>
                      )}

                      {selectedApplication.status === 'offered' && (
                        <button
                          onClick={() => handleStatusUpdate(selectedApplication.id, 'hired')}
                          disabled={loadingActions[selectedApplication.id]}
                          className="w-full inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50 min-h-[40px] touch-manipulation"
                        >
                          <FiCheck className="w-4 h-4 mr-2" />
                          Mark as Hired
                        </button>
                      )}                    </div>
                  </div>

                  {/* Interview Management for interviewed applications */}
                  {selectedApplication.status === 'interviewed' && (
                    <div className="mt-6">                      <InterviewManagement 
                        application={selectedApplication}
                        onInterviewUpdate={loadApplications}
                      />
                    </div>
                  )}
                </div>
              </div>) : (
              <div className="text-center p-6">
                <FiUser className="w-10 sm:w-12 h-10 sm:h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No Application Selected</h3>
                <p className="text-sm sm:text-base text-gray-600">
                  <span className="hidden sm:inline">Select an application from the list to view details and take actions.</span>
                  <span className="sm:hidden">Tap an application to view details.</span>
                </p>
              </div>
            )}          </div>
        </div>
      </div>      {/* Interview Scheduling Modal */}
      {isInterviewModalOpen && applicationToSchedule && (
        <InterviewSchedulingModal
          isOpen={isInterviewModalOpen}
          onClose={() => {
            setIsInterviewModalOpen(false);
            setApplicationToSchedule(null);
          }}
          application={applicationToSchedule}
          onInterviewScheduled={handleInterviewScheduled}
        />
      )}      {/* Bulk Actions Toolbar */}
      {selectedApplications.length > 0 && !isInterviewModalOpen && !showDownloadModal && (
        <BulkApplicationActions
          selectedApplications={selectedApplications}
          onApplicationsUpdated={handleBulkApplicationsUpdated}
          onSelectionCleared={handleBulkSelectionCleared}
          onScheduleInterview={handleBulkScheduleInterview}
        />
      )}
      
      {/* Download Confirmation Modal */}
      {showDownloadModal && downloadOptions && downloadingApplication && (
        <DownloadConfirmationModal
          isOpen={showDownloadModal}
          onClose={() => setShowDownloadModal(false)}
          onConfirm={confirmDownload}
          candidateName={
            (downloadingApplication.candidate && (downloadingApplication.candidate as any).name) ||
            downloadingApplication.first_name + ' ' + downloadingApplication.last_name ||
            'candidate'
          }
          downloadType={downloadOptions.download_type}
          pointsCost={downloadOptions.points_required}
          remainingFreeDownloads={downloadOptions.remaining_free_downloads}
          experienceLevel={(downloadingApplication.candidate && (downloadingApplication.candidate as any).relevant_experience)}
          isAlreadyDownloaded={downloadOptions.already_downloaded}
          toastMessage={downloadOptions.toast_message}
        />
      )}
    </div>
  );
};

export default CompanyApplicationsManager;
