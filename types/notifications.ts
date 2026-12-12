// Enhanced notification types for candidate portal

export interface BaseNotification {
  id: string;
  title: string;
  message: string;
  type: string; // Changed from NotificationType to string to match API
  is_read: boolean;
  created_at: string;
  read_at?: string | null;
  data?: any;
  action_url?: string; // URL to redirect when notification is clicked
}

export type NotificationType = 
  | 'connection_request' 
  | 'connection_accepted'
  | 'connection_rejected'
  | 'job_application_status'
  | 'job_application_reviewed'
  | 'job_application_hired'
  | 'job_application_rejected'
  | 'status_update'
  | 'interview_scheduled'
  | 'interview_updated'
  | 'interview_reminder'
  | 'message_received'
  | 'profile_viewed'
  | 'job_recommendation'
  | 'application_received'    // New: For employers when candidate applies
  | 'application_submitted'   // For candidates when they submit application
  | 'campus_drive_alert'      // New: Campus drive alert
  | 'general';

// Company/Employer notification types
export type CompanyNotificationType = 
  | 'application_received'    // Candidate applied for job
  | 'connection_accepted'     // Candidate accepted connection request
  | 'connection_request'      // Candidate sent connection request
  | 'interview_scheduled'     // Interview scheduled with candidate
  | 'message_received'        // Message from candidate
  | 'profile_viewed'          // Someone viewed company profile
  | 'general';

// Company notification interface for employer/company dashboard
export interface CompanyNotification extends BaseNotification {
  company_id: number;
  job_application_id?: number;
  connection_request_id?: number;
  wallet_transaction_id?: number;
  chat_message_id?: number;
  
  // Related data
  job_application?: {
    id: number;
    status: string;
    status_label: string;
    status_updated_at: string;
    applied_at: string;
    candidate?: {
      id: number;
      name: string;
      email: string;
      profile_picture?: string;
      slug?: string;
    };
    job_listing?: {
      id: number;
      title: string;
      slug?: string;
    }
  };
  
  connection_request?: {
    id: number;
    sender_id: number;
    receiver_id: number;
    status: string;
    message?: string;
    candidate?: {
      id: number;
      name: string;
      email: string;
      profile_picture?: string;
    }
  };
  
  // Enhanced data field for specific notification types
  data?: any | {
    candidate_name?: string;
    job_title?: string;
    company_name?: string;
    accepted_at?: string;
    applied_at?: string;
    connection_request_id?: number;
    job_application_id?: number;
  };
}

export interface CandidateNotification extends BaseNotification {
  job_application_id?: number;
  connection_id?: number;
  interview_id?: number;
  employer_id?: number;
  job_id?: number;
  
  // Related data
  job_application?: {
    id: number;
    status: string;
    status_label: string;
    status_updated_at: string;
    job_listing?: {
      id: number;
      title: string;
      slug?: string;
      company?: {
        id: number;
        name: string;
        logo?: string;
      }
    }
  };
  
  connection?: {
    id: number;
    sender_id: number;
    receiver_id: number;
    status: string;
    other_user?: {
      id: number;
      name: string;
      email: string;
      role: string;
      profile_image?: string;
    }
  };
  
  interview?: {
    id: number;
    scheduled_date: string;
    scheduled_time: string;
    interview_type: string;
    location?: string;
    meeting_link?: string;
    job_application_id: number;
  };
  
  employer?: {
    id: number;
    name: string;
    company_name?: string;
    logo?: string;
  };

  // Enhanced data field for interview notifications
  data?: any | {
    interview_type?: string;
    scheduled_date?: string;
    scheduled_time?: string;
    duration_minutes?: number;
    location?: string;
    meeting_link?: string;
    company_name?: string;
    job_title?: string;
    interview_id?: number;
    change_type?: string;
  };
}

export interface NotificationAction {
  type: 'navigate' | 'modal' | 'external';
  url?: string;
  modalComponent?: React.ComponentType<any>;
  data?: any;
}

