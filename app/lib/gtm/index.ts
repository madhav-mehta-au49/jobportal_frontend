/**
 * Google Tag Manager main export file
 * Exports all GTM utilities and types
 */

// Export types
export type {
  GTMEvent,
  GTMPageView,
  GTMUserData,
  GTMJobEvent,
  GTMPurchaseEvent,
  GTMSearchEvent,
  GTMFormEvent,
  GTMConsentEvent,
  GTMEcommerceItem,
  GTMConfig,
} from './types';

// Export utility functions
export {
  initDataLayer,
  pushToDataLayer,
  trackGTMPageView,
  trackGTMEvent,
  setGTMUser,
  trackGTMJobEvent,
  trackGTMSearch,
  trackGTMFormEvent,
  trackGTMPurchase,
  trackGTMAddToCart,
  trackGTMBeginCheckout,
  trackGTMConsent,
  trackGTMLogin,
  trackGTMSignup,
  trackGTMEngagement,
  trackGTMError,
  trackGTMOutboundLink,
  trackGTMDownload,
  trackGTMVideo,
  trackGTMScrollDepth,
  clearGTMDataLayer,
  getGTMConfig,
  isGTMLoaded,
} from './gtm';
