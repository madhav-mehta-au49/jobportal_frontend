# Sitemap Configuration and Setup Guide

## Overview
The sitemap system has been enhanced to include:
- **Job listings** (already included)
- **Candidate profiles** (newly added)
- **Company profiles**
- **Blog posts, categories, tags, and authors**
- **Automatic regeneration and search engine submission**

## Files Created/Modified

### Frontend (Next.js)
1. **`/app/sitemap.xml/route.ts`** - Main sitemap (updated with candidate profiles)
2. **`/app/blog-sitemap.xml/route.ts`** - Dedicated blog sitemap
3. **`/app/sitemap_index.xml/route.ts`** - Sitemap index (NEW)
4. **`/app/api/sitemap/regenerate/route.ts`** - Regeneration API (NEW)
5. **`/app/api/sitemap/submit/route.ts`** - Manual submission API (NEW)
6. **`/app/robots.txt/route.ts`** - Updated to reference sitemap index

### Backend (Laravel)
1. **`/app/Console/Commands/RegenerateSitemap.php`** - Artisan command (NEW)
2. **`/app/Console/Kernel.php`** - Added scheduled task

## Environment Variables Required

### Next.js (.env.local)
```env
NEXT_PUBLIC_SITE_URL=https://joblumin.com
NEXT_PUBLIC_API_URL=https://api.joblumin.com/api
CRON_SECRET=your-secure-random-secret-key-here
```

### Laravel (.env)
```env
FRONTEND_URL=https://joblumin.com
CRON_SECRET=your-secure-random-secret-key-here
```

**Important:** Use the same `CRON_SECRET` value in both environments.

## Generate CRON_SECRET

Run this command to generate a secure secret:
```bash
openssl rand -base64 32
```

Then add it to both `.env` files.

## Sitemap Endpoints

### Available Sitemaps
- **Main Sitemap:** `https://joblumin.com/sitemap.xml`
  - Includes: Jobs, Companies, Candidates, Blogs, Static pages
- **Blog Sitemap:** `https://joblumin.com/blog-sitemap.xml`
  - Includes: Blog posts, categories, tags, authors
- **Sitemap Index:** `https://joblumin.com/sitemap_index.xml`
  - Lists all available sitemaps

### Management APIs
- **Regenerate & Notify:** `POST /api/sitemap/regenerate`
  - Requires: `Authorization: Bearer <CRON_SECRET>`
- **Manual Submit:** `POST /api/sitemap/submit`
  - Body: `{ "searchEngine": "google" | "bing" | undefined }`
- **Status Check:** `GET /api/sitemap/submit`

## Scheduled Regeneration

### Automatic Schedule
The sitemap regenerates **daily at 3:00 AM** and automatically notifies:
- ✅ Google
- ✅ Bing

### Laravel Cron Setup

Add this to your server's crontab:
```bash
* * * * * cd /path/to/jobportalbackend && php artisan schedule:run >> /dev/null 2>&1
```

### Verify Schedule
```bash
php artisan schedule:list
```

You should see:
```
0 3 * * *  php artisan sitemap:regenerate
```

## Manual Commands

### Test Sitemap Regeneration
```bash
# From Laravel backend
php artisan sitemap:regenerate
```

### Test API Endpoint
```bash
# From command line
curl -X POST https://joblumin.com/api/sitemap/regenerate \
  -H "Authorization: Bearer YOUR_CRON_SECRET" \
  -H "Content-Type: application/json"
```

### Submit to Search Engines
```bash
# Submit to all search engines
curl -X POST https://joblumin.com/api/sitemap/submit \
  -H "Content-Type: application/json"

# Submit to Google only
curl -X POST https://joblumin.com/api/sitemap/submit \
  -H "Content-Type: application/json" \
  -d '{"searchEngine":"google"}'
```

## Google Search Console Setup

