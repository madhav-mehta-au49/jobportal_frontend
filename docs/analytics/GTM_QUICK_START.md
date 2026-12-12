# GTM Implementation - Quick Start Guide

## ✅ Implementation Complete!

Google Tag Manager has been successfully implemented in your Next.js application with container ID: **GTM-KPXCW62P**

---

## 📁 Files Created

### Core GTM Files
- ✅ `app/lib/gtm/types.ts` - TypeScript type definitions
- ✅ `app/lib/gtm/gtm.ts` - GTM utility functions
- ✅ `app/lib/gtm/index.ts` - Main export file
- ✅ `components/GTMScript.tsx` - GTM head script component
- ✅ `components/GTMNoScript.tsx` - GTM noscript fallback
- ✅ `app/components/analytics/GTMAnalyticsProvider.tsx` - React context provider

### Documentation
- ✅ `GTM_IMPLEMENTATION_PLAN.md` - Complete implementation strategy
- ✅ `GTM_USAGE_EXAMPLES.md` - Code examples and best practices
- ✅ `GTM_QUICK_START.md` - This file

### Configuration
- ✅ `.env.local` - Environment variables updated

### Integration Points
- ✅ `app/layout.tsx` - GTM scripts added
- ✅ `app/providers.tsx` - GTM provider integrated

### Testing
- ✅ `app/gtm-test/page.tsx` - Test page for verification

---

## 🔧 Configuration

### Environment Variables (`.env.local`)
```env
NEXT_PUBLIC_GTM_ID=GTM-KPXCW62P
NEXT_PUBLIC_GTM_ENABLED=true
NEXT_PUBLIC_GTM_DEBUG=true
NEXT_PUBLIC_GTM_SERVER_CONTAINER=aWQ9R1RNLU5HOUdYTFNHJmVudj0xJmF1dGg9V1JQWkpoSlhBQlJwX1JqcER3cHdCdw==
```

**Production**: Set `NEXT_PUBLIC_GTM_DEBUG=false`

---

## 🚀 Quick Start

### 1. Test the Implementation

Start your development server:
```bash
cd /home/prabeer/DevelopmentNov/HYLUMINIX/nextdashboard
npm run dev
```

Visit the test page:
```
http://localhost:3001/gtm-test
```

### 2. Verify GTM Loading

Open browser console and check:
```javascript
// Check data layer exists
window.dataLayer

// View all events
console.table(window.dataLayer)

// Check GTM container
window.google_tag_manager
```

### 3. Grant Consent

On the test page, click "Grant Consent" to enable tracking.

### 4. Test Events

Click "Test Events" button to fire sample events and verify they appear in the Data Layer section.

---

## 📊 GTM Container Configuration

### Access Your GTM Container
1. Go to: https://tagmanager.google.com
2. Select your account
3. Open container: **GTM-KPXCW62P**

### Configure Tags

#### Google Analytics 4 Tag
1. In GTM, click "Tags" → "New"
2. Choose "Google Analytics: GA4 Configuration"
3. Enter your Measurement ID: `G-XXXXXXXXXX`
4. Set trigger: "All Pages"
5. Save and publish

#### Facebook Pixel Tag
1. Click "Tags" → "New"
2. Choose "Custom HTML"
3. Add Facebook Pixel initialization code:
```html
<script>
  fbq('init', 'YOUR_PIXEL_ID');
  fbq('track', 'PageView');
</script>
```
4. Set trigger: "All Pages"
5. Save and publish

### Create Triggers

Common triggers to create:
- **All Pages** - Page View trigger
- **Job View** - Custom Event = `job_view`
- **Job Apply** - Custom Event = `job_apply`
- **Purchase** - Custom Event = `purchase`
- **User Login** - Custom Event = `login`
- **Form Submit** - Custom Event = `form_submit`

### Create Variables

Data Layer Variables to create:
- `userId` - Data Layer Variable: `user_id`
- `userType` - Data Layer Variable: `user_type`
- `jobId` - Data Layer Variable: `job_id`
- `eventCategory` - Data Layer Variable: `category`

---

## 💻 Using GTM in Your Code

### Basic Page Tracking
```tsx
'use client';

import { useGTMPageTracking } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function MyPage() {
  useGTMPageTracking(); // Auto-tracks page view
  return <div>Content</div>;
}
```

### Track Events
```tsx
'use client';

import { useGTMAnalytics } from '@/app/components/analytics/GTMAnalyticsProvider';

export default function MyComponent() {
  const { trackEvent } = useGTMAnalytics();

  const handleClick = () => {
    trackEvent('button_click', {
      button_name: 'Get Started',
      page: 'homepage',
    });
  };

  return <button onClick={handleClick}>Get Started</button>;
}
```

