'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import { JobApplicationService } from '@/app/services/jobs';
import { JobApplication } from '@/app/user/types/jobs';
import { FiUser, FiEye, FiCheck, FiX, FiClock, FiMail, FiPhone, FiDownload, FiFilter } from 'react-icons/fi';
import ApplicationDetailModal from './components/ApplicationDetailModal';
import resumeDownloadService from '@/services/resumeDownloadService';
import ExperienceBadge from '@/components/ExperienceBadge';
import DownloadConfirmationModal from '@/components/DownloadConfirmationModal';
import RechargeWalletModal from '@/components/RechargeWalletModal';
import { showInsufficientBalanceToast } from '@/components/InsufficientBalanceToast';
import { useWallet } from '@/hooks/useWallet';

interface ApplicationsPageProps {
  jobId?: string;
}

function CompanyApplicationsPage() {
  const router = useRouter();
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loadingActions, setLoadingActions] = useState<{ [key: number]: boolean }>({});
  const [selectedApplication, setSelectedApplication] = useState<JobApplication | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [downloadingResumes, setDownloadingResumes] = useState<{ [key: number]: boolean }>({});
  
  // Download confirmation modal state
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [downloadOptions, setDownloadOptions] = useState<any>(null);
  const [downloadingApplication, setDownloadingApplication] = useState<JobApplication | null>(null);

  // Recharge wallet modal state
  const [showRechargeModal, setShowRechargeModal] = useState(false);
  const [requiredPoints, setRequiredPoints] = useState(0);

  // Get wallet data
  const { data: walletData, refetch: refetchWallet } = useWallet();

  useEffect(() => {
    loadApplications();
  }, [statusFilter]);

  const loadApplications = async () => {
    try {
      setLoading(true);
      const filters = {
        status: statusFilter === 'all' ? undefined : statusFilter,
      };

      logger.debug('🔄 Loading applications with filters:', filters);
      logger.debug('🔄 JobId parameter:', jobId);
      logger.debug('🔄 Status filter:', statusFilter);
      logger.debug('🔄 About to call JobApplicationService.getJobApplications');

      const result = await JobApplicationService.getJobApplications(
        0,
        filters
      );
      
      logger.debug('✅ Applications API response:', result);
      logger.debug('✅ Applications count:', result.data?.length || 0);
      logger.debug('✅ Response structure:', JSON.stringify(result, null, 2));
      
      setApplications(result.data);
    } catch (err) {
      logger.error('💥 Error loading applications:', err);
      setError('Failed to load applications');
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };
  
  const openApplicationDetails = (application: JobApplication) => {
    setSelectedApplication(application);
    setIsModalOpen(true);
  };

  const handleStatusUpdate = async (applicationId: number, newStatus: "pending" | "reviewing" | "interview_scheduled" | "interviewed" | "offered" | "hired" | "rejected") => {
    try {
      setLoadingActions(prev => ({ ...prev, [applicationId]: true }));
      const notes = `Status updated to ${newStatus} by employer via company applications page`;
      await JobApplicationService.updateApplicationStatus(applicationId, newStatus, notes);

      // Update local state
      setApplications(prev =>
        prev.map(app =>
          app.id === applicationId
            ? { ...app, status: newStatus }
            : app
        )
      );

      toast.success(`Application ${newStatus} successfully`);
    } catch (error) {
      logger.error('Error updating application status:', error);
      toast.error('Failed to update application status');
    } finally {
      setLoadingActions(prev => ({ ...prev, [applicationId]: false }));
    }
  };

  const handleScheduleInterview = async (applicationId: number) => {
    // TODO: Implement interview scheduling modal
    toast.success('Interview scheduling coming soon!');
  };

  const handleResumeDownload = async (application: JobApplication) => {
    const candidateId = (application.candidate as any)?.id || application.candidate_id;
    const applicationId = application.id;
    
    if (!candidateId || !application.resume_url) {
      logger.error('Missing candidate ID or resume URL');
      toast.error('Resume not available for download');
      return;
    }

    try {
      logger.debug('🔽 Starting wallet-integrated resume download for candidate:', candidateId);
      
      // First check download options with fresh data (force refresh to avoid cache issues)
      logger.debug('📊 Getting fresh download options for candidate:', candidateId);
      const options = await resumeDownloadService.getDownloadOptions(candidateId);
      logger.debug('📊 Download options received:', options.data);
      
      // Show toast message if already downloaded
      if (options.data.already_downloaded && options.data.toast_message) {
        toast.success(options.data.toast_message, { duration: 4000, icon: 'ℹ️' });
      }

      // Store options and show modal instead of window.confirm
      setDownloadOptions(options.data);
      setDownloadingApplication(application);
      setShowDownloadModal(true);

    } catch (error: any) {
      logger.error('💥 Resume download failed:', error);
      
      // Check if this is an insufficient balance error
      if (error.message && error.message.toLowerCase().includes('insufficient')) {
        const pointsNeeded = 0; // We don't have points info at this stage
        const currentBalance = walletData?.balance || 0;
        
        showInsufficientBalanceToast(
          () => {
            setRequiredPoints(pointsNeeded);
            setShowRechargeModal(true);
          },
          {
            pointsNeeded,
            currentBalance,
            duration: 8000,
          }
        );
      } else {
        toast.error(error.message || 'Failed to load download options. Please try again.');
      }
    }
  };

  // Function to handle recharge completion
  const handleRechargeComplete = async () => {
    // Refresh wallet data
    await refetchWallet();
    
    // Show success message
    toast.success('Wallet recharged successfully! You can now proceed with the download.', {
      duration: 4000,
      icon: '⚡',
    });
    
    // If there was a pending download, retry it
    if (downloadingApplication) {
      setTimeout(() => {
        handleResumeDownload(downloadingApplication);
      }, 1000);
    }
  };

  // Function to confirm and proceed with download
  const confirmDownload = async () => {
    if (!downloadingApplication) return;
    
    const candidateId = (downloadingApplication.candidate as any)?.id || downloadingApplication.candidate_id;
    const applicationId = downloadingApplication.id;
    
    try {
      setDownloadingResumes(prev => ({ ...prev, [applicationId]: true }));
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
        const candidateName = (downloadingApplication.candidate as any)?.name || downloadingApplication.first_name + ' ' + downloadingApplication.last_name || 'candidate';
        const filename = `${candidateName.replace(/[^a-zA-Z0-9]/g, '_')}_resume.pdf`;
        await resumeDownloadService.downloadFile(result.data.resume_url, filename);
        
        logger.debug('✅ Resume download completed successfully');
      } else {
        toast.error(result.message || 'Failed to download resume');
      }
      
    } catch (error: any) {
      logger.error('💥 Resume download failed:', error);
      
      // Check if this is an insufficient balance error
      if (error.message && error.message.toLowerCase().includes('insufficient')) {
        // Extract points needed from error message or use downloadOptions
        const pointsNeeded = downloadOptions?.points_required || 0;
        const currentBalance = walletData?.balance || 0;
        
        showInsufficientBalanceToast(
          () => {
            setRequiredPoints(pointsNeeded);
            setShowRechargeModal(true);
          },
          {
            pointsNeeded,
            currentBalance,
            duration: 8000,
          }
        );
      } else {
        toast.error(error.message || 'Failed to download resume. Please try again.');
      }
    } finally {
      setDownloadingResumes(prev => ({ ...prev, [applicationId]: false }));
      setDownloadingApplication(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusColors = {
      pending: 'bg-yellow-100 text-yellow-800',
      reviewing: 'bg-blue-100 text-blue-800',
      interviewed: 'bg-purple-100 text-purple-800',
      hired: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      withdrawn: 'bg-gray-100 text-gray-800'
    };

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[status as keyof typeof statusColors] || statusColors.pending
        }`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Header />
        <EmployeeHeader />
        <SubHeader />
        <main className="flex-grow py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Loading applications...</p>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Header />
        <EmployeeHeader />
        <SubHeader />
        <main className="flex-grow py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-red-50 border border-red-200 rounded-lg p-6">
              <h3 className="text-lg font-medium text-red-800">Error Loading Applications</h3>
              <p className="mt-2 text-red-700">{error}</p>
              <button
                onClick={loadApplications}
                className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Retry
              </button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <main className="flex-grow py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6 mb-6 sm:mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
              <div className="mb-4 sm:mb-0">
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Application Management</h1>
                <p className="mt-1 sm:mt-2 text-gray-600 text-sm sm:text-base">Review and manage candidate applications</p>
              </div>
              <div className="flex items-center space-x-2">
                <FiFilter className="w-4 h-4 text-gray-500" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full sm:w-auto px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                >
                  <option value="all">All Applications</option>
                  <option value="pending">Pending</option>
                  <option value="reviewing">Reviewing</option>
                  <option value="interviewed">Interviewed</option>
                  <option value="hired">Hired</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>
          </div>

          {/* Applications List */}
          {applications.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 sm:p-8 text-center">
              <FiUser className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">No applications yet</h3>
              <p className="text-gray-600 text-sm sm:text-base">Applications will appear here once candidates start applying to your jobs.</p>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              {/* Mobile Card Layout */}
              <div className="block md:hidden">
                <div className="divide-y divide-gray-200">
                  {applications.map((application) => (
                    <div key={application.id} className="p-4 space-y-3">
                      {/* Candidate Info */}
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                            <FiUser className="w-5 h-5 text-gray-600" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 truncate">
                            {application.candidate?.name || 'Anonymous'}
                          </div>
                          <div className="text-xs text-gray-500 truncate">
                            {application.candidate?.email}
                          </div>
                        </div>
                        <div className="flex-shrink-0">
                          {getStatusBadge(application.status)}
                        </div>
                      </div>

                      {/* Job and Date Info */}
                      <div className="space-y-1">
                        <div className="text-sm text-gray-900 font-medium">
                          {application.job_listing?.title || 'Job Title'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {application.job_listing?.location || 'Location'}
                        </div>
                        <div className="text-xs text-gray-500">
                          Applied: {formatDate(application.created_at)}
                        </div>
                      </div>

                      {/* Experience Badge */}
                      <div>
                        <ExperienceBadge 
                          experience={application.candidate?.relevant_experience}
                          className="text-xs"
                        />
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2 pt-2">
                        <button
                          onClick={() => openApplicationDetails(application)}
                          className="flex-1 inline-flex items-center justify-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
                        >
                          <FiEye className="w-4 h-4 mr-1" />
                          View
                        </button>
                        <button
                          onClick={() => handleDownloadClick(application)}
                          disabled={downloadingResumes[application.id]}
                          className="flex-1 inline-flex items-center justify-center px-3 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:opacity-50"
                        >
                          {downloadingResumes[application.id] ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-1"></div>
                          ) : (
                            <FiDownload className="w-4 h-4 mr-1" />
                          )}
                          Resume
                        </button>
                      </div>

                      {/* Status Update Actions */}
                      <div className="flex flex-wrap gap-1 pt-2">
                        {application.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleStatusUpdate(application.id, 'reviewing')}
                              disabled={loadingActions[application.id]}
                              className="px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 disabled:opacity-50"
                            >
                              Review
                            </button>
                            <button
                              onClick={() => handleStatusUpdate(application.id, 'rejected')}
                              disabled={loadingActions[application.id]}
                              className="px-2 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {application.status === 'reviewing' && (
                          <>
                            <button
                              onClick={() => handleStatusUpdate(application.id, 'interviewed')}
                              disabled={loadingActions[application.id]}
                              className="px-2 py-1 bg-purple-600 text-white text-xs rounded hover:bg-purple-700 disabled:opacity-50"
                            >
                              Interviewed
                            </button>
                            <button
                              onClick={() => handleStatusUpdate(application.id, 'hired')}
                              disabled={loadingActions[application.id]}
                              className="px-2 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 disabled:opacity-50"
                            >
                              Hire
                            </button>
                            <button
                              onClick={() => handleStatusUpdate(application.id, 'rejected')}
                              disabled={loadingActions[application.id]}
                              className="px-2 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Desktop Table Layout */}
              <div className="hidden md:block overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Candidate
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Job Position
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Applied Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {applications.map((application) => (
                      <tr key={application.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10">
                              <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                                <FiUser className="w-5 h-5 text-gray-600" />
                              </div>
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">
                                {application.candidate?.name || 'Anonymous'}
                              </div>
                              <div className="text-sm text-gray-500 flex items-center space-x-2">
                                {application.candidate?.email && (
                                  <span className="flex items-center">
                                    <FiMail className="w-3 h-3 mr-1" />
                                    {application.candidate.email}
                                  </span>
                                )}
                              </div>
                              {/* Experience Badge */}
                              <div className="mt-1">
                                <ExperienceBadge 
                                  experience={application.candidate?.relevant_experience}
                                  className="text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {application.job_listing?.title || 'Job Title'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {application.job_listing?.location || 'Location'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(application.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <FiClock className="w-4 h-4 text-gray-400 mr-2" />
                            <span className="text-sm text-gray-900">
                              {formatDate(application.created_at)}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center space-x-2">
                            {/* View Application */}
                            <button
                              onClick={() => openApplicationDetails(application)}
                              className="text-teal-600 hover:text-teal-900"
                            >
                              <FiEye className="w-4 h-4" />
                            </button>

                            {/* Download Resume */}
                            {application.resume_url && (
                              <button
                                onClick={() => handleResumeDownload(application)}
                                disabled={downloadingResumes[application.id]}
                                className="text-blue-600 hover:text-blue-900 disabled:opacity-50 disabled:cursor-not-allowed"
                                title="Download Resume"
                              >
                                {downloadingResumes[application.id] ? (
                                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                                ) : (
                                  <FiDownload className="w-4 h-4" />
                                )}
                              </button>
                            )}

                            {/* Status Actions */}
                            {application.status === 'pending' && (
                              <>
                                <button
                                  onClick={() => handleStatusUpdate(application.id, 'reviewing')}
                                  disabled={loadingActions[application.id]}
                                  className="text-blue-600 hover:text-blue-900 disabled:opacity-50"
                                  title="Start Review"
                                >
                                  {loadingActions[application.id] ? (
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                                  ) : (
                                    <FiEye className="w-4 h-4" />
                                  )}
                                </button>
                                <button
                                  onClick={() => handleStatusUpdate(application.id, 'rejected')}
                                  disabled={loadingActions[application.id]}
                                  className="text-red-600 hover:text-red-900 disabled:opacity-50"
                                  title="Reject"
                                >
                                  <FiX className="w-4 h-4" />
                                </button>
                              </>
                            )}

                            {application.status === 'reviewing' && (
                              <>
                                <button
                                  onClick={() => handleScheduleInterview(application.id)}
                                  disabled={loadingActions[application.id]}
                                  className="text-purple-600 hover:text-purple-900 disabled:opacity-50"
                                  title="Schedule Interview"
                                >
                                  <FiClock className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleStatusUpdate(application.id, 'hired')}
                                  disabled={loadingActions[application.id]}
                                  className="text-green-600 hover:text-green-900 disabled:opacity-50"
                                  title="Hire"
                                >
                                  <FiCheck className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleStatusUpdate(application.id, 'rejected')}
                                  disabled={loadingActions[application.id]}
                                  className="text-red-600 hover:text-red-900 disabled:opacity-50"
                                  title="Reject"
                                >
                                  <FiX className="w-4 h-4" />
                                </button>
                              </>
                            )}

                            {application.status === 'interviewed' && (
                              <>
                                <button
                                  onClick={() => handleStatusUpdate(application.id, 'hired')}
                                  disabled={loadingActions[application.id]}
                                  className="text-green-600 hover:text-green-900 disabled:opacity-50"
                                  title="Hire"
                                >
                                  <FiCheck className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleStatusUpdate(application.id, 'rejected')}
                                  disabled={loadingActions[application.id]}
                                  className="text-red-600 hover:text-red-900 disabled:opacity-50"
                                  title="Reject"
                                >
                                  <FiX className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Application Detail Modal */}
      {selectedApplication && (
        <ApplicationDetailModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          application={selectedApplication}
        />
      )}

      {/* Download Confirmation Modal */}
      {showDownloadModal && downloadOptions && downloadingApplication && (
        <DownloadConfirmationModal
          isOpen={showDownloadModal}
          onClose={() => setShowDownloadModal(false)}
          onConfirm={confirmDownload}
          candidateName={(downloadingApplication.candidate as any)?.name || downloadingApplication.first_name + ' ' + downloadingApplication.last_name || 'Candidate'}
          downloadType={downloadOptions.download_type}
          pointsCost={downloadOptions.points_required}
          remainingFreeDownloads={downloadOptions.remaining_free_downloads}
          experienceLevel={(downloadingApplication.candidate as any)?.relevant_experience}
          isAlreadyDownloaded={downloadOptions.already_downloaded}
          toastMessage={downloadOptions.toast_message}
        />
      )}

      {/* Recharge Wallet Modal */}
      <RechargeWalletModal
        isOpen={showRechargeModal}
        onClose={() => setShowRechargeModal(false)}
        onRechargeComplete={handleRechargeComplete}
        minimumPoints={requiredPoints}
        title="Recharge Your Wallet"
        description="Add points to your wallet to download resumes and access premium features."
      />

      <Footer />
    </div>
  );
}

export default function CompanyApplicationsPageWrapper() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CompanyApplicationsPage />
    </Suspense>
  );
}
