import { api } from '@/app/services/api';
import { logger } from '@/app/lib/logger';
import { 
  JobApplication, 
  ApplicationAnalytics,
  MatchingCandidate 
} from '../../user/types/jobs';
import { processValidationErrors } from '@/app/utils/profileValidationFormatter';

// Create logger instance with context
const log = logger.createContext('JobApplicationService');

export interface JobApplicationData {
  job_listing_id: number;
  
  // Personal Information
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  current_location: string;
  linkedin_url?: string;
  portfolio_url?: string;
  
  // Professional Information
  current_job_title: string;
  current_company: string;
  total_experience?: string;
  relevant_experience?: string;
  current_salary?: number;
  notice_period?: string;
  work_type_preference?: string;
  willing_to_relocate?: boolean | string;
  
  // Application Details
  cover_letter?: string;
  salary_expectation?: number;
  availability_date?: string;
  motivation_letter?: string;
  key_strengths?: string[];
  
  // Files
  resume_file?: File;
  resume_url?: string; // Added support for resume URL
  cover_letter_file?: File;
  additional_files?: File[];
  
  // Company Questions
  answers?: Array<{
    question_id: number;
    answer: string;
  }>;
}

export interface ApplicationFilters {
  status?: string;
  job_id?: number;
  company_id?: number | null;
  per_page?: number;
  page?: number;
  search?: string;
}

export interface BulkStatusUpdate {
  application_ids: number[];
  status: 'pending' | 'reviewing' | 'interview_scheduled' | 'interviewed' | 'offered' | 'hired' | 'rejected' | 'withdrawn';
  notes?: string;
}

export class JobApplicationService {
  // Cache candidate ID to prevent repeated lookups
  private static cachedCandidateId: string | null = null;
  
