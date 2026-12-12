# Google Tag Manager (GTM) Implementation Plan

## Executive Summary
This document outlines the comprehensive implementation strategy for Google Tag Manager (GTM) across both frontend (Next.js) and backend (Laravel) of the JobLumin platform. GTM will serve as a centralized tag management system, replacing direct GA4 and Facebook Pixel implementations with a more flexible, no-code solution.

---

## Current State Analysis

### Frontend (Next.js)
✅ **Already Implemented:**
- Google Analytics 4 (GA4) with direct gtag.js integration
- Facebook Pixel with direct fbq.js integration
- Analytics Provider context with consent management
- Comprehensive event tracking across all pages
- Cookie consent management
- Environment-based analytics configuration

📁 **Existing Files:**
```
app/
├── lib/analytics/
│   ├── config.ts              # Analytics configuration
│   ├── googleAnalytics.ts     # GA4 tracking functions
│   ├── facebookPixel.ts       # Facebook Pixel functions
│   ├── events.ts              # Event definitions
│   └── index.ts               # Unified exports
├── components/analytics/
│   └── AnalyticsProvider.tsx  # React context provider
└── layout.tsx                 # Root layout with scripts
```

### Backend (Laravel)
❌ **Current State:**
- No analytics implementation
- No tracking middleware
- No event logging system

📁 **Backend Structure:**
```
app/
├── Http/
│   ├── Controllers/
│   ├── Middleware/
│   └── Kernel.php
├── Services/
├── Models/
└── Events/
```

---

## Why Google Tag Manager?

### Benefits Over Direct Implementation

1. **Centralized Management**
   - Single interface to manage all tags
   - No code deployment for tag changes
   - Version control and rollback capabilities

2. **Flexibility**
   - Add/modify/remove tags without developer intervention
   - A/B testing different tracking configurations
   - Easy integration of new marketing tools

3. **Performance**
   - Asynchronous tag loading
   - Reduced page load impact
   - Conditional tag firing

4. **Team Collaboration**
   - Marketing teams can manage tags independently
   - Built-in workspace and approval workflows
   - Preview mode for testing

5. **Advanced Features**
   - Custom JavaScript variables
   - Data layer for structured data passing
   - Trigger conditions and rules
   - Built-in debugging tools

---

## GTM Implementation Strategy

### Phase 1: Frontend GTM Setup (Next.js)

#### 1.1 GTM Account & Container Setup

**Steps:**
1. Create GTM account at https://tagmanager.google.com
2. Create Web container for frontend
3. Get Container ID (format: GTM-XXXXXXX)
4. Note Container snippet code

**Container Structure:**
```
JobLumin GTM Account
└── Web Container (GTM-XXXXXXX)
    ├── Tags (GA4, Facebook Pixel, etc.)
    ├── Triggers (Page views, clicks, form submits)
    ├── Variables (User data, page info, custom events)
    └── Data Layer (Structured event data)
```

#### 1.2 Environment Variables

Add to `.env.local`:
```env
# Google Tag Manager
NEXT_PUBLIC_GTM_ID=GTM-XXXXXXX
NEXT_PUBLIC_GTM_ENABLED=true
NEXT_PUBLIC_GTM_DEBUG=true # Set false in production

# Keep existing for backwards compatibility during migration
NEXT_PUBLIC_GA4_MEASUREMENT_ID=G-XXXXXXXXXX
NEXT_PUBLIC_FACEBOOK_PIXEL_ID=000000000000000
NEXT_PUBLIC_ANALYTICS_ENABLED=true
```

#### 1.3 GTM Installation in Next.js

