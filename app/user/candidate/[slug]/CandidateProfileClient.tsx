'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import Link from 'next/link';
import {
  FaEdit,
  FaExternalLinkAlt,
  FaBriefcase,
  FaSchool,
  FaCheckCircle,
  FaMapMarkerAlt,
  FaUserFriends,
  FaLink,
  FaStar,
  FaCertificate,
  FaClock,
  FaEye,
  FaFileAlt,
  FaCalendarAlt,
  FaBell,
  FaHistory,
  FaTimesCircle,
  FaUserCheck,
  FaEnvelope,
  FaLinkedin,
  FaGlobe,
  FaUser,
  FaPhoneAlt,
  FaChartLine
} from 'react-icons/fa';
import { FiBookmark, FiLock, FiUnlock } from 'react-icons/fi';
import { Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';
import { getCandidateBySlug } from '@/app/services/candidate/candidateApi';
import { JobService } from '@/app/services/jobs/jobService';
import { careerPlanService, CareerPlanPurchase } from '@/app/services/careerPlanService';
import { format } from 'date-fns';
import { SavedJob, SavedCompany } from '@/app/user/types/jobs';
import ApplicationStatusSection from '@/app/user/components/applications/ApplicationStatusSection';
import JobListingCard from '@/app/user/components/jobs/jobCard';
import SavedJobCard from '@/app/user/components/jobs/SavedJobCard';
import JobApplyWrapper from '@/app/components/jobs/JobApplyWrapper';
import { useToast } from '@/app/components/Toast';
import { useAnalytics } from '@/app/lib/analytics';
import { JobListing } from '@/app/user/types/jobs';
import SafeImage from '@/components/SafeImage';
import CandidateProfileImage from '@/components/CandidateProfileImage';
import { formatImageUrl, formatFileUrl } from '@/app/utils/url-helpers';
import { downloadCandidateResume, viewCandidateResume } from '@/app/utils/downloadHelpers';
import resumeDownloadService from '@/services/resumeDownloadService';
import { toast } from 'react-hot-toast';
import { companyService } from '@/app/services/companies/companyService';
import { connectionService } from '@/app/services/connectionService';
import { centralizedPollingService } from '@/app/services/centralizedPollingService';
import { ConnectionsDashboard } from '@/components/ConnectionsDashboard';
import { setCandidateIdForCurrentUser } from '@/utils/candidateIdFix';
import DownloadConfirmationModal from '@/components/DownloadConfirmationModal';
import CandidateContactUnlockModal from '@/components/CandidateContactUnlockModal';
import AuthModal from '@/components/AuthModal';
import RechargeModal from '@/components/wallet/RechargeModal';
import { showInsufficientBalanceToast } from '@/components/InsufficientBalanceToast';
import { useWallet } from '@/hooks/useWallet';
import { useCandidateUnlock } from '@/hooks/useCandidateUnlock';
import { useDownloadModal } from '@/hooks/useDownloadModal';
import { useContactUnlockModal } from '@/hooks/useContactUnlockModal';
import { useRechargeModal } from '@/hooks/useRechargeModal';
import ConnectButtonSimple from '@/components/ConnectButtonSimple';
import { fetchUnlockStatus, unlockCandidateContact } from '@/services/candidateUnlockService';
import { SocialShareModal } from '@/app/components/SocialShareModal';
import {
  ContactInformationSection,
  ProfessionalInformationSection,
  CareerPreferencesSection,
  EducationSection,
  SkillsSection
} from '@/components/candidate-profile';
import { SavedJobsTab } from '@/components/candidate-profile/SavedJobsTab';
import SavedCompaniesTab from '@/components/candidate-profile/SavedCompaniesTab';
import BuilderResumesSection from '@/components/candidate-profile/BuilderResumesSection';

// Helper function to format candidate avatar URL
const formatCandidateAvatarUrl = (avatarUrl: string | null | undefined): string => {
  const DEFAULT_AVATAR = '/fallback-avatar.svg'; // You can create this or use a default

  if (!avatarUrl) return DEFAULT_AVATAR;

  // If it's already a full URL, return as is
  if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://')) {
    return avatarUrl;
  }

  // If it's a relative path starting with /, return as is
  if (avatarUrl.startsWith('/')) {
    return avatarUrl;
  }

  // If it's just a filename, construct the proper storage URL
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
  return `${API_URL}/storage/candidate_logos/${avatarUrl}`;
};

// Helper function to format appointment slot time like "Mon, 12 Aug · 10:30 AM"
const formatAppointmentLabel = (scheduledAt: string): string => {
  try {
    return format(new Date(scheduledAt), "EEE, d MMM '·' h:mm a");
  } catch {
    return '';
  }
};

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface CandidateProfileClientProps {
  initialCandidate: any;
}