export interface EnhancedNotificationItem extends CandidateNotification {
  timeAgo: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  borderColor: string;
  action?: NotificationAction;
}

// Utility functions
export const getNotificationIcon = (type: NotificationType): string => {
  switch (type) {
    case 'connection_request':
    case 'connection_accepted':
    case 'connection_rejected':
      return 'Users';
    case 'job_application_status':
    case 'job_application_reviewed':
    case 'job_application_hired':
    case 'job_application_rejected':
    case 'status_update':
    case 'application_submitted':
      return 'Briefcase';
    case 'interview_scheduled':
    case 'interview_updated':
    case 'interview_reminder':
      return 'Calendar';
    case 'message_received':
      return 'MessageCircle';
    case 'profile_viewed':
      return 'Eye';
    case 'job_recommendation':
      return 'Star';
    case 'campus_drive_alert':
      return 'GraduationCap';
    default:
      return 'Bell';
  }
};

export const getNotificationColors = (type: NotificationType) => {
  switch (type) {
    case 'connection_request':
      return { color: 'text-blue-600', bgColor: 'bg-blue-50', borderColor: 'border-blue-200' };
    case 'connection_accepted':
      return { color: 'text-green-600', bgColor: 'bg-green-50', borderColor: 'border-green-200' };
    case 'connection_rejected':
      return { color: 'text-red-600', bgColor: 'bg-red-50', borderColor: 'border-red-200' };
    case 'job_application_hired':
      return { color: 'text-emerald-600', bgColor: 'bg-emerald-50', borderColor: 'border-emerald-200' };
    case 'job_application_rejected':
      return { color: 'text-red-600', bgColor: 'bg-red-50', borderColor: 'border-red-200' };
    case 'job_application_status':
    case 'job_application_reviewed':
    case 'status_update':
    case 'application_submitted':
      return { color: 'text-orange-600', bgColor: 'bg-orange-50', borderColor: 'border-orange-200' };
    case 'interview_scheduled':
    case 'interview_updated':
    case 'interview_reminder':
      return { color: 'text-purple-600', bgColor: 'bg-purple-50', borderColor: 'border-purple-200' };
    case 'message_received':
      return { color: 'text-indigo-600', bgColor: 'bg-indigo-50', borderColor: 'border-indigo-200' };
    case 'profile_viewed':
      return { color: 'text-cyan-600', bgColor: 'bg-cyan-50', borderColor: 'border-cyan-200' };
    case 'job_recommendation':
      return { color: 'text-yellow-600', bgColor: 'bg-yellow-50', borderColor: 'border-yellow-200' };
    case 'campus_drive_alert':
      return { color: 'text-teal-600', bgColor: 'bg-teal-50', borderColor: 'border-teal-200' };
    default:
      return { color: 'text-gray-600', bgColor: 'bg-gray-50', borderColor: 'border-gray-200' };
  }
};

export const getTimeAgo = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));

  if (diffInMinutes < 1) return 'just now';
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;
  
  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) return `${diffInWeeks}w ago`;
  
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