**File: `app/lib/gtm/gtm.ts`**
```typescript
/**
 * Google Tag Manager utility functions
 * Handles GTM initialization and data layer interactions
 */

export interface GTMEvent {
  event: string;
  [key: string]: any;
}

export interface GTMPageView {
  event: 'page_view';
  page_path: string;
  page_title: string;
  page_location: string;
}

declare global {
  interface Window {
    dataLayer: any[];
  }
}

// Initialize data layer
export const initDataLayer = (): void => {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
};

// Push event to data layer
export const pushToDataLayer = (data: GTMEvent | GTMPageView): void => {
  if (typeof window === 'undefined') return;
  
  initDataLayer();
  window.dataLayer.push(data);
  
  if (process.env.NEXT_PUBLIC_GTM_DEBUG === 'true') {
    console.log('GTM Data Layer Push:', data);
  }
};

// Track page view
export const trackGTMPageView = (url: string, title?: string): void => {
  pushToDataLayer({
    event: 'page_view',
    page_path: url,
    page_title: title || document.title,
    page_location: window.location.href,
  });
};

// Track custom event
export const trackGTMEvent = (eventName: string, parameters?: Record<string, any>): void => {
  pushToDataLayer({
    event: eventName,
    ...parameters,
  });
};

// User identification
export const setGTMUser = (userId: string, userType?: string): void => {
  pushToDataLayer({
    event: 'user_identified',
    user_id: userId,
    user_type: userType,
  });
};

// Ecommerce tracking
export const trackGTMPurchase = (transactionData: {
  transaction_id: string;
  value: number;
  currency: string;
  items: any[];
}): void => {
  pushToDataLayer({
    event: 'purchase',
    ecommerce: transactionData,
  });
};
```

**File: `app/components/GTMScript.tsx`**
```typescript
'use client';

import Script from 'next/script';

interface GTMScriptProps {
  gtmId: string;
}

export default function GTMScript({ gtmId }: GTMScriptProps) {
  return (
    <>
      {/* GTM Head Script */}
      <Script
        id="gtm-script"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${gtmId}');
          `,
        }}
      />
    </>
  );
}
```

**File: `app/components/GTMNoScript.tsx`**
```typescript
interface GTMNoScriptProps {
  gtmId: string;
}

export default function GTMNoScript({ gtmId }: GTMNoScriptProps) {
  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
        height="0"
        width="0"
        style={{ display: 'none', visibility: 'hidden' }}
      />
    </noscript>
  );
}
```

#### 1.4 Update Root Layout

**File: `app/layout.tsx`** (modifications)
```typescript
import GTMScript from '@/components/GTMScript';
import GTMNoScript from '@/components/GTMNoScript';

export default function RootLayout(props: { children: React.ReactNode }) {
  const { children } = props;
  
  const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID;
  const GTM_ENABLED = process.env.NEXT_PUBLIC_GTM_ENABLED === 'true';

  return (
    <html suppressHydrationWarning lang="en">
      <head>
        {/* ... existing head content ... */}
        
        {/* Google Tag Manager */}
        {GTM_ENABLED && GTM_ID && <GTMScript gtmId={GTM_ID} />}
      </head>
      <body className="overflow-x-hidden">
        {/* GTM NoScript fallback */}
        {GTM_ENABLED && GTM_ID && <GTMNoScript gtmId={GTM_ID} />}
        
        <Providers>
          {/* ... rest of content ... */}
        </Providers>
      </body>
    </html>
  );
}
```

#### 1.5 GTM Analytics Provider

**File: `app/components/analytics/GTMAnalyticsProvider.tsx`**
```typescript
'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { trackGTMPageView, trackGTMEvent, setGTMUser, initDataLayer } from '@/app/lib/gtm/gtm';

interface GTMAnalyticsContextType {
  isInitialized: boolean;
  hasConsent: boolean;
  grantConsent: () => void;
  revokeConsent: () => void;
  trackPageView: (url: string, title?: string) => void;
  trackEvent: (eventName: string, parameters?: Record<string, any>) => void;
  identifyUser: (userId: string, userType?: string) => void;
}

const GTMAnalyticsContext = createContext<GTMAnalyticsContextType | undefined>(undefined);

export const GTMAnalyticsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasConsent, setHasConsent] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('analytics_consent') === 'true';
    setHasConsent(consent);
    
    if (consent) {
      initDataLayer();
      setIsInitialized(true);
    }
  }, []);

  const grantConsent = () => {
    localStorage.setItem('analytics_consent', 'true');
    setHasConsent(true);
    
    if (!isInitialized) {
      initDataLayer();
      setIsInitialized(true);
    }
    
    // Push consent event to GTM
    trackGTMEvent('consent_granted', {
      consent_type: 'analytics',
    });
  };

  const revokeConsent = () => {
    localStorage.setItem('analytics_consent', 'false');
    setHasConsent(false);
    
    trackGTMEvent('consent_revoked', {
      consent_type: 'analytics',
    });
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

  const identifyUser = (userId: string, userType?: string) => {
    if (hasConsent && isInitialized) {
      setGTMUser(userId, userType);
    }
  };

  return (
    <GTMAnalyticsContext.Provider value={{
      isInitialized,
      hasConsent,
      grantConsent,
      revokeConsent,
      trackPageView: handleTrackPageView,
      trackEvent: handleTrackEvent,
      identifyUser,
    }}>
      {children}
    </GTMAnalyticsContext.Provider>
  );
};

