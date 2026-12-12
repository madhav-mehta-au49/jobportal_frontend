'use client';

import { useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { 
  createConnectionRequestNotification,
  createConnectionAcceptedNotification,
  createJobApplicationStatusNotification,
  createInterviewScheduledNotification,
  createMessageReceivedNotification
} from '../app/services/notificationCreation';

// Event types for notification triggers
export type NotificationEvent = 
  | { type: 'connection_request'; data: { receiverUserId: number; senderName: string; connectionId: number } }
  | { type: 'connection_accepted'; data: { senderUserId: number; receiverName: string; connectionId: number } }
  | { type: 'job_application_status'; data: { candidateId: number; jobTitle: string; companyName: string; status: string; applicationId: number; jobId: number } }
  | { type: 'interview_scheduled'; data: { candidateId: number; jobTitle: string; companyName: string; interviewDate: string; interviewTime: string; interviewId: number; applicationId: number } }
  | { type: 'message_received'; data: { receiverUserId: number; senderName: string; messagePreview: string; connectionId: number } };

// Notification event bus
class NotificationEventBus {
  private listeners: Array<(event: NotificationEvent) => void> = [];

  subscribe(listener: (event: NotificationEvent) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  emit(event: NotificationEvent) {
    this.listeners.forEach(listener => {
      try {
        listener(event);
      } catch (error) {
        logger.error('Error in notification event listener:', error);
      }
    });
  }
}

// Global event bus instance
export const notificationEventBus = new NotificationEventBus();

// Hook for notification integration
export const useNotificationIntegration = () => {
  useEffect(() => {
    const unsubscribe = notificationEventBus.subscribe(async (event) => {
      logger.debug('🔔 Notification event received:', event);
      
      try {
        switch (event.type) {
          case 'connection_request':
            logger.debug('🔔 Processing connection request notification');
            await createConnectionRequestNotification(
              event.data.receiverUserId,
              event.data.senderName,
              event.data.connectionId
            );
            break;

          case 'connection_accepted':
            logger.debug('🔔 Processing connection accepted notification');
            await createConnectionAcceptedNotification(
              event.data.senderUserId,
              event.data.receiverName,
              event.data.connectionId
            );
            break;

          case 'job_application_status':
            logger.debug('🔔 Processing job application status notification');
            await createJobApplicationStatusNotification(
              event.data.candidateId,
              event.data.jobTitle,
              event.data.companyName,
              event.data.status,
              event.data.applicationId,
              event.data.jobId
            );
            break;

          case 'interview_scheduled':
            logger.debug('🔔 Processing interview scheduled notification');
            await createInterviewScheduledNotification(
              event.data.candidateId,
              event.data.jobTitle,
              event.data.companyName,
              event.data.interviewDate,
              event.data.interviewTime,
              event.data.interviewId,
              event.data.applicationId
            );
            break;

          case 'message_received':
            logger.debug('🔔 Processing message received notification');
            await createMessageReceivedNotification(
              event.data.receiverUserId,
              event.data.senderName,
              event.data.messagePreview,
              event.data.connectionId
            );
            break;

          default:
            logger.warn('🔔 Unknown notification event type:', event);
        }
      } catch (error) {
        logger.error('❌ Failed to create notification:', error);
      }
    });

    return unsubscribe;
  }, []);

  return {
    triggerNotification: (event: NotificationEvent) => {
      notificationEventBus.emit(event);
    }
  };
};

// Helper functions for common notification triggers
export const notificationTriggers = {
  // Connection-related notifications
  connectionRequested: (receiverUserId: number, senderName: string, connectionId: number) => {
    logger.debug('🔔 Triggering connection request notification:', { receiverUserId, senderName, connectionId });
    notificationEventBus.emit({
      type: 'connection_request',
      data: { receiverUserId, senderName, connectionId }
    });
  },

  connectionAccepted: (senderUserId: number, receiverName: string, connectionId: number) => {
    logger.debug('🔔 Triggering connection accepted notification:', { senderUserId, receiverName, connectionId });
    notificationEventBus.emit({
      type: 'connection_accepted',
      data: { senderUserId, receiverName, connectionId }
    });
  },

  // Job application notifications
  applicationStatusChanged: (candidateId: number, jobTitle: string, companyName: string, status: string, applicationId: number, jobId: number) => {
    notificationEventBus.emit({
      type: 'job_application_status',
      data: { candidateId, jobTitle, companyName, status, applicationId, jobId }
    });
  },

  // Interview notifications
  interviewScheduled: (candidateId: number, jobTitle: string, companyName: string, interviewDate: string, interviewTime: string, interviewId: number, applicationId: number) => {
    notificationEventBus.emit({
      type: 'interview_scheduled',
      data: { candidateId, jobTitle, companyName, interviewDate, interviewTime, interviewId, applicationId }
    });
  },

  // Message notifications
  messageReceived: (receiverUserId: number, senderName: string, messagePreview: string, connectionId: number) => {
    notificationEventBus.emit({
      type: 'message_received',
      data: { receiverUserId, senderName, messagePreview, connectionId }
    });
  }
};
