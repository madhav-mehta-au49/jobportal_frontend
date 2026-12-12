// fileUtils.ts - Enhanced version with proxy download

/**
 * Download a file through our secure proxy endpoint
 */
export const downloadFileSecure = async (url: string, filename: string): Promise<boolean> => {
  try {
    console.log('Using secure proxy download for:', url);
    
    // Call our Next.js API route that serves as a proxy (uses httpOnly cookies)
    const response = await fetch('/api/download-proxy', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include', // Include httpOnly cookies
      body: JSON.stringify({
        fileUrl: url,
        filename: filename
      })
    });
    
    if (!response.ok) {
      // Try to get error details
      const errorData = await response.json();
      console.error('Proxy download failed:', errorData);
      return false;
    }
    
    // Get the file as a blob
    const blob = await response.blob();
    const downloadUrl = URL.createObjectURL(blob);
    
    // Create a link and click it to download
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename || getFilenameFromUrl(url);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up the URL object
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 100);
    
    return true;
  } catch (error) {
    console.error('Secure download error:', error);
    return false;
  }
};

/**
 * Utility function to download a file from a URL
 * Handles both absolute and relative URLs with authentication
 */
export const downloadFile = (url: string, filename: string): boolean => {
  try {
    // Handle both absolute and relative URLs correctly
    let fullUrl = url;
    
    // Determine API base URL
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    
    // If it's a relative URL (starts with /storage), prepend the API base URL
    if (url.startsWith('/storage')) {
      fullUrl = `${apiBase}${url}`;
    } else if (url.startsWith('storage/')) {
      fullUrl = `${apiBase}/${url}`;
    }
    
    console.log('Direct download from:', fullUrl);
    
    // Create download link and trigger download directly
    const link = document.createElement('a');
    link.href = fullUrl;
    link.download = filename || getFilenameFromUrl(url);
    link.target = '_blank'; // Open in new tab as fallback
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    return true;
  } catch (error) {
    console.error('Download error:', error);
    return false;
  }
};

/**
 * Extract filename from URL
 */
export const getFilenameFromUrl = (url: string): string => {
  // Extract the filename from the URL
  const urlParts = url.split('/');
  return urlParts[urlParts.length - 1] || 'download';
};

/**
 * Get a formatted file name based on candidate name and file type
 */
export const getFormattedFileName = (name: string, fileType: string): string => {
  const cleanName = name.replace(/[^\w\s]/gi, '').replace(/\s+/g, '_');
  const timestamp = new Date().getTime();
  return `${cleanName}_${fileType}_${timestamp}.pdf`;
};

/**
 * Determine if a URL is publicly accessible
 * Returns a promise that resolves to true if the URL is accessible
 */
export const isUrlAccessible = async (url: string): Promise<boolean> => {
  try {
    // Handle both absolute and relative URLs correctly
    let fullUrl = url;
    
    // If it's a relative URL (starts with /storage), prepend the base URL
    if (url.startsWith('/storage')) {
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || window.location.origin;
      fullUrl = `${baseUrl}${url}`;
    }
    
    const response = await fetch(fullUrl, { method: 'HEAD' });
    return response.ok;
  } catch {
    return false;
  }
};
