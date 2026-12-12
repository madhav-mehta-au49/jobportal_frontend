# Facebook Pixel Testing Checklist

## ✅ Pre-Testing Setup

- [x] Facebook Pixel ID added to `.env.local`: `1686794935329268`
- [x] Analytics enabled: `NEXT_PUBLIC_ANALYTICS_ENABLED=true`
- [x] Debug mode enabled: `NEXT_PUBLIC_ANALYTICS_DEBUG=true`
- [x] Script tag added to `app/layout.tsx`
- [x] Noscript fallback added to `app/layout.tsx`

## 🔧 Installation Requirements

### 1. Install Facebook Pixel Helper (Chrome Extension)
- [ ] Open Chrome Web Store
- [ ] Search "Facebook Pixel Helper"
- [ ] Install extension
- [ ] Pin to toolbar for easy access

### 2. Start Development Server
```bash
cd /home/prabeer/DevelopmentNov/HYLUMINIX/nextdashboard
npm run dev
```

- [ ] Server started successfully
- [ ] Visit: http://localhost:3001

---

## 🧪 Testing Steps

### Step 1: Basic Pixel Detection
- [ ] Open http://localhost:3001
- [ ] Click Facebook Pixel Helper extension icon
- [ ] **Expected:** Green checkmark or blue number badge
- [ ] **Expected:** Shows "Pixel ID: 1686794935329268"
- [ ] **Expected:** Shows "PageView" event

### Step 2: Browser Console Verification
- [ ] Open DevTools (F12 or Cmd+Opt+I)
- [ ] Go to Console tab
- [ ] **Expected:** See "🚀 GA4 Initialized" message
- [ ] **Expected:** See "✅ Consent granted" or consent messages
- [ ] Type: `typeof fbq`
- [ ] **Expected:** Returns "function"
- [ ] Type: `fbq.version`
- [ ] **Expected:** Returns "2.0"

### Step 3: Network Requests Verification
- [ ] Open DevTools Network tab
- [ ] Filter: "facebook" or "fb"
- [ ] Reload page
- [ ] **Expected:** See request to `connect.facebook.net/en_US/fbevents.js`
- [ ] **Expected:** See tracking request to `facebook.com/tr/` with:
  - `id=1686794935329268`
  - `ev=PageView`

### Step 4: Console Testing Script
- [ ] Open browser console
- [ ] Copy contents from `public/test-facebook-pixel.js`
- [ ] Paste into console
- [ ] **Expected:** Shows ✅ checks for pixel loaded
- [ ] **Expected:** Shows pixel ID: 1686794935329268

### Step 5: Manual Event Test
- [ ] In browser console, run:
```javascript
fbq('trackCustom', 'TestEvent', { test: 'manual_test', timestamp: Date.now() })
```
- [ ] Click Pixel Helper icon
- [ ] **Expected:** Shows "TestEvent" in list
- [ ] **Expected:** Shows test parameters

---

## 🎯 Event-Specific Testing

### PageView Event (Automatic)
- [ ] Navigate to homepage: http://localhost:3001
- [ ] Check Pixel Helper: Shows "PageView"
- [ ] Navigate to another page (e.g., /jobs)
- [ ] Check Pixel Helper: Shows new "PageView"

### Job Search Event
- [ ] Go to homepage
- [ ] Use search box to search for a job
- [ ] Open browser console
- [ ] **Expected:** See Facebook Pixel Event log for "Search"
- [ ] Check Pixel Helper: Shows "Search" event

### Job View Event
- [ ] Click on a job listing
- [ ] **Expected:** "ViewContent" event fires
- [ ] Check Pixel Helper: Shows event with job details

### Job Application Event
- [ ] Click "Apply" on a job
- [ ] Fill and submit application
- [ ] **Expected:** "Lead" event fires
- [ ] Check Pixel Helper: Shows "Lead" event

### User Registration Event
- [ ] Go to signup page
- [ ] Complete registration form
- [ ] Submit form
- [ ] **Expected:** "CompleteRegistration" event fires
- [ ] Check Pixel Helper: Shows "CompleteRegistration"

---

## 🔍 Facebook Events Manager Verification