// Helper function to get the current candidate's slug
const getCandidateSlugFromApi = async (): Promise<string | null> => {
  try {
    const userRole = localStorage.getItem('userRole');
    const isAuth = localStorage.getItem('isAuthenticated') === 'true';
    
    if (!isAuth || userRole !== 'candidate') {
      return null;
    }

    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/candidates/me`, {
      method: 'GET',
      credentials: 'include', // Include httpOnly cookies for auth
      headers: {
        'Accept': 'application/json',
      },
    });

    if (response.ok) {
      const data: any = await response.json();
      
      // Handle different response structures
      let currentProfile = null;
      if (data?.candidate) {
        currentProfile = data.candidate;
      } else if (data?.data) {
        currentProfile = data.data;
      } else if (data?.id) {
        currentProfile = data;
      }

      if (currentProfile?.slug) {
        // Cache the slug for future use
        localStorage.setItem('candidateSlug', currentProfile.slug);
        return currentProfile.slug;
      }
    }
  } catch (error) {
    console.warn('Failed to fetch candidate slug:', error);
  }
  
  return null;
};

// URL generation functions
export const getNotificationUrl = (notification: CandidateNotification): string => {
  // If action_url is provided, use it directly
  if (notification.action_url) {
    return notification.action_url;
  }

  // Generate URL based on notification type
  switch (notification.type) {
    case 'connection_request':
    case 'connection_accepted':
    case 'connection_rejected':
      return '/user/connections';
      
    case 'job_application_status':
    case 'job_application_reviewed':
    case 'job_application_hired':
    case 'job_application_rejected':
    case 'status_update':
    case 'application_submitted':
      // Redirect to application status page with specific application highlighted
      const applicationId = notification.job_application_id || 'latest';
      return `/jobs/applicationStatus?highlight_application=${applicationId}`;
      
    case 'interview_scheduled':
    case 'interview_updated':
    case 'interview_reminder':
      // Redirect to application status page with specific application highlighted
      const interviewApplicationId = notification.job_application_id || 
                                   notification.interview?.job_application_id || 
                                   notification.data?.job_application_id ||
                                   'latest';
      return `/jobs/applicationStatus?highlight_application=${interviewApplicationId}`;
      
    case 'message_received':
      return '/messages'; // Or specific messaging page
      
    case 'profile_viewed':
      const userId = localStorage.getItem('userId');
      return userId ? `/user/candidate/${userId}` : '/user/candidate';
      
    case 'job_recommendation':
      return '/jobs';
      
    default:
      return '/user/candidate';
  }
};

// Company notification utility functions
export const getCompanyNotificationIcon = (type: CompanyNotificationType): string => {
  switch (type) {
    case 'application_received':
      return 'Briefcase';
    case 'connection_request':
    case 'connection_accepted':
      return 'Users';
    case 'interview_scheduled':
      return 'Calendar';
    case 'message_received':
      return 'MessageCircle';
    case 'profile_viewed':
      return 'Eye';
    default:
      return 'Bell';
  }
};

export const getCompanyNotificationColors = (type: CompanyNotificationType) => {
  switch (type) {
    case 'application_received':
      return { color: 'text-blue-600', bgColor: 'bg-blue-50', borderColor: 'border-blue-200' };
    case 'connection_request':
      return { color: 'text-purple-600', bgColor: 'bg-purple-50', borderColor: 'border-purple-200' };
    case 'connection_accepted':
      return { color: 'text-green-600', bgColor: 'bg-green-50', borderColor: 'border-green-200' };
    case 'interview_scheduled':
      return { color: 'text-orange-600', bgColor: 'bg-orange-50', borderColor: 'border-orange-200' };
    case 'message_received':
      return { color: 'text-indigo-600', bgColor: 'bg-indigo-50', borderColor: 'border-indigo-200' };
    case 'profile_viewed':
      return { color: 'text-cyan-600', bgColor: 'bg-cyan-50', borderColor: 'border-cyan-200' };
    default:
      return { color: 'text-gray-600', bgColor: 'bg-gray-50', borderColor: 'border-gray-200' };
  }
};

// URL generation for company notifications
export const getCompanyNotificationUrl = (notification: CompanyNotification): string => {
  // If action_url is provided, use it directly
  if (notification.action_url) {
    return notification.action_url;
  }

  // Generate URL based on notification type
  switch (notification.type) {
    case 'application_received':
      // Always navigate to Applications Tab without auto-selecting specific application
      return '/companies/dashboard?tab=applications';
      
    case 'connection_request':
    case 'connection_accepted':
      return '/companies/dashboard?tab=connections';
      
    case 'interview_scheduled':
      // Navigate to Applications Tab without auto-selecting specific application
      return '/companies/dashboard?tab=applications';
      
    case 'message_received':
      return '/companies/messages';
      
    case 'profile_viewed':
      return '/companies/profile';
      
    default:
      return '/companies/dashboard';
  }
};
