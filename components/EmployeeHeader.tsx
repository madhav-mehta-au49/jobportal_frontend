"use client";
import React, { useState, useEffect, useRef } from "react";
import { logger } from '@/app/lib/logger';
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CogIcon,
  LogOutIcon,
  UserIcon,
  WalletIcon,
  BellIcon,
  MessageCircle,
  Users
} from "lucide-react";
import { Notification, NotificationItem } from "./notification";
import { NotificationBell } from "./NotificationBell";
import { getCurrentUserCandidateProfile } from "../app/services/candidate/candidateApi";
import { redirectToProfile, clearUserAuth } from "../app/utils/auth";
import { formatImageUrl } from "../app/utils/url-helpers";
import { useWallet } from "@/hooks/useWallet";
import DefaultAvatar from "./DefaultAvatar";
import CandidateProfileImage from "./CandidateProfileImage";
import CompanyLogo from "./CompanyLogo";
import { useAuth } from '@/app/contexts/AuthContext';
import PasswordChangeNotificationBanner from './PasswordChangeNotificationBanner';
import ChangePasswordModal from '@/app/components/ChangePasswordModal';

import { HeaderProfileTimeline } from './HeaderProfileTimeline';
import { MobileProfileTimeline } from './MobileProfileTimeline';
import LinkedInMessagingWorking from './LinkedInMessagingWorking';
import DashboardMessaging from './DashboardMessaging';
import ConnectionRequestManager from './ConnectionRequestManager';
import { FaUserCheck, FaEnvelope } from 'react-icons/fa';
import Header from '../app/web/components/header';
import SubHeader from './subheader';
import { connectionService } from '../app/services/connectionService';
import { webSocketService } from '../app/services/webSocketService';
import { centralizedPollingService } from '../app/services/centralizedPollingService';
import { useFirebaseBadges } from '../hooks/useFirebaseBadges';

/**
 * Refresh authentication session with backend
 * Uses httpOnly cookies (NOT tokens) for authentication
 * Cookie-based auth: tokens are in httpOnly cookies, automatically sent with credentials: 'include'
 */
