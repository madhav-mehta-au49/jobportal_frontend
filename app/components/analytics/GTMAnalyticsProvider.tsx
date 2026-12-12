'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { logger } from '@/app/lib/logger';
import {
  trackGTMPageView,
  trackGTMEvent,
  setGTMUser,
  trackGTMJobEvent,
  trackGTMSearch,
  trackGTMFormEvent,
  trackGTMPurchase,
  trackGTMConsent,
  trackGTMLogin,
  trackGTMSignup,
  trackGTMEngagement,
  trackGTMError,
  initDataLayer,
  getGTMConfig,
  isGTMLoaded,
} from '@/app/lib/gtm';

interface GTMAnalyticsContextType {
  isInitialized: boolean;
  hasConsent: boolean;
  grantConsent: () => void;
  revokeConsent: () => void;
  trackPageView: (url: string, title?: string) => void;
  trackEvent: (eventName: string, parameters?: Record<string, any>) => void;
  trackJobEvent: (eventType: 'job_view' | 'job_search' | 'job_apply' | 'job_save' | 'job_share', jobData?: Record<string, any>) => void;
  trackSearch: (searchTerm: string, searchData?: Record<string, any>) => void;
  trackFormEvent: (formEvent: 'form_start' | 'form_submit' | 'form_error', formData: Record<string, any>) => void;
  trackPurchase: (purchaseData: Record<string, any>) => void;
  trackLogin: (method: string, userId?: string) => void;
  trackSignup: (method: string, userType?: string) => void;
  trackEngagement: (action: string, category: string, label?: string, value?: number) => void;
  trackError: (errorType: string, errorMessage: string, errorLocation?: string) => void;
  identifyUser: (userId: string, userType?: 'candidate' | 'employer' | 'admin' | 'company', userEmail?: string, userName?: string) => void;
}

const GTMAnalyticsContext = createContext<GTMAnalyticsContextType | undefined>(undefined);

export interface GTMAnalyticsProviderProps {
  children: ReactNode;
}

/**
 * GTM Analytics Provider
 * Manages Google Tag Manager initialization and provides tracking functions
 */
