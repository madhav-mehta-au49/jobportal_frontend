# GTM Implementation Usage Examples

## Table of Contents
1. [Basic Page Tracking](#basic-page-tracking)
2. [User Authentication Events](#user-authentication-events)
3. [Job-Related Events](#job-related-events)
4. [Form Tracking](#form-tracking)
5. [Ecommerce/Purchase Tracking](#ecommerce-purchase-tracking)
6. [Error Tracking](#error-tracking)
7. [Engagement Tracking](#engagement-tracking)

---

## Basic Page Tracking

### Automatic Page View Tracking
```tsx
'use client';

import { useGTMPageTracking } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function MyPage() {
  // Automatically tracks page view on mount
  useGTMPageTracking();

  return <div>Your page content</div>;
}
```

### Manual Page View Tracking
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function MyPage() {
  const { trackPageView } = useGTMAnalytics();

  const handleNavigation = (url: string) => {
    trackPageView(url, 'Custom Page Title');
  };

  return <div>Your page content</div>;
}
```

---

## User Authentication Events

### Login Event
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function LoginPage() {
  const { trackLogin, identifyUser } = useGTMAnalytics();

  const handleLogin = async (credentials) => {
    try {
      const response = await loginAPI(credentials);
      
      // Track login event
      trackLogin('email', response.user.id);
      
      // Identify user for future tracking
      identifyUser(
        response.user.id,
        response.user.user_type, // 'candidate' | 'employer' | 'admin'
        response.user.email,
        response.user.name
      );
      
    } catch (error) {
      // Handle error
    }
  };

  return (
    <form onSubmit={handleLogin}>
      {/* form fields */}
    </form>
  );
}
```

### Signup Event
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function SignupPage() {
  const { trackSignup, identifyUser } = useGTMAnalytics();

  const handleSignup = async (data) => {
    try {
      const response = await signupAPI(data);
      
      // Track signup event
      trackSignup('email', data.user_type);
      
      // Identify the new user
      identifyUser(
        response.user.id,
        data.user_type,
        data.email,
        data.name
      );
      
    } catch (error) {
      // Handle error
    }
  };

  return (
    <form onSubmit={handleSignup}>
      {/* form fields */}
    </form>
  );
}
```

---

## Job-Related Events

### Job Search
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function JobSearchPage() {
  const { trackSearch } = useGTMAnalytics();

  const handleSearch = (searchTerm: string, filters: any) => {
    trackSearch(searchTerm, {
      search_type: 'job_search',
      search_category: filters.category,
      search_location: filters.location,
      results_count: results.length,
    });
  };

  return (
    <div>
      <input onChange={(e) => handleSearch(e.target.value, filters)} />
    </div>
  );
}
```

### Job View
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';
import { useEffect } from 'react';

export default function JobDetailPage({ job }) {
  const { trackJobEvent } = useGTMAnalytics();

  useEffect(() => {
    // Track job view when page loads
    trackJobEvent('job_view', {
      job_id: job.id,
      job_title: job.title,
      job_category: job.category,
      company_id: job.company_id,
      company_name: job.company_name,
      location: job.location,
      salary_range: job.salary_range,
    });
  }, [job.id]);

  return (
    <div>
      <h1>{job.title}</h1>
      {/* job details */}
    </div>
  );
}
```

### Job Application
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function JobApplicationPage({ job }) {
  const { trackJobEvent } = useGTMAnalytics();

  const handleApply = async (applicationData) => {
    try {
      await submitApplication(applicationData);
      
      // Track successful application
      trackJobEvent('job_apply', {
        job_id: job.id,
        job_title: job.title,
        company_name: job.company_name,
        application_method: 'quick_apply',
      });
      
    } catch (error) {
      // Handle error
    }
  };

  return (
    <button onClick={handleApply}>Apply Now</button>
  );
}
```

### Save Job
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function JobCard({ job }) {
  const { trackJobEvent } = useGTMAnalytics();

  const handleSaveJob = async () => {
    await saveJobAPI(job.id);
    
    // Track save event
    trackJobEvent('job_save', {
      job_id: job.id,
      job_title: job.title,
      company_name: job.company_name,
    });
  };

  return (
    <button onClick={handleSaveJob}>
      Save Job
    </button>
  );
}
```

---

## Form Tracking

### Form Start
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function ContactForm() {
  const { trackFormEvent } = useGTMAnalytics();

  const handleFormFocus = () => {
    trackFormEvent('form_start', {
      form_name: 'contact_form',
      form_type: 'contact',
      form_id: 'contact-us-form',
    });
  };

  return (
    <form>
      <input onFocus={handleFormFocus} />
    </form>
  );
}
```

### Form Submit
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function ContactForm() {
  const { trackFormEvent } = useGTMAnalytics();

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      await submitForm(formData);
      
      // Track successful submission
      trackFormEvent('form_submit', {
        form_name: 'contact_form',
        form_type: 'contact',
        submission_status: 'success',
      });
      
    } catch (error) {
      // Track error
      trackFormEvent('form_error', {
        form_name: 'contact_form',
        form_type: 'contact',
        error_message: error.message,
      });
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* form fields */}
    </form>
  );
}
```

---

## Ecommerce/Purchase Tracking

### Premium Feature Purchase
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function PaymentPage() {
  const { trackPurchase } = useGTMAnalytics();

  const handlePaymentSuccess = (transaction) => {
    trackPurchase({
      transaction_id: transaction.id,
      value: transaction.amount,
      currency: 'INR',
      tax: transaction.tax,
      shipping: 0,
      items: [
        {
          item_id: transaction.plan_id,
          item_name: transaction.plan_name,
          item_category: 'premium_plan',
          price: transaction.amount,
          quantity: 1,
        }
      ],
    });
  };

  return (
    <div>
      {/* payment form */}
    </div>
  );
}
```

### Job Posting Purchase (Employer)
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function JobPostingPayment() {
  const { trackPurchase } = useGTMAnalytics();

  const handleJobPostingPurchase = (transaction) => {
    trackPurchase({
      transaction_id: transaction.id,
      value: transaction.amount,
      currency: 'INR',
      items: [
        {
          item_id: transaction.job_posting_package_id,
          item_name: 'Premium Job Posting',
          item_category: 'job_posting',
          item_variant: transaction.duration, // '30_days', '60_days', etc.
          price: transaction.amount,
          quantity: transaction.job_slots,
        }
      ],
    });
  };

  return (
    <div>
      {/* payment UI */}
    </div>
  );
}
```

---

## Error Tracking

### Track Application Errors
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';
import { useEffect } from 'react';

export default function ErrorBoundary({ children }) {
  const { trackError } = useGTMAnalytics();

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      trackError(
        'javascript_error',
        event.message,
        event.filename
      );
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      trackError(
        'unhandled_promise_rejection',
        event.reason?.message || 'Unknown error',
        window.location.pathname
      );
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [trackError]);

  return <>{children}</>;
}
```

### Track API Errors
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function useAPI() {
  const { trackError } = useGTMAnalytics();

  const fetchData = async (url: string) => {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return response.json();
    } catch (error) {
      trackError(
        'api_error',
        error.message,
        url
      );
      throw error;
    }
  };

  return { fetchData };
}
```

---

## Engagement Tracking

### Button Click Tracking
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function CTAButton() {
  const { trackEngagement } = useGTMAnalytics();

  const handleClick = () => {
    trackEngagement(
      'cta_click',
      'homepage',
      'Get Started Button',
      1
    );
  };

  return (
    <button onClick={handleClick}>
      Get Started
    </button>
  );
}
```

### Link Click Tracking
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';
import Link from 'next/link';

export default function NavigationMenu() {
  const { trackEngagement } = useGTMAnalytics();

  const handleNavClick = (label: string) => {
    trackEngagement(
      'navigation_click',
      'header_menu',
      label
    );
  };

  return (
    <nav>
      <Link href="/jobs" onClick={() => handleNavClick('Jobs')}>
        Jobs
      </Link>
      <Link href="/companies" onClick={() => handleNavClick('Companies')}>
        Companies
      </Link>
    </nav>
  );
}
```

### Scroll Depth Tracking
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';
import { useEffect } from 'react';

export default function BlogPost() {
  const { trackEvent } = useGTMAnalytics();

  useEffect(() => {
    const thresholds = [25, 50, 75, 90, 100];
    const tracked = new Set<number>();

    const handleScroll = () => {
      const scrollPercent = Math.round(
        (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100
      );

      thresholds.forEach(threshold => {
        if (scrollPercent >= threshold && !tracked.has(threshold)) {
          tracked.add(threshold);
          trackEvent('scroll_depth', {
            scroll_depth_threshold: threshold,
            page_type: 'blog_post',
          });
        }
      });
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [trackEvent]);

  return (
    <article>
      {/* blog content */}
    </article>
  );
}
```

---

## Advanced Examples

### Custom Event with Rich Data
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function AdvancedTracking() {
  const { trackEvent } = useGTMAnalytics();

  const trackComplexInteraction = () => {
    trackEvent('user_interaction', {
      interaction_type: 'filter_applied',
      filter_category: 'job_search',
      filter_values: {
        location: ['Bangalore', 'Mumbai'],
        experience: '2-5',
        salary: '10-15',
        work_mode: 'remote',
      },
      timestamp: new Date().toISOString(),
      user_segment: 'active_job_seeker',
      device_type: 'desktop',
      session_duration: 300, // seconds
    });
  };

  return (
    <button onClick={trackComplexInteraction}>
      Apply Filters
    </button>
  );
}
```

### Consent Management Integration
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function CookieConsent() {
  const { hasConsent, grantConsent, revokeConsent } = useGTMAnalytics();

  return (
    <div>
      {!hasConsent && (
        <div className="cookie-banner">
          <p>We use cookies to improve your experience</p>
          <button onClick={grantConsent}>Accept</button>
          <button onClick={revokeConsent}>Decline</button>
        </div>
      )}
    </div>
  );
}
```

---

## Testing Your Implementation

### Browser Console Commands
```javascript
// Check if GTM is loaded
window.dataLayer

// View all events
console.table(window.dataLayer)

// Check GTM container
window.google_tag_manager

// Manual event push
window.dataLayer.push({
  event: 'test_event',
  test_data: 'test_value'
})
```

### GTM Preview Mode
1. Go to your GTM container
2. Click "Preview" button
3. Enter your website URL
4. Perform actions and see events in real-time

---

## Best Practices

1. **Always check consent**: GTM events only fire if user has granted consent
2. **Use meaningful event names**: Follow a consistent naming convention
3. **Include relevant context**: Add useful parameters to events
4. **Test in development**: Use GTM_DEBUG=true to see console logs
5. **Monitor data quality**: Regularly check GTM and GA4 for data accuracy
6. **Document custom events**: Keep a record of all custom events used
7. **Avoid PII**: Don't send personally identifiable information in events

---

## Common Issues & Solutions

### Issue: Events not showing in GTM
**Solution**: Check consent status, ensure GTM_ENABLED=true, verify GTM ID

### Issue: Data layer not updating
**Solution**: Make sure GTMAnalyticsProvider wraps your app, check browser console for errors

### Issue: Events firing multiple times
**Solution**: Use React.useEffect with proper dependencies, avoid duplicate event calls

---

## Next Steps

1. Implement GTM in your pages using these examples
2. Configure tags in GTM container (GA4, Facebook Pixel, etc.)
3. Test thoroughly using GTM Preview Mode
4. Monitor data in GA4 and other connected platforms
5. Optimize based on data insights
