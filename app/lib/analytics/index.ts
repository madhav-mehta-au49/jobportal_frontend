import { logger } from '@/app/lib/logger';
/**
 * Main analytics export file with unified tracking interface
 * Export all analytics functions with a unified interface for easy importing
 */

// Configuration
export { analyticsConfig, getClientConfig } from './config';

// Google Analytics 4
export {
  initGA4,
  trackPageView as trackGA4PageView,
  trackEvent as trackGA4Event,
  identifyUser,
  trackPurchase as trackGA4Purchase,
  trackAddToCart as trackGA4AddToCart,
  trackJobView as trackGA4JobView,
  trackJobApplication as trackGA4JobApplication,
  trackSearch as trackGA4Search,
} from './googleAnalytics';

// Facebook Pixel
export {
  initFacebookPixel,
  trackFBPageView,
  trackFBEvent,
  trackFBCustomEvent,
  trackFBViewContent,
  trackFBSearch,
  trackFBLead,
  trackFBCompleteRegistration,
  trackFBInitiateCheckout,
  trackFBPurchase,
  trackFBJobView,
  trackFBJobApplication,
  trackFBUserRegistration,
  trackFBJobSearch,
  trackFBAddPaymentInfo,
  trackFBSubmitApplication,
  trackFBContact,
  trackFBSubscribe,
  trackFBAddToWishlist,
  trackFBSchedule,
  trackFBStartTrial,
  generateEventId,
  sendMetaServerEvent,
} from './facebookPixel';

// Unified Event Tracking
export {
  EVENT_CATEGORIES,
  ANALYTICS_EVENTS,
  trackPageView,
  trackEvent,
  trackUserRegistration,
  trackUserLogin,
  trackJobSearch,
  trackJobView,
  trackJobApplication,
  trackPayment,
  trackError,
  getFbp,
  getFbc,
  getFBCookie,
  trackMetaViewContent,
  trackMetaSearch,
  trackMetaLead,
  trackMetaCompleteRegistration,
  trackMetaInitiateCheckout,
  trackMetaPurchase,
  trackMetaAddPaymentInfo,
  trackMetaSubmitApplication,
  trackMetaContact,
  trackMetaSubscribe,
  trackMetaAddToWishlist,
  trackMetaSchedule,
  buildMetaServerUserData,
} from './events';

// React Hooks and Provider
export {
  AnalyticsProvider,
  useAnalytics,
  usePageTracking,
  useEventTracking,
} from '../../components/analytics/AnalyticsProvider';

// Initialize all analytics platforms
export const initializeAnalytics = (): void => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    // Import functions dynamically to avoid import issues
    const { initFacebookPixel } = require('./facebookPixel');
    
    // Initialize Facebook Pixel (GA4 is handled by GTM)
    initFacebookPixel();
    
    logger.debug('Analytics platforms initialized successfully');
  } catch (error) {
    logger.error('Error initializing analytics:', error);
  }
};

// Analytics readiness check
export const isAnalyticsReady = (): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }

  const hasGA4 = typeof window.gtag === 'function';
  const hasFB = typeof window.fbq === 'function';
  
  return hasGA4 || hasFB;
};

// Consent management
export const setAnalyticsConsent = (consent: boolean): void => {
  if (typeof window === 'undefined') {
    return;
  }

  // Set consent in localStorage
  localStorage.setItem('analytics_consent', consent.toString());
  
  // Update Google Analytics consent
  if (window.gtag) {
    window.gtag('consent', 'update', {
      analytics_storage: consent ? 'granted' : 'denied',
      ad_storage: consent ? 'granted' : 'denied',
    });
  }
  
  // For Facebook Pixel, consent is handled during initialization
  if (consent && !window.fbq) {
    const { initFacebookPixel } = require('./facebookPixel');
    initFacebookPixel();
  }
};

export const getAnalyticsConsent = (): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }

  const consent = localStorage.getItem('analytics_consent');
  return consent === 'true';
};
