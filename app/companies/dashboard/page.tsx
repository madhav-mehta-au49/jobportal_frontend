'use client';

import React, { useState, useEffect, Suspense, lazy } from 'react';
import Link from 'next/link';
import { logger } from '@/app/lib/logger';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/app/contexts/AuthContext';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import { JobService } from '@/app/services/jobs';
import { JobApplicationService } from '@/app/services/jobs';
// Lazy load heavy dashboard components
const CompanyJobList = lazy(() => import('../components/dashboard').then(m => ({ default: m.CompanyJobList })));
const JobCreationForm = lazy(() => import('../components/dashboard').then(m => ({ default: m.JobCreationForm })));
const CompanyAnalytics = lazy(() => import('../components/dashboard').then(m => ({ default: m.CompanyAnalytics })));
const CompanyApplicationsManager = lazy(() => import('../components/dashboard').then(m => ({ default: m.CompanyApplicationsManager })));
const MatchingCandidates = lazy(() => import('../components/dashboard').then(m => ({ default: m.MatchingCandidates })));
const HRDashboardOverview = lazy(() => import('../components/dashboard').then(m => ({ default: m.HRDashboardOverview })));
import { ConnectionsDashboard } from '@/components/ConnectionsDashboard';
import { CandidateSearch } from '../components/dashboard/CandidateSearch';
const BulkUploadTab = lazy(() => import('../components/dashboard/BulkUploadTab'));
const LinkedInMessagingWorking = lazy(() => import('@/components/LinkedInMessagingWorking'));
const DashboardMessaging = lazy(() => import('@/components/DashboardMessaging'));
const ConnectionRequestManager = lazy(() => import('@/components/ConnectionRequestManager'));
const RecentDownloads = lazy(() => import('@/components/RecentDownloads'));
import { JobListing } from '@/app/user/types/jobs';
import { FiPlus, FiBriefcase, FiUsers, FiTrendingUp, FiSettings, FiDownload } from 'react-icons/fi';
import { MessageCircle, Users, Upload, GraduationCap } from 'lucide-react';
import { FaUserCheck } from 'react-icons/fa';
import { companyService } from '@/app/services/companies/companyService';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';
import resumeDownloadService from '@/services/resumeDownloadService';
import { connectionService } from '@/app/services/connectionService';
import { centralizedPollingService } from '@/app/services/centralizedPollingService';

// Loading skeleton for dashboard tabs
const TabContentLoader = () => (
  <div className="animate-pulse space-y-4 p-6">
    <div className="h-8 bg-gray-200 rounded w-1/4"></div>
    <div className="h-64 bg-gray-200 rounded"></div>
    <div className="h-32 bg-gray-200 rounded"></div>
  </div>
);

interface Company {
  id: number;
  name: string;
  slug: string;
  logo_url?: string;
}

interface DashboardStats {
  total_jobs: number;
  active_jobs: number;
  total_applications: number;
  pending_applications: number;
  views_this_month: number;
  applications_this_month: number;
}

function CompanyDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading, user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [isCreatingJob, setIsCreatingJob] = useState(false);
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [downloadHistory, setDownloadHistory] = useState<any[]>([]);
  const [downloadStats, setDownloadStats] = useState<any>(null);
  const [showMessaging, setShowMessaging] = useState(false);
  
  // Unread messages count state
  const [unreadCount, setUnreadCount] = useState(0);
  
  // Total connections count state
  const [connectionCount, setConnectionCount] = useState(0);
  
  // Get highlighted application ID from URL parameters for notification redirects
  const highlightedApplicationId = searchParams.get('highlight_application');

  useEffect(() => {
    // Wait for auth check to complete
    if (isLoading) return;
    
    // Role-based client-side validation to avoid unnecessary API calls
    // Note: Authentication is handled by centralized error interceptors
    if (user?.role === 'candidate') {
      toast.error('Access denied. Candidates cannot access the company dashboard.');
      router.push('/user/dashboard');
      return;
    }
    
    // Load dashboard data - if not authenticated, the centralized 
    // interceptor will automatically handle 401 and redirect to login
    loadDashboardData();
  }, [isAuthenticated, isLoading, user]);

  // Set the first company as selected by default when companies load
  useEffect(() => {
    if (companies.length > 0 && selectedCompanyId === null && companies[0]) {
      setSelectedCompanyId(companies[0].id);
    }
  }, [companies, selectedCompanyId]);

  // Reload data when selected company changes
  useEffect(() => {
    if (selectedCompanyId !== null) {
      loadCompanySpecificData();
    }
  }, [selectedCompanyId]);

  // Unread count management using cached data (no API calls)
  useEffect(() => {
    // Subscribe to centralized polling for automatic updates
    const unsubscribe = centralizedPollingService.subscribe('connections', (data) => {
      if (data.accepted) {
        const totalUnread = data.accepted.reduce((sum: number, conn: any) => sum + (conn.unread_count || 0), 0);
        setUnreadCount(totalUnread);
        setConnectionCount(data.accepted.length);
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Event listener for instant unread count updates from cache
  useEffect(() => {
    const handleUnreadCountUpdate = () => {
      const connectionsData = centralizedPollingService.getAcceptedConnections();
      const totalUnread = connectionsData.reduce((sum, conn) => sum + (conn.unread_count || 0), 0);
      setUnreadCount(totalUnread);
      setConnectionCount(connectionsData.length);
    };

    // Listen for events from other components
    window.addEventListener('messageRead', handleUnreadCountUpdate);
    window.addEventListener('messageSent', handleUnreadCountUpdate);
    window.addEventListener('messageReceived', handleUnreadCountUpdate);
    window.addEventListener('messageCountChanged', handleUnreadCountUpdate);
    window.addEventListener('connectionStatusChanged', handleUnreadCountUpdate);

    return () => {
      window.removeEventListener('messageRead', handleUnreadCountUpdate);
      window.removeEventListener('messageSent', handleUnreadCountUpdate);
      window.removeEventListener('messageReceived', handleUnreadCountUpdate);
      window.removeEventListener('messageCountChanged', handleUnreadCountUpdate);
      window.removeEventListener('connectionStatusChanged', handleUnreadCountUpdate);
    };
  }, []);

  // Handle URL parameters for direct navigation (e.g., from notification clicks)
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    
    if (tabParam === 'applications') {
      setActiveTab('applications');
      
      // Store highlight parameter for use in Applications tab
      if (highlightedApplicationId) {
        sessionStorage.setItem('highlight_application_id', highlightedApplicationId);
      }
    } else if (tabParam === 'connections') {
      setActiveTab('connections');
    }
  }, [searchParams, highlightedApplicationId]);

  const loadCompanySpecificData = async () => {
    if (!selectedCompanyId) return;

    try {
      setLoading(true);
      
      // Load company-specific dashboard data using centralized service
      // Automatically handles 401/403/500 via interceptors
      const dashboardData = await companyService.getDashboard(selectedCompanyId);
      
      if (dashboardData.status === 'success') {
        // Update stats with company-specific data
        setStats(dashboardData.data.stats);
        // Also update active jobs from dashboard data if available
        if (dashboardData.data.active_jobs && dashboardData.data.active_jobs.length > 0) {
          setJobs(dashboardData.data.active_jobs);
        }
      }

      // Load company-specific jobs using centralized service
      const jobsData = await companyService.getDashboardJobs(selectedCompanyId ?? undefined);
      
      if (jobsData.status === 'success') {
        setJobs(jobsData.data);
      }
    } catch (err) {
      logger.error('Error loading company-specific data:', err);
      // Error already handled by centralized interceptors
    } finally {
      setLoading(false);
    }
  };
  // Get the currently selected company
  const selectedCompany = companies.find(company => company.id === selectedCompanyId) || companies[0];

  // Function to refresh only stats without reloading jobs
  const refreshStats = async () => {
    try {
      // Use centralized service - automatically handles 401/403/500 via interceptors
      const dashboardData = await companyService.getDashboard(selectedCompanyId ?? undefined);
      
      if (dashboardData.status === 'success') {
        setStats(dashboardData.data.stats);
      }
    } catch (err) {
      logger.error('Error refreshing stats:', err);
      // Error already handled by centralized interceptors
    }
  };

  // Filter jobs based on visibility rules 
  const getVisibleJobs = (jobList: JobListing[]) => {
    // Show all jobs in overview and jobs tabs for management purposes
    // Jobs should remain visible but status indicators will show current state
    return jobList;
  };
  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Load dashboard data using centralized service
      // Automatically handles 401/403/500 via interceptors - no manual redirects needed
      const dashboardData = await companyService.getDashboard();
      
      if (dashboardData.status === 'success') {
        setCompanies(dashboardData.data.companies || []);
        
        // Only set stats and jobs if this is the initial load and no company is selected
        if (!selectedCompanyId) {
          setStats(dashboardData.data.stats);
          setJobs(dashboardData.data.active_jobs || []);
        }
      } else {
        throw new Error(dashboardData.message || 'Failed to load dashboard data');
      }

    } catch (err) {
      logger.error('Error loading dashboard data:', err);
      // If employer has no company yet, redirect to company creation
      const axiosErr = err as { response?: { status?: number; data?: { message?: string } } };
      if (
        axiosErr?.response?.status === 403 &&
        axiosErr?.response?.data?.message?.toLowerCase().includes('no companies')
      ) {
        router.replace('/companies/create');
        return;
      }
      setError('Failed to load dashboard data. Please check your permissions.');
      // Error already handled by centralized interceptors
    } finally {
      setLoading(false);
    }
  };

  const handleJobCreated = (newJob: JobListing) => {
    setJobs(prevJobs => [newJob, ...prevJobs]);
    setIsCreatingJob(false);
    toast.success('Job created successfully!');
    // Refresh only stats to show updated active_jobs count
    refreshStats();
  };
  const handleJobUpdated = (updatedJob: JobListing) => {
    setJobs(prevJobs =>
      prevJobs.map(job =>
        job.id === updatedJob.id ? updatedJob : job
      )
    );
    toast.success('Job updated successfully!');
    // Refresh stats to reflect status changes
    refreshStats();
  };
  const handleJobDeleted = (jobId: number) => {
    setJobs(prevJobs => prevJobs.filter(job => job.id !== jobId));
    toast.success('Job deleted successfully!');
    // Refresh stats to reflect deleted job
    refreshStats();
  };

  // Load download history and stats
  const loadDownloadData = async () => {
    try {
      const [historyResponse, statsResponse] = await Promise.all([
        resumeDownloadService.getDownloadHistory(1, 10),
        resumeDownloadService.getDownloadStats()
      ]);

      if (historyResponse.success) {
        setDownloadHistory(historyResponse.data.downloads || []);
      }

      if (statsResponse.success) {
        setDownloadStats(statsResponse.data);
      }
    } catch (error) {
      logger.error('Error loading download data:', error);
    }
  };

  // Load download data when switching to downloads tab
  useEffect(() => {
    if (activeTab === 'downloads') {
      loadDownloadData();
    }
  }, [activeTab]);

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
                <p className="mt-4 text-gray-600">Loading dashboard...</p>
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
              <h3 className="text-lg font-medium text-red-800">Error Loading Dashboard</h3>
              <p className="mt-2 text-red-700">{error}</p>
              <button
                onClick={loadDashboardData}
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
      <main className="flex-grow py-2 sm:py-4">
        <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-6">
          {/* Modernized Welcome Header with Action Bar */}
          <div className="mb-2 sm:mb-3">
            <div className="flex flex-col gap-3 mb-2">
              {/* First Row: Welcome Message and Action Buttons */}
              <div className="flex flex-row items-center justify-between gap-2">
                {/* Welcome Message with Company Logo */}
                <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                  {selectedCompany?.logo_url ? (
                    <img 
                      src={selectedCompany.logo_url} 
                      alt={selectedCompany.name}
                      className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center text-white font-bold text-lg sm:text-xl flex-shrink-0">
                      {selectedCompany?.name?.charAt(0) || 'H'}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h1 className="text-base sm:text-lg lg:text-xl font-bold text-gray-900 truncate">
                      Welcome, {selectedCompany?.name || 'Hyluminix Infosystems'}
                    </h1>
                    <p className="text-xs sm:text-sm text-gray-600 hidden sm:block">
                      Manage your jobs and candidates
                    </p>
                  </div>
                  {companies.length > 1 && (
                    <div className="hidden md:flex items-center ml-2">
                      <select
                        id="company-select"
                        value={selectedCompanyId || ''}
                        onChange={(e) => setSelectedCompanyId(Number(e.target.value))}
                        className="px-3 py-2 border border-gray-300 rounded-md text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-teal-500"
                      >
                        {companies.map((company) => (
                          <option key={company.id} value={company.id}>
                            {company.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
                
                {/* Action Buttons */}
                <div className="flex flex-row items-center gap-2 sm:gap-3 flex-shrink-0">
                  {user?.is_teacher && (
                    <Link
                      href="/teacher"
                      className="inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 bg-teal-50 text-teal-700 border border-teal-200 rounded-md hover:bg-teal-100 transition-colors text-xs sm:text-sm whitespace-nowrap"
                      title="Open Teacher Dashboard"
                    >
                      <GraduationCap className="w-4 h-4" />
                      <span className="hidden xs:inline">Teacher Dashboard</span>
                      <span className="xs:hidden">Teach</span>
                    </Link>
                  )}
                  <button
                    onClick={refreshStats}
                    className="flex items-center gap-1 px-2 py-1.5 text-xs sm:text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-md transition-colors"
                    title="Refresh dashboard data"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <span className="hidden sm:inline">Refresh</span>
                  </button>
                  <button
                    onClick={() => setIsCreatingJob(true)}
                    className="inline-flex items-center px-2 sm:px-3 py-1.5 bg-teal-600 text-white rounded-md hover:bg-teal-700 transition-colors text-xs sm:text-sm whitespace-nowrap"
                    style={{ minWidth: 'auto', width: 'auto' }}
                  >
                    <FiPlus className="w-4 h-4 mr-1" />
                    <span className="hidden xs:inline">Post Job</span>
                    <span className="xs:hidden">Post</span>
                  </button>
                </div>
              </div>

              {/* Second Row: Company Selector (Mobile/Tablet) and Candidate Search */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                {companies.length > 1 && (
                  <div className="md:hidden flex-shrink-0">
                    <select
                      id="company-select-mobile"
                      value={selectedCompanyId || ''}
                      onChange={(e) => setSelectedCompanyId(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-teal-500"
                    >
                      {companies.map((company) => (
                        <option key={company.id} value={company.id}>
                          {company.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                
                {/* Candidate Search - Visible on all screen sizes */}
                <div className="flex-1 max-w-full sm:max-w-md">
                  <CandidateSearch />
                </div>
              </div>
            </div>
            {companies.length > 1 && (
              <div className="text-xs sm:text-sm text-gray-600 mb-2">
                Multi-Company Management: you&apos;re managing {companies.length} companies. 
                {selectedCompanyId ? 
                  " Currently viewing data for " + selectedCompany?.name + "." : 
                  " Data shown reflects aggregated metrics across all your companies."}
              </div>
            )}
          </div>
          {/* Dashboard Tabs - Scrollable on Mobile */}
          <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent -mx-2 px-2 mb-2">
            <div className="flex space-x-2 sm:space-x-4 min-w-max">
              {/* ...existing tab buttons/components... */}
            </div>
          </div>

          {/* Navigation Tabs - Mobile Responsive */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-3 sm:mb-4">
            <nav className="flex overflow-x-auto space-x-2 sm:space-x-4 px-3 sm:px-4 scrollbar-hide" aria-label="Tabs">
              <button
                onClick={() => setActiveTab('overview')}
                className={`py-2 sm:py-3 px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap ${activeTab === 'overview'
                    ? 'border-teal-500 text-teal-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                Overview
              </button>
              <button
                onClick={() => setActiveTab('jobs')}
                className={`py-2 sm:py-3 px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap ${activeTab === 'jobs'
                    ? 'border-teal-500 text-teal-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                Jobs ({activeTab === 'jobs' ? jobs.length : getVisibleJobs(jobs).length})
              </button>
              <button
                onClick={() => setActiveTab('applications')}
                className={`py-2 sm:py-3 px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap ${activeTab === 'applications'
                    ? 'border-teal-500 text-teal-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                Applications ({stats?.total_applications || 0})
              </button>
              <button
                onClick={() => setActiveTab('analytics')}
                className={`py-2 sm:py-3 px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap ${activeTab === 'analytics'
                    ? 'border-teal-500 text-teal-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                Analytics
              </button>
              <button
                onClick={() => setActiveTab('downloads')}
                className={`py-2 sm:py-3 px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap ${activeTab === 'downloads'
                    ? 'border-teal-500 text-teal-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                <span className="hidden sm:inline">Resume Downloads</span>
                <span className="sm:hidden">Downloads</span>
              </button>
              <button
                onClick={() => setActiveTab('connections')}
                className={`py-2 sm:py-3 px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap ${activeTab === 'connections'
                    ? 'border-teal-500 text-teal-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                <div className="flex items-center space-x-1 sm:space-x-2">
                  <span>Connections</span>
                  <span className="bg-teal-100 text-teal-800 text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full">
                    {connectionCount}
                  </span>
                </div>
              </button>
              <button
                onClick={async () => {
                  setActiveTab('messaging');
                  
                  // Update unread count from cache when messaging tab opened
                  const connectionsData = centralizedPollingService.getAcceptedConnections();
                  const totalUnread = connectionsData.reduce((sum, conn) => sum + (conn.unread_count || 0), 0);
                  setUnreadCount(totalUnread);
                  setConnectionCount(connectionsData.length);
                }}
                className={`py-4 px-1 border-b-2 font-medium text-sm relative ${activeTab === 'messaging'
                    ? 'border-teal-500 text-teal-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                <div className="flex items-center space-x-2">
                  <div className="relative inline-block">
                    <MessageCircle className="w-4 h-4" />
                    {/* Unread messages badge - Real-time updates with enhanced visibility */}
                    {unreadCount > 0 && (
                      <div 
                        key={`messaging-badge-${unreadCount}-${Date.now()}`} // Force re-render with timestamp
                        className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold border-2 border-white shadow-lg z-10"
                        style={{
                          fontSize: '10px',
                          minWidth: '20px',
                          height: '20px',
                          animation: 'pulse 2s infinite, bounce 0.6s ease-out'
                        }}
                      >
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </div>
                    )}
                  </div>
                  <span>Messaging</span>
                  {/* Additional indicator for debugging */}
                  {unreadCount > 0 && (
                    <span className="text-xs text-red-500 font-medium">
                      ({unreadCount} new)
                    </span>
                  )}
                </div>
              </button>
              <button
                onClick={() => setActiveTab('bulk-upload')}
                className={`py-2 sm:py-3 px-1 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap ${activeTab === 'bulk-upload'
                    ? 'border-teal-500 text-teal-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                <div className="flex items-center space-x-1 sm:space-x-2">
                  <Upload className="w-4 h-4" />
                  <span>Bulk Upload</span>
                </div>
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="space-y-4">
            {activeTab === 'overview' && stats && (
              <Suspense fallback={<TabContentLoader />}>
                <HRDashboardOverview
                  stats={stats}
                  selectedCompany={selectedCompany}
                  companyId={selectedCompanyId}
                  onRefresh={refreshStats}
                  onTabChange={setActiveTab}
                />
              </Suspense>
            )}

            {activeTab === 'jobs' && (
              <Suspense fallback={<TabContentLoader />}>
                <CompanyJobList
                  jobs={jobs}
                  onJobUpdated={handleJobUpdated}
                  onJobDeleted={handleJobDeleted}
                  companyId={selectedCompanyId}
                  onJobsUpdated={(updatedJobs) => {
                    if (updatedJobs.length === 0) {
                      // Jobs were deleted, reload to get fresh data
                      if (selectedCompanyId) {
                        loadCompanySpecificData();
                      } else {
                        loadDashboardData();
                      }
                    } else {
                      // Jobs were updated, merge them with existing jobs
                      setJobs(prevJobs => 
                        prevJobs.map(job => {
                          const updatedJob = updatedJobs.find(updated => updated.id === job.id);
                          return updatedJob || job;
                        })
                      );
                      // Refresh stats after bulk updates
                      refreshStats();
                    }
                  }}              />
              </Suspense>
            )}

            {activeTab === 'applications' && (
              <Suspense fallback={<TabContentLoader />}>
                <CompanyApplicationsManager
                  companyId={selectedCompanyId}
                  onStatsUpdate={refreshStats}
                  highlightedApplicationId={highlightedApplicationId}
                />
              </Suspense>
            )}

            {activeTab === 'analytics' && stats && (
              <Suspense fallback={<TabContentLoader />}>
                <CompanyAnalytics 
                  stats={stats} 
                  companyId={selectedCompanyId} 
                />
              </Suspense>
            )}

            {/* Downloads Tab Content */}
            {activeTab === 'downloads' && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6">
                  <div className="flex items-center mb-2 sm:mb-0">
                    <FiDownload className="text-teal-600 mr-2 sm:mr-3 text-lg sm:text-xl" />
                    <div>
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900">Resume Downloads</h3>
                      <p className="text-sm sm:text-base text-gray-600 hidden sm:block">Track and manage downloaded candidate resumes</p>
                    </div>
                  </div>
                </div>

                {/* Download Stats */}
                {downloadStats && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0">
                          <div className="w-6 h-6 sm:w-8 sm:h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-blue-600 font-semibold text-xs sm:text-sm">📥</span>
                          </div>
                        </div>
                        <div className="ml-2 sm:ml-3">
                          <p className="text-xs sm:text-sm font-medium text-gray-600">Today's Downloads</p>
                          <p className="text-base sm:text-lg font-semibold text-gray-900">{downloadStats.total_downloads_today || 0}</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3 sm:p-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0">
                          <div className="w-6 h-6 sm:w-8 sm:h-8 bg-green-100 rounded-full flex items-center justify-center">
                            <span className="text-green-600 font-semibold text-xs sm:text-sm">🆓</span>
                          </div>
                        </div>
                        <div className="ml-2 sm:ml-3">
                          <p className="text-xs sm:text-sm font-medium text-gray-600">Free Downloads Left</p>
                          <p className="text-base sm:text-lg font-semibold text-gray-900">{downloadStats.today_free_downloads_remaining || 0}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 sm:p-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0">
                          <div className="w-6 h-6 sm:w-8 sm:h-8 bg-purple-100 rounded-full flex items-center justify-center">
                            <span className="text-purple-600 font-semibold text-xs sm:text-sm">💎</span>
                          </div>
                        </div>
                        <div className="ml-2 sm:ml-3">
                          <p className="text-xs sm:text-sm font-medium text-gray-600">Points Spent Today</p>
                          <p className="text-base sm:text-lg font-semibold text-gray-900">{downloadStats.total_points_spent_today || 0}</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 sm:p-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0">
                          <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gray-100 rounded-full flex items-center justify-center">
                            <span className="text-gray-600 font-semibold text-xs sm:text-sm">📊</span>
                          </div>
                        </div>
                        <div className="ml-2 sm:ml-3">
                          <p className="text-xs sm:text-sm font-medium text-gray-600">Total Downloads</p>
                          <p className="text-base sm:text-lg font-semibold text-gray-900">{downloadStats.total_downloads_all_time || 0}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Recent Downloads */}
                <div className="border-t border-gray-200 pt-4 sm:pt-6">
                  <Suspense fallback={<TabContentLoader />}>
                    <RecentDownloads 
                      downloads={downloadHistory}
                      onReDownload={async (candidateId, candidateName) => {
                      try {
                        const options = await resumeDownloadService.getDownloadOptions(candidateId);
                        // If already downloaded, just re-access
                        if (options.data.already_downloaded) {
                          const result = await resumeDownloadService.downloadResume(candidateId, 'application');
                          if (result.success && result.data) {
                            toast.success('Resume re-accessed successfully', { duration: 4000, icon: '🔄' });
                            await resumeDownloadService.downloadFile(result.data.resume_url, candidateName);
                            // Refresh download history
                            loadDownloadData();
                          }
                        }
                      } catch (error) {
                        logger.error('Error re-downloading:', error);
                        toast.error('Failed to re-download resume');
                      }
                    }}
                  />
                  </Suspense>
                </div>
              </div>
            )}

            {activeTab === 'connections' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow">
                  {/* Desktop Header - Hidden on mobile since LinkedInMessagingWorking handles mobile headers */}
                  <div className="hidden sm:flex items-center p-6 border-b border-gray-200">
                    <div className="bg-blue-100 p-3 rounded-lg mr-4">
                      <Users className="text-blue-600 text-xl" />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900">My Connections</h2>
                      <p className="text-gray-600">Manage your professional network and connections</p>
                    </div>
                  </div>
                  
                  {/* Connections Component - Same as EmployeeHeader */}
                  <div className="min-h-[600px]">
                    <Suspense fallback={<TabContentLoader />}>
                      <LinkedInMessagingWorking 
                        defaultTab="connections" 
                        hideChat={true}
                        connectionsOnly={true}
                      />
                    </Suspense>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'messaging' && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow p-6">
                  {/* Desktop Header - Hidden on mobile since DashboardMessaging handles mobile headers */}
                  <div className="hidden sm:flex items-center mb-6">
                    <div className="bg-blue-100 p-3 rounded-lg mr-4">
                      <MessageCircle className="text-blue-600 text-xl" />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900">Professional Messaging</h2>
                      <p className="text-gray-600">Connect and communicate with candidates and connections</p>
                    </div>
                  </div>
                  
                  {/* Messaging Component - Smart responsive behavior */}
                  <div className="min-h-[600px] bg-gray-50 sm:rounded-lg">
                    <Suspense fallback={<TabContentLoader />}>
                      <DashboardMessaging 
                        defaultTab="connections" 
                      />
                    </Suspense>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'bulk-upload' && (
              <Suspense fallback={<TabContentLoader />}>
                <div className="space-y-6">
                  <BulkUploadTab />
                </div>
              </Suspense>
            )}
          </div>
        </div>
      </main>

      <Footer />
      
      {/* Job Creation Modal */}
      {isCreatingJob && (
        <Suspense fallback={<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div></div>}>
          <JobCreationForm
            onJobCreated={handleJobCreated}
            onClose={() => setIsCreatingJob(false)}
            companyId={selectedCompanyId}
          />
        </Suspense>
      )}
    </div>
  );
}

export default function CompanyDashboard() {
  return (
    <Suspense fallback={<div>Loading dashboard...</div>}>
      <CompanyDashboardContent />
    </Suspense>
  );
}
