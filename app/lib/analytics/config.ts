/**
 * Central analytics configuration with GA4 and Facebook Pixel IDs
 * Environment variables for analytics services with consent management settings
 */

export interface AnalyticsConfig {
  ga4: {
    measurementId: string;
    enabled: boolean;
    debug: boolean;
  };
  facebook: {
    pixelId: string;
    enabled: boolean;
    debug: boolean;
  };
  consent: {
    required: boolean;
    cookieName: string;
    defaultConsent: 'granted' | 'denied';
  };
  general: {
    enabled: boolean;
    debug: boolean;
    environment: string;
  };
}

// Get environment variables with fallbacks
const getEnvVar = (key: string, defaultValue: string = ''): string => {
  // For client-side, use process.env which Next.js makes available
  if (typeof window !== 'undefined') {
    return (window as any).__ENV__?.[key] || process.env[key] || defaultValue;
  }
  return process.env[key] || defaultValue;
};

// Analytics configuration
export const analyticsConfig: AnalyticsConfig = {
  ga4: {
    measurementId: process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || 'G-M7SZH7HLCM',
    enabled: process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === 'true',
    debug: process.env.NEXT_PUBLIC_ANALYTICS_DEBUG === 'true',
  },
  facebook: {
    pixelId: process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID || '000000000000000',
    enabled: process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === 'true',
    debug: process.env.NEXT_PUBLIC_ANALYTICS_DEBUG === 'true',
  },
  consent: {
    required: true,
    cookieName: 'analytics_consent',
    defaultConsent: 'denied',
  },
  general: {
    enabled: process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === 'true',
    debug: process.env.NEXT_PUBLIC_ANALYTICS_DEBUG === 'true',
    environment: process.env.NODE_ENV || 'development',
  },
};

// Client-side configuration getter
export const getClientConfig = (): AnalyticsConfig => ({
  ga4: {
    measurementId: process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || 'G-M7SZH7HLCM',
    enabled: process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === 'true',
    debug: process.env.NEXT_PUBLIC_ANALYTICS_DEBUG === 'true',
  },
  facebook: {
    pixelId: process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID || '000000000000000',
    enabled: process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === 'true',
    debug: process.env.NEXT_PUBLIC_ANALYTICS_DEBUG === 'true',
  },
  consent: {
    required: true,
    cookieName: 'analytics_consent',
    defaultConsent: 'denied',
  },
  general: {
    enabled: process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === 'true',
    debug: process.env.NEXT_PUBLIC_ANALYTICS_DEBUG === 'true',
    environment: process.env.NODE_ENV || 'development',
  },
});

export default analyticsConfig;
