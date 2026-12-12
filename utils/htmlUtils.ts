/**
 * HTML sanitization utilities for rich text content
 */

// Remove HTML tags and get plain text
export const stripHtml = (html: string): string => {
  if (typeof window === 'undefined') {
    // Server-side: simple regex-based stripping
    return html.replace(/<[^>]*>/g, '').trim();
  }
  
  // Client-side: use DOM parsing for better accuracy
  const temp = document.createElement('div');
  temp.innerHTML = html;
  return temp.textContent || temp.innerText || '';
};

// Extract excerpt from HTML content
export const extractExcerpt = (html: string, maxLength: number = 150): string => {
  const plainText = stripHtml(html);
  if (plainText.length <= maxLength) {
    return plainText;
  }
  
  // Find the last complete word within the limit
  const truncated = plainText.substring(0, maxLength);
  const lastSpaceIndex = truncated.lastIndexOf(' ');
  
  if (lastSpaceIndex > maxLength * 0.8) {
    return truncated.substring(0, lastSpaceIndex) + '...';
  }
  
  return truncated + '...';
};

// Basic HTML sanitization (remove dangerous tags and attributes)
export const sanitizeHtml = (html: string): string => {
  if (typeof window === 'undefined') {
    // Server-side: basic cleanup
    return html
      .replace(/<script[^>]*>.*?<\/script>/gi, '')
      .replace(/<style[^>]*>.*?<\/style>/gi, '')
      .replace(/on\w+="[^"]*"/gi, '')
      .replace(/javascript:/gi, '');
  }
  
  // Client-side: use DOM parsing
  const temp = document.createElement('div');
  temp.innerHTML = html;
  
  // Remove dangerous elements
  const dangerousElements = temp.querySelectorAll('script, style, iframe, object, embed');
  dangerousElements.forEach(el => el.remove());
  
  // Remove dangerous attributes
  const allElements = temp.querySelectorAll('*');
  allElements.forEach(el => {
    const attributes = Array.from(el.attributes);
    attributes.forEach(attr => {
      if (attr.name.startsWith('on') || attr.value.includes('javascript:')) {
        el.removeAttribute(attr.name);
      }
    });
  });
  
  return temp.innerHTML;
};

// Count words in HTML content
export const countWords = (html: string): number => {
  const plainText = stripHtml(html);
  if (!plainText.trim()) return 0;
  
  return plainText.trim().split(/\s+/).length;
};

// Estimate reading time in minutes
export const estimateReadingTime = (html: string, wordsPerMinute: number = 200): number => {
  const wordCount = countWords(html);
  return Math.ceil(wordCount / wordsPerMinute);
};
