/**
 * Analytics event definitions and tracking functions
 * Define all analytics events as constants and create wrapper functions for dual tracking (GA4 + Facebook)
 */

import { trackEvent as trackGA4Event } from './googleAnalytics';
import { logger } from '@/app/lib/logger';
import { trackFBEvent, trackFBCustomEvent, trackFBPageView, trackFBViewContent, trackFBSearch, trackFBLead, trackFBCompleteRegistration, trackFBInitiateCheckout, trackFBPurchase, trackFBAddPaymentInfo, trackFBSubmitApplication, trackFBContact, trackFBSubscribe, trackFBAddToWishlist, trackFBSchedule, sendMetaServerEvent } from './facebookPixel';
import { getClientConfig } from './config';
import { loadEncryptedAuthState } from '@/app/lib/crypto';
import { getUserAuth } from '@/app/utils/auth';

export const getFBCookie = (name: string): string | null => {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match?.[2] ? decodeURIComponent(match[2]) : null;
};

export const getFbp = (): string | undefined => {
  return getFBCookie('_fbp') || undefined;
};

export const getFbc = (): string | undefined => {
  const fbclid = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('fbclid')
    : null;
  if (fbclid) {
    return `fb.1.${Math.floor(Date.now() / 1000)}.${fbclid}`;
  }
  return getFBCookie('_fbc') || undefined;
};

// Build server-side user_data for the Meta Conversions API.
// Sends raw values; the CAPI proxy route hashes them server-side.
export const buildMetaServerUserData = (): {
  email?: string;
  fn?: string;
  ln?: string;
  external_id?: string;
  fbp?: string;
  fbc?: string;
} => {
  if (typeof window === 'undefined') return {};

  const data: Record<string, string> = {};
  const savedState = loadEncryptedAuthState();
  const auth = getUserAuth();

  const userId = auth.userId || savedState?.userId;
  if (userId) {
    data.external_id = String(userId);
  }

  const email = savedState?.userEmail;
  if (email) {
    data.email = email;
  }

  const name =
    auth.userName && auth.userName !== 'User' ? auth.userName : savedState?.userName;
  if (name) {
    const parts = name.trim().split(/\s+/);
    if (parts[0]) data.fn = parts[0];
    if (parts.length > 1) data.ln = parts.slice(1).join(' ');
  }

  const fbp = getFbp();
  if (fbp) data.fbp = fbp;
  const fbc = getFbc();
  if (fbc) data.fbc = fbc;

  return data;
};

// Fire the server-side CAPI event using the SAME event_id as the browser pixel
// so Meta dedupes them. Skips when no matching user data is available.
const sendMetaServer = (
  eventName: string,
  eventId: string,
  customData?: Record<string, any>
): void => {
  const userData = buildMetaServerUserData();
  if (!userData.email && !userData.external_id && !userData.fbp) {
    return;
  }
  sendMetaServerEvent({
    event_name: eventName,
    event_id: eventId,
    event_source_url: typeof window !== 'undefined' ? window.location.href : '',
    user_data: userData,
    custom_data: customData,
    ...(process.env.NEXT_PUBLIC_META_TEST_EVENT_CODE
      ? { test_event_code: process.env.NEXT_PUBLIC_META_TEST_EVENT_CODE }
      : {}),
  });
};

// Event Categories
export const EVENT_CATEGORIES = {
  USER_LIFECYCLE: 'user_lifecycle',
  JOB_DISCOVERY: 'job_discovery',
  CANDIDATE_ENGAGEMENT: 'candidate_engagement',
  COMPANY_ENGAGEMENT: 'company_engagement',
  CONTENT_CONSUMPTION: 'content_consumption',
  MONETIZATION: 'monetization',
  TECHNICAL: 'technical',
  NAVIGATION: 'navigation',
  ENGAGEMENT: 'engagement',
} as const;