export const useGTMAnalytics = () => {
  const context = useContext(GTMAnalyticsContext);
  if (!context) {
    throw new Error('useGTMAnalytics must be used within GTMAnalyticsProvider');
  }
  return context;
};

// Hook for automatic page tracking
export const useGTMPageTracking = () => {
  const { trackPageView, hasConsent, isInitialized } = useGTMAnalytics();

  useEffect(() => {
    if (hasConsent && isInitialized && typeof window !== 'undefined') {
      trackPageView(window.location.pathname, document.title);
    }
  }, [hasConsent, isInitialized, trackPageView]);
};
```

---

### Phase 2: GTM Container Configuration

#### 2.1 Data Layer Variables

Create variables in GTM to capture data:

| Variable Name | Type | Description |
|--------------|------|-------------|
| `userId` | Data Layer Variable | User ID from authentication |
| `userType` | Data Layer Variable | candidate/employer/admin |
| `jobId` | Data Layer Variable | Job listing ID |
| `companyId` | Data Layer Variable | Company ID |
| `eventCategory` | Data Layer Variable | Event category |
| `eventLabel` | Data Layer Variable | Event label |
| `pageTitle` | Data Layer Variable | Page title |
| `pagePath` | Data Layer Variable | Page URL path |

#### 2.2 Triggers

Create triggers for different events:

**Page View Trigger:**
- Type: Page View - All Pages
- Name: All Pages

**Custom Event Triggers:**
- `job_search` - Trigger when users search jobs
- `job_view` - Trigger when job detail viewed
- `job_apply` - Trigger when application submitted
- `user_login` - Trigger on successful login
- `user_signup` - Trigger on registration
- `payment_complete` - Trigger on payment success

#### 2.3 Tags

**Google Analytics 4 Tag:**
```
Tag Type: Google Analytics: GA4 Configuration
Measurement ID: {{GA4 Measurement ID}}
Trigger: All Pages
Configuration:
  - Send page view: Yes
  - Cookie flags: SameSite=None;Secure
```

**Facebook Pixel Tag:**
```
Tag Type: Custom HTML
HTML: <script>fbq('init', '{{FB Pixel ID}}');</script>
Trigger: All Pages
```

**Custom Event Tags:**
- Job Search Tag (fires on job_search event)
- Job View Tag (fires on job_view event)
- Conversion Tags (fires on purchase/application)

---

### Phase 3: Backend GTM Implementation (Laravel)

#### 3.1 Server-Side GTM Setup

**Why Server-Side Tracking?**
- Capture events that happen server-side (API calls, background jobs)
- More reliable tracking (no ad blockers)
- Better data accuracy
- Enhanced security (no client-side data exposure)

#### 3.2 Backend Architecture

**File: `app/Services/Analytics/GTMService.php`**
```php
<?php

namespace App\Services\Analytics;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GTMService
{
    private string $measurementId;
    private string $apiSecret;
    private bool $enabled;
    private bool $debug;

    public function __construct()
    {
        $this->measurementId = config('services.gtm.measurement_id');
        $this->apiSecret = config('services.gtm.api_secret');
        $this->enabled = config('services.gtm.enabled', false);
        $this->debug = config('services.gtm.debug', false);
    }

    /**
     * Send event to Google Analytics via Measurement Protocol
     */
    public function trackEvent(string $eventName, array $parameters = [], ?string $clientId = null): bool
    {
        if (!$this->enabled) {
            return false;
        }

        try {
            $clientId = $clientId ?? $this->generateClientId();

            $payload = [
                'client_id' => $clientId,
                'events' => [
                    [
                        'name' => $eventName,
                        'params' => $parameters,
                    ]
                ]
            ];

            $response = Http::post(
                "https://www.google-analytics.com/mp/collect?measurement_id={$this->measurementId}&api_secret={$this->apiSecret}",
                $payload
            );

            if ($this->debug) {
                Log::info('GTM Event Tracked', [
                    'event' => $eventName,
                    'parameters' => $parameters,
                    'status' => $response->status(),
                ]);
            }

            return $response->successful();
        } catch (\Exception $e) {
            Log::error('GTM Tracking Error', [
                'event' => $eventName,
                'error' => $e->getMessage(),
            ]);
            return false;
        }
    }

