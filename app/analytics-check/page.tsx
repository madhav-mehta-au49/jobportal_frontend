'use client';

import { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';
import { analyticsConfig } from '@/app/lib/analytics/config';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function DebugAnalyticsPage() {
  const { trackEvent, grantConsent, revokeConsent, hasConsent, isInitialized } = useAnalytics();
  const [events, setEvents] = useState<any[]>([]);
  const [networkRequests, setNetworkRequests] = useState<any[]>([]);
  const [isClient, setIsClient] = useState(false);
  
  // Page tracking
  usePageTracking();

  useEffect(() => {
    setIsClient(true);
    
    logger.debug('🔍 Analytics Debug Information:');
    logger.debug('Environment Variables:', {
      GA4_ID: process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID,
      ANALYTICS_ENABLED: process.env.NEXT_PUBLIC_ANALYTICS_ENABLED,
      ANALYTICS_DEBUG: process.env.NEXT_PUBLIC_ANALYTICS_DEBUG,
      NODE_ENV: process.env.NODE_ENV
    });
    
    logger.debug('Analytics Config:', analyticsConfig);
    
    // Check if gtag is available
    logger.debug('gtag available:', typeof window !== 'undefined' && 'gtag' in window);
    
    // Monitor network requests to Google Analytics
    if (typeof window !== 'undefined') {
      const originalFetch = window.fetch;
      window.fetch = function(...args) {
        const url = args[0]?.toString() || '';
        if (url.includes('google-analytics.com') || url.includes('analytics.google.com')) {
          logger.debug('🌐 GA4 Network Request:', {
            url,
            method: args[1]?.method || 'GET',
            timestamp: new Date().toISOString()
          });
          setNetworkRequests(prev => [...prev, {
            url,
            method: args[1]?.method || 'GET',
            timestamp: new Date().toISOString(),
            type: 'fetch'
          }]);
        }
        return originalFetch.apply(this, args);
      };

      // Monitor image requests (gtag often uses image beacons)
      const originalImage = window.Image;
      const CustomImage = function(width?: number, height?: number) {
        const img = new originalImage(width, height);
        const originalSrc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
        
        Object.defineProperty(img, 'src', {
          get: originalSrc?.get,
          set: function(value) {
            if (value && (value.includes('google-analytics.com') || value.includes('analytics.google.com'))) {
              logger.debug('🖼️ GA4 Image Request:', {
                src: value,
                timestamp: new Date().toISOString()
              });
              setNetworkRequests(prev => [...prev, {
                url: value,
                method: 'GET',
                timestamp: new Date().toISOString(),
                type: 'image'
              }]);
            }
            originalSrc?.set?.call(this, value);
          }
        });
        
        return img;
      }
      
      // Copy static properties
      Object.setPrototypeOf(CustomImage, originalImage);
      CustomImage.prototype = originalImage.prototype;
      (window as any).Image = CustomImage;
    }
    
    // Listen for gtag events in debug mode
    if (typeof window !== 'undefined' && 'gtag' in window) {
      const originalGtag = (window as any).gtag;
      (window as any).gtag = function(...args: any[]) {
        logger.debug('📊 gtag called:', args);
        setEvents(prev => [...prev, { timestamp: new Date().toISOString(), args }]);
        return originalGtag.apply(this, args);
      };
    }
  }, []);

  const getTestEvents = () => [
    {
      name: 'test_page_view',
      label: 'Test Page View',
      params: { 
        page_title: 'Debug Page', 
        page_location: isClient ? window.location.href : 'https://joblumin.com/analytics-check'
      }
    },
    {
      name: 'test_custom_event',
      label: 'Test Custom Event',
      params: { category: 'test', action: 'click', label: 'debug_button' }
    },
    {
      name: 'job_search_performed',
      label: 'Test Job Search',
      params: { search_query: 'developer', results_count: '10', page: 'debug' }
    },
    {
      name: 'wallet_balance_viewed',
      label: 'Test Wallet Event',
      params: { balance: 100, user_role: 'candidate' }
    }
  ];

  const sendTestEvent = (eventName: string, params: any) => {
    logger.debug(`🚀 Sending test event: ${eventName}`, params);
    trackEvent(eventName, params);
    
    // Also try direct gtag call for testing
    if (typeof window !== 'undefined' && 'gtag' in window) {
      logger.debug('📊 Sending direct gtag event');
      (window as any).gtag('event', eventName, {
        ...params,
        debug_mode: true
      });
    } else {
      logger.debug('❌ gtag not available for direct call');
    }
  };

  if (!isClient) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading analytics dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>🔍 Analytics Debug Dashboard</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="font-semibold mb-2">Configuration Status:</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <strong>GA4 Measurement ID:</strong>
                <code className="block bg-gray-100 p-1 rounded">
                  {process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || 'NOT SET'}
                </code>
              </div>
              <div>
                <strong>Analytics Enabled:</strong>
                <code className="block bg-gray-100 p-1 rounded">
                  {process.env.NEXT_PUBLIC_ANALYTICS_ENABLED || 'NOT SET'}
                </code>
              </div>
              <div>
                <strong>Debug Mode:</strong>
                <code className="block bg-gray-100 p-1 rounded">
                  {process.env.NEXT_PUBLIC_ANALYTICS_DEBUG || 'NOT SET'}
                </code>
              </div>
              <div>
                <strong>Environment:</strong>
                <code className="block bg-gray-100 p-1 rounded">
                  {process.env.NODE_ENV || 'NOT SET'}
                </code>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Analytics Status:</h3>
            <div className="space-y-2">
              <code className="block bg-gray-100 p-2 rounded">
                {typeof window !== 'undefined' && 'gtag' in window 
                  ? '✅ gtag is available' 
                  : '❌ gtag not found'}
              </code>
              <code className="block bg-gray-100 p-2 rounded">
                Analytics Initialized: {isInitialized ? '✅ Yes' : '❌ No'}
              </code>
              <code className="block bg-gray-100 p-2 rounded">
                User Consent: {hasConsent ? '✅ Granted' : '❌ Not granted'}
              </code>
            </div>
            
            {!hasConsent && (
              <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-yellow-600">⚠️</span>
                  <span className="font-semibold text-yellow-800">Analytics Consent Required</span>
                </div>
                <p className="text-sm text-yellow-700 mb-3">
                  Analytics tracking requires user consent. Click the button below to grant consent and enable analytics.
                </p>
                <button
                  onClick={grantConsent}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm font-medium"
                >
                  Grant Analytics Consent
                </button>
              </div>
            )}
            
            {hasConsent && (
              <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-green-600">✅</span>
                  <span className="font-semibold text-green-800">Analytics Consent Granted</span>
                </div>
                <p className="text-sm text-green-700 mb-3">
                  Analytics is now active and tracking events.
                </p>
                <button
                  onClick={revokeConsent}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm font-medium"
                >
                  Revoke Consent
                </button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>🧪 Test Events</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            {getTestEvents().map((event, index) => (
              <Button
                key={index}
                onClick={() => sendTestEvent(event.name, event.params)}
                variant="outline"
                className="h-auto p-4 text-left"
              >
                <div>
                  <div className="font-semibold">{event.label}</div>
                  <div className="text-sm text-gray-600">{event.name}</div>
                </div>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>🌐 Network Requests (Last 10)</CardTitle>
        </CardHeader>
        <CardContent>
          {networkRequests.length === 0 ? (
            <p className="text-gray-500">No GA4 network requests captured yet. Try sending test events above.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {networkRequests.slice(-10).reverse().map((request, index) => (
                <div key={index} className="bg-blue-50 p-3 rounded text-sm">
                  <div className="font-mono text-xs text-gray-500 mb-1">{request.timestamp}</div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${
                      request.type === 'fetch' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {request.type.toUpperCase()}
                    </span>
                    <span className="text-xs bg-gray-100 px-2 py-1 rounded">{request.method}</span>
                  </div>
                  <div className="mt-2 text-xs break-all font-mono bg-gray-100 p-2 rounded">
                    {request.url}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>📊 Event Log (Last 10)</CardTitle>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <p className="text-gray-500">No events captured yet. Try clicking the test buttons above.</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {events.slice(-10).reverse().map((event, index) => (
                <div key={index} className="bg-gray-50 p-3 rounded text-sm">
                  <div className="font-mono text-xs text-gray-500">{event.timestamp}</div>
                  <pre className="mt-1 text-xs overflow-x-auto">
                    {JSON.stringify(event.args, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>🔧 Troubleshooting Steps</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div>
            <strong>1. Check Browser Console:</strong>
            <p>Open DevTools (F12) → Console tab. Look for analytics-related logs.</p>
          </div>
          <div>
            <strong>2. Check Network Tab:</strong>
            <p>DevTools → Network tab. Look for requests to analytics.google.com or google-analytics.com</p>
          </div>
          <div>
            <strong>3. GA4 Real-time Reports:</strong>
            <p>Go to GA4 → Reports → Realtime. Should show activity within 2-3 minutes.</p>
          </div>
          <div>
            <strong>4. GA4 DebugView:</strong>
            <p>In GA4, go to Configure → DebugView to see real-time debug events.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