### Access Events Manager
1. [ ] Go to: https://business.facebook.com/events_manager
2. [ ] Login to Facebook Business account
3. [ ] Select Pixel ID: 1686794935329268

### Test Events Tab
4. [ ] Click "Test Events" tab
5. [ ] Enter your IP or use "Test Events from Browser"
6. [ ] Open your site: http://localhost:3001
7. [ ] **Expected:** See real-time events appearing
8. [ ] **Expected:** Events show:
   - Event Name
   - Timestamp
   - URL
   - Parameters

### Overview Tab
9. [ ] Click "Overview" tab
10. [ ] Wait 20-30 seconds for data
11. [ ] **Expected:** See event counts
12. [ ] **Expected:** See PageView metrics

---

## 🐛 Troubleshooting Checklist

### Pixel Not Loading
- [ ] Check `.env.local` has `NEXT_PUBLIC_FACEBOOK_PIXEL_ID=1686794935329268`
- [ ] Check `NEXT_PUBLIC_ANALYTICS_ENABLED=true`
- [ ] Restart development server: `npm run dev`
- [ ] Clear browser cache (Cmd+Shift+R or Ctrl+F5)
- [ ] Check browser console for errors
- [ ] Disable browser extensions (especially ad blockers)
- [ ] Try incognito/private browsing mode

### Pixel Loaded But No Events
- [ ] Check cookie consent (accept cookies if prompted)
- [ ] Check localStorage: `localStorage.getItem('analytics_consent')`
- [ ] Grant consent manually: `localStorage.setItem('analytics_consent', 'true')`
- [ ] Reload page after granting consent
- [ ] Check Network tab for blocked requests

### Events Not Showing in Events Manager
- [ ] Wait 30-60 seconds (processing delay)
- [ ] Check "Test Events" tab instead of "Overview"
- [ ] Verify correct Pixel ID selected
- [ ] Check if IP is in test mode
- [ ] Clear Events Manager cache

### Duplicate Events Firing
- [ ] Check for multiple `fbq('init')` calls
- [ ] Verify only one script tag in layout.tsx
- [ ] Check for pixel code in other files
- [ ] Clear browser cache and reload

---

## 📊 Expected Console Output

When everything works correctly, you should see:

```
🚀 GA4 Initialized: G-XXXXXXXXXX
🔍 Checking consent in layout: true
✅ Consent granted, updating gtag consent
Facebook Pixel initialized with ID: 1686794935329268
Facebook Pixel Page View tracked
```

---

## 🎯 Success Criteria

### ✅ Implementation Successful If:
1. ✅ Pixel Helper shows green checkmark
2. ✅ PageView events tracked on every page
3. ✅ No console errors related to Facebook Pixel
4. ✅ Events appear in Facebook Events Manager Test Events
5. ✅ Custom events (job_view, job_application, etc.) fire correctly
6. ✅ Network requests show successful tracking calls
7. ✅ Noscript fallback works (test with JS disabled)

---

## 📝 Testing Results Log

### Date: __________

| Test | Status | Notes |
|------|--------|-------|
| Pixel Helper Detection | ⬜ | |
| PageView Event | ⬜ | |
| Console Verification | ⬜ | |
| Network Requests | ⬜ | |
| Job Search Event | ⬜ | |
| Job View Event | ⬜ | |
| Job Application Event | ⬜ | |
| User Registration Event | ⬜ | |
| Events Manager Test | ⬜ | |

### Overall Status: ⬜ Pass / ⬜ Fail

---

## 🚀 Next Steps After Testing

1. [ ] Test on production domain (if applicable)
2. [ ] Set up custom conversions in Events Manager
3. [ ] Create custom audiences
4. [ ] Configure Facebook ad campaigns
5. [ ] Monitor event data quality
6. [ ] Set up automated reports

---

## 📞 Support Resources

- **Facebook Pixel Helper:** https://chrome.google.com/webstore/detail/facebook-pixel-helper/
- **Events Manager:** https://business.facebook.com/events_manager
- **Pixel Documentation:** https://developers.facebook.com/docs/meta-pixel
- **Test Events Guide:** https://www.facebook.com/business/help/1653816178131235

---

**Pixel ID:** 1686794935329268  
**Test URL:** http://localhost:3001  
**Status:** Ready for Testing ✅