    /**
     * Track user registration
     */
    public function trackUserRegistration(int $userId, string $userType): void
    {
        $this->trackEvent('user_registration', [
            'user_id' => $userId,
            'user_type' => $userType,
            'registration_timestamp' => now()->toIso8601String(),
        ]);
    }

    /**
     * Track job application
     */
    public function trackJobApplication(int $userId, int $jobId, int $companyId): void
    {
        $this->trackEvent('job_application', [
            'user_id' => $userId,
            'job_id' => $jobId,
            'company_id' => $companyId,
            'application_timestamp' => now()->toIso8601String(),
        ]);
    }

    /**
     * Track payment completion
     */
    public function trackPayment(int $userId, float $amount, string $currency, string $transactionId): void
    {
        $this->trackEvent('purchase', [
            'user_id' => $userId,
            'transaction_id' => $transactionId,
            'value' => $amount,
            'currency' => $currency,
            'timestamp' => now()->toIso8601String(),
        ]);
    }

    /**
     * Track job posting
     */
    public function trackJobPosting(int $employerId, int $jobId, string $jobCategory): void
    {
        $this->trackEvent('job_posted', [
            'employer_id' => $employerId,
            'job_id' => $jobId,
            'job_category' => $jobCategory,
            'timestamp' => now()->toIso8601String(),
        ]);
    }

    /**
     * Generate unique client ID
     */
    private function generateClientId(): string
    {
        return uniqid('backend_', true);
    }
}
```

**File: `config/services.php`** (add GTM config)
```php
return [
    // ... existing services ...
    
    'gtm' => [
        'measurement_id' => env('GTM_MEASUREMENT_ID'),
        'api_secret' => env('GTM_API_SECRET'),
        'enabled' => env('GTM_ENABLED', false),
        'debug' => env('GTM_DEBUG', false),
    ],
];
```

**File: `.env`** (backend)
```env
# Google Tag Manager / GA4 Measurement Protocol
GTM_MEASUREMENT_ID=G-XXXXXXXXXX
GTM_API_SECRET=your_api_secret_here
GTM_ENABLED=true
GTM_DEBUG=true
```

#### 3.3 Middleware for Tracking

**File: `app/Http/Middleware/AnalyticsMiddleware.php`**
```php
<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Services\Analytics\GTMService;

class AnalyticsMiddleware
{
    private GTMService $gtmService;

    public function __construct(GTMService $gtmService)
    {
        $this->gtmService = $gtmService;
    }

    public function handle(Request $request, Closure $next)
    {
        $response = $next($request);

        // Track API endpoint usage
        if ($request->is('api/*')) {
            $this->gtmService->trackEvent('api_request', [
                'endpoint' => $request->path(),
                'method' => $request->method(),
                'user_id' => auth()->id(),
                'status_code' => $response->getStatusCode(),
            ]);
        }

        return $response;
    }
}
```

**Register in `app/Http/Kernel.php`:**
```php
protected $middlewareGroups = [
    'api' => [
        // ... existing middleware ...
        \App\Http\Middleware\AnalyticsMiddleware::class,
    ],
];
```

#### 3.4 Event Listeners

**File: `app/Listeners/Analytics/TrackUserRegistration.php`**
```php
<?php

namespace App\Listeners\Analytics;

use App\Events\UserRegistered;
use App\Services\Analytics\GTMService;

class TrackUserRegistration
{
    private GTMService $gtmService;

    public function __construct(GTMService $gtmService)
    {
        $this->gtmService = $gtmService;
    }

