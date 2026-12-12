# GTM Container Setup - Step-by-Step Guide

## 🎯 Complete GTM Configuration for JobLumin

This guide provides exact step-by-step instructions to configure your GTM container **GTM-KPXCW62P** with all necessary tags, triggers, and variables.

---

## 📋 Table of Contents
1. [Initial Setup](#initial-setup)
2. [Variables Configuration](#variables-configuration)
3. [Triggers Setup](#triggers-setup)
4. [Tags Configuration](#tags-configuration)
5. [Testing & Debugging](#testing--debugging)
6. [Publishing](#publishing)

---

## 1️⃣ Initial Setup

### Access Your Container
1. Go to https://tagmanager.google.com
2. Sign in with your Google account
3. Select your account
4. Open container: **GTM-KPXCW62P**

### Container Overview
```
Container Name: JobLumin Web
Container ID: GTM-KPXCW62P
Container Type: Web
Environment: Development → Staging → Production
```

---

## 2️⃣ Variables Configuration

### Built-in Variables to Enable

Navigate to **Variables** → **Configure** → Enable these:

#### Page Variables
- ✅ Page URL
- ✅ Page Hostname
- ✅ Page Path
- ✅ Referrer
- ✅ Page Title

#### Utilities
- ✅ Container ID
- ✅ Container Version
- ✅ Debug Mode
- ✅ Random Number
- ✅ HTML ID

#### Errors
- ✅ Error Message
- ✅ Error URL
- ✅ Error Line

#### Clicks
- ✅ Click Element
- ✅ Click Classes
- ✅ Click ID
- ✅ Click Target
- ✅ Click Text
- ✅ Click URL

#### Forms
- ✅ Form Element
- ✅ Form Classes
- ✅ Form ID
- ✅ Form Target
- ✅ Form Text

---

### Custom Data Layer Variables (User-Defined)

#### User Variables

**1. DL - User ID**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: user_id
Default Value: undefined
```

**2. DL - User Type**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: user_type
Default Value: guest
```

**3. DL - User Email**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: user_email
Default Value: undefined
```

**4. DL - User Name**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: user_name
Default Value: undefined
```

**5. DL - Profile Completeness**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: profile_completeness
Default Value: 0
```

**6. DL - Subscription Tier**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: subscription_tier
Default Value: free
```

#### Job Variables

**7. DL - Job ID**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: job_id
Default Value: undefined
```

**8. DL - Job Title**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: job_title
Default Value: undefined
```

**9. DL - Job Category**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: job_category
Default Value: undefined
```

**10. DL - Company ID**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: company_id
Default Value: undefined
```

**11. DL - Company Name**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: company_name
Default Value: undefined
```

**12. DL - Job Location**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: location
Default Value: undefined
```

**13. DL - Salary Range**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: salary_range
Default Value: undefined
```

#### Transaction Variables

**14. DL - Transaction ID**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: transaction_id
Default Value: undefined
```

**15. DL - Transaction Value**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: value
Default Value: 0
```

**16. DL - Currency**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: currency
Default Value: INR
```

**17. DL - Payment Method**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: payment_method
Default Value: undefined
```

#### Search Variables

**18. DL - Search Term**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: search_term
Default Value: undefined
```

**19. DL - Search Type**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: search_type
Default Value: undefined
```

**20. DL - Results Count**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: results_count
Default Value: 0
```

#### Event Variables

**21. DL - Event Category**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: category
Default Value: undefined
```

**22. DL - Event Label**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: label
Default Value: undefined
```

**23. DL - Event Value**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: event_value
Default Value: undefined
```

#### Form Variables

**24. DL - Form Name**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: form_name
Default Value: undefined
```

**25. DL - Form Type**
```
Variable Type: Data Layer Variable
Data Layer Variable Name: form_type
Default Value: undefined
```

---

### Custom JavaScript Variables

**26. JS - Page Type**
```javascript
function() {
  var path = {{Page Path}};
  if (path === '/') return 'homepage';
  if (path.match(/^\/user\/jobs\/\d+/)) return 'job_detail';
  if (path.match(/^\/user\/jobs/)) return 'job_listing';
  if (path.match(/^\/companies\/\d+/)) return 'company_profile';
  if (path.match(/^\/dashboard/)) return 'dashboard';
  if (path.match(/^\/wallet/)) return 'wallet';
  if (path.match(/^\/blog/)) return 'blog';
  if (path.match(/^\/admin/)) return 'admin';
  return 'other';
}
```

**27. JS - Is Authenticated**
```javascript
function() {
  return typeof window !== 'undefined' && 
         localStorage.getItem('access_token') !== null;
}
```

**28. JS - Session Duration**
```javascript
function() {
  var startTime = sessionStorage.getItem('session_start');
  if (!startTime) {
    sessionStorage.setItem('session_start', Date.now());
    return 0;
  }
  return Math.floor((Date.now() - parseInt(startTime)) / 1000);
}
```

**29. JS - Scroll Depth**
```javascript
function() {
  var scrollTop = window.pageYOffset || document.documentElement.scrollTop;
  var scrollHeight = document.documentElement.scrollHeight;
  var clientHeight = document.documentElement.clientHeight;
  return Math.round((scrollTop / (scrollHeight - clientHeight)) * 100);
}
```

---

### Constant Variables

**30. CONST - GA4 Measurement ID**
```
Variable Type: Constant
Value: G-XXXXXXXXXX  // Replace with your actual GA4 ID
```

**31. CONST - FB Pixel ID**
```
Variable Type: Constant
Value: 000000000000000  // Replace with your actual FB Pixel ID
```

**32. CONST - Site Name**
```
Variable Type: Constant
Value: JobLumin
```

**33. CONST - Currency**
```
Variable Type: Constant
Value: INR
```

---

## 3️⃣ Triggers Setup

### Page View Triggers

**1. All Pages**
```
Trigger Type: Page View - All Pages
Trigger Name: All Pages
Firing: All Page Views
```

**2. Homepage**
```
Trigger Type: Page View - DOM Ready
Trigger Name: Homepage View
Firing Condition: Page Path equals /
```

**3. Job Detail Pages**
```
Trigger Type: Page View - DOM Ready
Trigger Name: Job Detail View
Firing Condition: Page Path matches RegEx ^/user/jobs/\d+
```

**4. Job Listing Pages**
```
Trigger Type: Page View - DOM Ready
Trigger Name: Job Listing View
Firing Condition: Page Path contains /user/jobs
AND Page Path does not match RegEx ^/user/jobs/\d+
```

**5. Dashboard Pages**
```
Trigger Type: Page View - DOM Ready
Trigger Name: Dashboard View
Firing Condition: Page Path contains /dashboard
```

**6. Payment Pages**
```
Trigger Type: Page View - DOM Ready
Trigger Name: Payment Page View
Firing Condition: Page Path contains /payment
OR Page Path contains /wallet
```

**7. Profile Pages**
```
Trigger Type: Page View - DOM Ready
Trigger Name: Profile View
Firing Condition: Page Path matches RegEx ^/user/candidate/
OR Page Path matches RegEx ^/companies/\d+
```

---

### Click Triggers

**8. All Link Clicks**
```
Trigger Type: Just Links
Trigger Name: All Links
Firing: Some Link Clicks
Condition: Click URL does not contain javascript:void
```

**9. CTA Buttons**
```
Trigger Type: All Elements
Trigger Name: CTA Button Clicks
Firing: Some Clicks
Condition: Click Classes contains btn-cta
OR Click Classes contains cta-button
```

**10. Apply Button Clicks**
```
Trigger Type: All Elements
Trigger Name: Apply Button Click
Firing: Some Clicks
Condition: Click Text contains Apply Now
OR Click Text contains Quick Apply
OR Click ID contains apply-btn
```

**11. Save Job Buttons**
```
Trigger Type: All Elements
Trigger Name: Save Job Click
Firing: Some Clicks
Condition: Click Classes contains save-job
OR Click ID contains save-job-btn
```

**12. Share Buttons**
```
Trigger Type: All Elements
Trigger Name: Share Button Click
Firing: Some Clicks
Condition: Click Classes contains share-button
OR Click ID contains share-btn
```

**13. Navigation Menu Clicks**
```
Trigger Type: All Elements
Trigger Name: Navigation Click
Firing: Some Clicks
Condition: Click Classes contains nav-link
OR Click Element matches nav
```

**14. External Links**
```
Trigger Type: Just Links
Trigger Name: Outbound Link Click
Firing: Some Link Clicks
Condition: Click URL does not contain joblumin.com
AND Click URL does not start with /
AND Click URL does not start with #
```

---

### Custom Event Triggers

**15. User Registration**
```
Trigger Type: Custom Event
Event Name: sign_up
Trigger Name: User Registration
```

**16. User Login**
```
Trigger Type: Custom Event
Event Name: login
Trigger Name: User Login
```

**17. Job View**
```
Trigger Type: Custom Event
Event Name: job_view
Trigger Name: Job Viewed
```

**18. Job Search**
```
Trigger Type: Custom Event
Event Name: search
Trigger Name: Job Search
```

**19. Job Apply**
```
Trigger Type: Custom Event
Event Name: job_apply
Trigger Name: Job Application
```

**20. Job Save**
```
Trigger Type: Custom Event
Event Name: job_save
Trigger Name: Job Saved
```

**21. Purchase**
```
Trigger Type: Custom Event
Event Name: purchase
Trigger Name: Purchase Complete
```

**22. Begin Checkout**
```
Trigger Type: Custom Event
Event Name: begin_checkout
Trigger Name: Checkout Started
```

**23. Form Submit**
```
Trigger Type: Custom Event
Event Name: form_submit
Trigger Name: Form Submitted
```

**24. Application Started**
```
Trigger Type: Custom Event
Event Name: application_started
Trigger Name: Application Form Opened
```

---

### Scroll Triggers

**25. 25% Scroll Depth**
```
Trigger Type: Scroll Depth
Trigger Name: Scroll 25%
Vertical Scroll Depths: 25
Firing: All Pages
```

**26. 50% Scroll Depth**
```
Trigger Type: Scroll Depth
Trigger Name: Scroll 50%
Vertical Scroll Depths: 50
Firing: All Pages
```

**27. 75% Scroll Depth**
```
Trigger Type: Scroll Depth
Trigger Name: Scroll 75%
Vertical Scroll Depths: 75
Firing: All Pages
```

**28. 100% Scroll Depth**
```
Trigger Type: Scroll Depth
Trigger Name: Scroll 100%
Vertical Scroll Depths: 100
Firing: All Pages
```

---

### Timer Triggers

**29. 10 Second Timer**
```
Trigger Type: Timer
Trigger Name: 10 Second Engagement
Interval: 10000 milliseconds
Limit: 1
Firing: All Pages
```

**30. 30 Second Timer**
```
Trigger Type: Timer
Trigger Name: 30 Second Engagement
Interval: 30000 milliseconds
Limit: 1
Firing: All Pages
```

---

### Form Triggers

**31. Form Submission**
```
Trigger Type: Form Submission
Trigger Name: All Form Submits
Firing: All Forms
```

**32. Form Start**
```
Trigger Type: Form - Start
Trigger Name: Form Started
Firing: All Forms
```

---

### Error Triggers

**33. JavaScript Error**
```
Trigger Type: JavaScript Error
Trigger Name: JS Error
Firing: Some JavaScript Errors
Condition: Error Message does not contain Chunk
```

---

## 4️⃣ Tags Configuration

### Core Tracking Tags

#### Tag 1: GA4 Configuration
```
Tag Type: Google Analytics: GA4 Configuration
Tag Name: GA4 - Config
Measurement ID: {{CONST - GA4 Measurement ID}}
Send a page view event: Yes (when tag fires)
Configuration Parameters:
  - user_id: {{DL - User ID}}
  - user_type: {{DL - User Type}}
  - page_type: {{JS - Page Type}}
Trigger: All Pages
```

#### Tag 2: GA4 - Page View
```
Tag Type: Google Analytics: GA4 Event
Tag Name: GA4 - Page View
Configuration Tag: GA4 - Config
Event Name: page_view
Event Parameters:
  - page_title: {{Page Title}}
  - page_path: {{Page Path}}
  - page_type: {{JS - Page Type}}
  - user_authenticated: {{JS - Is Authenticated}}
Trigger: All Pages
```

#### Tag 3: Facebook Pixel - Base Code
```
Tag Type: Custom HTML
Tag Name: FB Pixel - Base Code
HTML:
<script>
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '{{CONST - FB Pixel ID}}');
fbq('track', 'PageView');
</script>
<noscript>
<img height="1" width="1" style="display:none"
src="https://www.facebook.com/tr?id={{CONST - FB Pixel ID}}&ev=PageView&noscript=1"/>
</noscript>
Trigger: All Pages
```

---

### Event Tracking Tags

#### Tag 4: GA4 - User Registration
```
Tag Type: Google Analytics: GA4 Event
Tag Name: GA4 - User Registration
Configuration Tag: GA4 - Config
Event Name: sign_up
Event Parameters:
  - method: email
  - user_type: {{DL - User Type}}
Trigger: User Registration
```

#### Tag 5: GA4 - User Login
```
Tag Type: Google Analytics: GA4 Event
Tag Name: GA4 - User Login
Configuration Tag: GA4 - Config
Event Name: login
Event Parameters:
  - method: {{DL - Login Method}}
  - user_id: {{DL - User ID}}
  - user_type: {{DL - User Type}}
Trigger: User Login
```

#### Tag 6: GA4 - Job View
```
Tag Type: Google Analytics: GA4 Event
Tag Name: GA4 - Job View
Configuration Tag: GA4 - Config
Event Name: view_item
Event Parameters:
  - item_id: {{DL - Job ID}}
  - item_name: {{DL - Job Title}}
  - item_category: {{DL - Job Category}}
  - item_brand: {{DL - Company Name}}
Trigger: Job Viewed
```

#### Tag 7: GA4 - Job Search
```
Tag Type: Google Analytics: GA4 Event
Tag Name: GA4 - Job Search
Configuration Tag: GA4 - Config
Event Name: search
Event Parameters:
  - search_term: {{DL - Search Term}}
  - search_type: {{DL - Search Type}}
  - results_count: {{DL - Results Count}}
Trigger: Job Search
```

#### Tag 8: GA4 - Job Application
```
Tag Type: Google Analytics: GA4 Event
Tag Name: GA4 - Job Application
Configuration Tag: GA4 - Config
Event Name: generate_lead
Event Parameters:
  - job_id: {{DL - Job ID}}
  - job_title: {{DL - Job Title}}
  - company_name: {{DL - Company Name}}
  - application_method: quick_apply
Trigger: Job Application
```

#### Tag 9: GA4 - Purchase
```
Tag Type: Google Analytics: GA4 Event
Tag Name: GA4 - Purchase
Configuration Tag: GA4 - Config
Event Name: purchase
Event Parameters:
  - transaction_id: {{DL - Transaction ID}}
  - value: {{DL - Transaction Value}}
  - currency: {{DL - Currency}}
  - payment_method: {{DL - Payment Method}}
  - items: (ecommerce.items from dataLayer)
Trigger: Purchase Complete
```

#### Tag 10: GA4 - Begin Checkout
```
Tag Type: Google Analytics: GA4 Event
Tag Name: GA4 - Begin Checkout
Configuration Tag: GA4 - Config
Event Name: begin_checkout
Event Parameters:
  - value: {{DL - Transaction Value}}
  - currency: {{DL - Currency}}
  - items: (ecommerce.items from dataLayer)
Trigger: Checkout Started
```

---

### Facebook Pixel Event Tags

#### Tag 11: FB Pixel - Lead (Application)
```
Tag Type: Custom HTML
Tag Name: FB Pixel - Lead
HTML:
<script>
fbq('track', 'Lead', {
  content_name: '{{DL - Job Title}}',
  content_category: 'Job Application',
  value: 0,
  currency: 'INR'
});
</script>
Trigger: Job Application
```

#### Tag 12: FB Pixel - Purchase
```
Tag Type: Custom HTML
Tag Name: FB Pixel - Purchase
HTML:
<script>
fbq('track', 'Purchase', {
  value: {{DL - Transaction Value}},
  currency: '{{DL - Currency}}',
  content_type: 'product',
  transaction_id: '{{DL - Transaction ID}}'
});
</script>
Trigger: Purchase Complete
```

#### Tag 13: FB Pixel - CompleteRegistration
```
Tag Type: Custom HTML
Tag Name: FB Pixel - Registration
HTML:
<script>
fbq('track', 'CompleteRegistration', {
  status: 'success',
  user_type: '{{DL - User Type}}'
});
</script>
Trigger: User Registration
```

---

### Engagement Tags

#### Tag 14: GA4 - Scroll Depth
```
Tag Type: Google Analytics: GA4 Event
Tag Name: GA4 - Scroll Depth
Configuration Tag: GA4 - Config
Event Name: scroll
Event Parameters:
  - scroll_depth: {{Scroll Depth Threshold}}%
  - page_type: {{JS - Page Type}}
Triggers: Scroll 25%, Scroll 50%, Scroll 75%, Scroll 100%
```

#### Tag 15: GA4 - Engagement Time
```
Tag Type: Google Analytics: GA4 Event
Tag Name: GA4 - Engagement Time
Configuration Tag: GA4 - Config
Event Name: user_engagement
Event Parameters:
  - engagement_time_msec: {{Timer Duration}}
  - session_duration: {{JS - Session Duration}}
Triggers: 10 Second Engagement, 30 Second Engagement
```

---

### Error Tracking Tags

#### Tag 16: GA4 - JavaScript Error
```
Tag Type: Google Analytics: GA4 Event
Tag Name: GA4 - JS Error
Configuration Tag: GA4 - Config
Event Name: exception
Event Parameters:
  - description: {{Error Message}}
  - fatal: false
  - error_url: {{Error URL}}
  - error_line: {{Error Line}}
Trigger: JS Error
```

---

## 5️⃣ Testing & Debugging

### Enable Preview Mode
1. Click **Preview** button (top right)
2. Enter your website URL: `http://localhost:3001`
3. Click **Connect**
4. Your site opens with GTM debug panel

### What to Test

#### ✅ Page Views
- Navigate to different pages
- Check if page_view fires correctly
- Verify variables populate correctly

#### ✅ User Actions
- Register new account → Check sign_up event
- Login → Check login event
- Logout → Check logout event

#### ✅ Job Interactions
- Search for jobs → Check search event
- Click job card → Check job_view event
- Apply to job → Check job_apply event
- Save job → Check job_save event

#### ✅ Payments
- Initiate payment → Check begin_checkout event
- Complete payment → Check purchase event
- Verify transaction_id, value, currency

#### ✅ Forms
- Start filling form → Check form_start event
- Submit form → Check form_submit event
- Test validation errors

#### ✅ Scroll & Engagement
- Scroll down page → Check scroll events fire at 25%, 50%, 75%, 100%
- Stay on page → Check engagement_time events

### Debugging Checklist
- [ ] All page view tags fire on every page
- [ ] User events fire with correct parameters
- [ ] Job events include job_id and job_title
- [ ] Purchase events have transaction_id and value
- [ ] No duplicate events firing
- [ ] All variables populated correctly
- [ ] No JavaScript errors in console
- [ ] FB Pixel events visible in Pixel Helper
- [ ] GA4 events visible in DebugView

---

## 6️⃣ Publishing

### Before Publishing
1. ✅ Test all critical user journeys
2. ✅ Verify events in GA4 DebugView
3. ✅ Check FB Pixel with Pixel Helper
4. ✅ Review all tag configurations
5. ✅ Document any custom implementations
6. ✅ Get stakeholder approval

### Publishing Steps
1. Click **Submit** (top right)
2. Version Name: `Initial GTM Setup - JobLumin`
3. Version Description:
```
- Configured GA4 and Facebook Pixel tracking
- Added 33 triggers for user interactions
- Created 16 tags for event tracking
- Implemented 33 custom variables
- Tested in preview mode
- Ready for production deployment
```
4. Click **Publish**

### Post-Publishing
1. ✅ Monitor GA4 Real-time reports
2. ✅ Check FB Events Manager
3. ✅ Verify events in production
4. ✅ Set up custom alerts
5. ✅ Document any issues
6. ✅ Train team members

---

## 🎯 Quick Reference

### GTM Container Details
- **Container ID**: GTM-KPXCW62P
- **Total Variables**: 33
- **Total Triggers**: 33
- **Total Tags**: 16
- **Environment**: Production

### Critical Events Checklist
- [x] page_view
- [x] sign_up
- [x] login
- [x] job_view
- [x] search
- [x] job_apply
- [x] purchase
- [x] begin_checkout

### Integration Points
- ✅ GA4 Measurement ID configured
- ✅ Facebook Pixel ID configured
- ✅ Data layer integration complete
- ✅ Enhanced Ecommerce enabled

---

## 📊 Expected Data Flow

```
User Action → Data Layer Push → GTM Trigger → GTM Tag → GA4/FB Pixel
```

### Example: Job Application
```
1. User clicks "Apply Now"
2. Frontend pushes to dataLayer:
   {
     event: 'job_apply',
     job_id: '123',
     job_title: 'Software Engineer',
     company_name: 'Tech Corp'
   }
3. GTM "Job Application" trigger fires
4. GA4 "Job Application" tag sends event to GA4
5. FB Pixel "Lead" tag sends to Facebook
6. Data visible in both platforms
```

---

## 🔍 Monitoring & Maintenance

### Daily Checks
- GA4 Real-time reports
- Event firing accuracy
- Error rates

### Weekly Reviews
- Top events report
- Conversion rates
- Tag performance

### Monthly Audits
- Variable usage
- Unused triggers/tags
- Data quality
- Privacy compliance

---

## 📚 Additional Resources

- [GTM Best Practices](https://support.google.com/tagmanager/answer/6107124)
- [GA4 Events Reference](https://developers.google.com/analytics/devguides/collection/ga4/reference/events)
- [FB Pixel Events](https://developers.facebook.com/docs/meta-pixel/reference)
- [GTM Debug Guide](https://support.google.com/tagmanager/answer/6107056)

---

**Setup Complete! 🎉**

Your GTM container is now fully configured and ready for production use. Follow the testing checklist before publishing to ensure everything works correctly.