// Event Names Constants
export const ANALYTICS_EVENTS = {
  // Page Navigation
  PAGE_VIEW: 'page_view',
  
  // User Lifecycle Events
  USER_REGISTRATION: 'user_registration',
  USER_LOGIN: 'user_login',
  USER_LOGOUT: 'user_logout',
  PROFILE_CREATION: 'profile_creation',
  PROFILE_COMPLETION: 'profile_completion',
  
  // Authentication Events
  LOGIN_FORM_STARTED: 'login_form_started',
  LOGIN_ATTEMPT: 'login_attempt',
  LOGIN_SUCCESS: 'login_success',
  LOGIN_FAILED: 'login_failed',
  SOCIAL_LOGIN_CLICKED: 'social_login_clicked',
  FORGOT_PASSWORD_CLICKED: 'forgot_password_clicked',
  
  // Registration Events
  SIGNUP_FORM_STARTED: 'signup_form_started',
  ROLE_SELECTED: 'role_selected',
  SIGNUP_STEP_COMPLETED: 'signup_step_completed',
  SIGNUP_ATTEMPT: 'signup_attempt',
  SIGNUP_SUCCESS: 'signup_success',
  SIGNUP_FAILED: 'signup_failed',
  SOCIAL_SIGNUP_CLICKED: 'social_signup_clicked',
  
  // Job Discovery Events
  JOB_SEARCH_PERFORMED: 'job_search_performed',
  JOB_FILTER_APPLIED: 'job_filter_applied',
  JOB_SORT_CHANGED: 'job_sort_changed',
  JOB_CARD_CLICKED: 'job_card_clicked',
  JOB_DETAIL_VIEWED: 'job_detail_viewed',
  JOB_SAVED: 'job_saved',
  JOB_APPLY_INITIATED: 'job_apply_initiated',
  JOB_APPLY_CLICKED: 'job_apply_clicked',
  JOB_SHARED: 'job_shared',
  
  // Application Events
  APPLICATION_FORM_STARTED: 'application_form_started',
  APPLICATION_STEP_COMPLETED: 'application_step_completed',
  RESUME_UPLOADED: 'resume_uploaded',
  COVER_LETTER_ADDED: 'cover_letter_added',
  APPLICATION_SUBMITTED: 'application_submitted',
  APPLICATION_DRAFT_SAVED: 'application_draft_saved',
  APPLICATION_ABANDONED: 'application_abandoned',
  
  // Company Events
  COMPANY_SEARCH_PERFORMED: 'company_search_performed',
  COMPANY_FILTER_APPLIED: 'company_filter_applied',
  COMPANY_PROFILE_CLICKED: 'company_profile_clicked',
  COMPANY_PROFILE_VIEWED: 'company_profile_viewed',
  COMPANY_FOLLOWED: 'company_followed',
  COMPANY_JOBS_BROWSED: 'company_jobs_browsed',
  COMPANY_CONTACTED: 'company_contacted',
  
  // Candidate Events
  CANDIDATE_SEARCH_PERFORMED: 'candidate_search_performed',
  CANDIDATE_FILTER_APPLIED: 'candidate_filter_applied',
  CANDIDATE_PROFILE_CLICKED: 'candidate_profile_clicked',
  CANDIDATE_PROFILE_VIEWED: 'candidate_profile_viewed',
  CANDIDATE_CONTACTED: 'candidate_contacted',
  CANDIDATE_SHORTLISTED: 'candidate_shortlisted',
  
  // Homepage Events
  HERO_SEARCH_INITIATED: 'hero_search_initiated',
  JOB_CATEGORY_CLICKED: 'job_category_clicked',
  FEATURED_JOB_VIEWED: 'featured_job_viewed',
  CTA_BUTTON_CLICKED: 'cta_button_clicked',
  TESTIMONIAL_SECTION_VIEWED: 'testimonial_section_viewed',
  STATS_SECTION_VIEWED: 'stats_section_viewed',
  
  // Payment Events
  PAYMENT_INITIATED: 'payment_initiated',
  PAYMENT_METHOD_SELECTED: 'payment_method_selected',
  PAYMENT_DETAILS_ENTERED: 'payment_details_entered',
  PAYMENT_COMPLETED: 'payment_completed',
  PAYMENT_FAILED: 'payment_failed',
  PAYMENT_ABANDONED: 'payment_abandoned',
  
  // Content Events
  BLOG_ARTICLE_CLICKED: 'blog_article_clicked',
  BLOG_ARTICLE_READ: 'blog_article_read',
  BLOG_ARTICLE_SHARED: 'blog_article_shared',
  
  // Form Events
  CONTACT_FORM_STARTED: 'contact_form_started',
  CONTACT_FORM_SUBMITTED: 'contact_form_submitted',
  CONTACT_FORM_ERROR: 'contact_form_error',
  
  // Dashboard Events
  DASHBOARD_WIDGET_CLICKED: 'dashboard_widget_clicked',
  DASHBOARD_ACTION_TAKEN: 'dashboard_action_taken',
  NAVIGATION_MENU_USED: 'navigation_menu_used',
} as const;

