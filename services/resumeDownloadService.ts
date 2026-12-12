// Resume Download Service - Handles all resume download API calls
import { authenticatedFetch } from '../lib/api';

export interface DownloadResponse {
  success: boolean;
  message: string;
  data?: {
    download_id: number;
    download_type: 'free' | 'paid' | 'redownload';
    points_deducted: number;
    remaining_free_downloads: number;
    resume_url: string;
    candidate_name: string;
    experience_badge: string;
    downloaded_at: string;
    is_free_reaccess?: boolean;
    previous_download_date?: string;
    previous_download_source?: string;
  };
}

export interface DownloadHistoryResponse {
  success: boolean;
  data: {
    downloads: DownloadRecord[];
    pagination: {
      current_page: number;
      per_page: number;
      total: number;
      last_page: number;
    };
    quota: {
      remaining_free_downloads: number;
      total_free_downloads: number;
      used_free_downloads: number;
      reset_time: string;
    };
    statistics: DownloadStatistics;
  };
}

export interface DownloadRecord {
  id: number;
  candidate_id: number;
  candidate_name: string;
  resume_url: string;
  resume_filename: string;
  download_type: 'free' | 'paid';
  points_deducted: number;
  experience_level: string;
  experience_years: number;
  download_source: 'profile' | 'application';
  downloaded_at: string;
  candidate_details: {
    email: string;
    phone: string;
    location: string;
    headline: string;
    current_company: string;
    current_job_title: string;
  };
}

export interface DownloadStatistics {
  total_downloads: number;
  free_downloads: number;
  paid_downloads: number;
  downloads_today: number;
  total_points_spent: number;
  experience_breakdown: {
    freshers: number;
    experienced: number;
  };
}

export interface DownloadStatusResponse {
  success: boolean;
  data: {
    already_downloaded: boolean;
    download_date?: string;
    download_source?: string;
    can_download: boolean;
    download_type?: 'free' | 'paid' | 'redownload';
    reason: string;
    points_required?: number;
    can_redownload: boolean;
    is_free_reaccess?: boolean;
    toast_message?: string;
    remaining_free_downloads?: number;
    experience_level?: string;
    experience_badge?: string;
  };
}

class ResumeDownloadService {
  private baseUrl = '/employer/resume-downloads';

  // Helper method to handle API responses
  private async handleApiResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `HTTP error! status: ${response.status}`;
      
      try {
        const errorJson = JSON.parse(errorText) as any;
        errorMessage = errorJson.message || errorMessage;
      } catch (e) {
        // If it's not JSON, use the text as error message
        errorMessage = errorText || errorMessage;
      }
      
      throw new Error(errorMessage);
    }

    const data = await response.json();
    return data as T;
  }

  /**
   * Download a candidate's resume
   */
  async downloadResume(candidateId: number, source: 'profile' | 'application' = 'profile'): Promise<DownloadResponse> {
    try {
      const response = await authenticatedFetch(`${this.baseUrl}/download`, {
        method: 'POST',
        body: JSON.stringify({
          candidate_id: candidateId,
          source: source,
        }),
      });

      return await this.handleApiResponse<DownloadResponse>(response);
    } catch (error) {
      console.error('Resume download failed:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Download failed',
      };
    }
  }

  /**
   * Get employer's download history
   */
  async getDownloadHistory(
    page: number = 1,
    perPage: number = 20,
    filters?: {
      dateFrom?: string;
      dateTo?: string;
      experienceFilter?: string;
    }
  ): Promise<DownloadHistoryResponse> {
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        per_page: perPage.toString(),
        ...filters,
      });

      const response = await authenticatedFetch(
        `${this.baseUrl}/history?${params.toString()}`
      );

      return await this.handleApiResponse<DownloadHistoryResponse>(response);
    } catch (error) {
      console.error('Failed to get download history:', error);
      throw error;
    }
  }

  /**
   * Re-download a previously downloaded resume
   */
  async reDownloadResume(downloadId: number): Promise<DownloadResponse> {
    try {
      const response = await authenticatedFetch(`${this.baseUrl}/re-download/${downloadId}`, {
        method: 'POST',
      });

      return await this.handleApiResponse<DownloadResponse>(response);
    } catch (error) {
      console.error('Re-download failed:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Re-download failed',
      };
    }
  }

  /**
   * Get employer's download statistics
   */
  async getDownloadStats(): Promise<{ success: boolean; data: DownloadStatistics }> {
    try {
      const response = await authenticatedFetch(`${this.baseUrl}/stats`);
      return await this.handleApiResponse<{ success: boolean; data: DownloadStatistics }>(response);
    } catch (error) {
      console.error('Failed to get download stats:', error);
      throw error;
    }
  }

  /**
   * Check download status for a candidate
   */
  async checkDownloadStatus(candidateId: number): Promise<DownloadStatusResponse> {
    try {
      const response = await authenticatedFetch(`${this.baseUrl}/check-status/${candidateId}`);
      return await this.handleApiResponse<DownloadStatusResponse>(response);
    } catch (error) {
      console.error('Failed to check download status:', error);
      return {
        success: false,
        data: {
          already_downloaded: false,
          can_download: false,
          download_type: undefined,
          reason: 'Failed to check status',
          points_required: 0,
          can_redownload: false,
        },
      };
    }
  }

  /**
   * Get download options for a candidate
   */
  async getDownloadOptions(candidateId: number): Promise<DownloadStatusResponse> {
    try {
      // Add aggressive cache-busting to ensure fresh data
      const timestamp = Date.now();
      const randomId = Math.random().toString(36).substring(7);
      console.log('🔍 resumeDownloadService.getDownloadOptions called with timestamp:', timestamp, 'randomId:', randomId);
      
      const response = await authenticatedFetch(`${this.baseUrl}/download-options/${candidateId}?t=${timestamp}&r=${randomId}&_=${Date.now()}`, {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
          'If-None-Match': '*'
        }
      });
      return await this.handleApiResponse<DownloadStatusResponse>(response);
    } catch (error) {
      console.error('Failed to get download options:', error);
      throw error;
    }
  }

  /**
   * Download file (trigger browser download)
   */
  async downloadFile(resumeUrl: string, candidateName: string): Promise<void> {
    try {
      // Use authenticatedFetch to handle authentication headers
      const response = await authenticatedFetch(resumeUrl, {
        method: 'GET',
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `${candidateName.replace(/\s+/g, '_')}_Resume.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('File download failed:', error);
      throw error;
    }
  }
}

export const resumeDownloadService = new ResumeDownloadService();
export default resumeDownloadService;