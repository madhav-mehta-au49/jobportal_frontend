// Candidate API service functions
import { apiClient } from '../api';
import { logger } from '@/app/lib/logger';
import axios from 'axios';
import {
  formatExperiences,
  formatEducations,
  formatSkills,
  formatCertifications,
  hasFileUploads as checkFileUploads,
  buildFormData,
  cleanData as cleanDataUtil
} from './candidateFormatters';

// Define types for better TypeScript support
interface CertificationData {
  name?: string;
  issuer?: string;
  issuing_organization?: string;
  issue_date?: string;
  issueDate?: string;
  expiration_date?: string;
  expirationDate?: string;
  credential_id?: string;
  credentialId?: string;
  credential_url?: string;
  credentialURL?: string;
  file?: File | null;
}

interface CandidateData {
  [key: string]: any;
  user_id?: number;
  experiences?: any[];
  educations?: any[];
  skills?: any[];
  certifications?: CertificationData[];
  resume_url?: File | string | null;
  profile_picture?: File | string | null;
  cover_image?: File | string | null;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export const getCandidate = async (id: string | number) => {
  const res = await apiClient.get(`/candidates/${id}`);
  return res.data.data;
};

export const createCandidate = async (data: CandidateData) => {
  try {
    // Validate required fields
    if (!data.user_id) {
      throw new Error('User ID is required for profile creation');
    }
    
    // Clean data (removes empty objects, null values)
    const cleanedData = cleanDataUtil(data);
    
    // Format all arrays using shared utilities
    const formattedData = {
      experiences: formatExperiences(data.experiences || []),
      educations: formatEducations(data.educations || []),
      skills: formatSkills(data.skills || []),
      certifications: formatCertifications(data.certifications || [])
    };
    
    // Determine request format based on file presence
    const hasFiles = checkFileUploads(cleanedData);
    
    if (hasFiles) {
      // Use FormData for file uploads
      const formData = buildFormData(cleanedData, formattedData, false);
      
      // Send with axios directly to properly handle multipart/form-data
      const response = await axios.post(`${API_BASE}/candidates`, formData, { 
        headers: { 'Accept': 'application/json' },
        timeout: 30000,
        withCredentials: true
      });
      
      return response.data.data;
    } else {
      // Use JSON for regular data
      const apiData = {
        ...cleanedData,
        ...formattedData
      };
      
      // Remove null file fields to prevent validation errors
      ['resume_url', 'profile_picture', 'cover_image'].forEach(field => {
        if (apiData[field] === null) {
          delete apiData[field];
        }
      });
      
      const response = await apiClient.post('/candidates', apiData);
      return response.data.data;
    }
  } catch (error: any) {
    logger.error('Create candidate error:', error.response?.data || error.message);
    throw error;
  }
};

export const updateCandidate = async (id: string | number, data: CandidateData) => {
  try {
    logger.debug('Updating candidate with data:', JSON.stringify(data, (key, value) => {
      if (value instanceof File) {
        return `File(${value.name}, ${value.size} bytes)`;
      }
      return value;
    }, 2));
    
    // Clean data using shared utility
    const cleanedData = cleanDataUtil(data);
    
    logger.debug('🔍 Data cleaning debug:', {
      originalResumeUrl: data.resume_url,
      originalResumeType: typeof data.resume_url,
      originalResumeIsFile: data.resume_url instanceof File,
      cleanedResumeUrl: cleanedData.resume_url,
      cleanedResumeType: typeof cleanedData.resume_url,
      cleanedResumeIsFile: cleanedData.resume_url instanceof File,
    });
    
    // Format data using shared utilities
    const formattedExperiences = formatExperiences(cleanedData.experiences);
    const formattedEducations = formatEducations(cleanedData.educations);
    const formattedSkills = formatSkills(cleanedData.skills);
    const formattedCertifications = formatCertifications(cleanedData.certifications);
    
    // Check for file uploads using shared utility
    const hasFiles = checkFileUploads(data);
    
    logger.debug('🔍 Update File Upload Debug:', {
      hasFiles,
      resumeUrlType: typeof data.resume_url,
      resumeUrlIsFile: data.resume_url instanceof File,
      resumeFileName: data.resume_url instanceof File ? data.resume_url.name : null,
      candidateId: id
    });
    
    let apiData;
    
    if (hasFiles) {
      // Build FormData using shared utility
      apiData = buildFormData(
        cleanedData,
        {
          experiences: formattedExperiences,
          educations: formattedEducations,
          skills: formattedSkills,
          certifications: formattedCertifications
        },
        false
      );
      
      // Add method override for PUT request
      apiData.append('_method', 'PUT');
      
      logger.debug('Sending FormData update with files');
      if (apiData instanceof FormData) {
        logger.debug('FormData contents:');
        for (let [key, value] of apiData.entries()) {
          if (value instanceof File) {
            logger.debug(`${key}: File(${value.name}, ${value.size} bytes, ${value.type})`);
          } else {
            logger.debug(`${key}: ${value}`);
          }
        }
      }
      
      // Use POST with _method override for file uploads
      const response = await axios.post(`${API_BASE}/candidates/${id}`, apiData, {
        headers: {
          'Accept': 'application/json',
        },
        timeout: 30000,
        withCredentials: true,
      });
      
      logger.debug('Update response:', response.data);
      return response.data;
    } else {
      // Use JSON for regular updates
      apiData = {
        ...cleanedData,
        experiences: formattedExperiences,
        educations: formattedEducations,
        skills: formattedSkills,
        certifications: formattedCertifications
      };
      
      // Remove empty file fields
      ['resume_url', 'profile_picture', 'cover_image'].forEach(field => {
        if (apiData[field] && (typeof apiData[field] === 'object' && Object.keys(apiData[field]).length === 0)) {
          delete apiData[field];
        }
      });
      
      logger.debug('Sending JSON update without files');
      const response = await apiClient.put(`/candidates/${id}`, apiData, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });
      
      logger.debug('Update response:', response.data);
      return response.data;
    }
  } catch (error: any) {
    logger.error('❌ API Error:', error.response?.status, error.response?.data?.message || error.message);
    
    // Enhanced error logging for validation errors
    if (error.response?.status === 422) {
      logger.error('📋 Validation Errors:', JSON.stringify(error.response.data.errors, null, 2));
      logger.error('📋 Full Error Response:', JSON.stringify(error.response.data, null, 2));
    }
    
    throw error;
  }
};

