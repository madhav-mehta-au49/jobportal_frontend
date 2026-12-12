/**
 * React context provider for analytics initialization and consent management
 * Create context provider that initializes analytics on consent and provides tracking functions to child components
 */

'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { 
  initializeAnalytics, 
  trackPageView, 
  trackEvent, 
  setAnalyticsConsent, 
  getAnalyticsConsent,
  isAnalyticsReady,
  EVENT_CATEGORIES,
  ANALYTICS_EVENTS 
} from '../../lib/analytics';

interface AnalyticsContextType {
  isInitialized: boolean;
  hasConsent: boolean;
  grantConsent: () => void;
  revokeConsent: () => void;
  trackPageView: (url: string, title?: string) => void;
  trackEvent: (eventName: string, parameters?: Record<string, any>) => void;
  trackUserAction: (action: string, details?: Record<string, any>) => void;
}

const AnalyticsContext = createContext<AnalyticsContextType | undefined>(undefined);

interface AnalyticsProviderProps {
  children: ReactNode;
}

export const AnalyticsProvider: React.FC<AnalyticsProviderProps> = ({ children }) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasConsent, setHasConsent] = useState(false);

  useEffect(() => {
    // Check for existing consent on mount
    const existingConsent = getAnalyticsConsent();
    setHasConsent(existingConsent);

    // Initialize analytics if consent is granted
    if (existingConsent) {
      initializeAnalytics();
      setIsInitialized(true);
    }

    // Set up consent listener
    const handleConsentChange = () => {
      const newConsent = getAnalyticsConsent();
      setHasConsent(newConsent);
      
      if (newConsent && !isInitialized) {
        initializeAnalytics();
        setIsInitialized(true);
      }
    };

    // Listen for consent changes (custom event)
    window.addEventListener('analytics-consent-changed', handleConsentChange);

    return () => {
      window.removeEventListener('analytics-consent-changed', handleConsentChange);
    };
  }, [isInitialized]);

  const grantConsent = () => {
    setAnalyticsConsent(true);
    setHasConsent(true);
    
    if (!isInitialized) {
      initializeAnalytics();
      setIsInitialized(true);
    }

    // Dispatch custom event for other components
    window.dispatchEvent(new CustomEvent('analytics-consent-changed'));

    // Track consent granted event
    trackEvent(ANALYTICS_EVENTS.PAGE_VIEW, {
      category: EVENT_CATEGORIES.USER_LIFECYCLE,
      action: 'consent_granted',
    });
  };

  const revokeConsent = () => {
    setAnalyticsConsent(false);
    setHasConsent(false);

    // Dispatch custom event for other components
    window.dispatchEvent(new CustomEvent('analytics-consent-changed'));

    // Track consent revoked event (if still enabled)
    if (isAnalyticsReady()) {
      trackEvent('consent_revoked', {
        category: EVENT_CATEGORIES.USER_LIFECYCLE,
        action: 'consent_denied',
      });
    }
  };

  const handleTrackPageView = (url: string, title?: string) => {
    if (hasConsent && isInitialized) {
      trackPageView(url, title);
    }
  };

  const handleTrackEvent = (eventName: string, parameters: Record<string, any> = {}) => {
    if (hasConsent && isInitialized) {
      trackEvent(eventName, parameters);
    }
  };

  const trackUserAction = (action: string, details: Record<string, any> = {}) => {
    if (hasConsent && isInitialized) {
      trackEvent(action, {
        category: EVENT_CATEGORIES.ENGAGEMENT,
        ...details,
      });
    }
  };

  const contextValue: AnalyticsContextType = {
    isInitialized,
    hasConsent,
    grantConsent,
    revokeConsent,
    trackPageView: handleTrackPageView,
    trackEvent: handleTrackEvent,
    trackUserAction,
  };

  return (
    <AnalyticsContext.Provider value={contextValue}>
      {children}
    </AnalyticsContext.Provider>
  );
};

export const useAnalytics = (): AnalyticsContextType => {
  const context = useContext(AnalyticsContext);
  if (context === undefined) {
    throw new Error('useAnalytics must be used within an AnalyticsProvider');
  }
  return context;
};

// Hook for page view tracking
export const usePageTracking = () => {
  const { trackPageView, hasConsent, isInitialized } = useAnalytics();

  useEffect(() => {
    if (hasConsent && isInitialized && typeof window !== 'undefined') {
      trackPageView(window.location.href, document.title);
    }
  }, [hasConsent, isInitialized, trackPageView]);
};

// Hook for automatic event tracking
export const useEventTracking = () => {
  const { trackEvent, hasConsent, isInitialized } = useAnalytics();

  const trackClick = (elementName: string, additionalData?: Record<string, any>) => {
    if (hasConsent && isInitialized) {
      trackEvent('click', {
        category: EVENT_CATEGORIES.ENGAGEMENT,
        element_name: elementName,
        ...additionalData,
      });
    }
  };

  const trackFormSubmit = (formName: string, success: boolean, additionalData?: Record<string, any>) => {
    if (hasConsent && isInitialized) {
      trackEvent(success ? 'form_submit_success' : 'form_submit_error', {
        category: EVENT_CATEGORIES.ENGAGEMENT,
        form_name: formName,
        ...additionalData,
      });
    }
  };

  const trackSearch = (searchTerm: string, resultCount?: number, additionalData?: Record<string, any>) => {
    if (hasConsent && isInitialized) {
      trackEvent(ANALYTICS_EVENTS.JOB_SEARCH_PERFORMED, {
        category: EVENT_CATEGORIES.JOB_DISCOVERY,
        search_term: searchTerm,
        result_count: resultCount,
        ...additionalData,
      });
    }
  };

  return {
    trackClick,
    trackFormSubmit,
    trackSearch,
  };
};