  /**
   * Get all job applications for the current user
   */  static async getApplications(filters?: ApplicationFilters): Promise<{
    data: JobApplication[];
    meta: {
      current_page: number;
      last_page: number;
      per_page: number;
      total: number;
    };
  }> {
    log.debug('getApplications called');
    
    // Ensure candidate ID is set for user 27 (temporary fix)
    if (typeof window !== 'undefined') {
      const userId = localStorage.getItem('userId');
      if (userId === '27') {
        localStorage.setItem('candidateId', '5');
        log.debug('Fixed candidate ID mapping for user 27');
      }
      
      // Use cached candidate ID if available
      if (this.cachedCandidateId) {
        try {
          log.debug(`Using cached candidate ID: ${this.cachedCandidateId}`);
          const response = await api.get(`/candidates/${this.cachedCandidateId}/applications`, { 
            params: { ...filters, include_timeline: true }
          });
          log.debug(`Found ${response.data.data?.length || 0} applications using cached ID`);
          return {
            data: response.data.data || [],
            meta: response.data.meta || {
              current_page: 1, last_page: 1, per_page: 10,
              total: response.data.data?.length || 0
            }
          };
        } catch (err: any) {
          log.warn('Cached candidate ID failed, clearing cache:', err.response?.status || err.message);
          this.cachedCandidateId = null;
        }
      }
    }
    
    try {
      // First, try to get candidate-specific applications (for candidates)
      try {
        log.debug('Attempting to fetch /candidates/me...');
        const candidateResponse = await api.get('/candidates/me');
        log.debug('/candidates/me response status:', candidateResponse.status);
        
        if (candidateResponse?.data?.candidate?.id) {
          const candidateId = candidateResponse.data.candidate.id;
          log.debug(`Using candidate ID: ${candidateId} from /candidates/me`);
          localStorage.setItem('candidateId', candidateId.toString());
          this.cachedCandidateId = candidateId.toString(); // Cache for future calls
          
          const response = await api.get(`/candidates/${candidateId}/applications`, { 
            params: { ...filters, include_timeline: true }
          });
          log.debug(`Found ${response.data.data?.length || 0} applications for candidate ${candidateId}`);
          
          return {
            data: response.data.data || [],
            meta: response.data.meta || {
              current_page: 1, last_page: 1, per_page: 10,
              total: response.data.data?.length || 0
            }
          };
        } else if (candidateResponse?.data?.data?.id) {
          const candidateId = candidateResponse.data.data.id;
          log.debug(`Using candidate ID: ${candidateId} from /candidates/me (alternative format)`);
          localStorage.setItem('candidateId', candidateId.toString());
          this.cachedCandidateId = candidateId.toString(); // Cache for future calls
          
          const response = await api.get(`/candidates/${candidateId}/applications`, { 
            params: { ...filters, include_timeline: true }
          });
          log.debug(`Found ${response.data.data?.length || 0} applications for candidate ${candidateId}`);
          
          return {
            data: response.data.data || [],
            meta: response.data.meta || {
              current_page: 1, last_page: 1, per_page: 10,
              total: response.data.data?.length || 0
            }
          };
        }
      } catch (candidateError: any) {
        log.warn('Could not fetch candidate profile:', candidateError.response?.status || candidateError.message);
      }
      
      // Second, try using a stored candidate ID from localStorage
      if (typeof window !== 'undefined') {
        const storedCandidateId = localStorage.getItem('candidateId');
        if (storedCandidateId) {
          try {
            log.debug(`Using stored candidate ID: ${storedCandidateId}`);
            this.cachedCandidateId = storedCandidateId; // Cache for future calls
            const response = await api.get(`/candidates/${storedCandidateId}/applications`, { 
              params: { ...filters, include_timeline: true }
            });
            log.debug(`Found ${response.data.data?.length || 0} applications using stored candidate ID`);
            return {
              data: response.data.data || [],
              meta: response.data.meta || {
                current_page: 1, last_page: 1, per_page: 10,
                total: response.data.data?.length || 0
              }
            };
          } catch (err: any) {
            log.warn('Failed to use stored candidate ID:', err.response?.status || err.message);
          }
        }
      }
      
      // Third, try a direct approach - if we know the user is candidate, try to find candidate ID by user ID
      if (typeof window !== 'undefined') {
        const userId = localStorage.getItem('userId');
        const userRole = localStorage.getItem('userRole');
        
        if (userId && userRole === 'candidate') {
          try {
            log.debug(`Trying to find candidate by user ID: ${userId}`);
            const userCandidateResponse = await api.get(`/users/${userId}/candidate`);
            const candidateId = userCandidateResponse.data?.data?.id || userCandidateResponse.data?.id;
            
            if (candidateId) {
              log.debug(`Found candidate ID ${candidateId} for user ${userId}`);
              localStorage.setItem('candidateId', candidateId.toString());
              this.cachedCandidateId = candidateId.toString(); // Cache for future calls
              
              const response = await api.get(`/candidates/${candidateId}/applications`, { 
                params: { ...filters, include_timeline: true }
              });
              
              return {
                data: response.data.data || [],
                meta: response.data.meta || {
                  current_page: 1, last_page: 1, per_page: 10,
                  total: response.data.data?.length || 0
                }
              };
            }
          } catch (userCandidateError: any) {
            log.warn(`Could not find candidate by user ID ${userId}:`, userCandidateError.response?.status || userCandidateError.message);
          }
        }
      }
      
      // Fourth, try manually testing with candidate ID 5 (temporary debug for user 27)
      if (typeof window !== 'undefined') {
        const userId = localStorage.getItem('userId');
        const userRole = localStorage.getItem('userRole');
        if (userId === '27' && userRole === 'candidate') {
          try {
            log.debug('Debug: Trying candidate ID 5 for user 27...');
            this.cachedCandidateId = '5'; // Cache for future calls
            const response = await api.get(`/candidates/5/applications`, { 
              params: { ...filters, include_timeline: true }
            });
            log.debug('Debug: Found applications for candidate 5:', response.data.data?.length || 0);
            
            // Store the working candidate ID
            localStorage.setItem('candidateId', '5');
            
            return {
              data: response.data.data || [],
              meta: response.data.meta || {
                current_page: 1, last_page: 1, per_page: 10,
                total: response.data.data?.length || 0
              }
            };
          } catch (debugError: any) {
            log.warn('Debug attempt with candidate 5 failed:', debugError.response?.status || debugError.message);
          }
        }
      }
      
      // Last resort - try to use the job applications endpoint (for employers/admins)
      log.debug('Fallback to /job-applications (employer endpoint)');
      const response = await api.get('/job-applications', { params: filters });
      return response.data;
    } catch (error: any) {
      log.error('All application fetch methods failed:', error.response?.status || error.message);
      
      // Return empty data instead of throwing to avoid breaking the UI
      return {
        data: [],
        meta: { current_page: 1, last_page: 1, per_page: 10, total: 0 }
      };
    }
  }

