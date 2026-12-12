/**
 * Google Analytics 4 utility functions for pageviews and custom events
 * GA4 gtag functions for pageview tracking, custom events, enhanced ecommerce events, and user identification
 */

import { getClientConfig } from './config';
import { logger } from '@/app/lib/logger';

declare global {
  interface Window {
    gtag: (...args: any[]) => void;
    dataLayer: any[];
  }
}

// Initialize Google Analytics (simplified - main init is in layout.tsx)
export const initGA4 = (): void => {
  const config = getClientConfig();
  
  if (!config.ga4.enabled || typeof window === 'undefined') {
    if (config.general.debug) {
      logger.debug('GA4 not enabled or running on server');
    }
    return;
  }

  // Check if gtag is already available (loaded by layout.tsx)
  if (typeof window.gtag !== 'function') {
    if (config.general.debug) {
      logger.warn('GA4 gtag not available - make sure scripts are loaded in layout.tsx');
    }
    return;
  }

  if (config.general.debug) {
    logger.debug('GA4 confirmed available with measurement ID:', config.ga4.measurementId);
  }
};

// Track page views
export const trackPageView = (url: string, title?: string): void => {
  const config = getClientConfig();
  
  if (!config.ga4.enabled || typeof window === 'undefined' || !window.gtag) {
    return;
  }

  // Handle both absolute and relative URLs
  let fullUrl: string;
  let pathname: string;
  
  try {
    if (url.startsWith('http')) {
      // Absolute URL
      const urlObj = new URL(url);
      fullUrl = url;
      pathname = urlObj.pathname;
    } else {
      // Relative URL - construct full URL using current origin
      fullUrl = `${window.location.origin}${url.startsWith('/') ? url : '/' + url}`;
      pathname = url.startsWith('/') ? url : '/' + url;
    }
  } catch (error) {
    // Fallback for invalid URLs
    fullUrl = window.location.href;
    pathname = window.location.pathname;
    
    if (config.general.debug) {
      logger.warn('GA4 trackPageView - Invalid URL provided:', url, 'Using current location instead');
    }
  }

  window.gtag('event', 'page_view', {
    page_title: title || document.title,
    page_location: fullUrl,
    page_path: pathname,
  });

  if (config.general.debug) {
    logger.debug('GA4 Page View:', { url: fullUrl, pathname, title });
  }
};

// Track custom events
export const trackEvent = (
  eventName: string,
  parameters: Record<string, any> = {}
): void => {
  const config = getClientConfig();
  
  if (!config.ga4.enabled || typeof window === 'undefined' || !window.gtag) {
    return;
  }

  window.gtag('event', eventName, {
    event_category: parameters.category || 'engagement',
    event_label: parameters.label,
    value: parameters.value,
    ...parameters,
  });

  if (config.general.debug) {
    logger.debug('GA4 Event:', { eventName, parameters });
  }
};

// Track user identification
export const identifyUser = (userId: string, userProperties?: Record<string, any>): void => {
  const config = getClientConfig();
  
  if (!config.ga4.enabled || typeof window === 'undefined' || !window.gtag) {
    return;
  }

  window.gtag('config', config.ga4.measurementId, {
    user_id: userId,
    custom_map: userProperties,
  });

  if (config.general.debug) {
    logger.debug('GA4 User Identified:', { userId, userProperties });
  }
};

// Enhanced ecommerce events
export const trackPurchase = (transactionData: {
  transaction_id: string;
  value: number;
  currency: string;
  items: Array<{
    item_id: string;
    item_name: string;
    category: string;
    quantity: number;
    price: number;
  }>;
}): void => {
  trackEvent('purchase', {
    transaction_id: transactionData.transaction_id,
    value: transactionData.value,
    currency: transactionData.currency,
    items: transactionData.items,
  });
};

export const trackAddToCart = (item: {
  item_id: string;
  item_name: string;
  category: string;
  price: number;
  quantity?: number;
}): void => {
  trackEvent('add_to_cart', {
    currency: 'USD',
    value: item.price * (item.quantity || 1),
    items: [{
      ...item,
      quantity: item.quantity || 1,
    }],
  });
};

export const trackJobView = (jobData: {
  job_id: string;
  job_title: string;
  company_name: string;
  location: string;
  job_type: string;
}): void => {
  trackEvent('view_item', {
    item_id: jobData.job_id,
    item_name: jobData.job_title,
    item_category: 'job',
    item_brand: jobData.company_name,
    item_variant: jobData.job_type,
    custom_parameters: {
      location: jobData.location,
    },
  });
};

export const trackJobApplication = (jobData: {
  job_id: string;
  job_title: string;
  company_name: string;
  application_method: string;
}): void => {
  trackEvent('job_application_submitted', {
    job_id: jobData.job_id,
    job_title: jobData.job_title,
    company_name: jobData.company_name,
    application_method: jobData.application_method,
    category: 'job_application',
  });
};

export const trackSearch = (searchData: {
  search_term: string;
  search_category?: string;
  results_count?: number;
}): void => {
  trackEvent('search', {
    search_term: searchData.search_term,
    search_category: searchData.search_category || 'jobs',
    results_count: searchData.results_count,
  });
};