### 1. Verify Site Ownership
1. Go to [Google Search Console](https://search.google.com/search-console)
2. Add property: `https://joblumin.com`
3. Verify using one of these methods:
   - HTML file upload
   - Meta tag (already in layout.tsx)
   - Google Analytics
   - DNS record

### 2. Submit Sitemap
1. In Search Console, go to **Sitemaps** (left sidebar)
2. Enter sitemap URL: `sitemap_index.xml`
3. Click **Submit**

### 3. Submit Individual Sitemaps (Optional)
- `sitemap.xml`
- `blog-sitemap.xml`

## Bing Webmaster Tools Setup

### 1. Verify Site
1. Go to [Bing Webmaster Tools](https://www.bing.com/webmasters)
2. Add site: `https://joblumin.com`
3. Verify ownership

### 2. Submit Sitemap
1. Go to **Sitemaps** section
2. Add: `https://joblumin.com/sitemap_index.xml`
3. Submit

## Candidate Profile Requirements

For candidates to appear in the sitemap, ensure:
1. **API Endpoint exists:** `/api/candidates?per_page=1000&visibility=public`
2. **Public visibility:** Candidates must have `visibility=public`
3. **Slug field:** Each candidate needs a unique slug
4. **Route exists:** Frontend route `/candidates/[slug]` must be implemented

### Expected Candidate API Response
```json
{
  "data": {
    "data": [
      {
        "id": 1,
        "slug": "john-doe-software-engineer",
        "name": "John Doe",
        "updated_at": "2025-12-06T10:30:00Z",
        "created_at": "2025-11-01T08:00:00Z"
      }
    ]
  }
}
```

## Testing

### 1. Test Main Sitemap
```bash
curl https://joblumin.com/sitemap.xml | head -50
```

### 2. Verify Candidates Included
```bash
curl https://joblumin.com/sitemap.xml | grep "candidates"
```

### 3. Check Sitemap Index
```bash
curl https://joblumin.com/sitemap_index.xml
```

### 4. Validate with Google
Visit: https://www.xml-sitemaps.com/validate-xml-sitemap.html
Enter: `https://joblumin.com/sitemap.xml`

## Monitoring

### Check Logs
```bash
# Laravel logs
tail -f storage/logs/laravel.log | grep sitemap

# Next.js logs (if using PM2)
pm2 logs nextdashboard | grep sitemap
```

### Search Console Monitoring
1. Check **Coverage** report for indexing status
2. Monitor **Sitemaps** section for errors
3. Review **URL Inspection** for specific pages

## Troubleshooting

### Sitemap Not Updating
1. Check cache headers (1 hour cache)
2. Wait for cache to expire or purge CDN
3. Verify API responses from backend

### Cron Not Running
```bash
# Check Laravel schedule
php artisan schedule:list

# Test manually
php artisan sitemap:regenerate

# Check crontab
crontab -l | grep artisan
```

### Search Engines Not Responding
- Google/Bing may throttle ping requests
- Wait 24 hours before re-submitting
- Check Search Console for submission status

### Candidates Not Appearing
1. Verify API endpoint exists:
   ```bash
   curl https://api.joblumin.com/api/candidates?per_page=10&visibility=public
   ```
2. Check candidate visibility settings in database
3. Ensure candidate profile routes exist in frontend

## Best Practices

1. **Update Frequency:** Daily regeneration is optimal for job portals
2. **Cache Strategy:** 1 hour cache balances freshness and performance
3. **Priority Values:**
   - Homepage: 1.0
   - Jobs/Candidates: 0.8
   - Companies: 0.7
   - Blog posts: 0.8
   - Categories/Tags: 0.5-0.6
4. **Change Frequency:**
   - Jobs: Weekly (high turnover)
   - Profiles: Weekly (updated regularly)
   - Blog: Weekly (content updates)
   - Static pages: Monthly/Yearly

## Security Notes

- ✅ CRON_SECRET protects regeneration endpoint
- ✅ Rate limiting should be added to submission API
- ✅ Monitor logs for unauthorized access attempts
- ✅ Use HTTPS for all sitemap URLs

## Next Steps

1. ✅ Add `CRON_SECRET` to environment variables
2. ✅ Verify candidate API endpoint exists
3. ✅ Test sitemap regeneration command
4. ✅ Setup cron job on production server
5. ✅ Submit sitemap to Google Search Console
6. ✅ Submit sitemap to Bing Webmaster Tools
7. ✅ Monitor indexing status weekly

## Support & Maintenance

- **Review sitemaps monthly** for accuracy
- **Check Search Console weekly** for errors
- **Update cache settings** based on traffic patterns
- **Add new content types** to sitemap as site grows
