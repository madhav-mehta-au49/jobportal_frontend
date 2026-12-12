/**
 * Date utility functions for consistent date formatting across the application
 * Prevents hydration errors by ensuring server and client render the same format
 */

/**
 * Format date consistently for display
 * @param date - Date object or date string
 * @param options - Formatting options
 * @returns Formatted date string
 */
export const formatDate = (
  date: Date | string,
  options: {
    includeTime?: boolean;
    locale?: string;
  } = {}
): string => {
  const { includeTime = false, locale = 'en-US' } = options;
  
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    if (isNaN(dateObj.getTime())) {
      return 'Invalid Date';
    }
    
    if (includeTime) {
      return dateObj.toLocaleDateString(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
    
    return dateObj.toLocaleDateString(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch (error) {
    console.error('Date formatting error:', error);
    return 'Invalid Date';
  }
};

/**
 * Get current year for copyright notices
 * @returns Current year as string
 */
export const getCurrentYear = (): string => {
  return new Date().getFullYear().toString();
};

/**
 * Format date for API requests (ISO format)
 * @param date - Date object or date string
 * @returns ISO date string
 */
export const formatDateForAPI = (date: Date | string): string => {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const isoString = dateObj.toISOString();
    return isoString.split('T')[0] || '';
  } catch (error) {
    console.error('API date formatting error:', error);
    return '';
  }
};

/**
 * Safe date formatting that prevents hydration errors
 * Uses a fixed format that's consistent between server and client
 */
export const safeDateFormat = (date: Date | string): string => {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    if (isNaN(dateObj.getTime())) {
      return 'Invalid Date';
    }
    
    // Use explicit formatting to avoid locale differences
    const month = dateObj.getMonth() + 1;
    const day = dateObj.getDate();
    const year = dateObj.getFullYear();
    
    return `${month}/${day}/${year}`;
  } catch (error) {
    console.error('Safe date formatting error:', error);
    return 'Invalid Date';
  }
};

/**
 * Format date in readable format (e.g., "Jan 15, 2024")
 * Consistent between server and client - prevents hydration errors
 */
export const formatDateReadable = (date: Date | string | null): string => {
  if (!date) return 'Not specified';
  
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    if (isNaN(dateObj.getTime())) {
      return 'Invalid Date';
    }
    
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[dateObj.getMonth()];
    const day = dateObj.getDate();
    const year = dateObj.getFullYear();
    
    return `${month} ${day}, ${year}`;
  } catch (error) {
    console.error('Date formatting error:', error);
    return 'Invalid Date';
  }
};

/**
 * Format relative time (e.g., "2 hours ago")
 * @param date - Date object or date string
 * @returns Relative time string
 */
export const formatRelativeTime = (date: Date | string): string => {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const now = new Date();
    const diffInMs = now.getTime() - dateObj.getTime();
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
    
    if (diffInDays > 0) {
      return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
    } else if (diffInHours > 0) {
      return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    } else {
      return 'Recently';
    }
  } catch (error) {
    console.error('Relative time formatting error:', error);
    return 'Recently';
  }
};
