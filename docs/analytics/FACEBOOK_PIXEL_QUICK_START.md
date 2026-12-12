# Facebook Pixel - Quick Start Guide

## ✅ Implementation Complete!

Facebook Pixel (ID: `1686794935329268`) has been successfully integrated into your job portal.

---

## 🚀 Quick Start (3 Steps)

### Step 1: Start the Development Server
```bash
cd /home/prabeer/DevelopmentNov/HYLUMINIX/nextdashboard
npm run dev
```

### Step 2: Install Facebook Pixel Helper
1. Open Chrome Web Store
2. Search "Facebook Pixel Helper"
3. Install the extension

### Step 3: Test It!
1. Open http://localhost:3001
2. Click the Facebook Pixel Helper icon (in browser toolbar)
3. You should see: ✅ Green checkmark + "PageView" event

---

## 📋 What Was Implemented?

### 1. Environment Variables (`.env.local`)
```env
NEXT_PUBLIC_ANALYTICS_ENABLED=true
NEXT_PUBLIC_ANALYTICS_DEBUG=true
NEXT_PUBLIC_FACEBOOK_PIXEL_ID=1686794935329268
```

### 2. Facebook Pixel Code (`app/layout.tsx`)
- ✅ Script tag in `<head>`
- ✅ NoScript fallback in `<body>`
- ✅ Automatic PageView tracking

### 3. Tracking Functions (`app/lib/analytics/facebookPixel.ts`)
- ✅ Job view tracking
- ✅ Job application tracking (Lead event)
- ✅ User registration tracking
- ✅ Job search tracking
- ✅ Payment/purchase tracking
- ✅ All standard Facebook events

---

## 🎯 Events Being Tracked

| User Action | Facebook Event | Auto/Manual |
|-------------|----------------|-------------|
| Visit any page | PageView | ✅ Automatic |
| View job listing | ViewContent | ✅ Automatic |
| Search for jobs | Search | ✅ Automatic |
| Apply to job | Lead | ✅ Automatic |
| Register account | CompleteRegistration | ✅ Automatic |
| Start checkout | InitiateCheckout | ✅ Automatic |
| Complete purchase | Purchase | ✅ Automatic |

---

## 🧪 How to Test

### Method 1: Facebook Pixel Helper (Easiest)
1. Install extension (see Step 2 above)
2. Visit your site
3. Click extension icon
4. See events in real-time ✨

### Method 2: Browser Console
1. Open DevTools (F12)
2. Go to Console tab
3. Type: `typeof fbq`
4. Should return: `"function"` ✅

### Method 3: Facebook Events Manager
1. Go to: https://business.facebook.com/events_manager
2. Select your Pixel: 1686794935329268
3. Click "Test Events" tab
4. See real-time events from your site

---

## 📊 View Your Data

### Facebook Events Manager
- **URL:** https://business.facebook.com/events_manager
- **Pixel ID:** 1686794935329268
- **What to check:** Test Events, Overview, Event details

### Facebook Ads Manager
- Use tracked events for:
  - Campaign optimization
  - Conversion tracking
  - Audience building
  - Retargeting

---

## 🔧 Configuration

### Enable/Disable Tracking
Edit `.env.local`:
```env
# Enable
NEXT_PUBLIC_ANALYTICS_ENABLED=true

# Disable
NEXT_PUBLIC_ANALYTICS_ENABLED=false
```

### Debug Mode
```env
# Enable debug logs
NEXT_PUBLIC_ANALYTICS_DEBUG=true

# Disable debug logs
NEXT_PUBLIC_ANALYTICS_DEBUG=false
```

---

## 💡 Usage Examples

### Track Custom Event
```typescript
import { trackFBEvent } from '@/app/lib/analytics/facebookPixel';

trackFBEvent('CustomEvent', {
  property1: 'value1',
  property2: 'value2'
});
```

### Track Job Application
```typescript
import { trackFBJobApplication } from '@/app/lib/analytics/facebookPixel';

trackFBJobApplication({
  job_id: '123',
  job_title: 'Software Engineer',
  company_name: 'Tech Corp'
});
```

### Track User Registration
```typescript
import { trackFBUserRegistration } from '@/app/lib/analytics/facebookPixel';

trackFBUserRegistration({
  user_type: 'candidate',
  registration_method: 'email'
});
```

---

## 📚 Documentation Files

1. **FACEBOOK_PIXEL_IMPLEMENTATION.md** - Complete implementation details
2. **FACEBOOK_PIXEL_TESTING_CHECKLIST.md** - Comprehensive testing guide
3. **public/test-facebook-pixel.js** - Browser testing script

---

## 🆘 Troubleshooting

### Pixel Not Loading?
1. Check `.env.local` has correct values
2. Restart dev server: `npm run dev`
3. Clear browser cache
4. Disable ad blockers
5. Accept cookie consent

### No Events Showing?
1. Accept cookies on the site
2. Check: `localStorage.getItem('analytics_consent')`
3. Should return: `"true"`
4. If not, manually set: `localStorage.setItem('analytics_consent', 'true')`

---

## ✨ What's Next?

### 1. Test Everything
Follow the testing checklist in `FACEBOOK_PIXEL_TESTING_CHECKLIST.md`

### 2. Set Up Facebook Ads
- Create custom audiences
- Set up conversion tracking
- Launch retargeting campaigns

### 3. Monitor Performance
- Check Events Manager daily
- Review conversion rates
- Optimize based on data

---

## 🎉 Success!

Facebook Pixel is now live and tracking! 

**Your Pixel ID:** 1686794935329268

All user interactions are being tracked and can be used for:
- 📊 Analytics and insights
- 🎯 Targeted advertising
- 👥 Audience building
- 🔄 Retargeting campaigns
- 📈 Conversion optimization

---

**Need Help?**
- Check `FACEBOOK_PIXEL_IMPLEMENTATION.md` for detailed docs
- Check `FACEBOOK_PIXEL_TESTING_CHECKLIST.md` for testing
- Visit: https://developers.facebook.com/docs/meta-pixel

**Last Updated:** December 6, 2025