/**
 * Get candidate dashboard data (all-in-one endpoint for dashboard page)
 */
export const getCandidateDashboard = async (id: string | number) => {
  const res = await apiClient.get(`/candidates/${id}/dashboard`);
  return res.data.data;
};

/**
 * Get candidate profile completion data
 */
export const getCandidateProfileCompletion = async (id: string | number) => {
  const res = await apiClient.get(`/candidates/${id}/profile-completion`);
  return res.data.data;
};

/**
 * Get candidate saved jobs
 */
export const getCandidateSavedJobs = async (id: string | number, params = {}) => {
  const res = await apiClient.get(`/candidates/${id}/saved-jobs`, { params });
  return res.data.data;
};

/**
 * Get job recommendations for candidate based on profile
 */
export const getCandidateRecommendations = async (id: string | number) => {
  const res = await apiClient.get(`/candidates/${id}/recommendations`);
  return res.data.data;
};

/**
 * Get candidate upcoming interviews
 */
export const getCandidateInterviews = async (id: string | number) => {
  const res = await apiClient.get(`/candidates/${id}/interviews`);
  return res.data.data;
};

/**
 * Get detailed candidate with tracking view count
 */
export const getCandidateWithTracking = async (id: string | number) => {
  const res = await apiClient.get(`/candidates/${id}`, {
    params: { track_view: true }
  });
  return res.data.data;
};

/**
 * Get candidate data by slug (name)
 */
export const getCandidateBySlug = async (slug: string) => {
  try {
    logger.debug('🔍 Fetching candidate by slug:', slug);
    const res = await apiClient.get(`/candidates/slug/${encodeURIComponent(slug)}`);
    
    logger.debug('📦 API Response:', {
      status: res.status,
      statusText: res.statusText,
      data: res.data,
      dataType: typeof res.data,
      dataKeys: res.data ? Object.keys(res.data) : 'No data',
      responseStatus: res.data?.status,
      responseMessage: res.data?.message,
      candidateData: res.data?.data
    });
    
    // Handle Laravel response structure
    if (res.data) {
      // Check if Laravel returned an error status
      if (res.data.status === 'error') {
        logger.debug('❌ Laravel returned error:', res.data.message);
        throw new Error(res.data.message || 'Profile not found');
      }
      
      // Check if Laravel returned success with data
      if (res.data.status === 'success' && res.data.data) {
        logger.debug('✅ Successfully retrieved candidate data');
        return res.data.data;
      }
      
      // Legacy fallback: sometimes the candidate data might be directly in res.data
      if (!res.data.status && res.data.id) {
        logger.debug('📋 Using direct response data (legacy format)');
        return res.data;
      }
    }
    
    logger.error('❌ Unexpected response structure:', res.data);
    throw new Error('Invalid response structure from API');
  } catch (error: any) {
    logger.error(`Error fetching candidate by slug "${slug}":`, 
      error.response?.data?.message || error.message);
    throw error;
  }
};

export const getCurrentUserCandidateProfile = async () => {
  try {
    // Authentication via httpOnly cookies - no manual token handling needed
    
    const headers: Record<string, string> = {
      'Accept': 'application/json',
    };
    
    // Fetch from the API with credentials
    const res = await apiClient.get(`/candidates/me`, {
      withCredentials: true,
      headers
    });
    logger.debug('API response for current candidate profile:', res.data);
    return res.data;
  } catch (error: any) {
    logger.error('Error fetching current candidate profile:', 
      error.response?.data?.message || error.message);
    
    // Fall back to mock data if available (for development/testing)
    const mockProfile = localStorage.getItem('mockCandidateProfile');
    if (mockProfile) {
      logger.debug('Using mock candidate profile from localStorage');
      return {
        candidate: JSON.parse(mockProfile)
      };
    }
    
    // Return null candidate if nothing is available
    logger.debug('No candidate profile found, returning null');
    return {
      candidate: null
    };
  }
};

// Helper function for testing - simulate having a candidate profile
export const setMockCandidateProfile = (profile: any) => {
  localStorage.setItem('mockCandidateProfile', JSON.stringify(profile));
};

// Helper function for testing - clear mock candidate profile
export const clearMockCandidateProfile = () => {
  localStorage.removeItem('mockCandidateProfile');
};