### Track Job Events
```tsx
const { trackJobEvent } = useGTMAnalytics();

trackJobEvent('job_view', {
  job_id: '123',
  job_title: 'Software Engineer',
  company_name: 'Tech Corp',
});
```

### Track User Identification
```tsx
const { identifyUser } = useGTMAnalytics();

identifyUser(
  'user-123',
  'candidate',
  'user@example.com',
  'John Doe'
);
```

See `GTM_USAGE_EXAMPLES.md` for more examples.

---

## 🧪 Testing Checklist

- [ ] GTM script loads in browser
- [ ] Data layer is initialized
- [ ] Consent management works
- [ ] Page views are tracked
- [ ] Custom events fire correctly
- [ ] User identification works
- [ ] GTM Preview Mode shows events
- [ ] GA4 DebugView shows events (if configured)
- [ ] No console errors
- [ ] Events have correct parameters

---

## 🔍 GTM Preview Mode

### How to Use
1. Open GTM container
2. Click "Preview" button (top right)
3. Enter your website URL: `http://localhost:3001`
4. Click "Connect"
5. Your website opens with GTM debug panel
6. Perform actions and see events in real-time

### What to Check
- ✅ Container loaded successfully
- ✅ Tags fire on correct triggers
- ✅ Data layer variables populate correctly
- ✅ No errors in debug console

---

## 📈 Monitoring & Analytics

### Check Data Flow
1. **GTM Preview Mode**: Real-time event debugging
2. **GA4 DebugView**: See events arriving in GA4
3. **GTM Container Activity**: Monitor tag firing in production
4. **Browser Console**: Check `window.dataLayer` for events

### Key Metrics to Track
- Page views
- User registrations
- Job searches
- Job applications
- Purchases/Conversions
- User engagement
- Error rates

---

## 🐛 Troubleshooting

### GTM Not Loading
**Check:**
- Environment variable `NEXT_PUBLIC_GTM_ENABLED=true`
- GTM ID is correct: `GTM-KPXCW62P`
- No console errors blocking script
- Clear browser cache and reload

### Events Not Firing
**Check:**
- User has granted consent
- `hasConsent` is true
- Provider is initialized
- Event code is inside component/useEffect
- No TypeScript errors

### Data Layer Empty
**Check:**
- `initDataLayer()` is called
- GTMAnalyticsProvider wraps app
- Check `window.dataLayer` in console
- Verify consent is granted

### Console Commands
```javascript
// Check consent status
localStorage.getItem('analytics_consent')

// Grant consent manually
localStorage.setItem('analytics_consent', 'true')
window.dispatchEvent(new CustomEvent('analytics-consent-changed'))

// Check GTM loaded
typeof window.dataLayer !== 'undefined'

// View all events
console.table(window.dataLayer)
```

---

## 🎯 Next Steps

1. **Configure GTM Container**
   - Add GA4 tag
   - Add Facebook Pixel tag
   - Create custom triggers
   - Set up variables

2. **Implement Tracking**
   - Add tracking to key pages
   - Implement conversion events
   - Track user flows
   - Set up ecommerce tracking

3. **Test Thoroughly**
   - Use GTM Preview Mode
   - Verify in GA4 DebugView
   - Test all user journeys
   - Check mobile devices

4. **Deploy to Production**
   - Update environment variables
   - Set debug mode to false
   - Publish GTM container
   - Monitor data flow

5. **Optimize**
   - Review analytics data
   - Refine tracking events
   - A/B test tag configurations
   - Document insights

---

## 📚 Additional Resources

- **GTM Documentation**: Full implementation plan in `GTM_IMPLEMENTATION_PLAN.md`
- **Code Examples**: Usage examples in `GTM_USAGE_EXAMPLES.md`
- **Test Page**: Visit `/gtm-test` for live testing
- **Google Documentation**: https://developers.google.com/tag-manager

---

## 🎉 You're All Set!

GTM is now fully integrated into your application. Start tracking user interactions and gathering insights!

**Need Help?**
- Check the implementation plan for detailed guidance
- Review usage examples for code snippets
- Use the test page for debugging
- Monitor GTM Preview Mode for real-time feedback

---

## 📝 Summary

### What's Implemented
✅ GTM container installed (GTM-KPXCW62P)  
✅ Data layer integration  
✅ React context provider  
✅ Consent management  
✅ TypeScript types  
✅ Utility functions  
✅ Test page  
✅ Documentation  

### What's Next
🔲 Configure tags in GTM container  
🔲 Add tracking to existing pages  
🔲 Test in production  
🔲 Monitor analytics data  

**Start testing now:** Visit `http://localhost:3001/gtm-test`