  /**
   * Get a specific job application by ID
   */
  static async getApplication(id: number): Promise<JobApplication> {
    const response = await api.get(`/job-applications/${id}`);
    return response.data.data;
  }

  /**
   * Submit a job application
   */
  static async submitApplication(applicationData: JobApplicationData): Promise<JobApplication> {
    try {
      log.debug('Submitting application with data:', {
        ...applicationData,
        resume_file: applicationData.resume_file ? {
          name: applicationData.resume_file.name,
          type: applicationData.resume_file.type,
          size: applicationData.resume_file.size
        } : null
      });

      // Create FormData instance
      const formData = new FormData();      // Add all non-file fields
      Object.entries(applicationData).forEach(([key, value]) => {
        if (!value) return; // Skip null/undefined values

        // Skip file fields - handle them separately
        // resume_url is also appended by the dedicated block below; appending
        // it here too would send it twice (multipart -> PHP array -> 422).
        if (key === 'resume_file' || key === 'cover_letter_file' || key === 'additional_files' || key === 'resume_url') {
          return;
        }        // Special handling for willing_to_relocate field to ensure Laravel compatibility
        if (key === 'willing_to_relocate') {
  // Send the exact value Laravel expects: "yes", "no", or "depends"
  formData.append('willing_to_relocate', value.toString().toLowerCase());
  return;
}

        // Special handling for notice_period field to ensure backend compatibility
        if (key === 'notice_period') {
          // Transform frontend display values to backend expected values
          // Handle both old format (with spaces) and new format (with dashes)
          const transformations = {
            'Immediate': 'immediate',
            'immediate': 'immediate',
            'immediately': 'immediate',
            '15 days': '15-days',
            '15-days': '15-days',
            '1 month': '1-month',
            '1-month': '1-month',
            'one month': '1-month',
            '2 months': '2-months',
            '2-months': '2-months',
            'two months': '2-months',
            '3 months': '3-months',
            '3-months': '3-months',
            'three months': '3-months',
            'Serving notice period': 'other',
            'other': 'other'
          };
          
          let transformedValue = value as string;
          
          // First try exact match
          if (transformations[value as keyof typeof transformations]) {
            transformedValue = transformations[value as keyof typeof transformations];
          } else {
            // Try case-insensitive match
            const lowerValue = (value as string).toLowerCase().trim();
            for (const [key, val] of Object.entries(transformations)) {
              if (key.toLowerCase() === lowerValue) {
                transformedValue = val;
                break;
              }
            }
          }
          
          log.debug(`Notice period transformation: "${value}" -> "${transformedValue}"`);
          formData.append('notice_period', transformedValue);
          return;
        }

        // Special handling for key_strengths array
        if (key === 'key_strengths' && Array.isArray(value)) {
          // If it's empty, skip it
          if (value.length === 0) return;          // Send each value as a separate item in the array for proper FormData handling
          value.forEach((strength, index) => {
            formData.append(`key_strengths[${index}]`, String(strength));
          });
        }
        // Handle other arrays and objects by converting to JSON string
        else if (Array.isArray(value) || (typeof value === 'object' && value !== null)) {
          formData.append(key, JSON.stringify(value));
        } else {
          formData.append(key, String(value));
        }
      });

      // Handle resume file or URL
      if (applicationData.resume_file instanceof File) {
        log.debug('Adding resume file:', applicationData.resume_file.name, applicationData.resume_file.type);
        formData.append('resume_file', applicationData.resume_file, applicationData.resume_file.name);
      } else if (applicationData.resume_url) {
        log.debug('Adding resume URL:', applicationData.resume_url);
        formData.append('resume_url', applicationData.resume_url);
      }

      // Handle cover letter file
      if (applicationData.cover_letter_file instanceof File) {
        log.debug('Adding cover letter:', applicationData.cover_letter_file.name);
        formData.append('cover_letter_file', applicationData.cover_letter_file, applicationData.cover_letter_file.name);
      }

      // Handle additional files
      if (Array.isArray(applicationData.additional_files)) {
        applicationData.additional_files.forEach((file, index) => {
          if (file instanceof File) {
            log.debug(`Adding additional file ${index}:`, file.name);
            formData.append(`additional_files[]`, file, file.name);
          }
        });
      }

      // Log FormData entries for debugging
      log.debug('FormData entries:');
      for (const entry of formData.entries()) {
        const [key, value] = entry;
        log.debug(`${key}:`, value instanceof File ? `File: ${value.name}` : value);
      }

      // Use the existing api instance which handles httpOnly cookie authentication automatically
      const response = await api.post('/job-applications', formData, {
        headers: {
          'Accept': 'application/json',
          // Don't set Content-Type for FormData - let browser handle multipart boundary
        }
      });

      log.info('Application submitted successfully:', response.data);
      return response.data.data;
    } catch (error: any) {
      const errorDetails = {
        message: error.message,
        response: {
          status: error.response?.status,
          data: error.response?.data,
          headers: error.response?.headers
        }
      };
      log.error('Job application submission failed:', errorDetails);

      // Production-visible failure logging
      console.error('[ApplyFailure] service', { jobId: applicationData.job_listing_id, status: error.response?.status, message: error.message });
      
      // Handle 422 validation errors specifically
      if (error.response?.status === 422) {
        const validationErrors = error.response?.data?.errors;
        
        if (validationErrors && typeof validationErrors === 'object') {
          log.debug('Backend validation errors detected:', validationErrors);
          
          // Process validation errors using utility
          const formattedErrors = processValidationErrors(undefined, validationErrors);
          
          // Dispatch validation failed event with backend errors
          if (typeof window !== 'undefined' && applicationData.job_listing_id) {
            const validationFailedEvent = new CustomEvent('jobApplicationValidationFailed', {
              detail: {
                jobId: applicationData.job_listing_id,
                errorGroups: formattedErrors.errorGroups,
                completionPercentage: formattedErrors.completionPercentage,
                totalErrors: formattedErrors.totalErrors,
                criticalErrors: formattedErrors.criticalErrors,
                profileSlug: 'edit', // Default slug, will be overridden if profile data available
                source: 'backend',
                backendErrors: validationErrors,
              }
            });
            window.dispatchEvent(validationFailedEvent);
          }
          
          // Create user-friendly error message from validation errors
          const firstError = Object.values(validationErrors)[0];
          const errorMessage = Array.isArray(firstError) && firstError.length > 0
            ? String(firstError[0])
            : 'Application validation failed. Please complete your profile.';
          
          throw new Error(errorMessage);
        }
      }
      
      // Throw a more descriptive error for other cases
      if (error.response?.status === 500) {
        throw new Error('Server error occurred while submitting the application. Please try again.');
      } else if (error.response?.data?.message) {
        throw new Error(error.response.data.message);
      } else if (error.code === 'NETWORK_ERROR') {
        throw new Error('Network error occurred. Please check your internet connection and try again.');
      } else {
        throw error;
      }
    }
  }