export default function CandidateProfileClient({ initialCandidate }: CandidateProfileClientProps) {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const slug = params.slug as string;
  const [isLoading, setIsLoading] = useState(false); // Changed: Start with false since we have initial data
  const [candidateData, setCandidateData] = useState<any>(initialCandidate); // Changed: Initialize with server data
  const [error, setError] = useState<string | null>(null);
  const [viewerRole, setViewerRole] = useState<string | null>(null);
  const [isProfileOwner, setIsProfileOwner] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [isDownloading, setIsDownloading] = useState(false);
  const [connectionsCount, setConnectionsCount] = useState<number>(0);

  // Connection request notification states
  const [connectionRequestCount, setConnectionRequestCount] = useState<number>(0);
  const [totalConnectionsCount, setTotalConnectionsCount] = useState<number>(0);
  const [careerPurchases, setCareerPurchases] = useState<CareerPlanPurchase[] | null>(null);

  // ⚠️ PERFORMANCE FIX: Memoize frequently accessed candidate properties
  // Prevents unnecessary re-renders when candidateData object reference changes
  const candidateId = useMemo(() => candidateData?.id, [candidateData?.id]);
  const candidateUserId = useMemo(() => candidateData?.user_id, [candidateData?.user_id]);

  // Auth modal state — declared early so modal hooks can reference it
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Share modal state
  const [showShareModal, setShowShareModal] = useState(false);

  // Track current URL for share/auth modals (avoid hydration mismatch from window.location during render)
  const [currentPath, setCurrentPath] = useState('');
  const [currentFullUrl, setCurrentFullUrl] = useState('');

  // Job application modal state
  const [isApplicationModalOpen, setIsApplicationModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const { addToast } = useToast();
  const { trackEvent} = useAnalytics();

  // Get wallet data — must be before modal hooks that reference walletData/refetchWallet
  const { data: walletData, refetch: refetchWallet } = useWallet();

  // Get unlock status and dynamic cost based on candidate experience
  // Note: Pricing is fetched even for unauthenticated users (public endpoint)
  // Status check only happens for authenticated users
  const {
    isUnlocked: isUnlockedFromHook,
    unlockCost: UNLOCK_COST,
    isLoadingStatus: isLoadingUnlockStatus,
    refetchStatus: refetchUnlockStatus,
  } = useCandidateUnlock({
    candidateId: candidateData?.id || 0,
    walletBalance: walletData?.balance || 0,
    enabled: !!candidateData?.id && !isProfileOwner, // Fetch pricing for all viewers, status only for authenticated
    isAuthenticated, // Pass auth state to hook to control which APIs to call
  });

  // Recharge modal hook (must be initialized first as other modals depend on it)
  const rechargeModal = useRechargeModal({
    candidateSlug: slug,
    onRechargeSuccess: async () => {
      // Automatically retry the download after recharge
      setTimeout(() => {
        if (candidateData) {
          downloadModal.open();
        }
      }, 1000);
    },
    onRefetchWallet: refetchWallet,
  });

  // Download modal hook
  const downloadModal = useDownloadModal({
    candidateId: candidateData?.id,
    candidateName: candidateData?.name,
    resumeUrl: candidateData?.resume_url,
    walletBalance: walletData?.balance,
    onRechargeNeeded: (pointsRequired) => {
      rechargeModal.open(pointsRequired, false);
    },
    onDownloadSuccess: () => {
      // Optional: Add any post-download actions
    },
  });

  // Contact unlock modal hook
  const contactUnlockModal = useContactUnlockModal({
    candidateId: candidateData?.id,
    unlockCost: UNLOCK_COST,
    walletBalance: walletData?.balance,
    isAuthenticated,
    onUnlockSuccess: (unlockedCandidate) => {
      // Update state with actual contact details from unlock response
      setCandidateData((prevData: any) => ({
        ...prevData,
        email: unlockedCandidate.email || prevData.email,
        phone: unlockedCandidate.phone || prevData.phone,
        user: prevData.user ? {
          ...prevData.user,
          email: unlockedCandidate.email || prevData.user.email,
          phone: unlockedCandidate.phone || prevData.user.phone,
        } : null,
      }));
      logger.debug('✅ Contact details updated in state');
    },
    onRechargeNeeded: (pointsRequired, isPending) => {
      rechargeModal.open(pointsRequired, isPending);
    },
    onAuthRequired: () => {
      setShowAuthModal(true);
    },
    onRefetchStatus: refetchUnlockStatus,
    onRefetchWallet: refetchWallet,
  });

  // Job application modal handlers
  const handleApplicationModalClose = () => {
    // If we're closing without submitting, dispatch an error event to reset applying state
    if (selectedJob && typeof window !== 'undefined') {
      const event = new CustomEvent('jobApplicationError', {
        detail: { jobId: selectedJob.id }
      });
      window.dispatchEvent(event);
    }

    setIsApplicationModalOpen(false);
    setSelectedJob(null);
  };

  const handleApplicationSubmitted = () => {
    logger.debug('📧 Candidate Profile: Application submitted for job:', selectedJob?.id);

    if (selectedJob) {
      // Track successful application
      trackEvent('job_application_submitted', {
        job_id: selectedJob.id.toString(),
        job_title: selectedJob.title,
        company_name: selectedJob.company?.name || 'Unknown',
        page: 'candidate_profile_saved_jobs',
        source: 'saved_jobs_tab'
      });

      // Don't show toast here - let AutoApplyHandler/GlobalApplicationManager handle it
      // This prevents duplicate toasts

      // Dispatch a custom event to update the saved jobs tab immediately
      if (typeof window !== 'undefined') {
        const event = new CustomEvent('jobApplicationSubmitted', {
          detail: {
            jobId: selectedJob.id,
            jobTitle: selectedJob.title,
            companyName: selectedJob.company?.name || 'Unknown'
          }
        });
        window.dispatchEvent(event);
      }
    }

    handleApplicationModalClose();
  };

  // Check authentication status on mount
  useEffect(() => {
    // Check UI state for authentication
    const isAuth = localStorage.getItem('isAuthenticated') === 'true';
    setIsAuthenticated(isAuth);

    // The httpOnly session cookie is the source of truth. localStorage auth state
    // can be cleared by the 401 handler during transient backend downtime while the
    // session is still valid. Re-validate against the server so the Candidate Portal
    // nav and owner-only sections recover automatically.
    if (!isAuth && initialCandidate) {
      (async () => {
        try {
          const { getCurrentUser } = await import('@/app/services/auth/authService');
          const { storeUserAuth } = await import('@/app/utils/auth');
          const res = await getCurrentUser();
          const serverUser = res?.user || res?.data;
          if (serverUser?.id) {
            storeUserAuth({ id: serverUser.id, name: serverUser.name, role: serverUser.role });
            setIsAuthenticated(true);
            if (
              serverUser.role === 'candidate' &&
              initialCandidate.user_id?.toString() === String(serverUser.id)
            ) {
              setIsProfileOwner(true);
              setCandidateData({ ...initialCandidate });
            }
          }
        } catch {
          // No valid session cookie — public profile view is correct.
        }
      })();
    }
  }, [initialCandidate]);

  // Set current URL after hydration to avoid window.location mismatch (React error #418)
  useEffect(() => {
    setCurrentPath(window.location.pathname);
    setCurrentFullUrl(window.location.href);
  }, []);

  // Check if this is a shared profile link
  const isSharedLink = searchParams.get('shared') === 'true';
  const connectionId = searchParams.get('connection');
  const employerId = searchParams.get('employer');
  const token = searchParams.get('token');
  
  useEffect(() => {
    // Data is now pre-fetched server-side via initialCandidate prop
    // This effect handles client-side state synchronization and token validation
    
    if (!initialCandidate) {
      setError('Invalid profile URL');
      setIsLoading(false);
      return;
    }

    const currentUserId = localStorage.getItem('userId');
    const currentUserRole = localStorage.getItem('userRole');

    // CRITICAL: Validate shared profile link token
    if (isSharedLink && token) {
      try {
        logger.debug('🔗 Processing shared profile link with token:', token.substring(0, 20) + '...');
        
        // 1. Decode base64 token
        const decodedToken = atob(token);
        let tokenData: any;
        
        try {
          // Modern JSON format
          tokenData = JSON.parse(decodedToken);
          logger.debug('✅ Parsed JSON token:', tokenData);
        } catch (parseError) {
          // Legacy format: "candidateId-connectionId-timestamp"
          logger.debug('🔄 Handling legacy token format');
          const parts = decodedToken.split('-');
          if (parts.length >= 3 && parts[2]) {
            tokenData = {
              candidateId: parts[0],
              connectionId: parts[1],
              timestamp: new Date(parseInt(parts[2])).toISOString(),
              expires: new Date(parseInt(parts[2]) + 24 * 60 * 60 * 1000).toISOString()
            };
            logger.debug('🔄 Converted legacy token:', tokenData);
          } else {
            logger.error('❌ Invalid legacy token format, parts:', parts);
            throw new Error('Invalid token format');
          }
        }
        
        // 2. Check expiry (24 hours from creation)
        if (tokenData.expires && new Date(tokenData.expires) < new Date()) {
          logger.error('❌ Token expired:', tokenData.expires);
          setError('This profile link has expired. Please request a new one.');
          setIsLoading(false);
          return;
        }
        
        // 3. Validate candidate ID matches the profile
        const tokenCandidateId = tokenData.candidateId?.toString();
        const actualCandidateId = initialCandidate.id?.toString();
        
        if (tokenCandidateId && actualCandidateId && tokenCandidateId !== actualCandidateId) {
          logger.error('❌ Candidate ID mismatch:', {
            token: tokenCandidateId,
            actual: actualCandidateId
          });
          setError(`Invalid profile link - candidate mismatch.`);
          setIsLoading(false);
          return;
        }
        
        logger.debug('✅ Token validation passed');
        
        // 4. Validate connection (if employer is logged in) - run asynchronously
        if (currentUserId && currentUserRole === 'employer' && tokenData.connectionId) {
          (async () => {
            try {
              const validationEmployerId = tokenData.employerId || employerId || currentUserId;
              
              logger.debug('🔍 Validating connection:', {
                candidateId: initialCandidate.id,
                employerId: validationEmployerId,
                connectionId: tokenData.connectionId
              });
              
              const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'}/connections/validate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                  candidate_id: initialCandidate.id,
                  employer_id: validationEmployerId,
                  connection_id: tokenData.connectionId
                })
              });
              
              if (!response.ok) {
                logger.error('❌ Connection validation failed:', response.status);
                setError('Access denied - no valid connection found.');
                setIsLoading(false);
                return;
              }
              
              const data = await response.json();
              if (data.status !== 'success') {
                logger.error('❌ Connection not authorized:', data);
                setError('Access denied - connection not authorized.');
                setIsLoading(false);
                return;
              }
              
              logger.debug('✅ Connection validated successfully');
            } catch (err) {
              logger.error('❌ Connection validation error:', err);
              setError('Unable to validate access permissions.');
              setIsLoading(false);
            }
          })();
        }
        
        logger.debug('✅ Valid shared profile link token');
      } catch (err) {
        logger.error('❌ Token validation error:', err);
        setError('Invalid profile link.');
        setIsLoading(false);
        return;
      }
    }

    // Check if this is the profile owner
    const profileOwner = currentUserRole === 'candidate' &&
      initialCandidate.user_id &&
      initialCandidate.user_id.toString() === currentUserId;

    // SECURITY: For non-owners, remove sensitive contact data from client state
    let sanitizedData = { ...initialCandidate };
    if (!profileOwner) {
      sanitizedData = {
        ...initialCandidate,
        email: null,
        phone: null,
        user: initialCandidate.user ? {
          ...initialCandidate.user,
          email: null,
          phone: null,
        } : null,
      };
      logger.debug('🔒 Contact data sanitized for non-owner viewer');
    }

    // Update client state with server-fetched data
    setCandidateData(sanitizedData);
    setViewerRole(isSharedLink ? 'shared_viewer' : currentUserRole);
    setIsProfileOwner(profileOwner);
    setIsLoading(false);

    logger.debug('📋 Candidate profile initialized from server data:', {
      viewerRole: isSharedLink ? 'shared_viewer' : currentUserRole,
      isOwner: profileOwner,
      candidateId: initialCandidate.id,
    });

  }, [initialCandidate, isSharedLink, token]);

  // Store candidate ID in localStorage for ApplicationStatusSection
  // ⚠️ FIX: Use memoized candidateId instead of entire candidateData object
  useEffect(() => {
    if (candidateId) {
      logger.debug('Setting candidateId in localStorage:', candidateId);
      localStorage.setItem('candidateId', candidateId.toString());
    }
  }, [candidateId]);

  // Check if contact is already unlocked (for employers viewing candidates)
  // ⚠️ FIX: Use memoized candidateId and add cleanup for async operation
  useEffect(() => {
    let cancelled = false;
    
    const checkUnlockStatus = async () => {
      // Only check if viewing someone else's profile and user is an employer
      if (candidateId && viewerRole === 'employer' && !isProfileOwner) {
        try {
          const status = await fetchUnlockStatus(candidateId);
          if (!cancelled) {
            contactUnlockModal.setIsContactUnlocked(status.is_unlocked);
            logger.debug('📋 Contact unlock status:', status.is_unlocked);
          }
        } catch (error) {
          if (!cancelled) {
            logger.error('❌ Failed to check unlock status:', error);
            // Default to locked if check fails
            contactUnlockModal.setIsContactUnlocked(false);
          }
        }
      }
    };

    checkUnlockStatus();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateId, viewerRole, isProfileOwner]);

  // Fetch connections count for the candidate profile
  // ⚠️ FIX: Use memoized candidateUserId and add cleanup
  useEffect(() => {
    let cancelled = false;
    
    const fetchConnectionsCount = async () => {
      if (!candidateUserId) return;
      
      try {
        logger.debug('🔄 Fetching connections count for candidate:', candidateUserId);

        // Check if this is the profile owner
        const currentUserId = localStorage.getItem('userId');
        const currentUserRole = localStorage.getItem('userRole');
        const isProfileOwner = currentUserRole === 'candidate' &&
          candidateUserId.toString() === currentUserId;

        let count = 0;

        if (isProfileOwner) {
          // For profile owner, get their actual connection count (current user's count)
          count = await connectionService.getTotalConnectionCount();
          logger.debug('✅ Profile owner connections count:', count);
        } else {
          // For other viewers (employers), get the specific candidate's connection count
          count = await connectionService.getUserConnectionCount(candidateUserId);
          logger.debug('✅ Viewing candidate connections count:', count, 'for user_id:', candidateUserId);
        }

        if (!cancelled) {
          setConnectionsCount(count);
        }
      } catch (error) {
        if (!cancelled) {
          logger.error('❌ Failed to fetch connections count:', error);
          // Fallback to candidateData value or 0
          setConnectionsCount(candidateData?.connections || candidateData?.total_connections || 0);
        }
      }
    };

    if (candidateUserId) {
      fetchConnectionsCount();
    }

    // Listen for connection status changes to refresh count
    const handleConnectionUpdate = () => {
      logger.debug('🔄 Connection status changed, refreshing connections count...');
      if (candidateUserId && !cancelled) {
        fetchConnectionsCount();
      }
    };

    // Add event listeners for connection updates
    if (typeof window !== 'undefined') {
      window.addEventListener('connectionStatusChanged', handleConnectionUpdate);
      window.addEventListener('connectionRequestAccepted', handleConnectionUpdate);
      window.addEventListener('connectionRequestReceived', handleConnectionUpdate);
    }

    // Cleanup event listeners and async operation
    return () => {
      cancelled = true;
      if (typeof window !== 'undefined') {
        window.removeEventListener('connectionStatusChanged', handleConnectionUpdate);
        window.removeEventListener('connectionRequestAccepted', handleConnectionUpdate);
        window.removeEventListener('connectionRequestReceived', handleConnectionUpdate);
      }
    };
  }, [candidateUserId, candidateData]);

  // Fetch connection requests and total connections for profile owner
  useEffect(() => {
    const fetchConnectionRequests = async () => {
      // Only fetch for profile owner
      if (!isProfileOwner) return;

      try {
        logger.debug('🔔 Fetching connection requests for profile owner...');

        // Get cached connection data from centralized polling service instead of API calls
        const cachedConnectionsData = centralizedPollingService.getCachedData('connections');
        
        if (cachedConnectionsData) {
          // Get received requests and count pending ones
          const receivedRequests = cachedConnectionsData.received || [];
          const pendingCount = receivedRequests.filter((req: any) => req.status === 'pending').length;
          setConnectionRequestCount(pendingCount);

          // Get accepted connections for the count display  
          const acceptedConnections = cachedConnectionsData.accepted || [];
          setTotalConnectionsCount(acceptedConnections.length);
          
          logger.debug('🔔 Connection data fetched:', {
            pendingRequests: pendingCount,
            totalAcceptedConnections: acceptedConnections.length
          });
        }

      } catch (error) {
        logger.error('❌ Failed to fetch connection requests:', error);
        setConnectionRequestCount(0);
        setTotalConnectionsCount(0);
      }
    };

    if (isProfileOwner) {
      fetchConnectionRequests();

      // Listen for connection updates
      const handleConnectionUpdate = () => {
        logger.debug('🔄 Connection request status changed, refreshing...');
        fetchConnectionRequests();
      };

      // Handle immediate updates for better UX
      const handleImmediateAcceptance = () => {
        logger.debug('🔄 Immediate connection acceptance, refreshing counts...');
        // Trigger immediate refresh
        fetchConnectionRequests();
      };

      // Add event listeners for connection request updates
      if (typeof window !== 'undefined') {
        window.addEventListener('connectionStatusChanged', handleConnectionUpdate);
        window.addEventListener('connectionRequestAccepted', handleImmediateAcceptance);
        window.addEventListener('connectionRequestReceived', handleConnectionUpdate);
        window.addEventListener('connectionRequestRejected', handleConnectionUpdate);
      }

      // Cleanup event listeners
      return () => {
        if (typeof window !== 'undefined') {
          window.removeEventListener('connectionStatusChanged', handleConnectionUpdate);
          window.removeEventListener('connectionRequestAccepted', handleImmediateAcceptance);
          window.removeEventListener('connectionRequestReceived', handleConnectionUpdate);
          window.removeEventListener('connectionRequestRejected', handleConnectionUpdate);
        }
      };
    }
  }, [isProfileOwner]);

  // Fetch career plan purchases for profile owner (progressive enhancement — silent on failure)
  useEffect(() => {
    let cancelled = false;
    const fetchCareerPurchases = async () => {
      try {
        const purchases = await careerPlanService.getMyPurchases();
        if (!cancelled) setCareerPurchases(purchases);
      } catch (error) {
        if (!cancelled) logger.debug('⚠️ Career plan purchases unavailable (progressive enhancement)', error);
      }
    };
    if (isProfileOwner) fetchCareerPurchases();
    return () => { cancelled = true; };
  }, [isProfileOwner]);

  // Career plan card data from the first (most recent) purchase
  const careerPlanCard = useMemo(() => {
    if (!careerPurchases || careerPurchases.length === 0) return null;
    const purchase = careerPurchases[0];
    if (!purchase) return null;
    const plan = purchase.career_plan;
    const appointment = purchase.appointment;
    const variant =
      purchase.purchase_state === 'used' ||
      purchase.appointment_state === 'passed' ||
      purchase.appointment_state === 'completed'
        ? 'used'
        : purchase.appointment_state === 'scheduled' || purchase.appointment_state === 'confirmed'
          ? 'booked'
          : 'book';
    const parts: string[] = [];
    if (variant !== 'used') parts.push(`${plan.currency} ${plan.price}`);
    if (appointment?.scheduled_at) {
      const label = formatAppointmentLabel(appointment.scheduled_at);
      if (label) parts.push(label);
    }
    if (appointment?.duration_minutes) parts.push(`${appointment.duration_minutes} min`);
    return { plan, appointment, variant, subtitle: parts.join(' • ') };
  }, [careerPurchases]);

  // Handle return from payment page and auto-unlock
  useEffect(() => {
    // Check if we're returning from payment
    const pendingUnlock = localStorage.getItem('pending_contact_unlock');
    const unlockSlug = localStorage.getItem('unlock_candidate_slug');
    const returnUrl = localStorage.getItem('payment_return_url');
    
    logger.debug('🔍 Checking payment return:', { pendingUnlock, unlockSlug, returnUrl, currentSlug: slug });
    
    if (pendingUnlock === 'true' && unlockSlug === slug && returnUrl) {
      logger.debug('💳 Returned from payment - preparing auto-unlock');
      
      // Clear the flags
      localStorage.removeItem('pending_contact_unlock');
      localStorage.removeItem('unlock_candidate_slug');
      localStorage.removeItem('payment_return_url');
      
      // Set the pending unlock flag in state
      contactUnlockModal.setIsPendingUnlock(true);
      
      // Refetch wallet to get updated balance
      refetchWallet().then(() => {
        logger.debug('💰 Wallet refetched after payment return');
        
        // Wait a bit for everything to settle, then auto-unlock
        setTimeout(() => {
          logger.debug('🔓 Auto-unlocking contact after payment...');
          contactUnlockModal.confirmUnlock();
          contactUnlockModal.setIsPendingUnlock(false);
        }, 1000);
      });
    }
  }, [slug]); // Run when slug changes (page loads)

  // Sync unlock status from hook to local state
  useEffect(() => {
    if (isUnlockedFromHook) {
      contactUnlockModal.setIsContactUnlocked(true);
      logger.debug('✅ Contact unlock status synced from hook');
    }
  }, [isUnlockedFromHook]);

  // Real-time connection request monitoring
  useEffect(() => {
    if (!isProfileOwner) return;

    // Set up periodic refresh for connection requests (now using cached data from centralized service)
    const interval = setInterval(async () => {
      try {
        // Get cached connection data instead of API calls
        const cachedConnectionsData = centralizedPollingService.getCachedData('connections');
        
        if (cachedConnectionsData) {
          const receivedRequests = cachedConnectionsData.received || [];
          const pendingCount = receivedRequests.filter((req: any) => req.status === 'pending').length;

          // Also get accepted connections count from cached data
          const acceptedConnections = cachedConnectionsData.accepted || [];

          // Only update if counts have changed to avoid unnecessary re-renders
          if (pendingCount !== connectionRequestCount) {
            logger.debug('🔔 Real-time update: Connection request count changed:', pendingCount);
            setConnectionRequestCount(pendingCount);

            // Trigger EmployeeHeader refresh
            if (typeof window !== 'undefined') {
              const event = new CustomEvent('connectionRequestCountUpdated', {
                detail: { count: pendingCount }
              });
              window.dispatchEvent(event);
            }
          }

          if (acceptedConnections.length !== totalConnectionsCount) {
            logger.debug('🔔 Real-time update: Accepted connections count changed:', acceptedConnections.length);
            setTotalConnectionsCount(acceptedConnections.length);
          }
        }
      } catch (error) {
        logger.error('❌ Failed to refresh connection requests:', error);
      }
    }, 30000); // 30 seconds

    // Listen for real-time notifications from WebSocket or other sources
    const handleNewConnectionRequest = (event: CustomEvent) => {
      logger.debug('🔔 New connection request received:', event.detail);
      setConnectionRequestCount(prev => prev + 1);
    };

    const handleConnectionRequestHandled = (event: CustomEvent) => {
      logger.debug('🔔 Connection request handled:', event.detail);
      setConnectionRequestCount(prev => Math.max(0, prev - 1));
    };

    // Handle immediate acceptance - remove alert and update both counts
    const handleConnectionAccepted = async (event: CustomEvent) => {
      logger.debug('🔔 Connection accepted immediately:', event.detail);

      // Immediately reduce request count
      setConnectionRequestCount(prev => Math.max(0, prev - 1));

      // Immediately increase accepted connections count
      setTotalConnectionsCount(prev => prev + 1);

      // Trigger burst mode refresh in centralized polling service for accuracy
      centralizedPollingService.startBurstMode('connections', 'connection accepted from candidate page');
      
      // Get refreshed data from cache after burst mode
      setTimeout(() => {
        const cachedConnectionsData = centralizedPollingService.getCachedData('connections');
        
        if (cachedConnectionsData) {
          const receivedRequests = cachedConnectionsData.received || [];
          const pendingCount = receivedRequests.filter((req: any) => req.status === 'pending').length;
          setConnectionRequestCount(pendingCount);

          const acceptedConnections = cachedConnectionsData.accepted || [];
          setTotalConnectionsCount(acceptedConnections.length);
        }
      }, 2000); // Wait 2 seconds for burst mode to refresh data
    };

    // Handle immediate rejection - just remove alert
    const handleConnectionRejected = (event: CustomEvent) => {
      logger.debug('🔔 Connection rejected immediately:', event.detail);
      setConnectionRequestCount(prev => Math.max(0, prev - 1));
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('newConnectionRequest', handleNewConnectionRequest as EventListener);
      window.addEventListener('connectionRequestHandled', handleConnectionRequestHandled as EventListener);
      window.addEventListener('connectionRequestAccepted', handleConnectionAccepted as EventListener);
      window.addEventListener('connectionRequestRejected', handleConnectionRejected as EventListener);
      window.addEventListener('connectionStatusChanged', handleConnectionAccepted as EventListener); // Generic handler
    }

    // Cleanup
    return () => {
      clearInterval(interval);
      if (typeof window !== 'undefined') {
        window.removeEventListener('newConnectionRequest', handleNewConnectionRequest as EventListener);
        window.removeEventListener('connectionRequestHandled', handleConnectionRequestHandled as EventListener);
        window.removeEventListener('connectionRequestAccepted', handleConnectionAccepted as EventListener);
        window.removeEventListener('connectionRequestRejected', handleConnectionRejected as EventListener);
        window.removeEventListener('connectionStatusChanged', handleConnectionAccepted as EventListener);
      }
    };
  }, [isProfileOwner, connectionRequestCount]);

  // Function to refresh profile data and sync with header
  const refreshProfileData = async () => {
    logger.debug('🔄 Refreshing profile data...');
    try {
      setIsLoading(true);

      // Re-fetch the current profile data
      const currentUserId = localStorage.getItem('userId');
      const currentUserRole = localStorage.getItem('userRole');
      const data = await getCandidateBySlug(slug);

      if (data && !data.status) {
        logger.debug('✅ Profile data refreshed:', {
          id: data.id,
          completion: data.completion_percentage || data.profile_completed_percentage || 0
        });

        setCandidateData(data);

        // Only trigger header refresh for profile owners (candidates)
        const isProfileOwner = currentUserRole === 'candidate' &&
          data.user_id &&
          data.user_id.toString() === currentUserId;

        if (isProfileOwner && typeof window !== 'undefined' && (window as any).refreshCandidateProfile) {
          logger.debug('🔄 Triggering header refresh to sync completion percentage');
          (window as any).refreshCandidateProfile();
        }

        // Also update header profile data if function is available
        if (isProfileOwner && typeof window !== 'undefined' && (window as any).handleProfileUpdate) {
          logger.debug('🔄 Updating header profile data');
          (window as any).handleProfileUpdate(data);
        }
      }
    } catch (error) {
      logger.error('💥 Error refreshing profile data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Function to handle resume viewing
  const handleResumeView = async () => {
    if (!candidateData?.id || !candidateData?.resume_url) {
      logger.error('Missing candidate data or resume URL');
      return;
    }

    try {
      logger.debug('👁️ Opening resume for viewing for candidate:', candidateData.id);

      await viewCandidateResume(candidateData.id, isAuthenticated);

      logger.debug('✅ Resume opened successfully');
    } catch (error: any) {
      logger.error('💥 Resume view failed:', error);

      // Show user-friendly error message
      alert(error.message || 'Failed to view resume. Please try again.');
    }
  };

  // Listen for profile updates (e.g., from edit pages)
  useEffect(() => {
    const handleProfileUpdate = (event: CustomEvent) => {
      logger.debug('📡 Received profile update event:', event.detail);
      refreshProfileData();
    };

    if (typeof window !== 'undefined') {
      // Listen for profile update events
      window.addEventListener('candidateProfileUpdated', handleProfileUpdate as EventListener);

      // Make refresh function available globally for manual calls
      (window as any).refreshProfilePage = refreshProfileData;
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('candidateProfileUpdated', handleProfileUpdate as EventListener);
        delete (window as any).refreshProfilePage;
      }
    };
  }, [slug]);

  // Tab validation - ensure non-owners can't access private tabs
  useEffect(() => {
    if (!isLoading && !isProfileOwner) {
      // If current tab is restricted and user is not the profile owner, switch to profile tab
      if (activeTab === 'connections' || activeTab === 'savedCompanies' || activeTab === 'applications') {
        logger.debug('🔒 Access denied to private tab, switching to profile tab');
        setActiveTab('profile');
      }
    }
  }, [isProfileOwner, activeTab, isLoading]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
          <p className="mt-4 text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error || !candidateData) {
    logger.debug('🚨 Error condition triggered:', {
      error: error,
      candidateData: candidateData,
      hasCandidateData: !!candidateData,
      candidateDataType: typeof candidateData,
      candidateDataKeys: candidateData ? Object.keys(candidateData) : 'No data'
    });

    return (
      <div className="max-w-7xl mx-auto py-8 px-4">
        <div className="bg-red-50 p-6 rounded-md text-center">
          <h2 className="text-xl font-bold text-red-600 mb-4">Error Loading Profile</h2>
          <p className="mb-4">{error || 'Candidate profile not found'}</p>

          {/* Show helpful suggestions based on error type */}
          {error === 'Profile Not Found' && slug.includes('-') && (
            <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-4">
              <p className="text-blue-700">
                <strong>Profile URL may have been updated.</strong>
              </p>
              <p className="text-blue-600 text-sm mt-2">
                If this is your profile, try:
              </p>
              <ul className="text-blue-600 text-sm mt-1 list-disc list-inside">
                <li>Log in to your account and access your profile from the dashboard</li>
                <li>Check if you have any bookmarks that need updating</li>
                <li>Contact support if you continue to have issues</li>
              </ul>
            </div>
          )}

          <div className="flex gap-4 justify-center">
            <button
              className="px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 transition-colors"
              onClick={() => window.history.back()}
            >
              Go Back
            </button>
            <button
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
              onClick={() => router.push('/dashboard')}
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-screen">
      <Header />
      {isAuthenticated && <EmployeeHeader />}
      <SubHeader />
      <div className="max-w-7xl mx-auto px-2 sm:px-4 py-4 sm:py-8">
        {/* Candidate Header */}
        <div className="relative z-10">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-lg p-3 sm:p-6">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-4 sm:gap-6">
              <div className="border border-gray-200 dark:border-gray-700 rounded-full p-1 bg-white shadow-md flex-shrink-0">
                <CandidateProfileImage
                  profile_picture={candidateData.profile_picture}
                  candidate_name={candidateData.name}
                  size="xl"
                  className="border-2 border-white shadow-sm w-20 h-20 sm:w-24 sm:h-24"
                  showFallback={true}
                  rounded={true}
                />
              </div>

              <div className="flex flex-col flex-1 text-center md:text-left w-full">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">{candidateData.name}</h2>
                <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-md mt-1">
                  {candidateData.headline}
                </p>
                <div className="flex items-center justify-center md:justify-start text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-2">
                  <FaMapMarkerAlt className="mr-1 flex-shrink-0" />
                  <span className="truncate">{candidateData.location}</span>
                  <span className="mx-2">•</span>
                  <FaUserFriends className="mr-1 flex-shrink-0" />
                  <span className="whitespace-nowrap">{connectionsCount}+ connections</span>
                </div>

                <div className="flex flex-wrap justify-center md:justify-start gap-2 sm:gap-3 mt-3 sm:mt-4">
                  {/* Connect Button - Show for employers viewing candidate profiles */}
                  {!isProfileOwner && viewerRole === 'employer' && (
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                      <ConnectButtonSimple
                        targetUserId={candidateData.user_id}
                        targetRole="candidate"
                        companyName={candidateData.name}
                        className="w-full sm:w-auto justify-center"
                      />
                      <button className="px-3 sm:px-4 py-2 border border-teal-600 text-teal-600 rounded-md hover:bg-teal-50 transition-colors font-medium text-sm sm:text-base w-full sm:w-auto">
                        <FaEnvelope className="inline mr-2" />
                        Message
                      </button>
                    </div>
                  )}

                  {/* Share Button - Show for everyone including profile owner */}
                  <button 
                    onClick={() => setShowShareModal(true)}
                    className="px-3 sm:px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors font-medium text-sm sm:text-base"
                  >
                    <FaLink className="inline mr-2" />
                    Share Profile
                  </button>

                  {/* Debug info for development */}
                  {process.env.NODE_ENV === 'development' && (
                    <div className="text-xs text-gray-500 bg-gray-100 p-2 rounded w-full sm:w-auto">
                      Debug: isOwner={String(isProfileOwner)}, viewerRole={viewerRole}, userId={candidateData.user_id}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Professional Candidate Card */}
        <div className="my-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-lg overflow-hidden">

            {/* Tabs Navigation */}
            <div className="border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
              <nav className="flex min-w-full">
                <button
                  onClick={() => setActiveTab('profile')}
                  className={`px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex-shrink-0 ${activeTab === 'profile'
                      ? 'border-teal-500 text-teal-600 bg-teal-50 dark:bg-teal-900/20 dark:text-teal-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                    }`}
                >
                  Profile
                </button>
                {isProfileOwner && (
                  <>
                    <button
                      onClick={() => setActiveTab('activity')}
                      className={`px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex-shrink-0 ${activeTab === 'activity'
                          ? 'border-teal-500 text-teal-600 bg-teal-50 dark:bg-teal-900/20 dark:text-teal-400'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                        }`}
                    >
                      Activity
                    </button>
                    <button
                      onClick={() => {
                        logger.debug('🎯 Saved Jobs tab clicked');
                        setActiveTab('savedJobs');
                      }}
                      className={`px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex-shrink-0 ${activeTab === 'savedJobs'
                          ? 'border-teal-500 text-teal-600 bg-teal-50 dark:bg-teal-900/20 dark:text-teal-400'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                        }`}
                    >
                      Saved Jobs
                    </button>
                    <button
                      onClick={() => {
                        logger.debug('🏢 Saved Companies tab clicked');
                        setActiveTab('savedCompanies');
                      }}
                      className={`px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex-shrink-0 ${activeTab === 'savedCompanies'
                          ? 'border-teal-500 text-teal-600 bg-teal-50 dark:bg-teal-900/20 dark:text-teal-400'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                        }`}
                    >
                      Saved Companies
                    </button>
                  </>
                )}
                {/* Connections tab - only visible to profile owner */}
                {isProfileOwner && (
                  <button
                    onClick={() => {
                      logger.debug('🔗 Connections tab clicked');
                      setActiveTab('connections');
                    }}
                    className={`relative px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex-shrink-0 ${activeTab === 'connections'
                        ? 'border-teal-500 text-teal-600 bg-teal-50 dark:bg-teal-900/20 dark:text-teal-400'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                      }`}
                  >
                    <span className="flex items-center relative">
                      Connections
                      {totalConnectionsCount > 0 && (
                        <span className="ml-1 sm:ml-2 bg-gray-200 text-gray-700 text-xs rounded-full px-2 py-0.5 min-w-[20px] text-center">
                          {totalConnectionsCount}
                        </span>
                      )}
                      {/* Connection request notification badge - positioned closer to text */}
                      {connectionRequestCount > 0 && (
                        <div
                          className="absolute -top-2 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold border-2 border-white shadow-lg z-10 animate-pulse"
                          title={`${connectionRequestCount} new connection request${connectionRequestCount > 1 ? 's' : ''}`}
                        >
                          {connectionRequestCount}
                        </div>
                      )}
                    </span>
                  </button>
                )}
              </nav>
            </div>

            {/* Tab Content */}
            <div className="p-3 sm:p-6 lg:p-8">

              {/* Profile Tab Content */}
              {activeTab === 'profile' && (
                <div>
                  {/* Card Header with Edit Actions */}
                  <div className="bg-gradient-to-r from-teal-50 to-blue-50 dark:from-gray-700 dark:to-gray-800 px-3 sm:px-6 lg:px-8 py-4 sm:py-6 border-b border-gray-200 dark:border-gray-700 -mx-3 sm:-mx-6 lg:-mx-8 -mt-3 sm:-mt-6 lg:-mt-8 mb-4 sm:mb-6 lg:mb-8">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0">
                      <div>
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">Candidate Profile</h2>
                        <p className="text-gray-600 dark:text-gray-400 mt-1 text-sm sm:text-base">Complete professional overview</p>
                      </div>
                      {isProfileOwner && (
                        <Link
                          href={`/user/candidate/${slug}/edit`}
                          className="px-6 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors flex items-center shadow-md"
                        >
                          <FaEdit className="mr-2" />
                          Edit Profile
                        </Link>
                      )}
                    </div>
                  </div>

              {/* Contact Information Section */}
              <ContactInformationSection
                candidateData={candidateData}
                isProfileOwner={isProfileOwner}
                isContactUnlocked={contactUnlockModal.isContactUnlocked}
                unlockCost={UNLOCK_COST}
                onViewDetailsClick={contactUnlockModal.handleViewDetails}
              />

              {/* Professional Information Section */}
              <ProfessionalInformationSection candidateData={candidateData} />

              {/* Career Preferences Section */}
              <CareerPreferencesSection candidateData={candidateData} />

              {/* Education Section */}
              <EducationSection educations={candidateData.educations || []} />

              {/* Skills Section */}
              <SkillsSection skills={candidateData.skills || []} />

              {/* Career Plan Section - Only shown to profile owner (progressive enhancement) */}
              {isProfileOwner && careerPurchases && (
                <div className="mb-6 sm:mb-8 border-t border-gray-200 dark:border-gray-700 pt-6 sm:pt-8">
                  <div className="flex items-center mb-4 sm:mb-6">
                    <div className="bg-teal-100 dark:bg-teal-900 p-2 sm:p-3 rounded-lg mr-3 sm:mr-4">
                      <FaChartLine className="text-teal-600 dark:text-teal-400 text-lg sm:text-xl" />
                    </div>
                    <div>
                      <h3 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">Career Plan</h3>
                      <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">Your career coaching plan</p>
                    </div>
                  </div>

                  {careerPurchases.length === 0 ? (
                    <div className="bg-gradient-to-r from-teal-50 to-blue-50 dark:from-gray-600 dark:to-gray-700 rounded-lg p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="flex items-start sm:items-center space-x-3 flex-1 min-w-0">
                        <div className="bg-teal-100 dark:bg-teal-900 p-2 sm:p-3 rounded-lg flex-shrink-0">
                          <FaChartLine className="text-teal-600 dark:text-teal-400 text-lg sm:text-xl" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white">
                            Boost your job search with Career Plans
                          </p>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            Get 1:1 sessions with real HRs and a step-by-step plan to land your next role faster.
                          </p>
                        </div>
                      </div>
                      <Link
                        href="/career-plans"
                        className="inline-flex items-center justify-center px-4 sm:px-6 py-2.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors flex-shrink-0 shadow-md text-sm font-medium"
                      >
                        View Career Plans
                      </Link>
                    </div>
                  ) : careerPlanCard && (
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 sm:p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-3">
                            <p className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white truncate">
                              {careerPlanCard.variant === 'used' ? 'Session used' : careerPlanCard.plan.title}
                            </p>
                            {careerPlanCard.variant === 'booked' && <Badge variant="success">Active</Badge>}
                          </div>
                          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
                            {careerPlanCard.variant === 'used' ? careerPlanCard.plan.title : careerPlanCard.subtitle}
                          </p>
                        </div>
                        <Link
                          href={careerPlanCard.variant === 'used' ? '/career-plans' : '/career-plans/appointments'}
                          className="inline-flex items-center justify-center px-4 sm:px-6 py-2.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors flex-shrink-0 shadow-md text-sm font-medium"
                        >
                          {careerPlanCard.variant === 'book' && 'Book your session'}
                          {careerPlanCard.variant === 'booked' && 'Modify'}
                          {careerPlanCard.variant === 'used' && 'Buy another appointment'}
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Resume Section - Only show if profile owner OR contact is unlocked */}
              {(isProfileOwner || contactUnlockModal.isContactUnlocked) && (
                <div className="mb-6 sm:mb-8 border-t border-gray-200 dark:border-gray-700 pt-6 sm:pt-8">
                      <div className="flex items-center mb-4 sm:mb-6">
                        <div className="bg-red-100 dark:bg-red-900 p-2 sm:p-3 rounded-lg mr-3 sm:mr-4">
                          <FaFileAlt className="text-red-600 dark:text-red-400 text-lg sm:text-xl" />
                        </div>
                        <div>
                          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">Resume</h3>
                          <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">Download candidate&apos;s resume</p>
                        </div>
                      </div>

                    {candidateData.resume_url ? (
                      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 sm:p-6">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                          <div className="flex items-center space-x-3 sm:space-x-4 flex-1 min-w-0">
                            <div className="bg-red-100 dark:bg-red-900 p-2 sm:p-3 rounded-lg flex-shrink-0">
                              <svg className="h-6 w-6 sm:h-8 sm:w-8 text-red-600 dark:text-red-400" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4z" />
                                <path d="M6 8h8v1H6V8zm0 2h8v1H6v-1zm0 2h5v1H6v-1z" />
                              </svg>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white truncate">
                                {candidateData.resume_filename || `${candidateData.name}_Resume.pdf`}
                              </p>
                              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                                PDF Document • Ready for download
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full sm:w-auto">
                            <button
                              onClick={handleResumeView}
                              className="inline-flex items-center justify-center px-3 sm:px-4 py-2 border border-gray-300 dark:border-gray-600 shadow-sm text-xs sm:text-sm font-medium rounded-lg text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors w-full sm:w-auto"
                            >
                              <FaEye className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                              View
                            </button>
                            <button
                              onClick={downloadModal.open}
                              disabled={downloadModal.isDownloading}
                              className="inline-flex items-center justify-center px-3 sm:px-4 py-2 border border-transparent text-xs sm:text-sm font-medium rounded-lg text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md w-full sm:w-auto"
                            >
                              {downloadModal.isDownloading ? (
                                <>
                                  <div className="animate-spin rounded-full h-3 w-3 sm:h-4 sm:w-4 border-b-2 border-white mr-1 sm:mr-2"></div>
                                  <span className="hidden xs:inline">Downloading...</span>
                                  <span className="xs:hidden">Loading...</span>
                                </>
                              ) : (
                                <>
                                  <svg className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                  </svg>
                                  Download
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-12 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <svg className="mx-auto h-16 w-16 text-gray-400 mb-4" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                          <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No resume uploaded</h3>
                        <p className="text-gray-500 dark:text-gray-400">Resume not available for this candidate</p>
                      </div>
                    )}
                    </div>
                  )}

                  {/* Resume Builder resumes — profile owner only */}
                  {isProfileOwner && <BuilderResumesSection candidateSlug={slug} />}

                </div>
              )}

              {/* Activity Tab Content */}
              {activeTab === 'activity' && isProfileOwner && (
                <div className="relative overflow-hidden">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center">
                      <FaHistory className="text-teal-600 mr-2" />
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Activity</h3>
                    </div>
                    <div className="flex items-center space-x-4">
                      <Link
                        href={`/user/candidate/saved-jobs`}
                        className="text-teal-600 hover:text-teal-800 text-sm flex items-center"
                      >
                        <FiBookmark className="mr-1" />
                        View All Saved Jobs
                      </Link>
                      <Link
                        href={`/user/candidate/saved-companies`}
                        className="text-teal-600 hover:text-teal-800 text-sm flex items-center"
                      >
                        <FaBriefcase className="mr-1" />
                        View All Saved Companies
                      </Link>
                    </div>
                  </div>
                  <hr className="mb-6 border-gray-200 dark:border-gray-700" />

                  <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                    <ApplicationStatusSection
                      className="mobile-responsive-timeline"
                      showSimilarJobs={false}
                    />
                  </div>
                </div>
              )}

              {/* Saved Jobs Tab Content */}
              {activeTab === 'savedJobs' && isProfileOwner && (
                <div>
                  <SavedJobsTab
                    onApplyClick={(job: JobListing) => {
                      logger.debug('🎯 Candidate Profile Saved Jobs: Apply clicked for job:', job.id);
                      setSelectedJob(job);
                      setIsApplicationModalOpen(true);
                    }}
                  />
                </div>
              )}

              {/* Saved Companies Tab Content */}
              {activeTab === 'savedCompanies' && isProfileOwner && (
                <div>
                  <SavedCompaniesTab />
                </div>
              )}

              {/* Connections Tab Content - only visible to profile owner */}
              {activeTab === 'connections' && isProfileOwner && (
                <div>
                  {/* Mobile-friendly connections header */}
                  <div className="bg-gradient-to-r from-teal-50 to-blue-50 dark:from-gray-700 dark:to-gray-800 px-4 sm:px-8 py-4 sm:py-6 border-b border-gray-200 dark:border-gray-700 -mx-8 -mt-8 mb-6 sm:mb-8">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center">
                      <div>
                        <h3 className="text-lg sm:text-2xl font-bold text-gray-900 dark:text-white flex items-center">
                          <FaUserCheck className="mr-2 sm:mr-3 h-5 w-5 sm:h-6 sm:w-6 text-teal-500" />
                          Your Professional Connections
                          {totalConnectionsCount > 0 && (
                            <span className="ml-2 sm:ml-3 bg-teal-100 text-teal-700 text-sm sm:text-lg font-semibold rounded-full px-3 py-1">
                              {totalConnectionsCount}
                            </span>
                          )}
                        </h3>
                        <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mt-1">
                          View and manage your professional network connections
                          {connectionRequestCount > 0 && (
                            <span className="ml-2 text-red-600 font-medium">
                              • {connectionRequestCount} new request{connectionRequestCount > 1 ? 's' : ''}
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="hidden md:flex items-center space-x-4 text-sm text-gray-500 mt-3 sm:mt-0">
                        <div className="bg-white px-3 py-2 rounded-lg shadow-sm">
                          <FaUserCheck className="inline w-4 h-4 mr-1 text-teal-500" />
                          Network Hub
                        </div>
                        {connectionRequestCount > 0 && (
                          <div className="bg-red-100 text-red-700 px-3 py-2 rounded-lg shadow-sm flex items-center">
                            <FaBell className="inline w-4 h-4 mr-1" />
                            {connectionRequestCount} New
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Connections interface - same as employee header */}
                  <div className="min-h-[400px] sm:min-h-[600px] bg-gray-50 dark:bg-gray-700 rounded-lg p-2 sm:p-4">
                    <ConnectionsDashboard
                      hideChat={true}
                      connectionsOnly={true}
                    />
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>

      </div>

      {/* Download Confirmation Modal */}
      {downloadModal.isOpen && downloadModal.downloadOptions && candidateData && (
        <DownloadConfirmationModal
          isOpen={downloadModal.isOpen}
          onClose={downloadModal.close}
          onConfirm={downloadModal.confirm}
          candidateName={candidateData.name}
          downloadType={downloadModal.downloadOptions.download_type}
          pointsCost={downloadModal.downloadOptions.points_required}
          remainingFreeDownloads={downloadModal.downloadOptions.remaining_free_downloads}
          experienceLevel={candidateData.relevant_experience}
          isAlreadyDownloaded={downloadModal.downloadOptions.already_downloaded}
          toastMessage={downloadModal.downloadOptions.toast_message}
          insufficientBalance={downloadModal.insufficientBalance}
          currentBalance={walletData?.balance || 0}
          onRechargeClick={downloadModal.handleRechargeClick}
        />
      )}

      {/* Recharge Wallet Modal */}
      <RechargeModal
        isOpen={rechargeModal.isOpen}
        onClose={rechargeModal.close}
        getPreviewForPoints={rechargeModal.getPreviewForPoints}
        selectedPlan={rechargeModal.selectedPlan}
        onPaymentRedirect={rechargeModal.handlePaymentRedirect}
      />

      {/* Job Application Modal */}
      {selectedJob && (
        <JobApplyWrapper
          isOpen={isApplicationModalOpen}
          onClose={handleApplicationModalClose}
          job={selectedJob}
          onApplicationSubmitted={handleApplicationSubmitted}
        />
      )}

      {/* Contact Unlock Modal */}
      <CandidateContactUnlockModal
        isOpen={contactUnlockModal.isOpen}
        onClose={contactUnlockModal.closeModal}
        onConfirm={contactUnlockModal.confirmUnlock}
        candidateName={candidateData?.name || 'Candidate'}
        pointsCost={UNLOCK_COST}
        currentBalance={walletData?.balance || 0}
        isAlreadyUnlocked={contactUnlockModal.isContactUnlocked}
        insufficientBalance={(walletData?.balance || 0) < UNLOCK_COST}
        onRechargeClick={contactUnlockModal.handleRechargeClick}
      />

      {/* Auth Modal - For non-authenticated users */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        defaultMode="login"
        redirectUrl={currentPath}
        onAuthSuccess={async () => {
          logger.debug('✅ Auth successful - updating state and refetching data');
          
          // 1. Update authentication state FIRST
          setIsAuthenticated(true);
          
          // 2. Close auth modal
          setShowAuthModal(false);
          
          // 3. Wait a moment for auth token to propagate
          await new Promise(resolve => setTimeout(resolve, 300));
          
          // 4. Invalidate and refetch wallet query to force fresh data
          logger.debug('🔄 Invalidating wallet cache and refetching...');
          await queryClient.invalidateQueries({ queryKey: ['wallet'] });
          const walletResult = await refetchWallet();
          logger.debug('💰 Wallet balance after login:', walletResult.data?.balance);
          
          // 5. Refetch unlock status
          logger.debug('🔄 Refetching unlock status...');
          await refetchUnlockStatus();
          
          // 6. Show unlock modal automatically after wallet is refreshed
          setTimeout(() => {
            logger.debug('🔓 Opening unlock modal with balance:', walletResult.data?.balance);
            contactUnlockModal.openModal();
          }, 500);
        }}
      />

      {/* Recharge Modal - Reused for both resume and contact unlock */}
      {rechargeModal.isOpen && (
        <RechargeModal
          isOpen={rechargeModal.isOpen}
          onPaymentRedirect={rechargeModal.handlePaymentRedirect}
          onClose={() => {
            rechargeModal.close();
            
            // Refetch wallet after recharge modal closes
            refetchWallet().then(() => {
              // Check if we need to auto-unlock after recharge
              if (rechargeModal.isPendingUnlock) {
                logger.debug('🔄 Auto-unlocking after recharge...');
                rechargeModal.setIsPendingUnlock(false);
                
                // Wait a bit for wallet to update, then unlock
                setTimeout(() => {
                  contactUnlockModal.confirmUnlock();
                }, 500);
              }
            });
          }}
        />
      )}

      {/* Social Share Modal with Short Link Support */}
      {showShareModal && logger.debug('🎯 Opening share modal with:', { 
        candidateId: candidateData?.id, 
        name: candidateData?.name,
        type: 'candidate',
        enableShortLink: true 
      })}
      {showShareModal && candidateData && candidateData.id && (
        <SocialShareModal
          isOpen={true}
          onClose={() => setShowShareModal(false)}
          jobTitle={`${candidateData.name} - ${candidateData.headline || 'Professional Profile'}`}
          jobUrl={currentFullUrl}
          companyName={candidateData.location || ''}
          type="candidate"
          entityId={typeof candidateData.id === 'number' ? candidateData.id : parseInt(candidateData.id)}
          enableShortLink={true}
        />
      )}

      <Footer />
    </div>
  );
}