const refreshAuthToken = async (): Promise<boolean> => {
  try {
    logger.debug('🔄 Attempting to refresh authentication session...');
    
    // Cookie-based auth: httpOnly cookies sent automatically via credentials: 'include'
    // NO Authorization header needed - that's for token-based auth
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/user`, {
      method: 'GET',
      credentials: 'include', // Sends httpOnly cookies automatically
      headers: { 
        'Accept': 'application/json'
      }
    });
    
    if (response.ok) {
      const data: any = await response.json();
      if (data.status === 'success' && data.user) {
        // Update localStorage UI state (NOT tokens - those are in httpOnly cookies)
        localStorage.setItem('isAuthenticated', 'true');
        localStorage.removeItem('authNeedsRefresh');
        logger.debug('✅ Authentication session refreshed successfully');
        return true;
      }
    } else if (response.status === 401) {
      logger.debug('🔒 Session expired, user needs to re-authenticate');
      localStorage.setItem('authNeedsRefresh', 'true');
    } else {
      logger.debug('❌ Session refresh failed with status:', response.status);
      const errorData = await response.json().catch(() => null);
      logger.debug('Error details:', errorData);
    }
    
    logger.debug('❌ Failed to refresh session');
    return false;
  } catch (error) {
    logger.error('💥 Error refreshing session:', error);
    return false;
  }
};

// Module-level cache: persists across remounts so every page navigation doesn't
// trigger a new API fetch. These survive full component unmount/remount cycles.
let _empHeaderLastCandidateFetch = 0;
let _empHeaderLastCompanyFetch = 0;
let _empHeaderCandidateProfileCache: any = null;
let _empHeaderCompanyProfileCache: any = null;
const PROFILE_REFETCH_INTERVAL = 5 * 60 * 1000; // 5 minutes

export const EmployeeHeader: React.FC = () => {
  const router = useRouter();
  
  // ✅ FIX: Use AuthContext as SINGLE SOURCE OF TRUTH for all auth state
  const { user: authUser, isAuthenticated, logout, updateUser } = useAuth();
  
  // Derive auth values from AuthContext (read-only)
  const userRole = authUser?.role || null;
  const userName = authUser?.name || 'User';
  
  const [userPoints, setUserPoints] = useState(0);
  // Seed state from module-level cache so re-mounted component shows data immediately
  const [candidateProfile, setCandidateProfile] = useState<any>(_empHeaderCandidateProfileCache);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  // Add state for company profile data
  const [companyProfile, setCompanyProfile] = useState<any>(_empHeaderCompanyProfileCache);
  const [isLoadingCompanyProfile, setIsLoadingCompanyProfile] = useState(false);

  // Use useWallet hook to get real-time wallet balance
  const { data: walletData, isLoading: walletLoading } = useWallet();
  
  // Password change modal state
  const [showPasswordChangeModal, setShowPasswordChangeModal] = useState(false);

  // Update userPoints when wallet data is loaded to keep them in sync
  useEffect(() => {
    if (walletData?.balance !== undefined && !walletLoading) {
      setUserPoints(walletData.balance);
      // Update localStorage with fresh data
      localStorage.setItem('userPoints', walletData.balance.toString());
    }
  }, [walletData, walletLoading]);

  // Refs for click outside functionality
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  // Profile dropdown state
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  
  // Messaging component state  
  const [showMessaging, setShowMessaging] = useState(false);
  
  // Connections component state
  const [showConnections, setShowConnections] = useState(false);
  const [activeConnectionTab, setActiveConnectionTab] = useState('myConnections');
  
  // Unread messages count
  const [unreadCount, setUnreadCount] = useState(0);
  
  // Connection request count for real-time badge
  const [connectionRequestCount, setConnectionRequestCount] = useState(0);
  
  // Firebase real-time badge counts
  const firebaseBadges = useFirebaseBadges(authUser?.id);

  // Override polling-based counts with Firebase real-time data when available
  useEffect(() => {
    setUnreadCount(firebaseBadges.unread_messages);
    setConnectionRequestCount(firebaseBadges.pending_connections);
  }, [firebaseBadges]);
  
  // Handler to open messaging with specific user
  const handleChatOpen = (userId: number) => {
    setShowConnections(false);
    setShowMessaging(true);
    // Store the target user ID for messaging
    sessionStorage.setItem('targetChatUserId', userId.toString());
  };
  const loadFreshProfileData = async (userId: string) => {
    try {
      // STEP 1: Clear ALL existing cache data
      Object.keys(localStorage).forEach(key => {
        if (key.includes('candidateProfile') || key.includes('profile')) {
          localStorage.removeItem(key);
        }
      });
      
      // STEP 2: Force fresh API call
      const response = await getCurrentUserCandidateProfile();
      
      if (response && response.candidate && response.candidate.id) {
        // STEP 3: Get fresh completion percentage
        const freshCompletion = response.candidate.completion_percentage || 
                               response.candidate.profile_completed_percentage || 0;
        
        // STEP 4: Set profile with fresh data
        const profileWithMeta = {
          ...response.candidate,
          _loadedAt: Date.now(),
          _userId: userId,
          _freshCompletion: freshCompletion
        };
        _empHeaderCandidateProfileCache = profileWithMeta;
        setCandidateProfile(profileWithMeta);
        
        return response.candidate;
      } else {
        logger.debug('ℹ️ No profile found - user should create one');
        _empHeaderCandidateProfileCache = null;
        setCandidateProfile(null);
        return null;
      }
    } catch (error) {
      logger.error('💥 Error loading fresh profile:', error);
      setCandidateProfile(null);
      return null;
    }
    // Note: No loading state reset needed since we don't show loading UI
  };

  // PERMANENT FIX: Profile completion display with fresh data guarantee
  const getProfileCompletion = () => {
    if (!candidateProfile) return 0;
    
    const completion = candidateProfile.completion_percentage || 
                      candidateProfile.profile_completed_percentage || 
                      candidateProfile._freshCompletion || 0;
    
    const userId = typeof window !== 'undefined' ? localStorage.getItem('userId') : null;
    
    return completion;
  };

  // Helper function to check if candidate has a valid and complete profile
  const hasValidProfile = () => {
    return candidateProfile && candidateProfile.id && candidateProfile.name && 
           (candidateProfile.profile_completed_percentage >= 100 || getProfileCompletion() >= 100);
  };

  // NEW: Company profile completion functionality - CHECK REAL COMPANY PROFILE
  const loadCompanyProfileData = async (userId: string) => {
    try {
      const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/companies/me`;
      
      // Try to fetch the user's actual company profile from Laravel backend
      const response = await fetch(apiUrl, {
        credentials: 'include', // Include httpOnly cookies
        headers: { 
          'Accept': 'application/json'
        }
      });
      
      logger.debug('🏢 API Response status:', response.status);
      logger.debug('🏢 API Response ok:', response.ok);
      
      if (response.ok) {
        const data: any = await response.json();
        logger.debug('🏢 API Response data:', data);
        
        if (data.status === 'success' && data.data && data.data.company) {
          logger.debug('✅ Company profile found:', data.data.company);
          _empHeaderCompanyProfileCache = data.data.company;
          setCompanyProfile(data.data.company);
          return data.data.company;
        } else {
          logger.debug('❌ No company data in successful response:', data);
        }
      } else if (response.status === 404) {
        logger.debug('🏢 Route not found or authentication failed - treating as no company profile');
        // For now, treat 404 as "no company profile" until authentication is fixed
      } else if (response.status === 401) {
        logger.debug('🔒 Authentication failed - user needs to log in again');
        // Token is invalid, user needs to re-authenticate
        localStorage.setItem('authNeedsRefresh', 'true');
      } else {
        const errorText = await response.text();
        logger.debug('❌ API Error response:', errorText);
      }
      
      // If no company profile found or API error
      logger.debug('❌ No company profile found - user needs to create one');
      _empHeaderCompanyProfileCache = null;
      setCompanyProfile(null);
      return null;
      
    } catch (error) {
      logger.error('💥 Error loading company profile:', error);
      setCompanyProfile(null);
      return null;
    }
    // Note: No loading state reset needed since we don't show loading UI
  };

  // NEW: Get company profile completion percentage
  const getCompanyProfileCompletion = () => {
    if (!companyProfile) return 0;
    
    const completion = companyProfile.completion_percentage || 0;
    
    return completion;
  };

  // Helper function to check if employer has a valid company profile
  const hasValidCompanyProfile = () => {
    return companyProfile && companyProfile.id && companyProfile.name;
  };

  useEffect(() => {
    const checkAuthState = () => {
      const savedPoints = localStorage.getItem('userPoints');
      
      logger.debug('🔍 EmployeeHeader: Checking auth state:', {
        isAuthenticatedFromContext: isAuthenticated,
        userRoleFromContext: userRole,
        userNameFromContext: userName,
        authUser: authUser
      });
      
      // ✅ FIX: No need to clear states - AuthContext handles this
      // Just sync points from localStorage if available
      if (savedPoints) setUserPoints(parseInt(savedPoints, 10));
      
      // Clear profile data if not authenticated
      if (!isAuthenticated) {
        logger.debug('🧹 EmployeeHeader: Not authenticated, clearing profile data');
        _empHeaderLastCandidateFetch = 0;
        _empHeaderLastCompanyFetch = 0;
        _empHeaderCandidateProfileCache = null;
        _empHeaderCompanyProfileCache = null;
        setCandidateProfile(null);
        setCompanyProfile(null);
        return;
      }
      
      // Check if session refresh is needed (cookie-based auth)
      const authNeedsRefresh = localStorage.getItem('authNeedsRefresh') === 'true';
      if (isAuthenticated && authNeedsRefresh) {
        logger.debug('🔄 Session refresh needed, attempting refresh...');
        refreshAuthToken().then(success => {
          if (!success) {
            // If refresh failed, user may need to re-authenticate
            logger.debug('⚠️ Session refresh failed, may need re-authentication');
            // Don't immediately log out - give user a chance to continue
          }
        });
      }

      logger.debug('🏠 EmployeeHeader Dropdown States:', { 
        isProfileMenuOpen: false,
        userRole: userRole,
        isAuthenticated: isAuthenticated
      });
      
      logger.debug('🔔 EmployeeHeader: Auth state from context:', { 
        isAuthenticated: isAuthenticated, 
        userRole: userRole 
      });

      // Get userId from AuthContext
      const userId = authUser?.id?.toString() || null;

      // PERMANENT FIX: Load fresh profile data for candidates (only on initial load or after 5 min)
      // Uses module-level _empHeaderLastCandidateFetch so the guard survives page-navigation remounts
      const now = Date.now();
      if (userRole === 'candidate' && userId && isAuthenticated &&
          (now - _empHeaderLastCandidateFetch > PROFILE_REFETCH_INTERVAL)) {
        logger.debug('🔄 Profile load for candidate:', userId);
        _empHeaderLastCandidateFetch = now;
        
        // Load profile data and handle response properly (don't show loading state for initial load)
        loadFreshProfileData(userId).then(profile => {
          if (profile) {
            logger.debug('✅ Profile loaded successfully:', profile.slug || profile.id);
          } else {
            logger.debug('ℹ️ No profile found - user should create one');
          }
        }).catch(error => {
          logger.error('❌ Error loading profile:', error);
          setCandidateProfile(null);
        });
      } else if (userRole !== 'candidate') {
        _empHeaderCandidateProfileCache = null;
        setCandidateProfile(null);
      }

      // NEW: Load company profile data for employers (only on initial load or after 5 min)
      // Uses module-level _empHeaderLastCompanyFetch so the guard survives page-navigation remounts
      if (userRole === 'employer' && userId && isAuthenticated &&
          (now - _empHeaderLastCompanyFetch > PROFILE_REFETCH_INTERVAL)) {
        logger.debug('🏢 Company profile load for employer:', userId);
        _empHeaderLastCompanyFetch = now;
        loadCompanyProfileData(userId);
      } else if (userRole !== 'employer') {
        _empHeaderCompanyProfileCache = null;
        setCompanyProfile(null);
      }

      // ✅ NO REDUNDANT API CALLS - AuthContext already has all user data
      // The redundant /user fetch has been removed to prevent:
      // 1. Infinite loading states during navigation
      // 2. Duplicate API calls (AuthContext already fetches /user)
      // 3. Performance issues from unnecessary network requests
      // 4. Race conditions between AuthContext and EmployeeHeader
      
      logger.debug('✅ EmployeeHeader: Auth state check complete from AuthContext');
    };
    
    // Initial check
    checkAuthState();
    
    // ✅ FIX: Watch AuthContext changes to refresh component state
    // No need to watch localStorage - AuthContext is the source of truth
    
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, authUser, userRole]); // Only react to auth changes; profile state changes must NOT re-trigger this effect (causes fetch loop)

  // 🔄 Listen for profile creation/update events (only for manual updates)
  useEffect(() => {
    const handleProfileUpdate = (event: CustomEvent) => {
      logger.debug('📡 Profile update event received:', event.detail);
      const currentUserId = authUser?.id?.toString();
      
      // Only refresh if this is a manual update event (not automatic)
      if (event.detail?.manual && userRole === 'candidate' && currentUserId) {
        logger.debug('🔄 Refreshing candidate profile after manual update event');
        loadFreshProfileData(currentUserId);
      }
    };

    const handleCompanyProfileUpdate = (event: CustomEvent) => {
      logger.debug('📡 Company profile update event received:', event.detail);
      const currentUserId = authUser?.id?.toString();
      
      // Only refresh if this is a manual update event (not automatic)
      if (event.detail?.manual && userRole === 'employer' && currentUserId) {
        logger.debug('🔄 Refreshing company profile after manual update event');
        loadCompanyProfileData(currentUserId);
      }
    };

    // 🤫 Silent profile data update - no loading states, just refresh data in background
    const handleSilentProfileDataUpdate = async (event: CustomEvent) => {
      logger.debug('🤫 Silent profile data update received:', event.detail);
      const currentUserId = authUser?.id?.toString();
      
      if (event.detail?.silent && userRole === 'candidate' && currentUserId) {
        logger.debug('🔄 Silently updating candidate profile data in background...');
        
        // Load fresh profile data without setting loading state
        try {
          const response = await getCurrentUserCandidateProfile();
          if (response && response.candidate && response.candidate.id) {
            logger.debug('✅ Silent profile update completed:', {
              completion: response.candidate.completion_percentage || response.candidate.profile_completed_percentage || 0
            });
            
            // Update profile state directly without loading indicators
            setCandidateProfile({
              ...response.candidate,
              _loadedAt: Date.now(),
              _userId: currentUserId,
              _silentUpdate: true
            });
          }
        } catch (error) {
          logger.debug('❌ Silent profile update failed:', error);
        }
      }
    };

    // Add event listeners for profile updates
    window.addEventListener('candidateProfileUpdated', handleProfileUpdate as EventListener);
    window.addEventListener('companyProfileUpdated', handleCompanyProfileUpdate as EventListener);
    window.addEventListener('profileDataUpdated', handleSilentProfileDataUpdate as unknown as EventListener);
    
    return () => {
      window.removeEventListener('candidateProfileUpdated', handleProfileUpdate as EventListener);
      window.removeEventListener('companyProfileUpdated', handleCompanyProfileUpdate as EventListener);
      window.removeEventListener('profileDataUpdated', handleSilentProfileDataUpdate as unknown as EventListener);
    };
  }, [authUser, userRole]); // Watch authUser and userRole from context

  // Notifications state
  // REMOVED - Using NotificationBell component instead

  // Profile dropdown state
  // const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false); // Already declared above

  // Fetch notifications effect
  // REMOVED - Using NotificationBell component instead

  // PERMANENT FIX: Manual refresh function - Only refresh when explicitly requested
  const refreshCandidateProfile = async () => {
    const currentUserId = authUser?.id?.toString();
    
    if (userRole === 'candidate' && currentUserId) {
      logger.debug('🔄 MANUAL REFRESH triggered for user:', currentUserId);
      
      // Set loading state temporarily
      setIsLoadingProfile(true);
      
      try {
        // Force clear all cached profile data
        Object.keys(localStorage).forEach(key => {
          if (key.includes('candidateProfile') || key.includes('profile')) {
            localStorage.removeItem(key);
            logger.debug('🗑️ Cleared cache during manual refresh:', key);
          }
        });
        
        // Reload profile data from API with timestamp to prevent caching
        const refreshedProfile = await loadFreshProfileData(currentUserId);
        
        // Log profile picture status
        if (refreshedProfile) {
          logger.debug('🖼️ Profile picture status after refresh:', {
            hasProfilePicture: !!refreshedProfile.profile_picture,
            profilePictureUrl: refreshedProfile.profile_picture
          });
        }
        
        return refreshedProfile;
      } finally {
        // Always clear loading state
        setIsLoadingProfile(false);
      }
    }
    
    return null;
  };

  // NEW: Manual refresh function for company profiles - Only refresh when explicitly requested
  const refreshCompanyProfile = async () => {
    const currentUserId = authUser?.id?.toString();
    
    if (userRole === 'employer' && currentUserId) {
      logger.debug('🏢 MANUAL COMPANY REFRESH triggered for user:', currentUserId);
      
      // Note: Loading silently without showing UI loading state
      
      try {
        // Force clear all cached company profile data
        Object.keys(localStorage).forEach(key => {
          if (key.includes('companyProfile') || key.includes('company')) {
            localStorage.removeItem(key);
            logger.debug('🗑️ Cleared company cache during manual refresh:', key);
          }
        });
        
        // Reload company profile data from API
        const refreshedCompanyProfile = await loadCompanyProfileData(currentUserId);
        
        // Log company profile status
        if (refreshedCompanyProfile) {
          logger.debug('🏢 Company profile status after refresh:', {
            companyId: refreshedCompanyProfile.id,
            companyName: refreshedCompanyProfile.name,
            completion: refreshedCompanyProfile.completion_percentage
          });
          
          // Trigger main header refresh by dispatching a custom event (manual flag)
          window.dispatchEvent(new CustomEvent('companyProfileUpdated', {
            detail: { 
              companyProfile: refreshedCompanyProfile,
              userId: currentUserId,
              manual: true
            }
          }));
        }
        
        return refreshedCompanyProfile;
      } catch (error) {
        logger.error('💥 Error during manual company profile refresh:', error);
        return null;
      }
      // Note: No loading state reset needed since we don't show loading UI
    }
    
    return null;
  };

  // PERMANENT FIX: Make refresh available globally
  useEffect(() => {
    (window as any).refreshCandidateProfile = refreshCandidateProfile;
    (window as any).loadFreshProfileData = loadFreshProfileData;
    (window as any).getProfileCompletion = getProfileCompletion;
    
    // NEW: Make company profile functions available globally
    (window as any).loadCompanyProfileData = loadCompanyProfileData;
    (window as any).getCompanyProfileCompletion = getCompanyProfileCompletion;
    (window as any).refreshCompanyProfile = refreshCompanyProfile;
    (window as any).refreshCompanyProfile = refreshCompanyProfile;
    
    return () => {
      delete (window as any).refreshCandidateProfile;
      delete (window as any).loadFreshProfileData;
      delete (window as any).getProfileCompletion;
      delete (window as any).loadCompanyProfileData;
      delete (window as any).getCompanyProfileCompletion;
      delete (window as any).refreshCompanyProfile;
      delete (window as any).refreshCompanyProfile;
    };
  }, [candidateProfile, companyProfile]);

  // Close dropdowns if clicked outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      
      if (isProfileMenuOpen && profileDropdownRef.current && !profileDropdownRef.current.contains(target)) {
        setIsProfileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isProfileMenuOpen]);

  // Debug logging for dropdown state
  useEffect(() => {
    logger.debug('🎯 EmployeeHeader Dropdown States:', {
      isProfileMenuOpen,
      userRole,
      isAuthenticated
    });
  }, [isProfileMenuOpen, userRole, isAuthenticated]);

  // Load unread messages count using cached data (no API calls)
  useEffect(() => {
    if (!isAuthenticated || !userRole) return;

    // Function to update unread count from cache
    const updateUnreadCountFromCache = () => {
      const connections = centralizedPollingService.getAcceptedConnections();
      const totalUnread = connections.reduce((sum, conn) => sum + (conn.unread_count || 0), 0);
      setUnreadCount(totalUnread);
    };

    // Subscribe to centralized polling for automatic updates
    const unsubscribe = centralizedPollingService.subscribe('connections', (data) => {
      if (data.accepted) {
        const totalUnread = data.accepted.reduce((sum: number, conn: any) => sum + (conn.unread_count || 0), 0);
        setUnreadCount(totalUnread);
        logger.debug('📊 Unread count updated from polling:', totalUnread);
      }
    });

    // Listen for message events to update unread count immediately from cache
    const handleMessageUpdate = () => {
      updateUnreadCountFromCache();
    };

    // Add event listeners for real-time updates
    window.addEventListener('messageRead', handleMessageUpdate);
    window.addEventListener('messageSent', handleMessageUpdate);
    window.addEventListener('messageReceived', handleMessageUpdate);
    window.addEventListener('messageCountChanged', handleMessageUpdate);

    return () => {
      unsubscribe();
      window.removeEventListener('messageRead', handleMessageUpdate);
      window.removeEventListener('messageSent', handleMessageUpdate);
      window.removeEventListener('messageReceived', handleMessageUpdate);
      window.removeEventListener('messageCountChanged', handleMessageUpdate);
    };
  }, [isAuthenticated, userRole]);

  // (Intentionally empty) - Profile refresh on creation removed to fix signout-after-creation race condition.
  // The checkAuthState effect (above) already loads profile data on mount with a 5-min throttle.

  // Load connection request count for real-time badge using centralized polling
  useEffect(() => {
    if (!isAuthenticated || !userRole) return;

    // ✅ Subscribe to centralized polling service (no initial API call - polling provides data)
    const unsubscribe = centralizedPollingService.subscribe('connectionCount', (data) => {
      if (data.count !== undefined) {
        setConnectionRequestCount(data.count);
      }
    });

    // Listen for connection events to update count immediately
    const handleConnectionUpdate = async (event: any) => {
      try {
        // Small delay to ensure backend has processed the request
        setTimeout(() => {
          centralizedPollingService.refresh('connectionCount', true);
        }, 500);
      } catch (error) {
        logger.error('Failed to update connection request count via event:', error);
      }
    };

    // Add event listeners for real-time connection updates
    window.addEventListener('connectionStatusChanged', handleConnectionUpdate);
    window.addEventListener('connectionRequestReceived', handleConnectionUpdate);
    window.addEventListener('connectionRequestAccepted', handleConnectionUpdate);
    window.addEventListener('connectionRequestRejected', handleConnectionUpdate);

    // Add WebSocket listeners for real-time connection request updates
    const handleWebSocketConnectionRequest = (payload: any) => {
      logger.debug('🔔 WebSocket: Connection request received:', payload);
      // Trigger immediate count refresh via centralized service
      centralizedPollingService.refresh('connectionCount', true);
    };

    const handleWebSocketConnectionAccepted = (payload: any) => {
      logger.debug('🔔 WebSocket: Connection accepted:', payload);
      // Trigger immediate count refresh via centralized service
      centralizedPollingService.refresh('connectionCount', true);
    };

    // Subscribe to WebSocket events if connected
    if (webSocketService.isConnected()) {
      webSocketService.on('connectionRequestReceived', handleWebSocketConnectionRequest);
      webSocketService.on('connectionAccepted', handleWebSocketConnectionAccepted);
      webSocketService.on('notification', (payload: any) => {
        // Handle connection-related notifications
        if (payload.type === 'connection_request' || payload.type === 'connection_accepted') {
          logger.debug('🔔 WebSocket: Connection notification received:', payload);
          centralizedPollingService.refresh('connectionCount', true);
        }
      });
    }

    return () => {
      unsubscribe(); // Unsubscribe from centralized polling
      window.removeEventListener('connectionStatusChanged', handleConnectionUpdate);
      window.removeEventListener('connectionRequestReceived', handleConnectionUpdate);
      window.removeEventListener('connectionRequestAccepted', handleConnectionUpdate);
      window.removeEventListener('connectionRequestRejected', handleConnectionUpdate);
      
      // Clean up WebSocket listeners
      if (webSocketService.isConnected()) {
        webSocketService.off('connectionRequestReceived', handleWebSocketConnectionRequest);
        webSocketService.off('connectionAccepted', handleWebSocketConnectionAccepted);
      }
    };
  }, [isAuthenticated, userRole]);

  return (
    <>
      {(() => {
        if (!isAuthenticated) {
          return null;
        }
        
        return (
          <>
            {/* Mobile overlay for dropdowns */}
            {isProfileMenuOpen && (
            <div 
              className="fixed inset-0 bg-black bg-opacity-25 z-40 sm:hidden"
              onClick={() => {
                setIsProfileMenuOpen(false);
              }}
            />
          )}

          {/* Connections Modal Overlay - Below All Headers */}
          {showConnections && (
            <>
              <div 
                className="fixed top-0 left-0 right-0 bottom-0 bg-black bg-opacity-50 z-[9998]"
                onClick={() => setShowConnections(false)}
              />
              <div className="fixed top-0 left-0 right-0 bottom-0 z-[9999] flex flex-col">
                {/* Preserve space for all headers */}
                <div className="flex-shrink-0 bg-white shadow-md">
                  <Header />
                  <header className="bg-gray-900 text-white px-4 sm:px-6 py-4 shadow-md relative z-40">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-4 flex-shrink-0">
                        <span className="font-bold text-lg sm:text-xl">
                          {userRole === 'candidate' ? 'Candidate Portal' : 'Employer Portal'}
                        </span>
                      </div>
                      <div className="flex-1 flex justify-center items-center px-2 sm:px-4 min-w-0">
                        {isAuthenticated && userRole && (
                          <HeaderProfileTimeline 
                            candidateProfile={userRole === 'candidate' ? candidateProfile : companyProfile}
                            isLoading={userRole === 'candidate' ? isLoadingProfile : isLoadingCompanyProfile}
                            onRefresh={userRole === 'candidate' ? refreshCandidateProfile : refreshCompanyProfile}
                            userRole={userRole || 'candidate'}
                          />
                        )}
                      </div>
                      <div className="flex items-center space-x-4 sm:space-x-6 flex-shrink-0">
                        <span className="text-sm text-gray-300">Connections</span>
                      </div>
                    </div>
                  </header>
                  <SubHeader />
                </div>
                
                {/* Connections content area with enhanced scrolling */}
                <div 
                  className="flex-1 bg-gray-50 dark:bg-gray-900 relative overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
                  style={{
                    scrollBehavior: 'smooth',
                    scrollbarWidth: 'thin',
                    scrollbarColor: '#cbd5e1 #f1f5f9'
                  }}
                >
                  {/* Close button */}
                  <button
                    onClick={() => setShowConnections(false)}
                    className="sticky top-4 right-4 z-20 ml-auto mr-4 p-2 bg-white hover:bg-gray-100 rounded-full shadow-lg transition-colors border border-gray-200 flex"
                    aria-label="Close connections"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                  
                  {/* Connections Container - Enhanced scrollable layout */}
                  <div className="max-w-7xl mx-auto px-4 pb-8">
                    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-lg">
                      {/* Connection Management Header - Fixed */}
                      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 sm:px-6 py-4 sticky top-0 z-10">
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                          <Users className="mr-2 h-5 w-5 text-teal-500" />
                          Connection Management
                        </h2>
                        
                        {/* Sub-tabs Navigation - Responsive and sticky */}
                        <div className="flex flex-wrap gap-2 sm:gap-4 overflow-x-auto pb-2">
                          <button
                            onClick={() => setActiveConnectionTab('myConnections')}
                            className={`py-2 px-3 sm:px-4 border-b-2 font-medium text-xs sm:text-sm transition-colors rounded-t flex-shrink-0 ${
                              activeConnectionTab === 'myConnections'
                                ? 'border-teal-500 text-teal-600 bg-teal-50 dark:bg-teal-900 dark:text-teal-300'
                                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <div className="flex items-center">
                              <Users className="mr-1 sm:mr-2 h-3 sm:h-4 w-3 sm:w-4" />
                              <span className="hidden sm:inline">My Connections</span>
                              <span className="sm:hidden">Connections</span>
                            </div>
                          </button>
                          
                        </div>
                      </div>
                      
                      {/* Sub-tab Content - Enhanced scrollable content with smooth scrolling */}
                      <div 
                        className="max-h-[calc(100vh-200px)] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
                        style={{
                          scrollBehavior: 'smooth',
                          scrollbarWidth: 'thin',
                          scrollbarColor: '#cbd5e1 #f1f5f9'
                        }}
                      >
                        {activeConnectionTab === 'myConnections' && (
                          <div className="min-h-[400px]">
                            <LinkedInMessagingWorking 
                              defaultTab="connections" 
                              hideChat={true}
                              connectionsOnly={true}
                            />
                          </div>
                        )}
                        
                        {activeConnectionTab === 'receivedRequest' && (
                          <div className="p-4 sm:p-6 min-h-[400px]">
                            <ConnectionRequestManager 
                              type="received" 
                              onRequestUpdate={() => {
                                logger.debug('Received request updated');
                              }}
                              onChatOpen={handleChatOpen}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Messaging Modal Overlay - Below All Headers */}
          {showMessaging && (
            <>
              <div 
                className="fixed top-0 left-0 right-0 bottom-0 bg-black bg-opacity-50 z-[9998]"
                onClick={() => {
                  setShowMessaging(false);
                  sessionStorage.removeItem('targetChatUserId');
                }}
              />
              <div className="fixed top-0 left-0 right-0 bottom-0 z-[9999] flex flex-col">
                {/* Preserve space for all headers - Replicate exact page structure */}
                <div className="flex-shrink-0">
                  <Header />
                  <header className="bg-gray-900 text-white px-4 sm:px-6 py-4 shadow-md relative z-40">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-4 flex-shrink-0">
                        <span className="font-bold text-lg sm:text-xl">
                          {userRole === 'candidate' ? 'Candidate Portal' : 'Employer Portal'}
                        </span>
                      </div>
                      <div className="flex-1 flex justify-center items-center px-2 sm:px-4 min-w-0">
                        {isAuthenticated && userRole && (
                          <HeaderProfileTimeline 
                            candidateProfile={userRole === 'candidate' ? candidateProfile : companyProfile}
                            isLoading={userRole === 'candidate' ? isLoadingProfile : isLoadingCompanyProfile}
                            onRefresh={userRole === 'candidate' ? refreshCandidateProfile : refreshCompanyProfile}
                            userRole={userRole || 'candidate'}
                          />
                        )}
                      </div>
                      <div className="flex items-center space-x-4 sm:space-x-6 flex-shrink-0">
                        <span className="text-sm text-gray-300">Messaging</span>
                      </div>
                    </div>
                  </header>
                  <SubHeader />
                </div>
                
                {/* Messaging content area with enhanced scrolling */}
                <div 
                  className="flex-1 bg-gray-50 dark:bg-gray-900 relative overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
                  style={{
                    scrollBehavior: 'smooth',
                    scrollbarWidth: 'thin',
                    scrollbarColor: '#cbd5e1 #f1f5f9'
                  }}
                >
                  {/* Close button */}
                  <button
                    onClick={() => {
                      setShowMessaging(false);
                      sessionStorage.removeItem('targetChatUserId');
                    }}
                    className="sticky top-4 right-4 z-20 ml-auto mr-4 p-2 bg-white hover:bg-gray-100 rounded-full shadow-lg transition-colors border border-gray-200 flex"
                    aria-label="Close messaging"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                  
                  {/* Messaging Component Container - Enhanced scrollable layout */}
                  <div className="max-w-7xl mx-auto px-4 pb-8">
                    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-lg min-h-[calc(100vh-250px)]">
                      <div 
                        className="h-full overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
                        style={{
                          scrollBehavior: 'smooth',
                          scrollbarWidth: 'thin',
                          scrollbarColor: '#cbd5e1 #f1f5f9'
                        }}
                      >
                        <DashboardMessaging />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
          
          <header className="bg-gray-900 text-white px-2 sm:px-4 lg:px-6 py-3 sm:py-4 shadow-md relative z-40 flexible-header">
        <div className="flex justify-between items-center gap-2 sm:gap-4">
          <div className="flex items-center flex-shrink-0 min-w-0">
            <span className="font-bold text-sm sm:text-lg lg:text-xl truncate">
              {userRole === 'candidate' ? 'Candidate Portal' : 'Employer Portal'}
            </span>
          </div>

          {/* Profile Completion Timeline - Center Section - Responsive visibility */}
          <div className="flex-1 flex justify-center items-center px-2 lg:px-4 min-w-0">
            {isAuthenticated && userRole && (
              <HeaderProfileTimeline 
                candidateProfile={userRole === 'candidate' ? candidateProfile : companyProfile}
                isLoading={userRole === 'candidate' ? isLoadingProfile : isLoadingCompanyProfile}
                onRefresh={userRole === 'candidate' ? refreshCandidateProfile : refreshCompanyProfile}
                userRole={userRole || 'candidate'}
              />
            )}
          </div>

        <div className="flex items-center space-x-2 sm:space-x-3 lg:space-x-4 flex-shrink-0">
          {/* Wallet hidden for candidate & employer demo */}

          {/* Connections - For all users */}
          <button
            onClick={async (e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowConnections(true);
              
              // Trigger burst mode refresh for connection data when user opens connections
              centralizedPollingService.startBurstMode('connections', 'connections modal opened');
            }}
            className="relative p-1.5 sm:p-2 text-current hover:text-opacity-80 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 rounded-full cursor-pointer transition-all duration-200 hover:bg-black hover:bg-opacity-10"
            aria-label="View my connections"
            title="My Connections"
          >
            <Users className="h-6 w-6 text-gray-300 hover:text-green-400 transition-colors" />
            {/* Real-time connection request count badge */}
            {connectionRequestCount > 0 && (
              <div 
                key={`connection-request-badge-${connectionRequestCount}-${Date.now()}`} // Force re-render with timestamp
                className="absolute -top-1 -right-1 bg-green-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold border-2 border-white shadow-lg z-10 animate-pulse"
                style={{
                  fontSize: '10px',
                  minWidth: '20px',
                  height: '20px',
                  animation: 'pulse 2s infinite, bounce 0.6s ease-out'
                }}
                title={`${connectionRequestCount} pending connection request${connectionRequestCount === 1 ? '' : 's'}`}
              >
                {connectionRequestCount > 99 ? '99+' : connectionRequestCount}
              </div>
            )}
          </button>

          {/* Messages - For all users */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowMessaging(true);
              
              // Get unread count from cache (no API call)
              const connections = centralizedPollingService.getAcceptedConnections();
              const totalUnread = connections.reduce((sum, conn) => sum + (conn.unread_count || 0), 0);
              setUnreadCount(totalUnread);
            }}
            className="relative p-1.5 sm:p-2 text-current hover:text-opacity-80 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 rounded-full cursor-pointer transition-all duration-200 hover:bg-black hover:bg-opacity-10"
            aria-label="View messages"
            title="Messages"
          >
            <MessageCircle className="h-5 w-5 sm:h-6 sm:w-6 text-gray-300 hover:text-blue-400 transition-colors" />
            {/* Unread message count badge - Enhanced with real-time updates */}
            {unreadCount > 0 && (
              <div 
                key={`candidate-messaging-badge-${unreadCount}-${Date.now()}`} // Force re-render with timestamp
                className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center font-bold border border-white shadow-lg z-10 animate-pulse"
                style={{
                  fontSize: '8px',
                  minWidth: '16px',
                  height: '16px',
                  animation: 'pulse 2s infinite, bounce 0.6s ease-out'
                }}
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </div>
            )}
          </button>

          {/* Notifications */}
          <NotificationBell 
            userRole={userRole}
            isAuthenticated={isAuthenticated}
            firebaseUnreadCount={firebaseBadges.unread_notifications}
            className="text-gray-300"
          />

          {/* Profile Dropdown */}
          <div className="relative" ref={profileDropdownRef}>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                logger.debug('👤 Profile menu button clicked, current state:', isProfileMenuOpen);
                setIsProfileMenuOpen(!isProfileMenuOpen);
              }}
              className="flex items-center space-x-1 sm:space-x-2 text-gray-300 hover:text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 rounded-md p-1 sm:p-2 cursor-pointer transition-colors duration-200 hover:bg-gray-800"
              aria-label="User menu"
            >
              {/* Show profile picture if candidate has one, otherwise show UserIcon */}
              {userRole === 'candidate' && candidateProfile?.profile_picture ? (
                <CandidateProfileImage
                  profile_picture={candidateProfile.profile_picture}
                  candidate_name={candidateProfile.name || userName}
                  size="sm"
                  className="w-5 h-5 sm:w-6 sm:h-6"
                  showFallback={false}
                  rounded={true}
                />
              ) : (
                <UserIcon className="h-5 w-5 sm:h-6 sm:w-6" />
              )}
              <span className="text-xs sm:text-sm truncate max-w-20 sm:max-w-none">{userName}</span>
            </button>

            {isProfileMenuOpen && (
                <div className="header-dropdown w-64 sm:w-72 lg:w-80 bg-white rounded-lg shadow-2xl border border-gray-200 max-h-[80vh] overflow-y-auto transform origin-top-right animate-in slide-in-from-right-2 duration-200 z-50">
                {userRole === 'candidate' ? (
                  candidateProfile && candidateProfile.id ? (
                    <>
                      <Link
                        href={`/user/candidate/${candidateProfile.slug || candidateProfile.id}`}
                        className="flex items-center px-3 sm:px-4 py-3 sm:py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => setIsProfileMenuOpen(false)}
                      >
                        {candidateProfile.profile_picture ? (
                          <CandidateProfileImage
                            profile_picture={candidateProfile.profile_picture}
                            candidate_name={candidateProfile.name || 'Profile'}
                            size="sm"
                            className="mr-2 sm:mr-3 w-4 h-4 sm:w-5 sm:h-5"
                            showFallback={true}
                            rounded={true}
                          />
                        ) : (
                          <div className="mr-2 sm:mr-3 flex-shrink-0">
                            <DefaultAvatar 
                              name={candidateProfile.name} 
                              size="sm" 
                              type="candidate" 
                            />
                          </div>
                        )}
                        <div className="flex flex-col min-w-0">
                          <span className="truncate">View Profile</span>
                          <span className="text-xs text-green-600 font-medium">
                            {getProfileCompletion()}% Complete
                          </span>
                        </div>
                      </Link>
                      
                      <Link
                        href={`/user/candidate/${candidateProfile?.slug || candidateProfile?.id}/edit`}
                        className="flex items-center px-3 sm:px-4 py-3 sm:py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => setIsProfileMenuOpen(false)}
                      >
                        <CogIcon className="mr-2 sm:mr-3 h-4 w-4 sm:h-5 sm:w-5 text-gray-500 flex-shrink-0" />
                        <span className="truncate">Edit Profile</span>
                      </Link>
                      
                      <Link
                        href="/career-plans"
                        className="flex items-center px-3 sm:px-4 py-3 sm:py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => setIsProfileMenuOpen(false)}
                      >
                        <CogIcon className="mr-2 sm:mr-3 h-4 w-4 sm:h-5 sm:w-5 text-gray-500 flex-shrink-0" />
                        <span className="truncate">Career Plans</span>
                      </Link>
                      
                      <button
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          refreshCandidateProfile();
                        }}
                        className="flex items-center px-3 sm:px-4 py-3 sm:py-2 text-sm text-gray-700 hover:bg-gray-100 w-full text-left"
                      >
                        <CogIcon className="mr-2 sm:mr-3 h-4 w-4 sm:h-5 sm:w-5 text-blue-500 flex-shrink-0" />
                        <span className="truncate">Refresh Status</span>
                      </button>
                    </>
                  ) : (
                    <Link
                      href="/user/candidate/create"
                      className="flex items-center px-3 sm:px-4 py-3 sm:py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setIsProfileMenuOpen(false)}
                    >
                      <UserIcon className="mr-2 sm:mr-3 h-4 w-4 sm:h-5 sm:w-5 text-teal-500 flex-shrink-0" />
                      <div className="flex flex-col min-w-0">
                        <span className="truncate">Create Profile</span>
                        <span className="text-xs text-teal-600">Get started!</span>
                      </div>
                    </Link>
                  )
                ) : userRole === 'employer' ? (
                  <>
                    {isLoadingCompanyProfile ? (
                      <div className="flex items-center px-3 sm:px-4 py-3 sm:py-2 text-sm text-gray-700">
                        <div className="animate-spin rounded-full h-3 w-3 sm:h-4 sm:w-4 border-b-2 border-blue-500 mr-2 sm:mr-3"></div>
                        Loading company...
                      </div>
                    ) : hasValidCompanyProfile() ? (
                      <>
                        <Link
                          href={`/companies/${companyProfile.slug || companyProfile.id}`}
                          className="flex items-center px-3 sm:px-4 py-3 sm:py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => setIsProfileMenuOpen(false)}
                        >
                          <div className="mr-2 sm:mr-3 flex-shrink-0">
                            <CompanyLogo 
                              logo_url={companyProfile.logo_url}
                              company_name={companyProfile.name}
                              size="sm"
                            />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="truncate">View Company Profile</span>
                            <span className="text-xs text-blue-600">
                              View your company page
                            </span>
                          </div>
                        </Link>
                        
                        <Link
                          href={`/companies/${companyProfile?.slug || companyProfile?.id}/edit`}
                          className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => setIsProfileMenuOpen(false)}
                        >
                          <CogIcon className="mr-3 h-5 w-5 text-gray-500" />
                          Edit Company Profile
                        </Link>
                        
                        <button
                          onClick={() => {
                            setIsProfileMenuOpen(false);
                            // Use the new refresh function
                            refreshCompanyProfile();
                          }}
                          className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full text-left"
                        >
                          <CogIcon className="mr-3 h-5 w-5 text-blue-500" />
                          <span>Refresh Company Status</span>
                        </button>
                      </>
                    ) : (
                      <Link
                        href="/companies/create"
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => setIsProfileMenuOpen(false)}
                      >
                        <UserIcon className="mr-3 h-5 w-5 text-teal-500" />
                        <div className="flex flex-col">
                          <span>Create Company Profile</span>
                          <span className="text-xs text-teal-600">Get started!</span>
                        </div>
                      </Link>
                    )}
                  </>
                ) : null}
                
                {/* Wallet link hidden for candidate & employer demo */}

                {authUser?.is_teacher && (
                  <Link
                    href="/teacher"
                    className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={() => setIsProfileMenuOpen(false)}
                  >
                    <svg className="mr-3 h-5 w-5 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0v6m0-6l-9-5m9 5l9-5" />
                    </svg>
                    Teacher Dashboard
                  </Link>
                )}

                {userRole === 'employer' && (
                  <Link
                    href="/companies/dashboard"
                    className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={() => setIsProfileMenuOpen(false)}
                  >
                    <div className="mr-3 flex-shrink-0">
                      <svg className="w-5 h-5 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                    Dashboard
                  </Link>
                )}

                {/* Mobile Timeline - Show for all users on mobile */}
                <div className="sm:hidden border-t border-gray-100">
                  <MobileProfileTimeline 
                    candidateProfile={userRole === 'candidate' ? candidateProfile : companyProfile}
                    isLoading={userRole === 'candidate' ? isLoadingProfile : isLoadingCompanyProfile}
                    onRefresh={userRole === 'candidate' ? refreshCandidateProfile : refreshCompanyProfile}
                    userRole={userRole || 'candidate'}
                  />
                </div>
                
                <button
                  onClick={async () => {
                    try {
                      logger.debug('🚪 Logout button clicked');
                      
                      // ✅ FIX: Use AuthContext logout which handles everything properly
                      await logout();
                      
                      // Clear module-level cache and local component state
                      _empHeaderLastCandidateFetch = 0;
                      _empHeaderLastCompanyFetch = 0;
                      _empHeaderCandidateProfileCache = null;
                      _empHeaderCompanyProfileCache = null;
                      setUserPoints(0);
                      setCandidateProfile(null);
                      setCompanyProfile(null);
                      
                      // AuthContext.logout() handles:
                      // - Backend logout API call
                      // - Clear encrypted state
                      // - Clear auth cookies/localStorage
                      // - Redirect to home page
                    } catch (error) {
                      logger.error('Logout error:', error);
                      // Fallback: still redirect to home even if logout fails
                      window.location.href = '/';
                    }
                  }}
                  className="flex items-center w-full px-3 sm:px-4 py-3 sm:py-2 text-sm text-red-700 hover:bg-red-50 text-left"
                >
                  <LogOutIcon className="mr-2 sm:mr-3 h-4 w-4 sm:h-5 sm:w-5 text-red-500 flex-shrink-0" />
                  <span className="truncate">Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
        </div>
    </header>
    
          {/* Password Change Notification Banner - Shows when user has must_change_password flag */}
          {authUser?.must_change_password === true && (
            <PasswordChangeNotificationBanner 
              onOpenModal={() => setShowPasswordChangeModal(true)}
            />
          )}
          
          {/* Password Change Modal */}
          <ChangePasswordModal
            isOpen={showPasswordChangeModal}
            mustChange={false}
            onClose={() => setShowPasswordChangeModal(false)}
            onSuccess={() => {
              // Update user state to clear the must_change_password flag
              updateUser({ must_change_password: false });
              // Delay modal close to allow toast notification to display
              setTimeout(() => {
                setShowPasswordChangeModal(false);
              }, 100);
            }}
          />
          </>
        );
      })()}
    </>
  );
};
