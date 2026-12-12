/**
 * Google Tag Manager utility functions
 * Handles GTM initialization and data layer interactions
 */

import { logger } from '@/app/lib/logger';
import type {
  GTMEvent,
  GTMPageView,
  GTMUserData,
  GTMJobEvent,
  GTMPurchaseEvent,
  GTMSearchEvent,
  GTMFormEvent,
  GTMConsentEvent,
  GTMEcommerceItem,
} from './types';

// Initialize data layer
export const initDataLayer = (): void => {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
};

// Push event to data layer
export const pushToDataLayer = (data: GTMEvent | GTMPageView | GTMUserData | any): void => {
  if (typeof window === 'undefined') return;
  
  initDataLayer();
  window.dataLayer.push(data);
  
  if (process.env.NEXT_PUBLIC_GTM_DEBUG === 'true') {
    logger.debug('🏷️ GTM Data Layer Push:', data);
  }
};

// Track page view
export const trackGTMPageView = (url: string, title?: string): void => {
  const pageData: GTMPageView = {
    event: 'page_view',
    page_path: url,
    page_title: title || (typeof document !== 'undefined' ? document.title : ''),
    page_location: typeof window !== 'undefined' ? window.location.href : '',
    page_referrer: typeof document !== 'undefined' ? document.referrer : '',
  };
  
  pushToDataLayer(pageData);
};

// Track custom event
export const trackGTMEvent = (eventName: string, parameters?: Record<string, any>): void => {
  pushToDataLayer({
    event: eventName,
    ...parameters,
  });
};

// User identification
export const setGTMUser = (
  userId: string,
  userType?: 'candidate' | 'employer' | 'admin' | 'company',
  userEmail?: string,
  userName?: string
): void => {
  const userData: GTMUserData = {
    event: 'user_identified',
    user_id: userId,
    user_type: userType,
    user_email: userEmail,
    user_name: userName,
  };
  
  pushToDataLayer(userData);
};

// Track job-related events
export const trackGTMJobEvent = (
  eventType: 'job_view' | 'job_search' | 'job_apply' | 'job_save' | 'job_share',
  jobData: Partial<GTMJobEvent>
): void => {
  pushToDataLayer({
    event: eventType,
    ...jobData,
  });
};

// Track job search
export const trackGTMSearch = (searchData: Omit<GTMSearchEvent, 'event'>): void => {
  pushToDataLayer({
    event: 'search',
    ...searchData,
  });
};

// Track form events
export const trackGTMFormEvent = (
  formEvent: 'form_start' | 'form_submit' | 'form_error',
  formData: Omit<GTMFormEvent, 'event'>
): void => {
  pushToDataLayer({
    event: formEvent,
    ...formData,
  });
};

// Ecommerce tracking - Purchase
export const trackGTMPurchase = (purchaseData: Omit<GTMPurchaseEvent, 'event'>): void => {
  pushToDataLayer({
    event: 'purchase',
    ecommerce: purchaseData,
  });
};

// Ecommerce tracking - Add to cart (for saved jobs, premium features)
export const trackGTMAddToCart = (item: GTMEcommerceItem): void => {
  pushToDataLayer({
    event: 'add_to_cart',
    ecommerce: {
      items: [item],
    },
  });
};

// Ecommerce tracking - Begin checkout
export const trackGTMBeginCheckout = (items: GTMEcommerceItem[], value: number, currency: string = 'INR'): void => {
  pushToDataLayer({
    event: 'begin_checkout',
    ecommerce: {
      value,
      currency,
      items,
    },
  });
};

// Track consent updates
export const trackGTMConsent = (consentData: Omit<GTMConsentEvent, 'event'>): void => {
  pushToDataLayer({
    event: 'consent_update',
    ...consentData,
  });
};

// Track user login
export const trackGTMLogin = (method: string, userId?: string): void => {
  pushToDataLayer({
    event: 'login',
    method,
    user_id: userId,
  });
};

// Track user signup
export const trackGTMSignup = (method: string, userType?: string): void => {
  pushToDataLayer({
    event: 'sign_up',
    method,
    user_type: userType,
  });
};

// Track engagement events
export const trackGTMEngagement = (action: string, category: string, label?: string, value?: number): void => {
  pushToDataLayer({
    event: 'engagement',
    engagement_action: action,
    engagement_category: category,
    engagement_label: label,
    engagement_value: value,
  });
};

// Track errors
export const trackGTMError = (errorType: string, errorMessage: string, errorLocation?: string): void => {
  pushToDataLayer({
    event: 'error',
    error_type: errorType,
    error_message: errorMessage,
    error_location: errorLocation || (typeof window !== 'undefined' ? window.location.pathname : ''),
  });
};

// Track outbound links
export const trackGTMOutboundLink = (url: string, linkText?: string): void => {
  pushToDataLayer({
    event: 'outbound_link_click',
    link_url: url,
    link_text: linkText,
  });
};

// Track file downloads
export const trackGTMDownload = (fileName: string, fileType: string, fileUrl?: string): void => {
  pushToDataLayer({
    event: 'file_download',
    file_name: fileName,
    file_type: fileType,
    file_url: fileUrl,
  });
};

// Track video interactions
export const trackGTMVideo = (action: 'start' | 'pause' | 'complete' | 'progress', videoTitle: string, progress?: number): void => {
  pushToDataLayer({
    event: 'video_' + action,
    video_title: videoTitle,
    video_progress: progress,
  });
};

// Track scroll depth
export const trackGTMScrollDepth = (depth: number): void => {
  pushToDataLayer({
    event: 'scroll_depth',
    scroll_depth_threshold: depth,
  });
};

// Clear data layer (useful for SPA navigation)
export const clearGTMDataLayer = (): void => {
  if (typeof window === 'undefined') return;
  window.dataLayer = [];
};

// Get GTM configuration
export const getGTMConfig = () => {
  return {
    gtmId: process.env.NEXT_PUBLIC_GTM_ID || '',
    enabled: process.env.NEXT_PUBLIC_GTM_ENABLED === 'true',
    debug: process.env.NEXT_PUBLIC_GTM_DEBUG === 'true',
    serverContainer: process.env.NEXT_PUBLIC_GTM_SERVER_CONTAINER || '',
  };
};

// Check if GTM is loaded
export const isGTMLoaded = (): boolean => {
  return typeof window !== 'undefined' && Array.isArray(window.dataLayer);
};
