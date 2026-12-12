import { logger } from '@/app/lib/logger';
/**
 * Utility functions for file downloads
 */

/**
 * Downloads a file using a Next.js API route
 * @param apiEndpoint - The API endpoint to fetch the file from
 * @param filename - The desired filename for the download
 */
export const downloadFile = async (
  apiEndpoint: string, 
  filename: string
): Promise<void> => {
  try {
    // Fetch the file from the API with cookie-based auth
    const response = await fetch(apiEndpoint, {
      method: 'GET',
      credentials: 'include', // Send httpOnly cookies for auth
      headers: {
        'Accept': 'application/json',
      },
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({})) as any;
      throw new Error(errorData.error || `Download failed with status ${response.status}`);
    }
    
    // Convert response to blob
    const blob = await response.blob();
    
    // Create download URL
    const url = window.URL.createObjectURL(blob);
    
    // Create temporary download link and trigger download
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    
    // Append to body, click, and remove
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up the URL object
    window.URL.revokeObjectURL(url);
    
  } catch (error: any) {
    logger.error('Download error:', error);
    throw new Error(error.message || 'Failed to download file');
  }
};

/**
 * Downloads a candidate's resume
 * @param candidateId - The ID of the candidate
 * @param candidateName - The name of the candidate (for filename)
 * @param isAuthenticated - Authentication state (should come from useAuth() hook)
 */
export const downloadCandidateResume = async (
  candidateId: string | number, 
  candidateName?: string,
  isAuthenticated?: boolean
): Promise<void> => {
  try {
    // Check authentication from parameter (components should use useAuth() hook)
    if (!isAuthenticated) {
      throw new Error('Authentication required. Please log in to download resumes.');
    }
    
    // Sanitize candidate name for filename
    const sanitizedName = candidateName ? 
      candidateName.replace(/[^a-zA-Z0-9]/g, '_') : 'candidate';
    const filename = `${sanitizedName}_resume.pdf`;
    
    // API endpoint for downloading resume
    const apiEndpoint = `/api/candidates/${candidateId}/resume/download`;
    
    // Download the file (no token needed - uses httpOnly cookies)
    await downloadFile(apiEndpoint, filename);
    
  } catch (error: any) {
    logger.error('Resume download error:', error);
    throw error;
  }
};

/**
 * Views a candidate's resume in browser
 * @param candidateId - The ID of the candidate
 * @param isAuthenticated - Authentication state (should come from useAuth() hook)
 */
export const viewCandidateResume = async (
  candidateId: string | number,
  _isAuthenticated?: boolean
): Promise<void> => {
  try {
    // API endpoint for viewing resume
    const apiEndpoint = `/api/candidates/${candidateId}/resume/download?download=false`;
    
    const response = await fetch(apiEndpoint, {
      method: 'GET',
      credentials: 'include', // Include httpOnly cookies
    });
    
    if (response.status === 401 || response.status === 403) {
      throw new Error('Your session has expired. Please log in again.');
    }
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({})) as any;
      throw new Error(errorData.error || `View failed with status ${response.status}`);
    }
    
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    window.open(url, '_blank');
    window.URL.revokeObjectURL(url);
    
  } catch (error: any) {
    logger.error('Resume view error:', error);
    throw error;
  }
};

/**
 * Downloads any file using our secure API endpoint
 * @param fileUrl - The file URL to download
 * @param filename - The desired filename
 * @param candidateId - Optional candidate ID (for candidate-specific files)
 * @param isAuthenticated - Authentication state (should come from useAuth() hook)
 */
export const downloadFileSecure = async (
  fileUrl: string,
  filename: string,
  candidateId?: string | number,
  _isAuthenticated?: boolean
): Promise<void> => {
  try {
    // Use our secure download API endpoint
    const response = await fetch('/api/download', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include', // Include httpOnly cookies
      body: JSON.stringify({
        file_url: fileUrl,
        candidate_id: candidateId,
        filename: filename
      }),
    });
    
    if (response.status === 401 || response.status === 403) {
      throw new Error('Your session has expired. Please log in again.');
    }
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({})) as any;
      throw new Error(errorData.error || `Download failed with status ${response.status}`);
    }
    
    // Convert response to blob
    const blob = await response.blob();
    
    // Create download URL
    const url = window.URL.createObjectURL(blob);
    
    // Create temporary download link and trigger download
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    
    // Append to body, click, and remove
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up the URL object
    window.URL.revokeObjectURL(url);
    
  } catch (error: any) {
    logger.error('Secure file download error:', error);
    throw error;
  }
};

/**
 * Generic function to download any file from a URL with proper error handling
 * @param url - The URL to download from
 * @param filename - The desired filename
 * @param options - Additional options like headers
 */
export const downloadFromUrl = async (
  url: string, 
  filename: string, 
  options: {
    headers?: Record<string, string>;
    method?: string;
  } = {}
): Promise<void> => {
  try {
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers: options.headers || {},
    });
    
    if (!response.ok) {
      throw new Error(`Download failed with status ${response.status}`);
    }
    
    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    window.URL.revokeObjectURL(downloadUrl);
    
  } catch (error: any) {
    logger.error('URL download error:', error);
    throw error;
  }
};

/**
 * Check if a file download is supported in the current browser
 */
export const isDownloadSupported = (): boolean => {
  return typeof window !== 'undefined' && 
         typeof document !== 'undefined' && 
         'createElement' in document &&
         'URL' in window &&
         'createObjectURL' in window.URL;
};
