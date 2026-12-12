import axios from 'axios';
import { logger } from '@/app/lib/logger';
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export const getCandidateExperiences = async (candidateId: string) => {
  try {
    const res = await axios.get(`${API_BASE}/candidates/${candidateId}/experiences`);
    return res.data.data;
  } catch (error: any) {
    logger.error('[ExperienceAPI] Error fetching experiences:', error.response?.data || error.message);
    throw error;
  }
};

export const createCandidateExperience = async (candidateId: string, data: any) => {
  const res = await axios.post(`${API_BASE}/candidates/${candidateId}/experiences`, data);
  return res.data.data;
};

export const updateCandidateExperience = async (candidateId: string, experienceId: string, data: any) => {
  const res = await axios.put(`${API_BASE}/candidates/${candidateId}/experiences/${experienceId}`, data);
  return res.data.data;
};

export const deleteCandidateExperience = async (candidateId: string, experienceId: string) => {
  const res = await axios.delete(`${API_BASE}/candidates/${candidateId}/experiences/${experienceId}`);
  return res.data;
};