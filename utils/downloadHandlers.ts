// Enhanced download handler functions for Company Applications Manager
// These functions provide multiple fallback mechanisms for file downloads

import { toast } from 'react-hot-toast';
import { downloadFile, downloadFileSecure, getFormattedFileName } from '@/utils/fileUtils';

/**
 * Handles resume downloads with multiple fallback mechanisms
 * @param resumeUrl URL of the resume to download
 * @param filename Filename to save as
 */
export const handleResumeDownload = async (resumeUrl: string, filename: string) => {
  try {
    console.log('🔽 Downloading resume:', resumeUrl);
    
    // Try the secure proxy download first
    const success = await downloadFileSecure(resumeUrl, filename);
    
    if (success) {
      toast.success('Resume downloaded successfully');
      return;
    }
    
    // If secure download fails, try direct download
    console.log('⚠️ Secure download failed, trying direct download');
    
    // Handle different URL formats for direct download
    let downloadUrl = resumeUrl;
    
    // If it's a relative URL, prepend the API base URL
    if (resumeUrl.startsWith('/storage')) {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      downloadUrl = `${apiBase}${resumeUrl}`;
    } else if (resumeUrl.startsWith('storage/')) {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      downloadUrl = `${apiBase}/${resumeUrl}`;
    }
    
    console.log('🔗 Direct download URL:', downloadUrl);
    
    // Fallback to direct download
    const directSuccess = downloadFile(downloadUrl, filename);
    if (directSuccess) {
      toast.success('Resume download started');
    } else {
      // Final fallback - open in new window
      console.log('🌐 Opening in new window as final fallback');
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || window.location.origin;
      const fullUrl = resumeUrl.startsWith('/storage') || resumeUrl.startsWith('http') 
        ? resumeUrl 
        : `${baseUrl}/storage/${resumeUrl}`;
      window.open(fullUrl, '_blank');
      toast.success('Resume opened in new tab');
    }
  } catch (error) {
    console.error('❌ Resume download error:', error);
    toast.error('Failed to download resume. Please try again.');
    
    // Emergency fallback - try to open the original URL
    try {
      window.open(resumeUrl, '_blank');
    } catch (finalError) {
      console.error('❌ Final fallback also failed:', finalError);
    }
  }
};

/**
 * Generic file download handler with multiple fallback mechanisms
 * @param fileUrl URL of the file to download
 * @param filename Filename to save as
 */
export const handleFileDownload = async (fileUrl: string, filename: string = 'download') => {
  try {
    console.log('🔽 Downloading file:', fileUrl);
    
    // Try the secure proxy download first
    const success = await downloadFileSecure(fileUrl, filename);
    
    if (success) {
      toast.success('File downloaded successfully');
      return;
    }
    
    // If secure download fails, try direct download
    console.log('⚠️ Secure download failed, trying direct download');
    
    // Handle different URL formats for direct download
    let downloadUrl = fileUrl;
    
    // If it's a relative URL, prepend the API base URL
    if (fileUrl.startsWith('/storage')) {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      downloadUrl = `${apiBase}${fileUrl}`;
    } else if (fileUrl.startsWith('storage/')) {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      downloadUrl = `${apiBase}/${fileUrl}`;
    }
    
    console.log('🔗 Direct download URL:', downloadUrl);
    
    // Fallback to direct download
    const directSuccess = downloadFile(downloadUrl, filename);
    if (directSuccess) {
      toast.success('File download started');
    } else {
      // Final fallback - open in new window
      console.log('🌐 Opening in new window as final fallback');
      window.open(downloadUrl, '_blank');
      toast.success('File opened in new tab');
    }
  } catch (error) {
    console.error('❌ File download error:', error);
    toast.error('Failed to download file. Please try again.');
    
    // Emergency fallback - try to open the original URL
    try {
      window.open(fileUrl, '_blank');
    } catch (finalError) {
      console.error('❌ Final fallback also failed:', finalError);
    }
  }
};
