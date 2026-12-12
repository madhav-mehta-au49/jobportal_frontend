// secureDownload.ts - Secure file download utilities

/**
 * Download a file securely through the backend proxy
 */
export const downloadFileSecurely = async (fileUrl: string, filename: string): Promise<boolean> => {
  try {
    console.log('🔽 Secure download requested:', { fileUrl, filename });
    
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const isAuthenticated = localStorage.getItem('isAuthenticated') === 'true';
    
    if (!isAuthenticated) {
      console.error('❌ No authentication found');
      return false;
    }
    
    // Construct the download endpoint URL properly - avoid double /api
    const downloadEndpoint = apiBase.endsWith('/api') 
      ? `${apiBase}/download-file`
      : `${apiBase}/api/download-file`;
      
    console.log('🔗 Download endpoint:', downloadEndpoint);
    
    // Use our secure download endpoint
    const response = await fetch(downloadEndpoint, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        file_url: fileUrl,
        filename: filename
      }),
    });
    
    if (response.ok) {
      // Handle successful response
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      console.log('✅ File downloaded successfully');
      return true;
    } else {
      console.error('🚫 Secure download failed with status:', response.status);
      const errorData = await response.json().catch(() => null);
      console.error('Server response:', errorData);
      return false;
    }
  } catch (error) {
    console.error('❌ Secure download error:', error);
    return false;
  }
};

/**
 * Fallback download using direct link (for public files or when secure download fails)
 */
export const downloadFileFallback = (fileUrl: string, filename: string): boolean => {
  try {
    // Handle different URL formats
    let downloadUrl = fileUrl;
    
    // If it's a relative URL, prepend the API base URL
    if (fileUrl.startsWith('/storage')) {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      downloadUrl = `${apiBase}${fileUrl}`;
    } else if (fileUrl.startsWith('storage/')) {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      downloadUrl = `${apiBase}/${fileUrl}`;
    }
    
    console.log('🔗 Fallback download URL:', downloadUrl);
    
    // Create download link and trigger download directly
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    link.target = '_blank'; // Open in new tab as fallback
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    return true;
  } catch (error) {
    console.error('❌ Fallback download error:', error);
    return false;
  }
};

/**
 * Main download function with multiple fallback strategies
 */
export const downloadFile = async (fileUrl: string, filename: string): Promise<{ success: boolean; method: string }> => {
  console.log('📂 Starting download process:', { fileUrl, filename });
  
  // Strategy 1: Try secure download first
  const secureSuccess = await downloadFileSecurely(fileUrl, filename);
  if (secureSuccess) {
    return { success: true, method: 'secure' };
  }
  
  // Strategy 2: Try fallback download
  const fallbackSuccess = downloadFileFallback(fileUrl, filename);
  if (fallbackSuccess) {
    return { success: true, method: 'fallback' };
  }
  
  // Strategy 3: Final fallback - open in new window
  try {
    let openUrl = fileUrl;
    if (fileUrl.startsWith('/storage')) {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      openUrl = `${apiBase}${fileUrl}`;
    } else if (fileUrl.startsWith('storage/')) {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      openUrl = `${apiBase}/${fileUrl}`;
    }
    
    window.open(openUrl, '_blank');
    return { success: true, method: 'new-window' };
  } catch (error) {
    console.error('❌ All download methods failed:', error);
    return { success: false, method: 'none' };
  }
};
