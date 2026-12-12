import api from '@/app/services/api';
import { logger } from '@/app/lib/logger';

export interface ProfileCompletionStep {
  complete: boolean;
  message: string;
}

export interface ProfileCompletionData {
  checklist: {
    basic_info: ProfileCompletionStep;
    resume: ProfileCompletionStep;
    education: ProfileCompletionStep;
    skills: ProfileCompletionStep;
    portfolio?: ProfileCompletionStep;
  };
  percentage: number;
  completed: number;
  total: number;
}

export const getProfileCompletionChecklist = async (candidateId: string | number): Promise<ProfileCompletionData | null> => {
  try {
    logger.debug('🔍 Fetching profile completion checklist for candidate:', candidateId);
    
    const response = await api.get(`/candidates/${candidateId}/profile-completion`);
    
    if (response.data.status === 'success') {
      logger.debug('✅ Profile completion data fetched:', response.data.data);
      return response.data.data;
    } else {
      logger.error('❌ Failed to fetch profile completion:', response.data.message);
      return null;
    }
  } catch (error: any) {
    logger.error('💥 Error fetching profile completion checklist:', {
      error: error.message,
      response: error.response?.data,
      candidateId
    });
    return null;
  }
};

// Convert backend checklist format to timeline steps format
export const convertChecklistToTimelineSteps = (completionData: ProfileCompletionData) => {
  if (!completionData?.checklist) return [];

  return [
    {
      id: 'basic_info',
      name: 'Basic Profile',
      completed: completionData.checklist.basic_info?.complete || false,
      message: completionData.checklist.basic_info?.message || 'Add your name and professional headline',
      order: 1
    },
    {
      id: 'resume',
      name: 'Resume',
      completed: completionData.checklist.resume?.complete || false,
      message: completionData.checklist.resume?.message || 'Upload your resume document',
      order: 2
    },
    {
      id: 'education',
      name: 'Education',
      completed: completionData.checklist.education?.complete || false,
      message: completionData.checklist.education?.message || 'Add your educational background',
      order: 3
    },
    {
      id: 'skills',
      name: 'Skills',
      completed: completionData.checklist.skills?.complete || false,
      message: completionData.checklist.skills?.message || 'List your professional skills',
      order: 4
    }
  ];
};
