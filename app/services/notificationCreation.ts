// Enhanced notification service for candidate portal
import { fetchWithAuth } from '@/app/lib/api';
import { logger } from '@/app/lib/logger';

// Notification types specific to candidate portal features
export interface NotificationPayload {
  type: string;
  title: string;
  message: string;
  data?: any;
  action_url?: string;
  target_user_id?: number;
}

// Helper function to create notification with proper endpoint
const createNotification = async (payload: NotificationPayload): Promise<void> => {
  try {
    logger.debug('🔔 Creating notification:', payload);

    // Try candidate-notifications endpoint first
    let response = await fetchWithAuth('/candidate-notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    // If that fails, try regular notifications endpoint
    if (!response.ok && response.status === 404) {
      logger.debug('🔔 Falling back to /notifications endpoint');
      response = await fetchWithAuth('/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    logger.debug('🔔 Notification creation response:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      logger.error('🔔 Notification API error:', response.status, errorText);
      throw new Error(`Failed to create notification: ${response.status} ${errorText}`);
    }

    const result = await response.json();
    logger.debug('🔔 Notification created successfully:', result);
  } catch (error) {
    logger.error('❌ Failed to create notification:', error);
    // Don't throw - we don't want notification failures to break the main flow
  }
};

// Create notifications for different events
export const createConnectionRequestNotification = async (
  receiverUserId: number, 
  senderName: string,
  connectionId: number
): Promise<void> => {
  try {
    logger.debug('🔔 Creating connection request notification:', { receiverUserId, senderName, connectionId });
    
    const payload: NotificationPayload = {
      type: 'connection_request',
      title: 'New Connection Request',
      message: `${senderName} sent you a connection request`,
      action_url: '/user/connections',
      data: {
        connection_id: connectionId,
        sender_name: senderName
      },
      target_user_id: receiverUserId
    };

    logger.debug('🔔 Notification payload:', payload);

    const response = await fetchWithAuth('/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    logger.debug('🔔 Notification creation response:', response.status);
    
    if (!response.ok) {
      throw new Error(`Failed to create notification: ${response.status}`);
    }
  } catch (error) {
    logger.error('❌ Failed to create connection request notification:', error);
  }
};

export const createConnectionAcceptedNotification = async (
  senderUserId: number,
  receiverName: string,
  connectionId: number
): Promise<void> => {
  const payload: NotificationPayload = {
    type: 'connection_accepted',
    title: 'Connection Request Accepted',
    message: `${receiverName} accepted your connection request`,
    action_url: '/messages',
    data: {
      connection_id: connectionId,
      receiver_name: receiverName
    },
    target_user_id: senderUserId
  };

  await createNotification(payload);
};

export const createJobApplicationStatusNotification = async (
  candidateId: number,
  jobTitle: string,
  companyName: string,
  status: string,
  applicationId: number,
  jobId: number
): Promise<void> => {
  try {
    const statusMessages = {
      'under_review': 'Your job application is under review',
      'interview_scheduled': 'An interview has been scheduled for your application',
      'hired': '🎉 Congratulations! You have been hired',
      'rejected': 'Your job application was not successful',
      'on_hold': 'Your job application is currently on hold',
      'shortlisted': 'You have been shortlisted for the position'
    };

    const payload: NotificationPayload = {
      type: status === 'hired' ? 'job_application_hired' : 
            status === 'rejected' ? 'job_application_rejected' : 
            'job_application_status',
      title: `Application Update: ${jobTitle}`,
      message: `${statusMessages[status as keyof typeof statusMessages] || `Your application status has been updated to ${status}`} at ${companyName}`,
      action_url: `/jobs/${jobId}`,
      data: {
        job_application_id: applicationId,
        job_id: jobId,
        job_title: jobTitle,
        company_name: companyName,
        status: status
      },
      target_user_id: candidateId
    };

    await fetchWithAuth('/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (error) {
    logger.error('Failed to create job application status notification:', error);
  }
};

export const createInterviewScheduledNotification = async (
  candidateId: number,
  jobTitle: string,
  companyName: string,
  interviewDate: string,
  interviewTime: string,
  interviewId: number,
  applicationId: number
): Promise<void> => {
  const payload: NotificationPayload = {
    type: 'interview_scheduled',
    title: 'Interview Scheduled',
    message: `Your interview for ${jobTitle} at ${companyName} is scheduled for ${new Date(interviewDate).toLocaleDateString()} at ${interviewTime}`,
    action_url: `/jobs/applicationStatus?highlight_application=${applicationId}`,
    data: {
      interview_id: interviewId,
      job_application_id: applicationId,
      job_title: jobTitle,
      company_name: companyName,
      interview_date: interviewDate,
      interview_time: interviewTime
    },
    target_user_id: candidateId
  };

  await createNotification(payload);
};

export const createMessageReceivedNotification = async (
  receiverUserId: number,
  senderName: string,
  messagePreview: string,
  connectionId: number
): Promise<void> => {
  try {
    const payload: NotificationPayload = {
      type: 'message_received',
      title: 'New Message',
      message: `${senderName}: ${messagePreview.length > 50 ? messagePreview.substring(0, 47) + '...' : messagePreview}`,
      action_url: '/messages',
      data: {
        connection_id: connectionId,
        sender_name: senderName,
        message_preview: messagePreview
      },
      target_user_id: receiverUserId
    };

    await fetchWithAuth('/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (error) {
    logger.error('Failed to create message received notification:', error);
  }
};

export const createProfileViewedNotification = async (
  profileOwnerId: number,
  viewerName: string,
  viewerRole: string
): Promise<void> => {
  try {
    const payload: NotificationPayload = {
      type: 'profile_viewed',
      title: 'Profile Viewed',
      message: `${viewerName} (${viewerRole}) viewed your profile`,
      action_url: '/user/candidate',
      data: {
        viewer_name: viewerName,
        viewer_role: viewerRole
      },
      target_user_id: profileOwnerId
    };

    await fetchWithAuth('/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (error) {
    logger.error('Failed to create profile viewed notification:', error);
  }
};

export const createJobRecommendationNotification = async (
  candidateId: number,
  jobTitle: string,
  companyName: string,
  jobId: number,
  matchScore?: number
): Promise<void> => {
  try {
    const payload: NotificationPayload = {
      type: 'job_recommendation',
      title: 'New Job Recommendation',
      message: `We found a job that matches your profile: ${jobTitle} at ${companyName}${matchScore ? ` (${matchScore}% match)` : ''}`,
      action_url: `/jobs/${jobId}`,
      data: {
        job_id: jobId,
        job_title: jobTitle,
        company_name: companyName,
        match_score: matchScore
      },
      target_user_id: candidateId
    };

    await fetchWithAuth('/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (error) {
    logger.error('Failed to create job recommendation notification:', error);
  }
};

// Batch create notifications
export const createBatchNotifications = async (notifications: NotificationPayload[]): Promise<void> => {
  try {
    await fetchWithAuth('/notifications/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notifications })
    });
  } catch (error) {
    logger.error('Failed to create batch notifications:', error);
  }
};
