/**
 * Facebook Pixel utility functions for tracking conversions and custom events
 * Facebook Pixel fbq functions for PageView, ViewContent, InitiateCheckout, Purchase, and custom events
 */

import { getClientConfig } from './config';
import { logger } from '@/app/lib/logger';

declare global {
  interface Window {
    fbq: any;
    _fbq: any;
  }
}

export const generateEventId = (prefix: string = 'evt'): string => {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

// Initialize Facebook Pixel
export const initFacebookPixel = (): void => {
  const config = getClientConfig();
  
  if (!config.facebook.enabled || typeof window === 'undefined') {
    return;
  }

  // Already initialized by the base Meta Pixel script in the root layout —
  // skip re-init to avoid firing a duplicate PageView.
  if (typeof window.fbq === 'function') {
    return;
  }

  // Initialize Facebook Pixel
  window.fbq = window.fbq || function(...args: any[]) {
    (window.fbq.q = window.fbq.q || []).push(args);
  };
  window._fbq = window._fbq || window.fbq;
  window.fbq.push = window.fbq;
  window.fbq.loaded = true;
  window.fbq.version = '2.0';
  window.fbq.queue = [];

  // Initialize the pixel
  window.fbq('init', config.facebook.pixelId);
  
  // Track initial page view
  window.fbq('track', 'PageView');

  if (config.general.debug) {
    logger.debug('Facebook Pixel initialized with ID:', config.facebook.pixelId);
  }
};

// Track page views
export const trackFBPageView = (): void => {
  const config = getClientConfig();
  
  if (!config.facebook.enabled || typeof window === 'undefined' || !window.fbq) {
    return;
  }

  window.fbq('track', 'PageView');

  if (config.general.debug) {
    logger.debug('Facebook Pixel Page View tracked');
  }
};

// Track custom events
export const trackFBEvent = (
  eventName: string,
  parameters: Record<string, any> = {},
  eventID?: string
): void => {
  const config = getClientConfig();
  
  if (!config.facebook.enabled || typeof window === 'undefined' || !window.fbq) {
    return;
  }

  if (eventID) {
    window.fbq('track', eventName, parameters, { eventID });
  } else {
    window.fbq('track', eventName, parameters);
  }

  if (config.general.debug) {
    logger.debug('Facebook Pixel Event:', { eventName, parameters, eventID });
  }
};

// Track custom events (non-standard events)
export const trackFBCustomEvent = (
  eventName: string,
  parameters: Record<string, any> = {},
  eventID?: string
): void => {
  const config = getClientConfig();
  
  if (!config.facebook.enabled || typeof window === 'undefined' || !window.fbq) {
    return;
  }

  if (eventID) {
    window.fbq('trackCustom', eventName, parameters, { eventID });
  } else {
    window.fbq('trackCustom', eventName, parameters);
  }

  if (config.general.debug) {
    logger.debug('Facebook Pixel Custom Event:', { eventName, parameters, eventID });
  }
};

// Standard Facebook Pixel events

export const trackFBViewContent = (contentData: {
  content_type?: string;
  content_ids?: string[];
  content_name?: string;
  content_category?: string;
  value?: number;
  currency?: string;
}, eventID?: string): void => {
  trackFBEvent('ViewContent', {
    content_type: contentData.content_type || 'product',
    content_ids: contentData.content_ids || [],
    content_name: contentData.content_name,
    content_category: contentData.content_category,
    value: contentData.value,
    currency: contentData.currency || 'USD',
  }, eventID);
};

export const trackFBSearch = (searchData: {
  search_string: string;
  content_category?: string;
  content_ids?: string[];
}, eventID?: string): void => {
  trackFBEvent('Search', {
    search_string: searchData.search_string,
    content_category: searchData.content_category,
    content_ids: searchData.content_ids,
  }, eventID);
};

export const trackFBLead = (leadData: {
  content_name?: string;
  content_category?: string;
  value?: number;
  currency?: string;
}, eventID?: string): void => {
  trackFBEvent('Lead', {
    content_name: leadData.content_name,
    content_category: leadData.content_category,
    value: leadData.value,
    currency: leadData.currency || 'USD',
  }, eventID);
};

export const trackFBCompleteRegistration = (registrationData: {
  content_name?: string;
  status?: string;
  value?: number;
  currency?: string;
}, eventID?: string): void => {
  trackFBEvent('CompleteRegistration', {
    content_name: registrationData.content_name,
    status: registrationData.status || 'completed',
    value: registrationData.value,
    currency: registrationData.currency || 'USD',
  }, eventID);
};

export const trackFBInitiateCheckout = (checkoutData: {
  content_ids?: string[];
  content_type?: string;
  num_items?: number;
  value?: number;
  currency?: string;
}, eventID?: string): void => {
  trackFBEvent('InitiateCheckout', {
    content_ids: checkoutData.content_ids,
    content_type: checkoutData.content_type || 'product',
    num_items: checkoutData.num_items,
    value: checkoutData.value,
    currency: checkoutData.currency || 'USD',
  }, eventID);
};

export const trackFBPurchase = (purchaseData: {
  content_ids?: string[];
  content_type?: string;
  value: number;
  currency?: string;
  num_items?: number;
}, eventID?: string): void => {
  trackFBEvent('Purchase', {
    content_ids: purchaseData.content_ids,
    content_type: purchaseData.content_type || 'product',
    value: purchaseData.value,
    currency: purchaseData.currency || 'USD',
    num_items: purchaseData.num_items,
  }, eventID);
};

// Job Portal specific Facebook Pixel events

export const trackFBJobView = (jobData: {
  job_id: string;
  job_title: string;
  company_name: string;
  location: string;
  job_type: string;
}, eventID?: string): void => {
  trackFBViewContent({
    content_type: 'job',
    content_ids: [jobData.job_id],
    content_name: jobData.job_title,
    content_category: jobData.job_type,
  }, eventID);
};

export const trackFBJobApplication = (jobData: {
  job_id: string;
  job_title: string;
  company_name: string;
}, eventID?: string): void => {
  trackFBLead({
    content_name: `Job Application - ${jobData.job_title}`,
    content_category: 'job_application',
  }, eventID);
};

export const trackFBUserRegistration = (userData: {
  user_type: 'candidate' | 'employer';
  registration_method?: string;
}, eventID?: string): void => {
  trackFBCompleteRegistration({
    content_name: `User Registration - ${userData.user_type}`,
    status: 'completed',
  }, eventID);
};

export const trackFBJobSearch = (searchData: {
  search_term: string;
  location?: string;
  job_type?: string;
}, eventID?: string): void => {
  trackFBSearch({
    search_string: searchData.search_term,
    content_category: 'jobs',
  }, eventID);
};

export const trackFBAddPaymentInfo = (paymentData: {
  value?: number;
  currency?: string;
  content_ids?: string[];
  content_type?: string;
}, eventID?: string): void => {
  trackFBEvent('AddPaymentInfo', {
    value: paymentData.value,
    currency: paymentData.currency || 'INR',
    content_ids: paymentData.content_ids,
    content_type: paymentData.content_type || 'product',
  }, eventID);
};

export const trackFBSubmitApplication = (applicationData: {
  content_name?: string;
  content_category?: string;
  job_id?: string;
  company_name?: string;
}, eventID?: string): void => {
  trackFBEvent('SubmitApplication', {
    content_name: applicationData.content_name,
    content_category: applicationData.content_category || 'job_application',
    job_id: applicationData.job_id,
    company_name: applicationData.company_name,
  }, eventID);
};

export const trackFBContact = (contactData: {
  content_name?: string;
  content_category?: string;
}, eventID?: string): void => {
  trackFBEvent('Contact', {
    content_name: contactData.content_name,
    content_category: contactData.content_category || 'contact',
  }, eventID);
};

export const trackFBSubscribe = (subscribeData: {
  value?: number;
  currency?: string;
  predicted_ltv?: number;
  content_name?: string;
}, eventID?: string): void => {
  trackFBEvent('Subscribe', {
    value: subscribeData.value,
    currency: subscribeData.currency || 'INR',
    predicted_ltv: subscribeData.predicted_ltv,
    content_name: subscribeData.content_name,
  }, eventID);
};

export const trackFBAddToWishlist = (wishlistData: {
  content_ids?: string[];
  content_name?: string;
  value?: number;
  currency?: string;
}, eventID?: string): void => {
  trackFBEvent('AddToWishlist', {
    content_ids: wishlistData.content_ids,
    content_name: wishlistData.content_name,
    value: wishlistData.value,
    currency: wishlistData.currency || 'INR',
  }, eventID);
};

export const trackFBSchedule = (scheduleData: {
  content_name?: string;
  content_category?: string;
}, eventID?: string): void => {
  trackFBEvent('Schedule', {
    content_name: scheduleData.content_name,
    content_category: scheduleData.content_category,
  }, eventID);
};

export const trackFBStartTrial = (trialData: {
  value?: number;
  currency?: string;
  predicted_ltv?: number;
  content_name?: string;
}, eventID?: string): void => {
  trackFBEvent('StartTrial', {
    value: trialData.value,
    currency: trialData.currency || 'INR',
    predicted_ltv: trialData.predicted_ltv,
    content_name: trialData.content_name,
  }, eventID);
};

// Send a server-side event to the Meta Conversions API via the proxy route.
// The route hashes PII server-side. Fire-and-forget: never blocks the UI.
export const sendMetaServerEvent = (params: {
  event_name: string;
  event_id?: string;
  event_source_url?: string;
  user_data?: {
    email?: string;
    phone?: string;
    fn?: string;
    ln?: string;
    external_id?: string;
    fbp?: string;
    fbc?: string;
  };
  custom_data?: Record<string, any>;
  test_event_code?: string;
}): void => {
  const config = getClientConfig();

  if (!config.facebook.enabled || typeof window === 'undefined') {
    return;
  }

  const {
    event_name, event_id, event_source_url, user_data, custom_data, test_event_code,
  } = params;

  // CAPI requires at least one of email, external_id, or fbp.
  if (!user_data || (!user_data.email && !user_data.external_id && !user_data.fbp)) {
    return;
  }

  try {
    void fetch('/api/analytics/facebook-conversion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        event_name,
        ...(event_id ? { event_id } : {}),
        ...(event_source_url ? { event_source_url } : {}),
        user_data,
        ...(custom_data ? { custom_data } : {}),
        ...(test_event_code ? { test_event_code } : {}),
      }),
    }).catch(() => {
      // ignore tracking errors
    });
  } catch {
    // ignore tracking errors
  }
};