export const GTMAnalyticsProvider: React.FC<GTMAnalyticsProviderProps> = ({ children }) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasConsent, setHasConsent] = useState(false);

  useEffect(() => {
    const config = getGTMConfig();
    
    if (!config.enabled) {
      if (config.debug) {
        logger.debug('🏷️ GTM is disabled via environment variable');
      }
      return;
    }

    // Check for existing consent
    const existingConsent = localStorage.getItem('analytics_consent') === 'true';
    setHasConsent(existingConsent);

    // Initialize data layer
    if (existingConsent) {
      initDataLayer();
      setIsInitialized(true);
      
      if (config.debug) {
        logger.debug('🏷️ GTM initialized with consent');
      }
    } else {
      if (config.debug) {
        logger.debug('🏷️ GTM waiting for consent');
      }
    }

    // Set up consent listener
    const handleConsentChange = () => {
      const newConsent = localStorage.getItem('analytics_consent') === 'true';
      setHasConsent(newConsent);
      
      if (newConsent && !isInitialized) {
        initDataLayer();
        setIsInitialized(true);
      }
    };

    // Listen for consent changes
    window.addEventListener('analytics-consent-changed', handleConsentChange);

    return () => {
      window.removeEventListener('analytics-consent-changed', handleConsentChange);
    };
  }, [isInitialized]);

  const grantConsent = () => {
    localStorage.setItem('analytics_consent', 'true');
    setHasConsent(true);
    
    if (!isInitialized) {
      initDataLayer();
      setIsInitialized(true);
    }

    // Track consent event
    trackGTMConsent({
      consent_type: 'analytics',
      consent_status: 'granted',
    });

    // Dispatch custom event for other components
    window.dispatchEvent(new CustomEvent('analytics-consent-changed'));
  };

  const revokeConsent = () => {
    localStorage.setItem('analytics_consent', 'false');
    setHasConsent(false);
    
    // Track consent revocation
    trackGTMConsent({
      consent_type: 'analytics',
      consent_status: 'denied',
    });

    // Dispatch custom event
    window.dispatchEvent(new CustomEvent('analytics-consent-changed'));
  };

  const handleTrackPageView = (url: string, title?: string) => {
    if (hasConsent && isInitialized) {
      trackGTMPageView(url, title);
    }
  };

  const handleTrackEvent = (eventName: string, parameters?: Record<string, any>) => {
    if (hasConsent && isInitialized) {
      trackGTMEvent(eventName, parameters);
    }
  };

  const handleTrackJobEvent = (
    eventType: 'job_view' | 'job_search' | 'job_apply' | 'job_save' | 'job_share',
    jobData?: Record<string, any>
  ) => {
    if (hasConsent && isInitialized) {
      trackGTMJobEvent(eventType, jobData || {});
    }
  };

  const handleTrackSearch = (searchTerm: string, searchData?: Record<string, any>) => {
    if (hasConsent && isInitialized) {
      trackGTMSearch({
        search_term: searchTerm,
        ...searchData,
      });
    }
  };

  const handleTrackFormEvent = (
    formEvent: 'form_start' | 'form_submit' | 'form_error',
    formData: Record<string, any>
  ) => {
    if (hasConsent && isInitialized) {
      trackGTMFormEvent(formEvent, formData as any);
    }
  };

  const handleTrackPurchase = (purchaseData: Record<string, any>) => {
    if (hasConsent && isInitialized) {
      trackGTMPurchase(purchaseData as any);
    }
  };

  const handleTrackLogin = (method: string, userId?: string) => {
    if (hasConsent && isInitialized) {
      trackGTMLogin(method, userId);
    }
  };

  const handleTrackSignup = (method: string, userType?: string) => {
    if (hasConsent && isInitialized) {
      trackGTMSignup(method, userType);
    }
  };

  const handleTrackEngagement = (action: string, category: string, label?: string, value?: number) => {
    if (hasConsent && isInitialized) {
      trackGTMEngagement(action, category, label, value);
    }
  };

  const handleTrackError = (errorType: string, errorMessage: string, errorLocation?: string) => {
    if (hasConsent && isInitialized) {
      trackGTMError(errorType, errorMessage, errorLocation);
    }
  };

  const identifyUser = (
    userId: string,
    userType?: 'candidate' | 'employer' | 'admin' | 'company',
    userEmail?: string,
    userName?: string
  ) => {
    if (hasConsent && isInitialized) {
      setGTMUser(userId, userType, userEmail, userName);
    }
  };

  const contextValue: GTMAnalyticsContextType = {
    isInitialized,
    hasConsent,
    grantConsent,
    revokeConsent,
    trackPageView: handleTrackPageView,
    trackEvent: handleTrackEvent,
    trackJobEvent: handleTrackJobEvent,
    trackSearch: handleTrackSearch,
    trackFormEvent: handleTrackFormEvent,
    trackPurchase: handleTrackPurchase,
    trackLogin: handleTrackLogin,
    trackSignup: handleTrackSignup,
    trackEngagement: handleTrackEngagement,
    trackError: handleTrackError,
    identifyUser,
  };

  return (
    <GTMAnalyticsContext.Provider value={contextValue}>
      {children}
    </GTMAnalyticsContext.Provider>
  );
};

/**
 * Hook to use GTM Analytics context
 */
export const useGTMAnalytics = (): GTMAnalyticsContextType => {
  const context = useContext(GTMAnalyticsContext);
  if (context === undefined) {
    throw new Error('useGTMAnalytics must be used within GTMAnalyticsProvider');
  }
  return context;
};

/**
 * Hook for automatic page view tracking
 * Call this in page components to automatically track page views
 */
export const useGTMPageTracking = () => {
  const { trackPageView, hasConsent, isInitialized } = useGTMAnalytics();

  useEffect(() => {
    if (hasConsent && isInitialized && typeof window !== 'undefined') {
      trackPageView(window.location.pathname, document.title);
    }
  }, [hasConsent, isInitialized, trackPageView]);
};

/**
 * Hook for tracking user interactions
 */
export const useGTMEventTracking = () => {
  const { trackEvent, trackEngagement, hasConsent, isInitialized } = useGTMAnalytics();

  const trackClick = (elementName: string, additionalData?: Record<string, any>) => {
    if (hasConsent && isInitialized) {
      trackEngagement('click', 'engagement', elementName);
      if (additionalData) {
        trackEvent('element_click', {
          element_name: elementName,
          ...additionalData,
        });
      }
    }
  };

  const trackFormSubmit = (formName: string, success: boolean, additionalData?: Record<string, any>) => {
    if (hasConsent && isInitialized) {
      trackEvent(success ? 'form_submit_success' : 'form_submit_error', {
        form_name: formName,
        ...additionalData,
      });
    }
  };

  const trackModalOpen = (modalName: string, additionalData?: Record<string, any>) => {
    if (hasConsent && isInitialized) {
      trackEvent('modal_open', {
        modal_name: modalName,
        ...additionalData,
      });
    }
  };

  return {
    trackClick,
    trackFormSubmit,
    trackModalOpen,
  };
};