// Unified tracking functions for dual platform tracking (GA4 + Facebook)

export const trackPageView = (url: string, title?: string): void => {
  const config = getClientConfig();
  
  if (!config.general.enabled) {
    return;
  }

  // Track in Facebook Pixel (GA4 page views are handled by GTM to avoid duplicates)
  trackFBPageView();

  if (config.general.debug) {
    logger.debug('Analytics Page View tracked:', { url, title });
  }
};

export const trackEvent = (
  eventName: string,
  parameters: Record<string, any> = {}
): void => {
  const config = getClientConfig();
  
  if (!config.general.enabled) {
    return;
  }

  // Track in Google Analytics
  trackGA4Event(eventName, parameters);
  
  // Track in Facebook Pixel (use custom event for non-standard events)
  const standardFBEvents = [
    'PageView', 'ViewContent', 'Search', 'AddToCart', 'InitiateCheckout',
    'AddPaymentInfo', 'Purchase', 'Lead', 'CompleteRegistration',
    'AddToWishlist', 'Contact', 'CustomizeProduct', 'Donate', 'FindLocation',
    'Schedule', 'StartTrial', 'Subscribe', 'SubmitApplication'
  ];
  
  if (standardFBEvents.includes(eventName)) {
    trackFBEvent(eventName, parameters);
  } else {
    trackFBCustomEvent(eventName, parameters);
  }

  if (config.general.debug) {
    logger.debug('Analytics Event tracked:', { eventName, parameters });
  }
};

// Specific event tracking functions

export const trackUserRegistration = (userData: {
  user_type: 'candidate' | 'employer';
  registration_method?: string;
  source?: string;
}): void => {
  trackEvent(ANALYTICS_EVENTS.USER_REGISTRATION, {
    category: EVENT_CATEGORIES.USER_LIFECYCLE,
    user_type: userData.user_type,
    registration_method: userData.registration_method || 'email',
    source: userData.source || 'direct',
  });
};

export const trackUserLogin = (loginData: {
  user_type: 'candidate' | 'employer';
  login_method?: string;
  success: boolean;
}): void => {
  const eventName = loginData.success 
    ? ANALYTICS_EVENTS.LOGIN_SUCCESS 
    : ANALYTICS_EVENTS.LOGIN_FAILED;
    
  trackEvent(eventName, {
    category: EVENT_CATEGORIES.USER_LIFECYCLE,
    user_type: loginData.user_type,
    login_method: loginData.login_method || 'email',
  });
};

export const trackJobSearch = (searchData: {
  search_term: string;
  location?: string;
  job_type?: string;
  filters_applied?: string[];
  results_count?: number;
}): void => {
  trackEvent(ANALYTICS_EVENTS.JOB_SEARCH_PERFORMED, {
    category: EVENT_CATEGORIES.JOB_DISCOVERY,
    search_term: searchData.search_term,
    location: searchData.location,
    job_type: searchData.job_type,
    filters_applied: searchData.filters_applied?.join(','),
    results_count: searchData.results_count,
  });
};

export const trackJobView = (jobData: {
  job_id: string;
  job_title: string;
  company_name: string;
  location: string;
  job_type: string;
  source?: string;
}): void => {
  trackEvent(ANALYTICS_EVENTS.JOB_DETAIL_VIEWED, {
    category: EVENT_CATEGORIES.JOB_DISCOVERY,
    job_id: jobData.job_id,
    job_title: jobData.job_title,
    company_name: jobData.company_name,
    location: jobData.location,
    job_type: jobData.job_type,
    source: jobData.source || 'direct',
  });
};

