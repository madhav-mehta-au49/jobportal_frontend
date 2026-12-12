import { createAxiosInstance } from '@/app/lib/authErrorHandler';
import { logger } from '@/app/lib/logger';

// Create axios instance using centralized factory (includes error handling interceptors)
const api = createAxiosInstance({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
  contextName: 'jobApplicationApi',
});

export const getCandidateJobApplications = async (candidateId: string) => {
  try {
    const res = await api.get(`/candidates/${candidateId}/applications`);
    return res.data.data;
  } catch (error: any) {
    logger.error('[JobApplicationAPI] Error fetching applications:', error.response?.data || error.message);
    throw error;
  }
};

export const applyToJob = async (candidateId: string, data: any) => {
  const res = await api.post('/job-applications', { ...data, candidate_id: candidateId });
  return res.data.data;
};

export const updateJobApplication = async (applicationId: string, data: any) => {
  const res = await api.put(`/job-applications/${applicationId}`, data);
  return res.data.data;
};

export const deleteJobApplication = async (applicationId: string) => {
  const res = await api.delete(`/job-applications/${applicationId}`);
  return res.data;
};