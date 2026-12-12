# CRITICAL: Google OAuth Production Configuration Fix

## Problem Identified
**Error:** `Missing required parameter: client_id` on joblumin.com
**Root Cause:** `NEXT_PUBLIC_GOOGLE_CLIENT_ID` not configured in Vercel environment variables

## DNS & Hosting Architecture
- **Frontend:** www.joblumin.com → Vercel (CNAME: 9b726b3f8345a4de.vercel-dns-017.com)
- **Backend:** api.joblumin.com → Server 72.61.240.191:8083 (Docker Laravel)

## Required Fix - Vercel Environment Variables

### Step 1: Add Environment Variables in Vercel Dashboard

Navigate to: **Vercel Dashboard → nextdashboard Project → Settings → Environment Variables**

Add the following variables for **Production** environment:

```env
# Google OAuth Configuration (CRITICAL - Frontend needs this!)
NEXT_PUBLIC_GOOGLE_CLIENT_ID=413363263481-guuk8m1tqs9ebj8fm9m117bretq0aor4.apps.googleusercontent.com

# Backend API URLs
NEXT_PUBLIC_API_URL=https://api.joblumin.com/api
NEXT_PUBLIC_API_BASE_URL=https://api.joblumin.com
NEXT_PUBLIC_BASE_URL=https://joblumin.com

# Google Tag Manager
NEXT_PUBLIC_GTM_ID=GTM-KPXCW62P
NEXT_PUBLIC_GTM_ENABLED=true

# Analytics
NEXT_PUBLIC_ANALYTICS_ENABLED=true
NEXT_PUBLIC_GA4_MEASUREMENT_ID=G-XXXXXXXXXX

# Facebook Pixel
NEXT_PUBLIC_FACEBOOK_PIXEL_ID=1686794935329268

# reCAPTCHA
NEXT_PUBLIC_RECAPTCHA_SITE_KEY=6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI
```

### Step 2: Verify Google Cloud Console Configuration

Ensure the production Google Client ID has these **Authorized JavaScript origins**:
- https://joblumin.com
- https://www.joblumin.com
- https://api.joblumin.com

And **Authorized redirect URIs** (even though we don't use redirects):
- https://joblumin.com/login
- https://www.joblumin.com/login

### Step 3: Redeploy from Vercel

After adding environment variables:
1. Go to Vercel Dashboard → Deployments
2. Click "Redeploy" on the latest successful deployment
3. Select "Use existing Build Cache" = NO (force fresh build with new env vars)
4. Wait for deployment to complete (~2-3 minutes)

### Step 4: Verification

Test the fix:
```bash
# Check if env var is in build
curl -s https://joblumin.com/_next/static/chunks/webpack-*.js | grep -o "413363263481"

# Test Google login (should open popup, not show error)
# Visit: https://joblumin.com/login
# Click "Sign in with Google"
# Should show Google account selection, not "Missing client_id" error
```

## Backend Configuration (Already Correct)

Backend at api.joblumin.com has correct configuration:
- ✅ GOOGLE_CLIENT_ID configured in /home/hyluminix/jobportal/.env
- ✅ GOOGLE_CLIENT_SECRET configured
- ✅ Google API Client library installed
- ✅ /api/auth/google-verify endpoint working

## Technical Details

### Why This Happened
- `NEXT_PUBLIC_*` variables must be set at **build time** in Vercel
- Cannot be added after deployment
- Vercel doesn't read `.env.local` files from repo (security)
- Must be configured in Vercel Dashboard

### How Google OAuth Works
```
User clicks login
  ↓
@react-oauth/google opens popup (needs NEXT_PUBLIC_GOOGLE_CLIENT_ID)
  ↓
Google returns JWT credential
  ↓
Frontend sends to /api/auth/google-login
  ↓
Next.js API proxies to api.joblumin.com/api/auth/google-verify
  ↓
Laravel validates JWT, creates user, returns httpOnly cookie
  ↓
User logged in
```

### Current vs Required Flow

**Current (BROKEN):**
```javascript
// providers.tsx line 26
const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
// Result: '' (empty string) → Google shows error
```

**After Fix:**
```javascript
const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
// Result: '413363263481-guuk8m1tqs9ebj8fm9m117bretq0aor4.apps.googleusercontent.com'
// GoogleOAuthProvider receives valid client ID → Works!
```

## Priority: CRITICAL
**Impact:** All users cannot sign in with Google on production
**Effort:** 5 minutes configuration + 3 minutes redeploy
**Status:** Awaiting Vercel environment variable configuration

---
**Last Updated:** 6 January 2026
**Reviewed By:** Senior Development Manager