export const trackJobApplication = (applicationData: {
  job_id: string;
  job_title: string;
  company_name: string;
  application_method: string;
  resume_uploaded?: boolean;
  cover_letter_included?: boolean;
}): void => {
  trackEvent(ANALYTICS_EVENTS.APPLICATION_SUBMITTED, {
    category: EVENT_CATEGORIES.JOB_DISCOVERY,
    job_id: applicationData.job_id,
    job_title: applicationData.job_title,
    company_name: applicationData.company_name,
    application_method: applicationData.application_method,
    resume_uploaded: applicationData.resume_uploaded,
    cover_letter_included: applicationData.cover_letter_included,
  });
};

export const trackPayment = (paymentData: {
  transaction_id: string;
  amount: number;
  currency: string;
  payment_method: string;
  status: 'initiated' | 'completed' | 'failed' | 'abandoned';
  product_type?: string;
}): void => {
  let eventName: string;
  switch (paymentData.status) {
    case 'initiated':
      eventName = ANALYTICS_EVENTS.PAYMENT_INITIATED;
      break;
    case 'completed':
      eventName = ANALYTICS_EVENTS.PAYMENT_COMPLETED;
      break;
    case 'failed':
      eventName = ANALYTICS_EVENTS.PAYMENT_FAILED;
      break;
    case 'abandoned':
      eventName = ANALYTICS_EVENTS.PAYMENT_ABANDONED;
      break;
    default:
      eventName = ANALYTICS_EVENTS.PAYMENT_INITIATED;
  }

  trackEvent(eventName, {
    category: EVENT_CATEGORIES.MONETIZATION,
    transaction_id: paymentData.transaction_id,
    value: paymentData.amount,
    currency: paymentData.currency,
    payment_method: paymentData.payment_method,
    product_type: paymentData.product_type,
  });
};

export const trackMetaViewContent = (contentData: {
  content_type?: string;
  content_ids?: string[];
  content_name?: string;
  content_category?: string;
  value?: number;
  currency?: string;
}): void => {
  const eventId = `view_${Date.now()}`;
  trackFBViewContent(contentData, eventId);
  trackGA4Event('ViewContent', { ...contentData, event_id: eventId });
  sendMetaServer('ViewContent', eventId, contentData);
};

export const trackMetaSearch = (searchData: {
  search_string: string;
  content_category?: string;
}): void => {
  const eventId = `search_${Date.now()}`;
  trackFBSearch(searchData, eventId);
  trackGA4Event('Search', { ...searchData, event_id: eventId });
  sendMetaServer('Search', eventId, searchData);
};

export const trackMetaLead = (leadData: {
  content_name?: string;
  content_category?: string;
  value?: number;
  currency?: string;
}): void => {
  const eventId = `lead_${Date.now()}`;
  trackFBLead(leadData, eventId);
  trackGA4Event('Lead', { ...leadData, event_id: eventId });
  sendMetaServer('Lead', eventId, leadData);
};

export const trackMetaCompleteRegistration = (registrationData: {
  content_name?: string;
  status?: string;
  value?: number;
  currency?: string;
}): void => {
  const eventId = `reg_${Date.now()}`;
  trackFBCompleteRegistration(registrationData, eventId);
  trackGA4Event('CompleteRegistration', { ...registrationData, event_id: eventId });
  sendMetaServer('CompleteRegistration', eventId, registrationData);
};

export const trackMetaInitiateCheckout = (checkoutData: {
  content_ids?: string[];
  content_type?: string;
  num_items?: number;
  value?: number;
  currency?: string;
}): void => {
  const eventId = `checkout_${Date.now()}`;
  trackFBInitiateCheckout(checkoutData, eventId);
  trackGA4Event('InitiateCheckout', { ...checkoutData, event_id: eventId });
  sendMetaServer('InitiateCheckout', eventId, checkoutData);
};

export const trackMetaPurchase = (purchaseData: {
  content_ids?: string[];
  content_type?: string;
  value: number;
  currency?: string;
  num_items?: number;
  order_id?: string;
}): void => {
  const eventId = `purchase_${purchaseData.order_id || Date.now()}`;
  trackFBPurchase({ ...purchaseData, content_ids: purchaseData.content_ids }, eventId);
  trackGA4Event('Purchase', { ...purchaseData, event_id: eventId });
  sendMetaServer('Purchase', eventId, { ...purchaseData });
};

