'use client';

import { useState, useEffect } from 'react';
import { useGTMAnalytics, useGTMPageTracking } from '@/app/components/analytics/GTMAnalyticsProvider';
import { getGTMConfig, isGTMLoaded } from '@/app/lib/gtm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function GTMTestPage() {
  const {
    hasConsent,
    isInitialized,
    grantConsent,
    revokeConsent,
    trackEvent,
    trackJobEvent,
    trackSearch,
    trackLogin,
    identifyUser,
  } = useGTMAnalytics();

  const [dataLayerEvents, setDataLayerEvents] = useState<any[]>([]);
  const [config, setConfig] = useState<any>(null);
  const [gtmLoaded, setGTMLoaded] = useState(false);

  // Automatically track page view
  useGTMPageTracking();

  useEffect(() => {
    setConfig(getGTMConfig());
    setGTMLoaded(isGTMLoaded());

    // Monitor data layer
    const checkDataLayer = setInterval(() => {
      if (typeof window !== 'undefined' && window.dataLayer) {
        setDataLayerEvents([...window.dataLayer]);
      }
    }, 1000);

    return () => clearInterval(checkDataLayer);
  }, []);

  const testEvents = () => {
    // Test various events
    trackEvent('test_event', {
      test_parameter: 'test_value',
      timestamp: new Date().toISOString(),
    });

    trackJobEvent('job_view', {
      job_id: 'test-job-123',
      job_title: 'Test Software Engineer Position',
      company_name: 'Test Company',
    });

    trackSearch('software engineer', {
      search_type: 'job_search',
      search_location: 'Bangalore',
      results_count: 50,
    });

    trackLogin('email', 'test-user-123');

    identifyUser('test-user-123', 'candidate', 'test@example.com', 'Test User');
  };

  return (
    <div className="container mx-auto p-8 space-y-6">
      <h1 className="text-3xl font-bold mb-6">🏷️ GTM Implementation Test</h1>

      {/* Status Card */}
      <Card>
        <CardHeader>
          <CardTitle>GTM Status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <strong>GTM ID:</strong>
              <p className="text-sm font-mono">{config?.gtmId || 'Not configured'}</p>
            </div>
            <div>
              <strong>GTM Enabled:</strong>
              <p className={config?.enabled ? 'text-green-600' : 'text-red-600'}>
                {config?.enabled ? '✓ Yes' : '✗ No'}
              </p>
            </div>
            <div>
              <strong>GTM Loaded:</strong>
              <p className={gtmLoaded ? 'text-green-600' : 'text-red-600'}>
                {gtmLoaded ? '✓ Yes' : '✗ No'}
              </p>
            </div>
            <div>
              <strong>Debug Mode:</strong>
              <p className={config?.debug ? 'text-yellow-600' : 'text-gray-600'}>
                {config?.debug ? '⚠ Enabled' : 'Disabled'}
              </p>
            </div>
            <div>
              <strong>User Consent:</strong>
              <p className={hasConsent ? 'text-green-600' : 'text-orange-600'}>
                {hasConsent ? '✓ Granted' : '⚠ Not Granted'}
              </p>
            </div>
            <div>
              <strong>Provider Initialized:</strong>
              <p className={isInitialized ? 'text-green-600' : 'text-orange-600'}>
                {isInitialized ? '✓ Yes' : '⚠ No'}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t space-x-3">
            <Button onClick={grantConsent} variant="default" disabled={hasConsent}>
              Grant Consent
            </Button>
            <Button onClick={revokeConsent} variant="outline" disabled={!hasConsent}>
              Revoke Consent
            </Button>
            <Button onClick={testEvents} variant="secondary" disabled={!hasConsent || !isInitialized}>
              Test Events
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Data Layer Card */}
      <Card>
        <CardHeader>
          <CardTitle>Data Layer Events ({dataLayerEvents.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-h-96 overflow-y-auto">
            <pre className="text-xs bg-gray-50 p-4 rounded">
              {JSON.stringify(dataLayerEvents, null, 2)}
            </pre>
          </div>
        </CardContent>
      </Card>

      {/* Instructions Card */}
      <Card>
        <CardHeader>
          <CardTitle>Testing Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <ol className="list-decimal list-inside space-y-2 text-sm">
            <li>Check that GTM ID is configured correctly (GTM-KPXCW62P)</li>
            <li>Verify that GTM script is loaded (check browser console)</li>
            <li>Grant consent using the button above</li>
            <li>Click "Test Events" to fire sample events</li>
            <li>Check the Data Layer Events section to see tracked events</li>
            <li>Open GTM Preview Mode in your GTM container to see events in real-time</li>
            <li>
              <strong>GTM Preview URL:</strong>{' '}
              <a 
                href="https://tagmanager.google.com/#/container/accounts/YOUR_ACCOUNT_ID/containers/YOUR_CONTAINER_ID/workspaces/YOUR_WORKSPACE_ID/preview"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                Open GTM Preview Mode
              </a>
            </li>
          </ol>
        </CardContent>
      </Card>

      {/* Browser Console Tips */}
      <Card>
        <CardHeader>
          <CardTitle>Browser Console Commands</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm font-mono bg-gray-50 p-4 rounded">
            <p>{'//'} Check if GTM is loaded</p>
            <p className="text-blue-600">window.dataLayer</p>
            <br />
            <p>{'//'} View all data layer events</p>
            <p className="text-blue-600">console.table(window.dataLayer)</p>
            <br />
            <p>{'//'} Check GTM container ID</p>
            <p className="text-blue-600">window.google_tag_manager</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
