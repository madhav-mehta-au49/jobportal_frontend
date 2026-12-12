// Status mapping utilities for consistent status handling across the application

export interface StatusConfig {
  label: string;
  icon: string;
  color: string;
  textColor: string;
  bgColor: string;
  emoji: string;
  description: string;
  order: number;
}

// Comprehensive status configuration matching the exact timeline flow
export const applicationStatusConfig: Record<string, StatusConfig> = {
  pending: {
    label: 'Applied',
    icon: 'FiCheck',
    color: 'bg-green-500',
    textColor: 'text-green-600',
    bgColor: 'bg-green-50',
    emoji: '✅',
    description: 'Your application has been successfully submitted',
    order: 1
  },
  reviewing: {
    label: 'Under Review',
    icon: 'FiEye',
    color: 'bg-purple-500',
    textColor: 'text-purple-600',
    bgColor: 'bg-purple-50',
    emoji: '👁️‍🗨️',
    description: 'Company is reviewing your application',
    order: 2
  },
  interview_scheduled: {
    label: 'Interview Scheduled',
    icon: 'FiCalendar',
    color: 'bg-indigo-500',
    textColor: 'text-indigo-600',
    bgColor: 'bg-indigo-50',
    emoji: '📅',
    description: 'Interview has been scheduled',
    order: 3
  },
  interviewed: {
    label: 'Interview Completed',
    icon: 'FiCheck',
    color: 'bg-teal-500',
    textColor: 'text-teal-600',
    bgColor: 'bg-teal-50',
    emoji: '✅',
    description: 'Interview has been completed',
    order: 4
  },
  offered: {
    label: 'Accepted',
    icon: 'FiAward',
    color: 'bg-green-500',
    textColor: 'text-green-600',
    bgColor: 'bg-green-50',
    emoji: '🎉',
    description: 'Congratulations! Your application was accepted',
    order: 5
  },
  hired: {
    label: 'Hired',
    icon: 'FiAward',
    color: 'bg-emerald-500',
    textColor: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    emoji: '👔',
    description: 'Welcome to the team! You have been hired',
    order: 6
  },
  rejected: {
    label: 'Rejected',
    icon: 'FiX',
    color: 'bg-red-500',
    textColor: 'text-red-600',
    bgColor: 'bg-red-50',
    emoji: '❌',
    description: 'Application was not successful',
    order: 7
  }
};

// Timeline flow as requested: Pending → Review → Interview → Offer → Hired → Reject
export const timelineFlow = [
  'pending', 
  'reviewing',
  'interview_scheduled',
  'interviewed',
  'offered', 
  'hired',
  'rejected'
];

// Map backend status to timeline status
export const statusMapping: Record<string, string> = {
  'pending': 'pending',
  'reviewing': 'reviewing',
  'interview_scheduled': 'interview_scheduled',
  'interviewed': 'interviewed',
  'offered': 'offered',
  'hired': 'hired',
  'rejected': 'rejected'
};

// Get the normalized status for timeline display
export const getNormalizedStatus = (backendStatus: string): string => {
  return statusMapping[backendStatus] || backendStatus;
};

// Get status configuration
export const getStatusConfig = (status: string): StatusConfig => {
  const normalizedStatus = getNormalizedStatus(status);
  return applicationStatusConfig[normalizedStatus] || applicationStatusConfig.pending!;
};

// Check if a status step is completed
export const isStatusCompleted = (statusToCheck: string, currentStatus: string): boolean => {
  const normalizedCurrent = getNormalizedStatus(currentStatus);
  const currentIndex = timelineFlow.indexOf(normalizedCurrent);
  const checkIndex = timelineFlow.indexOf(statusToCheck);
  
  // Special handling for rejected status - only show as completed if it's the current status
  if (statusToCheck === 'rejected') {
    return normalizedCurrent === 'rejected';
  }
  
  // Special handling for final states
  if (statusToCheck === 'offered' || statusToCheck === 'hired') {
    return (normalizedCurrent === 'offered' && checkIndex <= timelineFlow.indexOf('offered')) ||
           (normalizedCurrent === 'hired' && checkIndex <= timelineFlow.indexOf('hired'));
  }
  
  return checkIndex < currentIndex;
};

// Check if a status step is currently active
export const isStatusActive = (statusToCheck: string, currentStatus: string): boolean => {
  const normalizedCurrent = getNormalizedStatus(currentStatus);
  const currentIndex = timelineFlow.indexOf(normalizedCurrent);
  const checkIndex = timelineFlow.indexOf(statusToCheck);
  
  return checkIndex === currentIndex;
};

// Get which statuses should be shown in the timeline
export const getVisibleStatuses = (currentStatus: string): string[] => {
  const normalizedCurrent = getNormalizedStatus(currentStatus);
  
  // Always show pending and reviewing as base statuses
  const baseStatuses = ['pending', 'reviewing'];
  
  // Show rejected only if current status is rejected
  if (normalizedCurrent === 'rejected') {
    return [...baseStatuses, 'rejected'];
  }
  
  // Show other statuses based on progression
  const additionalStatuses = [];
  const currentIndex = timelineFlow.indexOf(normalizedCurrent);
  
  // Add statuses that have been reached or are relevant
  if (currentIndex >= timelineFlow.indexOf('interview_scheduled') || 
      ['interviewed', 'offered', 'hired'].includes(normalizedCurrent)) {
    additionalStatuses.push('interview_scheduled');
  }
  
  if (currentIndex >= timelineFlow.indexOf('interviewed') || 
      ['interviewed', 'offered', 'hired'].includes(normalizedCurrent)) {
    additionalStatuses.push('interviewed');
  }
  
  if (currentIndex >= timelineFlow.indexOf('offered') || 
      ['offered', 'hired'].includes(normalizedCurrent)) {
    additionalStatuses.push('offered');
  }
  
  if (normalizedCurrent === 'hired') {
    additionalStatuses.push('hired');
  }
  
  return [...baseStatuses, ...additionalStatuses];
};

// Format date consistently across components
export const formatApplicationDate = (dateString: string): string => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(date);
};

// Format datetime consistently across components
export const formatApplicationDateTime = (dateString: string): string => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
};