export const trackMetaAddPaymentInfo = (paymentData: {
  value?: number;
  currency?: string;
  content_ids?: string[];
  content_type?: string;
}): void => {
  const eventId = `payment_info_${Date.now()}`;
  trackFBAddPaymentInfo(paymentData, eventId);
  trackGA4Event('AddPaymentInfo', { ...paymentData, event_id: eventId });
  sendMetaServer('AddPaymentInfo', eventId, paymentData);
};

export const trackMetaSubmitApplication = (applicationData: {
  content_name?: string;
  content_category?: string;
  job_id?: string;
  company_name?: string;
}): void => {
  const eventId = `submit_app_${Date.now()}`;
  trackFBSubmitApplication(applicationData, eventId);
  trackGA4Event('SubmitApplication', { ...applicationData, event_id: eventId });
  sendMetaServer('SubmitApplication', eventId, applicationData);
};

export const trackMetaContact = (contactData: {
  content_name?: string;
  content_category?: string;
}): void => {
  const eventId = `contact_${Date.now()}`;
  trackFBContact(contactData, eventId);
  trackGA4Event('Contact', { ...contactData, event_id: eventId });
  sendMetaServer('Contact', eventId, contactData);
};

export const trackMetaSubscribe = (subscribeData: {
  value?: number;
  currency?: string;
  predicted_ltv?: number;
  content_name?: string;
}): void => {
  const eventId = `subscribe_${Date.now()}`;
  trackFBSubscribe(subscribeData, eventId);
  trackGA4Event('Subscribe', { ...subscribeData, event_id: eventId });
  sendMetaServer('Subscribe', eventId, subscribeData);
};

export const trackMetaAddToWishlist = (wishlistData: {
  content_ids?: string[];
  content_name?: string;
  value?: number;
  currency?: string;
}): void => {
  const eventId = `wishlist_${Date.now()}`;
  trackFBAddToWishlist(wishlistData, eventId);
  trackGA4Event('AddToWishlist', { ...wishlistData, event_id: eventId });
  sendMetaServer('AddToWishlist', eventId, wishlistData);
};

export const trackMetaSchedule = (scheduleData: {
  content_name?: string;
  content_category?: string;
  value?: number;
  currency?: string;
}): void => {
  const eventId = `schedule_${Date.now()}`;
  trackFBSchedule(scheduleData, eventId);
  trackGA4Event('Schedule', { ...scheduleData, event_id: eventId });
  sendMetaServer('Schedule', eventId, scheduleData);
};

export const trackError = (errorData: {
  error_type: string;
  error_message: string;
  page_url: string;
  user_agent?: string;
}): void => {
  trackEvent('error_occurred', {
    category: EVENT_CATEGORIES.TECHNICAL,
    error_type: errorData.error_type,
    error_message: errorData.error_message,
    page_url: errorData.page_url,
    user_agent: errorData.user_agent,
  });
};

export const trackCareerPlanLead = (data: {
  phone: string;
  planId: number;
  planTitle: string;
  price: number;
}): void => {
  try {
    const leadData = {
      content_ids: [String(data.planId)],
      value: data.price,
      currency: 'INR',
      custom_data: {
        plan_id: data.planId,
        plan_title: data.planTitle,
        phone: data.phone,
      },
    };
    trackMetaLead(leadData);
    trackEvent('generate_lead', {
      category: EVENT_CATEGORIES.MONETIZATION,
      plan_id: data.planId,
      plan_title: data.planTitle,
      phone: data.phone,
      value: data.price,
      currency: 'INR',
    });
  } catch {
    void 0;
  }
};

export const trackCareerPlanSelect = (data: {
  planId: number;
  planTitle: string;
  price: number;
}): void => {
  try {
    trackMetaInitiateCheckout({
      content_ids: [String(data.planId)],
      content_type: 'subscription',
      num_items: 1,
      value: data.price,
      currency: 'INR',
    });
  } catch {
    void 0;
  }
};