  /**
   * Update an existing job application
   */
  static async updateApplication(
    id: number, 
    applicationData: Partial<JobApplicationData>
  ): Promise<JobApplication> {
    const response = await api.put(`/job-applications/${id}`, applicationData);
    return response.data.data;
  }

  /**
   * Delete a job application
   */
  static async deleteApplication(id: number): Promise<void> {
    await api.delete(`/job-applications/${id}`);
  }

  /**
   * Withdraw a job application
   */
  static async withdrawApplication(id: number): Promise<JobApplication> {
    const response = await api.put(`/job-applications/${id}`, { 
      status: 'withdrawn' 
    });
    return response.data.data;
  }

  /**
   * Get application analytics for the current user
   */
  static async getApplicationAnalytics(): Promise<ApplicationAnalytics> {
    const response = await api.get('/job-applications/analytics');
    return response.data.data;
  }

  /**
   * Check if user has applied to a specific job
   */
  static async hasAppliedToJob(jobId: number): Promise<boolean> {
    try {
      const applications = await this.getApplications({ job_id: jobId });
      return applications.data.length > 0;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get applications by status
   */
  static async getApplicationsByStatus(status: string): Promise<JobApplication[]> {
    const response = await this.getApplications({ status });
    return response.data;
  }

  /**
   * Get pending applications
   */
  static async getPendingApplications(): Promise<JobApplication[]> {
    return this.getApplicationsByStatus('pending');
  }

  /**
   * Get applications under review
   */
  static async getApplicationsUnderReview(): Promise<JobApplication[]> {
    return this.getApplicationsByStatus('reviewing');
  }

  /**
   * Get interviewed applications
   */
  static async getInterviewedApplications(): Promise<JobApplication[]> {
    return this.getApplicationsByStatus('interviewed');
  }

  /**
   * Get offered applications
   */
  static async getOfferedApplications(): Promise<JobApplication[]> {
    return this.getApplicationsByStatus('offered');
  }

  /**
   * Get hired applications
   */
  static async getHiredApplications(): Promise<JobApplication[]> {
    return this.getApplicationsByStatus('hired');
  }

  /**
   * Get rejected applications
   */
  static async getRejectedApplications(): Promise<JobApplication[]> {
    return this.getApplicationsByStatus('rejected');
  }

  /**
   * Get matching candidates for a job listing (for employers)
   */
  static async getMatchingCandidates(
    jobId: number, 
    options?: { limit?: number; min_score?: number }
  ): Promise<MatchingCandidate[]> {
    const response = await api.get(`/job-listings/${jobId}/matching-candidates`, {
      params: options
    });
    return response.data.data;
  }

  /**
   * Bulk update application statuses (for employers)
   */
  static async bulkUpdateStatus(bulkUpdate: BulkStatusUpdate): Promise<number> {
    const response = await api.post('/job-applications/bulk-status', bulkUpdate);
    return response.data.data.updated_count;
  }

  /**
   * Get applications for a specific job (for employers)
   */
  static async getJobApplications(jobId: number, filters?: ApplicationFilters): Promise<{
    data: JobApplication[];
    meta: {
      current_page: number;
      last_page: number;
      per_page: number;
      total: number;
    };
  }> {
  const params = { ...filters };
  if (jobId && jobId > 0) params.job_id = jobId;
    log.debug('getJobApplications (EMPLOYER METHOD) called with:', { jobId, filters, params });
    
    try {
      log.debug('Making API request to: /job-applications with params:', params);
      const response = await api.get('/job-applications', { params });
      log.debug('JobApplicationService API response:', response.data);
      
      // Handle Laravel API response structure
      if (response.data.status === 'success') {
        return {
          data: response.data.data,
          meta: response.data.meta
        };
      } else {
        throw new Error(response.data.message || 'API request failed');
      }
    } catch (error: any) {
      log.error('JobApplicationService API error:', error);
      log.error('Error response:', error.response?.data);
      log.error('Error status:', error.response?.status);
      throw error;
    }
  }

  /**
   * Update application status (for employers)
   */
  static async updateApplicationStatus(
    id: number, 
    status: string,
    notes?: string
  ): Promise<JobApplication> {
    const response = await api.put(`/job-applications/${id}`, { 
      status, 
      notes 
    });
    return response.data.data;
  }

  /**
   * Schedule interview for application
   */
  static async scheduleInterview(
    applicationId: number, 
    interviewData: {
      scheduled_at: string;
      type: string;
      notes?: string;
    }
  ): Promise<any> {
    const response = await api.post('/interviews', {
      job_application_id: applicationId,
      ...interviewData
    });
    return response.data.data;
  }

  /**
   * Get application history/timeline
   */
  static async getApplicationHistory(id: number): Promise<any[]> {
    const response = await api.get(`/job-applications/${id}/history`);
    return response.data.data;
  }

  /**
   * Get application status history
   */
  static async getApplicationStatusHistory(id: number): Promise<any[]> {
    try {
      log.debug(`Fetching status history for application ID: ${id}`);
      const response = await api.get(`/job-applications/${id}/status-history`);
      log.debug('Status history response:', response.data);
      
      if (response.data && response.data.status === 'success' && Array.isArray(response.data.data)) {
        return response.data.data;
      } else {
        log.error('Invalid response format:', response.data);
        throw new Error('Invalid response format from server');
      }
    } catch (error: any) {
      log.error('Error fetching status history:', error.message || 'Unknown error');
      if (error.response) {
        log.error('Response data:', error.response.data);
        log.error('Response status:', error.response.status);
      }
      throw error;
    }
  }

  /**
   * Get application status history (alternative method)
   */
  static async getApplicationStatusHistoryAlternative(id: number): Promise<any[]> {
    try {
      log.debug(`Fetching status history (alternative method) for application ID: ${id}`);
      const response = await api.get(`/test-status-history/${id}`);
      log.debug('Alternative status history response:', response.data);
      
      if (response.data && response.data.status === 'success' && Array.isArray(response.data.data)) {
        // Transform data to match the expected format
        return response.data.data.map((item: any) => ({
          id: item.id,
          old_status: item.old_status,
          new_status: item.new_status,
          notes: null,
          changed_by: item.changed_by,
          created_at: item.changed_at,
          recruiter_action: `Status changed from ${item.old_status} to ${item.new_status}`,
          changed_by_user: item.user
        }));
      } else {
        log.error('Invalid response format from alternative route:', response.data);
        throw new Error('Invalid response format from server');
      }
    } catch (error: any) {
      log.error('Error fetching alternative status history:', error.message || 'Unknown error');
      throw error;
    }
  }

  /**
   * Export applications to CSV
   */
  static async exportApplications(filters?: ApplicationFilters): Promise<Blob> {
    const response = await api.get('/job-applications/export', {
      params: { ...filters, format: 'csv' },
      responseType: 'blob'
    });
    return response.data;
  }

  /**
   * Upload resume file
   */
  static async uploadResume(formData: FormData): Promise<string> {
    const response = await api.post('/uploads/resume', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data.url;
  }

  /**
   * Upload cover letter file
   */
  static async uploadCoverLetter(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('cover_letter', file);
    
    const response = await api.post('/uploads/cover-letter', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data.url;
  }

  /**
   * Get application statistics for a company (for employers)
   */
  static async getCompanyApplicationStats(companyId?: number): Promise<{
    total_applications: number;
    applications_by_status: Record<string, number>;
    applications_this_month: number;
    average_time_to_respond: number;
    top_performing_jobs: any[];
  }> {
    const params = companyId ? { company_id: companyId } : {};
    const response = await api.get('/job-applications/company-stats', { params });
    return response.data.data;
  }
}

/**
 * Check if the current user has already applied for a job
 * @param jobId - The job listing ID
 * @returns Promise<{has_applied: boolean, application: JobApplication | null}>
 */
export const checkApplicationStatus = async (jobId: number | string): Promise<{
  has_applied: boolean;
  application: JobApplication | null;
}> => {
  try {
    const response = await api.get(`/job-listings/${jobId}/application-status`);
    return {
      has_applied: response.data.has_applied || false,
      application: response.data.application || null
    };
  } catch (error: any) {
    log.error('Error checking application status:', error);
    // Note: 401 errors are handled by centralized interceptor (authErrorHandler.ts)
    // which redirects to login automatically
    // For optional endpoints, return default value instead of throwing
    if (error.response?.status) {
      return { has_applied: false, application: null };
    }
    throw error;
  }
};