    public function handle(UserRegistered $event): void
    {
        $this->gtmService->trackUserRegistration(
            $event->user->id,
            $event->user->user_type
        );
    }
}
```

**Register in `app/Providers/EventServiceProvider.php`:**
```php
protected $listen = [
    UserRegistered::class => [
        TrackUserRegistration::class,
    ],
    JobApplicationSubmitted::class => [
        TrackJobApplication::class,
    ],
    PaymentCompleted::class => [
        TrackPayment::class,
    ],
];
```

---

## Migration Strategy

### Phase 1: Parallel Running (Weeks 1-2)
- Deploy GTM alongside existing GA4/FB Pixel
- Verify GTM data matches existing analytics
- Test all events and conversions

### Phase 2: GTM Primary (Weeks 3-4)
- Make GTM the primary tracking method
- Keep existing implementation as backup
- Monitor data consistency

### Phase 3: Complete Migration (Week 5)
- Remove direct GA4/FB Pixel code
- Full GTM-only implementation
- Update documentation

---

## Implementation Checklist

### Frontend
- [ ] Create GTM container in Google Tag Manager
- [ ] Add GTM environment variables
- [ ] Create GTM utility functions (`app/lib/gtm/gtm.ts`)
- [ ] Create GTM Script components
- [ ] Update root layout with GTM scripts
- [ ] Create GTM Analytics Provider
- [ ] Update existing analytics hooks to use GTM
- [ ] Test data layer events in GTM preview mode
- [ ] Configure GA4 tag in GTM container
- [ ] Configure Facebook Pixel tag in GTM container
- [ ] Set up conversion tracking
- [ ] Test all critical user journeys

### Backend
- [ ] Add GTM/GA4 Measurement Protocol credentials
- [ ] Create GTMService class
- [ ] Implement server-side event tracking
- [ ] Create analytics middleware
- [ ] Set up event listeners
- [ ] Test backend event tracking
- [ ] Monitor server-side analytics data
- [ ] Document backend tracking events

### Testing
- [ ] Test GTM in development environment
- [ ] Verify data layer structure
- [ ] Test all custom events
- [ ] Test ecommerce tracking
- [ ] Test user identification
- [ ] Test consent management
- [ ] Performance testing
- [ ] Cross-browser testing
- [ ] Mobile testing

### Documentation
- [ ] Update developer documentation
- [ ] Create GTM configuration guide
- [ ] Document data layer structure
- [ ] Create event tracking reference
- [ ] Document backend analytics setup

---

## Key Events to Track

### Frontend Events
1. **Page Views**: All page navigations
2. **User Actions**: Login, signup, logout
3. **Job Discovery**: Search, filter, view, save
4. **Applications**: Start, complete, status check
5. **Engagement**: Profile updates, messages, notifications
6. **Conversions**: Payments, subscriptions, premium features
7. **Content**: Blog views, shares, comments

### Backend Events
1. **User Lifecycle**: Registration, verification, profile completion
2. **Job Management**: Job posted, updated, deleted
3. **Applications**: Received, reviewed, accepted, rejected
4. **Payments**: Initiated, completed, failed
5. **System Events**: Errors, API usage, performance metrics

---

## Best Practices

1. **Data Layer Structure**
   - Use consistent naming conventions
   - Keep data flat when possible
   - Document all custom dimensions

2. **Event Naming**
   - Use snake_case for event names
   - Be descriptive but concise
   - Follow GA4 recommended events when possible

3. **Testing**
   - Always use GTM preview mode before publishing
   - Test in incognito to avoid cached data
   - Verify events in GA4 DebugView

4. **Performance**
   - Load GTM asynchronously
   - Avoid blocking operations
   - Monitor page load impact

5. **Privacy**
   - Respect user consent
   - Implement proper data anonymization
   - Follow GDPR/privacy regulations

---

## Resources

- **GTM Documentation**: https://developers.google.com/tag-manager
- **GA4 Measurement Protocol**: https://developers.google.com/analytics/devguides/collection/protocol/ga4
- **GTM Data Layer**: https://developers.google.com/tag-manager/devguide
- **Next.js with GTM**: https://github.com/vercel/next.js/tree/canary/examples/with-google-tag-manager

---

## Conclusion

This implementation plan provides a comprehensive approach to integrating Google Tag Manager across both frontend and backend systems. The modular approach allows for gradual migration while maintaining existing analytics during the transition period.

**Next Steps:**
1. Review this plan with the team
2. Set up GTM containers
3. Begin Phase 1 frontend implementation
4. Set up backend infrastructure
5. Test and validate
6. Deploy to production

**Estimated Timeline**: 4-6 weeks for complete implementation
**Team Required**: 2 developers (1 frontend, 1 backend), 1 marketing/analytics specialist
