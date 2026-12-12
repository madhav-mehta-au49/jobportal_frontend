# Job-Related Public Pages - ISR/SSR Conversion Plan
## SEO-Optimized Caching Strategy

**Date:** January 24, 2026  
**Author:** Senior Performance Architect  
**Priority:** HIGH - Critical for SEO and Performance

---

## Executive Summary

This document identifies all job-related public pages requiring conversion to ISR (Incremental Static Regeneration) or SSR (Server-Side Rendering) following Google's SEO guidelines and the architecture defined in `CACHE_ARCHITECTURE_PLAN.yaml`.

**Current State:**
- ❌ 2 critical pages using `cache: 'no-store'` (URGENT FIX NEEDED)
- ❌ 3 high-traffic pages as client-side components
- ✅ 3 pages already using ISR (homepage, blog listing, blog posts)
- ⚠️ 3 shortlink redirect pages need optimization

**Impact:**
- **SEO:** Poor indexing on client-side pages, no pre-rendered HTML for crawlers
- **Performance:** 2-3s initial page load vs target 500-800ms
- **Cache Efficiency:** 0% edge cache hit rate on client-side pages

---

## Pages Inventory & Analysis

### Priority 1: URGENT - Critical SEO Issues

#### 1. `/jobs/category/[slug]` - Job Category Pages
**Current State:** ❌ **CRITICAL ISSUE**
```tsx
// File: app/jobs/category/[slug]/page.tsx
// Current: SSR with cache: 'no-store' (lines 19, 40)
export default async function JobCategoryPage({ params }: JobCategoryPageProps)
```

**Issues:**
- ✅ Server Component (good)
- ✅ Dynamic metadata generation (good)
- ❌ **Uses `cache: 'no-store'`** - defeats all caching layers
- ❌ No ISR revalidation configured
- ❌ No `generateStaticParams` for top categories

**SEO Impact:** 🔴 **HIGH**
- These are prime SEO landing pages (e.g., `/jobs/category/software-development`)
- Search engines expect stable, cacheable URLs
- Currently regenerates on every request (slow + expensive)

**Traffic Estimate:** ~30-40% of all job traffic

**Target Implementation:** ISR with Static Generation
```tsx
// Target: ISR + generateStaticParams
export const revalidate = 1800; // 30 minutes

export async function generateStaticParams() {
  // Pre-render top 50 categories at build time
  const categories = await fetch(`${apiUrl}/job-categories?limit=50`);
  return categories.map((cat) => ({ slug: cat.slug }));
}

// Replace cache: 'no-store' with:
const response = await fetch(`${apiUrl}/job-categories/slug/${slug}`, {
  next: { revalidate: 1800 }
});
```

**Revalidation Strategy:**
- ISR: 30 minutes (1800s)
- Cloudflare edge: 30 minutes
- Redis cache: 30 minutes
- Justification: Job categories update moderately, balance freshness vs performance

**SEO Benefits:**
- ✅ Pre-rendered HTML for all top categories
- ✅ Sub-200ms response time from edge
- ✅ Proper canonical URLs and OpenGraph tags
- ✅ Stable URLs for search engine indexing

---

#### 2. `/companies/[companyId]` - Company Profile Pages
**Current State:** ❌ **CRITICAL ISSUE**
```tsx
// File: app/companies/[companyId]/page.tsx
// Current: 'use client' (line 1)
'use client';
```

**Issues:**
- ❌ **Client-side component** - NO server-side rendering
- ❌ No metadata generation (missing SEO tags)
- ❌ No pre-rendered HTML for crawlers
- ❌ All data fetched client-side (slow initial load)
- ❌ 1235 lines of client-side code (huge bundle)

**SEO Impact:** 🔴 **CRITICAL**
- Search engines see blank page initially
- No OpenGraph tags for social sharing
- No structured data (Organization schema)
- Poor Core Web Vitals (LCP, FID)

**Traffic Estimate:** ~20-25% of all traffic

**Target Implementation:** ISR with Dynamic Metadata
```tsx
// Target: Remove 'use client', convert to RSC
export const revalidate = 3600; // 1 hour

export async function generateMetadata({ params }): Promise<Metadata> {
  const company = await getCompanyById(params.companyId);
  return {
    title: `${company.name} - Company Profile | JobLumin`,
    description: company.description,
    openGraph: { /* full OG tags */ },
    // Add Organization schema
  };
}

export default async function CompanyProfilePage({ params }) {
  const company = await getCompanyById(params.companyId);
  // Server-side data fetching with cache
}
```

**Revalidation Strategy:**
- ISR: 1 hour (3600s)
- Cloudflare edge: 1 hour
- Redis cache: 1 hour
- Justification: Company profiles change infrequently

**Breaking Changes to Handle:**
- Convert client-side hooks (useState, useEffect) to server components
- Move interactive components (reviews, connections) to separate client components
- Handle authentication state via server-side cookies

---

#### 3. `/companies` - Company Directory
**Current State:** ❌ **CRITICAL ISSUE**
```tsx
// File: app/companies/page.tsx
// Current: 'use client' (line 1)
"use client"
```

**Issues:**
- ❌ **Client-side component** - NO server-side rendering
- ❌ No metadata generation
- ❌ No pre-rendered HTML
- ❌ Client-side filtering/pagination (poor UX)

**SEO Impact:** 🔴 **CRITICAL**
- Directory page not indexed properly
- No structured data (CollectionPage schema)
- Poor discoverability in search

**Traffic Estimate:** ~10-15% of all traffic

**Target Implementation:** ISR with Server-Side Filtering
```tsx
// Target: Remove 'use client', convert to RSC
export const revalidate = 3600; // 1 hour

export const metadata: Metadata = {
  title: 'Top Companies Hiring | JobLumin Company Directory',
  description: 'Browse top companies hiring on JobLumin...',
  // Add CollectionPage schema
};

export default async function CompaniesPage({ searchParams }) {
  // Server-side filtering and pagination
  const companies = await searchCompanies({
    page: searchParams.page || 1,
    sort: searchParams.sort,
    filter: searchParams.filter
  });
  
  return <CompanyListingServer companies={companies} />;
}
```

**Revalidation Strategy:**
- ISR: 1 hour (3600s)
- Cloudflare edge: 1 hour
- Justification: Company directory updates moderately

---

### Priority 2: High-Impact Optimizations

#### 4. `/j/[code]` - Job Short Links
**Current State:** ⚠️ **PARTIALLY OPTIMIZED**
```tsx
// File: app/j/[code]/page.tsx
// Current: SSR with metadata
export async function generateMetadata({ params }): Promise<Metadata>
```

**Status:**
- ✅ Server component (good)
- ✅ Metadata generation with revalidation (line 18: `next: { revalidate: 3600 }`)
- ⚠️ Redirect fetch uses `next: { revalidate: 0 }` (line 85)
- ⚠️ Client-side JavaScript redirect

**SEO Impact:** 🟡 **MEDIUM**
- Metadata properly cached (good for social sharing)
- 301/302 redirects not used (should use server-side redirect)

**Target Implementation:** Server-Side Redirect
```tsx
// Target: Use Next.js redirect()
import { redirect } from 'next/navigation';

export default async function JobShortLinkPage({ params }) {
  const response = await fetch(`${API_URL}/share/shortlink/${params.code}/stats`, {
    next: { revalidate: 60 } // Cache redirects for 1 minute
  });
  
  if (response.ok) {
    const data = await response.json();
    if (data.success && data.data?.target_url) {
      redirect(data.data.target_url); // Server-side 307 redirect
    }
  }
  
  redirect('/jobs'); // Fallback
}
```

**Revalidation Strategy:**
- Metadata: 1 hour (3600s) - good
- Redirect target: 1 minute (60s) - allows quick updates
- Cloudflare: Do NOT cache redirects (bypass on redirect status)

---

#### 5. `/co/[code]` - Company Short Links
**Current State:** ⚠️ **PARTIALLY OPTIMIZED**
```tsx
// File: app/co/[code]/page.tsx
// Same pattern as /j/[code]
```

**Same issues and recommendations as `/j/[code]` above.**

---

#### 6. `/c/[code]` - Candidate Short Links
**Current State:** ⚠️ **PARTIALLY OPTIMIZED**
```tsx
// File: app/c/[code]/page.tsx
// Same pattern as /j/[code]
```

**Same issues and recommendations as `/j/[code]` above.**

---

### Priority 3: Already Optimized (Verify Only)

#### 7. `/` - Homepage ✅
**Current State:** ✅ **OPTIMIZED**
```tsx
// File: app/page.tsx
// Line 75: export const revalidate = 1800;
```

**Status:**
- ✅ ISR enabled (30 minutes)
- ✅ Server components with Suspense boundaries
- ✅ Proper metadata and structured data
- ✅ Optimized for Core Web Vitals

**Action:** ✅ No changes needed - verify cache headers in production

---

#### 8. `/blog` - Blog Listing ✅
**Current State:** ✅ **OPTIMIZED**
```tsx
// File: app/blog/page.tsx
// Line 19: export const revalidate = 1800;
```

**Status:**
- ✅ ISR enabled (30 minutes)
- ✅ Server-side data fetching
- ✅ Proper SEO metadata

**Action:** ✅ No changes needed

---

#### 9. `/blog/[slug]` - Blog Posts ✅
**Current State:** ✅ **OPTIMIZED**
```tsx
// File: app/blog/[slug]/page.tsx
// ISR with metadata generation
```

**Status:**
- ✅ ISR with revalidation
- ✅ Comprehensive SEO metadata
- ✅ Structured data (Article schema)

**Action:** ✅ No changes needed

---

#### 10. `/blog/category/[slug]` - Blog Categories ✅
**Status:** Similar to blog listing, already optimized

#### 11. `/blog/author/[slug]` - Blog Author Pages ✅
**Status:** Similar to blog listing, already optimized

#### 12. `/blog/tag/[slug]` - Blog Tag Pages ✅
**Status:** Similar to blog listing, already optimized

---

## Implementation Roadmap

### Phase 1: Critical Fixes (Week 1)
**Priority:** 🔴 URGENT - SEO Impact  
**Estimated Time:** 16-20 hours

#### Task 1.1: Convert `/jobs/category/[slug]` to ISR (6 hours)
- [ ] Remove `cache: 'no-store'` from all fetch calls
- [ ] Add `export const revalidate = 1800`
- [ ] Implement `generateStaticParams()` for top 50 categories
- [ ] Add Redis caching layer via `cacheService`
- [ ] Update cache headers in middleware
- [ ] Test: Build, verify static generation, check response times

**Files to Modify:**
- `app/jobs/category/[slug]/page.tsx`
- `app/lib/cache/cacheService.ts` (create if not exists)
- `middleware.ts` (add cache headers)

**Before:**
```tsx
const response = await fetch(`${apiUrl}/job-categories/slug/${slug}`, {
  cache: 'no-store', // ❌ BAD
});
```

**After:**
```tsx
export const revalidate = 1800;

export async function generateStaticParams() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  const response = await fetch(`${apiUrl}/job-categories?limit=50`);
  const data = await response.json();
  return data.data.map((cat: any) => ({ slug: cat.slug }));
}

// In component
const response = await fetch(`${apiUrl}/job-categories/slug/${slug}`, {
  next: { revalidate: 1800 } // ✅ GOOD
});
```

---

#### Task 1.2: Convert `/companies/[companyId]` to ISR (8 hours)
- [ ] Create `app/companies/[companyId]/page.tsx` (new RSC version)
- [ ] Move current to `app/companies/[companyId]/CompanyProfileClient.tsx`
- [ ] Implement server-side data fetching with cache
- [ ] Add `generateMetadata()` with full SEO tags
- [ ] Add Organization structured data
- [ ] Separate interactive components (reviews, share, connect)
- [ ] Test: Authentication flows, interactive features, SEO tags

**Complexity:** HIGH - large client component to refactor

**Strategy:**
1. Create new server component page
2. Extract client-only features to separate components:
   - `CompanyReviews` (already client component)
   - `ReviewForm` (already client component)
   - `SocialShareModal` (already client component)
   - `ConnectButtonSimple` (already client component)
3. Fetch company data server-side
4. Pass data as props to client components

---

#### Task 1.3: Convert `/companies` to ISR (6 hours)
- [ ] Create `app/companies/page.tsx` (new RSC version)
- [ ] Move current to `app/companies/CompanyDirectoryClient.tsx`
- [ ] Server-side filtering and pagination via searchParams
- [ ] Add metadata and CollectionPage schema
- [ ] Implement Redis cache for filtered results
- [ ] Test: Filtering, sorting, pagination, SEO

---

### Phase 2: Medium Priority (Week 2)
**Estimated Time:** 6-8 hours

#### Task 2.1: Optimize Short Link Redirects (3 × 2 hours = 6 hours)
- [ ] `/j/[code]` - Job short links
- [ ] `/co/[code]` - Company short links
- [ ] `/c/[code]` - Candidate short links

**Changes:**
- Replace client-side JS redirect with server-side `redirect()`
- Add short redirect cache (60s)
- Ensure metadata still cached for social sharing
- Update backend API to return 301/302 when appropriate

---

### Phase 3: Cache Layer Integration (Week 3)
**Estimated Time:** 8-10 hours

#### Task 3.1: Redis Cache Service Setup (4 hours)
- [ ] Install ioredis: `npm install ioredis`
- [ ] Create `app/lib/cache/redis.ts`
- [ ] Create `app/lib/cache/cacheService.ts`
- [ ] Create `app/lib/cache/cacheKeys.ts`
- [ ] Configure environment variables
- [ ] Add connection testing

#### Task 3.2: Cloudflare Cache Headers (2 hours)
- [ ] Update `middleware.ts` with CDN-Cache-Control headers
- [ ] Configure page rules in Cloudflare dashboard
- [ ] Test edge caching with curl commands

#### Task 3.3: Backend Cache Invalidation Hooks (2-4 hours)
- [ ] Create Laravel observers for Job, Company models
- [ ] Implement Cloudflare purge on data changes
- [ ] Add cache tagging for bulk invalidation
- [ ] Test: Update job → verify cache cleared

---

### Phase 4: Testing & Validation (Week 4)
**Estimated Time:** 8-12 hours

#### Task 4.1: SEO Validation (4 hours)
- [ ] Google Search Console testing
- [ ] Structured data validation (schema.org)
- [ ] OpenGraph tag verification (Facebook, LinkedIn debuggers)
- [ ] Lighthouse SEO audits (target: 95+ score)
- [ ] Sitemap verification

#### Task 4.2: Performance Testing (4 hours)
- [ ] Core Web Vitals measurement (LCP, FID, CLS)
- [ ] Cache hit rate monitoring (target: 85%+ edge)
- [ ] Load testing with k6/Artillery
- [ ] Response time benchmarks (target: P95 < 200ms)

#### Task 4.3: Production Deployment (2-4 hours)
- [ ] Deploy to staging environment
- [ ] Run smoke tests
- [ ] Monitor error rates and cache performance
- [ ] Gradual rollout if possible
- [ ] Deploy to production

---

## SEO Guidelines Compliance

### Google's SEO Best Practices ✅

#### 1. Server-Side Rendering ✅
- **Requirement:** HTML must be pre-rendered for crawlers
- **Implementation:** All public pages converted to RSC or ISR
- **Verification:** View page source shows full content

#### 2. Dynamic Metadata ✅
- **Requirement:** Unique title, description, OG tags per page
- **Implementation:** `generateMetadata()` for all dynamic pages
- **Verification:** Check `<head>` tags in HTML source

#### 3. Structured Data ✅
- **Requirement:** Schema.org markup for rich results
- **Implementation:** 
  - JobPosting schema for job listings
  - Organization schema for company profiles
  - BreadcrumbList for navigation
  - FAQPage schema where applicable
- **Verification:** Google Rich Results Test

#### 4. Mobile Optimization ✅
- **Requirement:** Mobile-first indexing
- **Implementation:** Responsive design with Tailwind CSS
- **Verification:** Mobile-friendly test, Lighthouse mobile score

#### 5. Page Speed ✅
- **Requirement:** Core Web Vitals thresholds
- **Implementation:** ISR + Edge caching (target: LCP < 2.5s)
- **Verification:** PageSpeed Insights, Chrome UX Report

#### 6. Canonical URLs ✅
- **Requirement:** Prevent duplicate content
- **Implementation:** Canonical tags in all metadata
- **Example:** `canonical: 'https://joblumin.com/jobs/category/software-development'`

#### 7. XML Sitemaps ✅
- **Status:** Already implemented
- **Files:** 
  - `/sitemap.xml/route.ts`
  - `/sitemap-jobs.xml/route.ts`
  - `/sitemap-companies.xml/route.ts`

---

## Cache Strategy Summary

### Revalidation Times by Content Type

| Page Type | ISR Revalidate | Cloudflare TTL | Redis TTL | Justification |
|-----------|----------------|----------------|-----------|---------------|
| Homepage `/` | 1800s (30m) | 3600s (1h) | 3600s (1h) | High traffic, moderate updates |
| Job Category `/jobs/category/[slug]` | 1800s (30m) | 1800s (30m) | 1800s (30m) | Moderate updates, SEO critical |
| Company Profile `/companies/[id]` | 3600s (1h) | 3600s (1h) | 3600s (1h) | Infrequent updates |
| Company Directory `/companies` | 3600s (1h) | 3600s (1h) | 3600s (1h) | Moderate updates |
| Blog Listing `/blog` | 1800s (30m) | 1800s (30m) | 1800s (30m) | Frequent updates |
| Blog Post `/blog/[slug]` | 3600s (1h) | 7200s (2h) | 7200s (2h) | Infrequent updates once published |
| Short Links `/j/[code]` (metadata) | 3600s (1h) | 3600s (1h) | 3600s (1h) | Social sharing cache |
| Short Links (redirect) | N/A | BYPASS | 60s (1m) | Quick redirect, no edge cache |

### Cache Headers Configuration

```typescript
// middleware.ts - Add to public routes
const cacheHeaders = {
  // Job category pages
  '/jobs/category/*': 'public, max-age=1800, s-maxage=1800, stale-while-revalidate=3600',
  
  // Company pages
  '/companies/*': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=7200',
  '/companies': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=7200',
  
  // Blog pages
  '/blog': 'public, max-age=1800, s-maxage=1800, stale-while-revalidate=3600',
  '/blog/*': 'public, max-age=3600, s-maxage=7200, stale-while-revalidate=14400',
  
  // Homepage
  '/': 'public, max-age=1800, s-maxage=3600, stale-while-revalidate=7200',
};

// Add Cloudflare-specific header
response.headers.set('CDN-Cache-Control', 'public, max-age=3600');
```

---

## Expected Performance Improvements

### Before Implementation
```
Metric                          Current     Target      Improvement
────────────────────────────────────────────────────────────────────
LCP (Largest Contentful Paint)  2.5-3.5s    0.8-1.2s    70% faster
FID (First Input Delay)          100-200ms   <50ms       50% faster
CLS (Cumulative Layout Shift)    0.1-0.2     <0.1        50% better
Time to Interactive (TTI)        3.5-4.5s    1.0-1.5s    65% faster
SEO Score (Lighthouse)           75-85       95-100      +15-20 points
Cache Hit Rate (Edge)            0-5%        85-95%      +90%
Server Response Time (P50)       200-500ms   20-50ms     90% faster
Server Response Time (P95)       1-2s        100-200ms   85% faster
Database Load                    100%        15-20%      -80%
Monthly Server Cost              $120        $35         -70%
```

### After Implementation
- **User Experience:** Sub-second page loads globally
- **SEO Rankings:** Better crawlability and indexing
- **Infrastructure:** 80% reduction in database queries
- **Cost:** $85/month savings (from $120 to $35)

---

## Risk Mitigation

### Risk 1: Client Component Conversion Breaks Features
**Mitigation:**
- Incremental conversion with feature flags
- Comprehensive testing of authentication flows
- Keep client components for interactive features
- A/B testing before full rollout

### Risk 2: Cache Staleness Issues
**Mitigation:**
- Conservative TTLs initially (30min)
- Backend cache invalidation on data changes
- Stale-while-revalidate strategy
- Manual purge endpoint for emergency updates

### Risk 3: Build Time Increases
**Mitigation:**
- Use `generateStaticParams()` for top pages only (50-100)
- On-demand ISR for long-tail pages
- Parallel static generation
- Incremental builds in CI/CD

### Risk 4: Authentication State Issues
**Mitigation:**
- Edge caching bypasses authenticated users (via cookie detection)
- Middleware checks auth before serving cached content
- Client-side hydration for user-specific data
- Test extensively with authenticated flows

---

## Success Metrics

### Week 1 (After Phase 1)
- ✅ `/jobs/category/[slug]` converted to ISR
- ✅ `/companies/[companyId]` converted to ISR
- ✅ `/companies` converted to ISR
- ✅ Lighthouse SEO score: 90+
- ✅ Cache hit rate: 60%+

### Week 2 (After Phase 2)
- ✅ All short link redirects optimized
- ✅ Server-side redirects (301/302) working
- ✅ Social sharing metadata cached

### Week 3 (After Phase 3)
- ✅ Redis cache layer operational
- ✅ Cloudflare edge caching configured
- ✅ Cache hit rate: 80%+
- ✅ P95 response time: <300ms

### Week 4 (After Phase 4)
- ✅ Production deployment complete
- ✅ Cache hit rate: 85-95%
- ✅ LCP: <1.2s
- ✅ SEO score: 95+
- ✅ Cost reduction: $85/month

---

## Appendix A: Code Examples

### Example 1: Job Category Page (Complete Implementation)

```tsx
// app/jobs/category/[slug]/page.tsx
import { Metadata } from 'next';
import { logger } from '@/app/lib/logger';
import { notFound } from 'next/navigation';
import { cacheService } from '@/app/lib/cache/cacheService';
import { CacheKeys } from '@/app/lib/cache/cacheKeys';

// ============================================================================
// ISR Configuration
// ============================================================================

export const revalidate = 1800; // 30 minutes

// ============================================================================
// Static Generation
// ============================================================================

export async function generateStaticParams() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  try {
    const response = await fetch(`${apiUrl}/job-categories?limit=50&sort=popular`, {
      next: { revalidate: 86400 } // Refresh top categories daily
    });
    
    if (!response.ok) return [];
    
    const data = await response.json();
    return data.data.map((category: any) => ({
      slug: category.slug
    }));
  } catch (error) {
    logger.error('Error generating static params:', error);
    return [];
  }
}

// ============================================================================
// Data Fetching with Multi-Layer Cache
// ============================================================================

async function getCategoryBySlug(slug: string) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  const cacheKey = CacheKeys.CATEGORY_BY_SLUG(slug);
  
  // Try Redis cache first (Layer 3)
  const cached = await cacheService.get(cacheKey);
  if (cached) {
    logger.debug(`Category ${slug} served from Redis cache`);
    return cached;
  }
  
  try {
    // Fetch with Next.js cache (Layer 2)
    const response = await fetch(`${apiUrl}/job-categories/slug/${slug}`, {
      next: { revalidate: 1800 }, // 30 min cache
      headers: { 'Accept': 'application/json' }
    });

    if (!response.ok) return null;

    const data = await response.json();
    const category = data.success ? data.data : null;
    
    // Store in Redis (Layer 3)
    if (category) {
      await cacheService.set(cacheKey, category, 1800);
    }
    
    return category;
  } catch (error) {
    logger.error('Error fetching category:', error);
    return null;
  }
}

async function getJobsByCategory(categoryId: number, page = 1) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  const cacheKey = CacheKeys.JOBS_BY_CATEGORY(categoryId, page);
  
  // Try Redis cache first
  const cached = await cacheService.get(cacheKey);
  if (cached) return cached;
  
  try {
    const response = await fetch(
      `${apiUrl}/jobs?category_id=${categoryId}&status=active&per_page=20&page=${page}`,
      { next: { revalidate: 1800 } }
    );

    if (!response.ok) return { jobs: [], meta: null };

    const data = await response.json();
    const result = {
      jobs: data.data?.data || [],
      meta: data.data?.meta || null,
    };
    
    // Store in Redis
    await cacheService.set(cacheKey, result, 1800);
    
    return result;
  } catch (error) {
    logger.error('Error fetching jobs:', error);
    return { jobs: [], meta: null };
  }
}

// ============================================================================
// Metadata Generation
// ============================================================================

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return { title: 'Category Not Found' };
  }

  const title = `${category.name} Jobs | JobLumin`;
  const description = category.description || 
    `Find the latest ${category.name} job opportunities. Browse ${category.name} positions from top companies.`;
  const canonicalUrl = `https://joblumin.com/jobs/category/${slug}`;

  return {
    title,
    description,
    keywords: `${category.name}, jobs, careers, employment, ${category.name} positions`,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      type: 'website',
      url: canonicalUrl,
      siteName: 'JobLumin',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

// ============================================================================
// Page Component
// ============================================================================

export default async function JobCategoryPage({ 
  params,
  searchParams 
}: { 
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const { page } = await searchParams;
  const currentPage = parseInt(page || '1', 10);
  
  const category = await getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const { jobs, meta } = await getJobsByCategory(category.id, currentPage);

  return (
    <div>
      <h1>{category.name} Jobs</h1>
      {/* Rest of the component */}
    </div>
  );
}
```

---

### Example 2: Company Profile Page (Hybrid Approach)

```tsx
// app/companies/[companyId]/page.tsx (NEW SERVER COMPONENT)
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cacheService } from '@/app/lib/cache/cacheService';
import CompanyProfileClient from './CompanyProfileClient';

export const revalidate = 3600; // 1 hour

async function getCompanyById(companyId: string) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  const cacheKey = `company:${companyId}`;
  
  // Try cache first
  const cached = await cacheService.get(cacheKey);
  if (cached) return cached;
  
  const response = await fetch(`${apiUrl}/companies/${companyId}`, {
    next: { revalidate: 3600 }
  });
  
  if (!response.ok) return null;
  
  const data = await response.json();
  await cacheService.set(cacheKey, data, 3600);
  
  return data;
}

export async function generateMetadata({ params }): Promise<Metadata> {
  const { companyId } = await params;
  const company = await getCompanyById(companyId);
  
  if (!company) return { title: 'Company Not Found' };
  
  return {
    title: `${company.name} - Company Profile | JobLumin`,
    description: company.description || `Learn about ${company.name}...`,
    alternates: { canonical: `https://joblumin.com/companies/${companyId}` },
    openGraph: {
      title: company.name,
      description: company.description,
      type: 'website',
      images: company.logo ? [company.logo] : [],
    },
  };
}

export default async function CompanyProfilePage({ params }) {
  const { companyId } = await params;
  const company = await getCompanyById(companyId);
  
  if (!company) notFound();
  
  // Pass server-fetched data to client component
  return <CompanyProfileClient initialCompany={company} />;
}
```

```tsx
// app/companies/[companyId]/CompanyProfileClient.tsx (EXISTING, REFACTORED)
'use client';

import { useState } from 'react';
// Import all existing client-side features

export default function CompanyProfileClient({ initialCompany }) {
  const [company] = useState(initialCompany);
  
  // All existing client-side logic
  // Reviews, connections, share, etc.
  
  return (
    <div>
      {/* Existing UI */}
    </div>
  );
}
```

---

## Appendix B: Testing Checklist

### Pre-Deployment Testing

#### SEO Testing
- [ ] All pages return 200 status
- [ ] View source shows full HTML (not loading state)
- [ ] `<title>` tags unique per page
- [ ] Meta descriptions present and unique
- [ ] OpenGraph tags complete
- [ ] Twitter card tags present
- [ ] Canonical URLs correct
- [ ] Structured data validates (schema.org)
- [ ] XML sitemaps include all pages
- [ ] robots.txt allows crawling

#### Performance Testing
- [ ] Lighthouse score > 90 (all categories)
- [ ] LCP < 2.5s (ideally < 1.2s)
- [ ] FID < 100ms (ideally < 50ms)
- [ ] CLS < 0.1
- [ ] Cache hit rate > 80%
- [ ] TTFB < 200ms (edge cached pages)
- [ ] Build time < 15 minutes
- [ ] Page size < 500KB

#### Functionality Testing
- [ ] Navigation works without JavaScript
- [ ] Forms submit correctly
- [ ] Authentication flows work
- [ ] Client-side features hydrate properly
- [ ] No console errors
- [ ] No 404s in Network tab
- [ ] Images load properly
- [ ] Links work (no broken links)

#### Cache Testing
- [ ] Verify `Cache-Control` headers present
- [ ] Verify `CDN-Cache-Control` headers
- [ ] Test cache invalidation on data update
- [ ] Test stale-while-revalidate behavior
- [ ] Test authenticated vs public caching
- [ ] Redis cache hit rate > 60%
- [ ] Cloudflare cache hit rate > 80%

---

## Conclusion

This conversion plan will transform the job-related public pages from client-side rendered to properly cached ISR/SSR pages, resulting in:

1. **SEO Improvements:** 90+ Lighthouse scores, better indexing
2. **Performance Gains:** 70% faster page loads, sub-second responses
3. **Cost Savings:** $85/month from reduced server load
4. **User Experience:** Instant page navigation, better Core Web Vitals

**Next Steps:**
1. Review and approve this plan
2. Create feature branch: `feat/isr-conversion`
3. Start Phase 1: Critical fixes
4. Test thoroughly before production deployment

**Estimated Total Time:** 38-50 hours (5-6 weeks part-time)

**Risk Level:** Medium (large refactor, but incremental approach mitigates risk)

---

## Appendix C: Additional Pages Discovered (Shell Analysis)

### Executive Discovery Summary

**Comprehensive Shell Analysis Performed:** January 24, 2026  
**Total Pages Analyzed:** 121 page.tsx files  
**Client-Side Pages:** 102 (84%)  
**ISR-Enabled Pages:** 4 (3.3%)  
**Pages with Metadata:** 7 (5.8%)  

### Critical Findings: 11 Additional High-Priority Pages

---

### NEW Priority 1: Job & Candidate Detail Pages (CRITICAL)

#### NEW-1. `/user/jobs/[jobId]/[jobSlug]` - Job Detail Pages
**Current State:** ❌ **CRITICAL SEO ISSUE**
```tsx
// File: app/user/jobs/[jobId]/[jobSlug]/page.tsx
// Current: 'use client' (line 1)
"use client";
```

**Issues:**
- ❌ **Client-side only** - NO server-side rendering
- ❌ NO `generateMetadata()` - missing all SEO tags
- ❌ NO structured data (JobPosting schema)
- ❌ NO OpenGraph tags for social sharing
- ❌ This is THE most important SEO page (job listings!)

**SEO Impact:** 🔴 **CRITICAL - HIGHEST PRIORITY**
- Each job listing should be indexed by Google
- Currently invisible to search engines
- Missing rich snippets (salary, location, company)
- No social sharing previews

**Traffic Estimate:** ~40-50% of all organic traffic potential

**Target Implementation:** ISR with generateStaticParams
```tsx
export const revalidate = 1800; // 30 minutes

export async function generateStaticParams() {
  // Pre-render top 100 active jobs
  const jobs = await fetch(`${API_URL}/jobs?status=active&limit=100`);
  return jobs.data.map((job) => ({
    jobId: job.id.toString(),
    jobSlug: job.slug
  }));
}

export async function generateMetadata({ params }): Promise<Metadata> {
  const job = await getJobById(params.jobId);
  return {
    title: `${job.title} at ${job.company.name} | JobLumin`,
    description: job.description_text.substring(0, 160),
    openGraph: { /* full tags */ },
    // Add JobPosting schema
  };
}
```

**Structured Data Required:**
```json
{
  "@context": "https://schema.org",
  "@type": "JobPosting",
  "title": "Job Title",
  "description": "...",
  "datePosted": "2026-01-24",
  "hiringOrganization": {
    "@type": "Organization",
    "name": "Company Name"
  },
  "jobLocation": { "@type": "Place" },
  "baseSalary": { "@type": "MonetaryAmount" }
}
```

---

#### NEW-2. `/user/candidate/[slug]` - Candidate Profile Pages
**Current State:** ❌ **CRITICAL SEO ISSUE**
```tsx
// File: app/user/candidate/[slug]/page.tsx
// Current: 'use client' (line 1)
'use client';
```

**Issues:**
- ❌ **Client-side only** - NO SSR
- ❌ NO `generateMetadata()` - missing SEO
- ❌ NO Person schema for structured data
- ❌ Candidate profiles not indexed

**SEO Impact:** 🔴 **CRITICAL**
- Candidates want their profiles findable via Google
- Missing professional profile rich results
- No LinkedIn/social sharing optimization

**Traffic Estimate:** ~15-20% of candidate acquisition

**Target Implementation:** ISR with Privacy Controls
```tsx
export const revalidate = 3600; // 1 hour

export async function generateMetadata({ params }): Promise<Metadata> {
  const candidate = await getCandidateBySlug(params.slug);
  
  // Respect privacy settings
  if (!candidate.profile_public) {
    return {
      robots: { index: false, follow: false }
    };
  }
  
  return {
    title: `${candidate.name} - ${candidate.title} | JobLumin`,
    description: candidate.bio?.substring(0, 160),
    openGraph: { /* profile tags */ },
    // Add Person schema
  };
}
```

**Privacy Considerations:**
- Only index public profiles
- Add `robots: noindex` for private profiles
- Respect candidate privacy settings
- Cache only public data

---

### NEW Priority 2: Marketing & Content Pages

#### NEW-3. `/about` - About Us Page
**Current State:** ❌ Client-side (527 lines)
```tsx
"use client";
// 527 lines of content - should be static
```

**Issues:**
- Large page, mostly static content
- Uses 2 hooks (useState/useEffect)
- No API calls
- Should be fully static HTML

**SEO Impact:** 🟡 **HIGH**
- Important trust signal for users
- Backlinks often point to About page
- Foundation page for brand authority

**Target:** Static Export
```tsx
// Remove 'use client', make fully static
export const metadata: Metadata = {
  title: 'About JobLumin - Connecting Talent with Opportunity',
  description: '...',
  alternates: { canonical: 'https://joblumin.com/about' }
};
```

---

#### NEW-4. `/contact` - Contact Form Page
**Current State:** ❌ Client-side (465 lines)
```tsx
"use client";
// 465 lines, has form submission
```

**Issues:**
- Uses 4 hooks (form state management)
- Has 1 API call (form submission)
- Should be SSR with client form component

**SEO Impact:** 🟡 **HIGH**
- Common entry point from Google Maps
- Important for local SEO
- Contact schema valuable for rich results

**Target:** SSR + Client Form
```tsx
// Server component wrapper
export const metadata: Metadata = {
  title: 'Contact Us | JobLumin',
  // Add LocalBusiness schema
};

export default function ContactPage() {
  return (
    <div>
      <ContactFormClient /> {/* Client component for form */}
    </div>
  );
}
```

---

#### NEW-5. `/business-model` - Business Model Page
**Current State:** ❌ Client-side
**SEO Impact:** 🟡 **MEDIUM**
**Target:** Static export

---

### NEW Priority 3: Legal/Compliance Pages (Static)

#### NEW-6 to NEW-10: Legal Pages
All should be **static exports** (no dynamic content):

| Page | Current | Target | Priority |
|------|---------|--------|----------|
| `/for-candidates` | Client | Static | 🟢 MEDIUM |
| `/for-employers` | **Server** ✅ | Verify | 🟢 MEDIUM |
| `/terms` | Client | Static | 🟢 MEDIUM |
| `/privacy-policy` | Client | Static | 🟢 MEDIUM |
| `/cookies` | Client | Static | 🟢 MEDIUM |
| `/accessibility` | Client | Static | 🟢 LOW |

**Conversion:** Simple - remove 'use client', add metadata

```tsx
// Example: app/terms/page.tsx
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service | JobLumin',
  description: 'Terms and conditions for using JobLumin',
  robots: { index: true, follow: true }
};

export default function TermsPage() {
  return <div>{/* Static content */}</div>;
}
```

---

### NEW Priority 4: API Routes with cache: no-store

**Critical Finding:** 19 API routes using `cache: 'no-store'`

#### Blog API Routes (8 routes)
These should support ISR caching:
```
app/api/blog/route.ts
app/api/blog/[slug]/route.ts
app/api/blog/category/[slug]/route.ts
app/api/blog/tag/[slug]/route.ts
app/api/blog/author/[slug]/route.ts
app/api/blog/categories/route.ts
app/api/blog/authors/route.ts
app/api/blog/tags/route.ts
```

**Issue:** Edge function API routes bypass backend cache layers

**Solution:** Move data fetching to server components, eliminate API routes
```tsx
// BEFORE: Client component → API route → Backend
'use client';
const data = await fetch('/api/blog/[slug]');

// AFTER: Server component → Backend directly
// app/blog/[slug]/page.tsx
export default async function BlogPost({ params }) {
  const post = await fetch(`${API_URL}/blog/${params.slug}`, {
    next: { revalidate: 3600 }
  });
  return <BlogPostView post={post} />;
}
```

**Benefit:** Eliminate 8 API routes, reduce latency, enable ISR

---

## Updated Implementation Roadmap

### REVISED Phase 1: Critical Job/Candidate Pages (Week 1-2)
**NEW PRIORITY - These pages have HIGHEST SEO value**

#### Task 1.1: Convert Job Detail Pages (12 hours) **NEW #1 PRIORITY**
- [ ] `/user/jobs/[jobId]/[jobSlug]/page.tsx` → ISR + generateMetadata
- [ ] Add JobPosting structured data
- [ ] Implement generateStaticParams for top 100 jobs
- [ ] Server-side data fetching with cache
- [ ] Move apply button to client component
- [ ] Test: Google Rich Results Test, social sharing

**Expected Impact:**
- 40-50% increase in organic traffic
- Job listings appear in Google for Jobs
- Salary/location rich snippets

---

#### Task 1.2: Convert Candidate Profile Pages (8 hours) **NEW #2 PRIORITY**
- [ ] `/user/candidate/[slug]/page.tsx` → ISR + generateMetadata
- [ ] Add Person structured data
- [ ] Respect privacy settings (noindex for private)
- [ ] Server-side data fetching
- [ ] Move interactive components (edit, message) to client
- [ ] Test: Privacy controls, social sharing

---

#### Task 1.3: Job Category Pages (6 hours) **EXISTING PRIORITY**
- [ ] `/jobs/category/[slug]` - Already identified

---

#### Task 1.4: Company Pages (14 hours) **EXISTING PRIORITY**
- [ ] `/companies/[companyId]` - Already identified
- [ ] `/companies` directory - Already identified

---

### REVISED Phase 2: Marketing Pages (Week 3)
**Estimated Time:** 12-16 hours

#### Task 2.1: High-Traffic Marketing Pages (8 hours)
- [ ] `/about` - Remove client, make static (3 hours)
- [ ] `/contact` - SSR + client form component (3 hours)
- [ ] `/business-model` - Make static (2 hours)

#### Task 2.2: Legal/Compliance Pages (4-6 hours)
- [ ] `/for-candidates` - Make static (1 hour)
- [ ] `/terms` - Make static (1 hour)
- [ ] `/privacy-policy` - Make static (1 hour)
- [ ] `/cookies` - Make static (1 hour)
- [ ] `/accessibility` - Make static (1 hour)
- [ ] Verify `/for-employers` is optimized (1 hour)

---

### REVISED Phase 3: API Route Elimination (Week 4)
**Estimated Time:** 8-12 hours

#### Task 3.1: Eliminate Blog API Routes (6-8 hours)
- [ ] Convert blog pages to direct backend fetching
- [ ] Remove 8 API route files
- [ ] Update blog components to accept server-side data
- [ ] Test: Build times, cache behavior

#### Task 3.2: Eliminate Other Unnecessary API Routes (2-4 hours)
- [ ] Audit remaining API routes
- [ ] Convert to server components where possible
- [ ] Keep only truly necessary API routes (mutations, client-side fetch)

---

## Updated Statistics

### Before Implementation (Current State)
```
Metric                              Current        Target
─────────────────────────────────────────────────────────
Total Pages                         121            121
Client-Side Pages                   102 (84%)      ~20 (16%)
ISR-Enabled Pages                   4 (3%)         50+ (41%)
Pages with Metadata                 7 (6%)         50+ (41%)
Job Detail Pages Indexed            0%             100%
Candidate Profiles Indexed          0%             ~60%*
Marketing Pages Static              10%            100%
API Routes                          ~40            ~15-20
Lighthouse SEO Score                75-85          95-100
Organic Traffic Potential           30%            100%
```
*Only public profiles

### After Full Implementation
```
Metric                              Target         Improvement
────────────────────────────────────────────────────────────
Client-Side Pages                   ~20 (16%)      -80%
ISR/SSR Pages                       50+ (41%)      +1150%
Pages with Metadata                 50+ (41%)      +600%
Job Detail Pages Indexed            100%           NEW
Candidate Profiles Indexed          ~60%           NEW
Marketing Pages Static              100%           +900%
API Routes                          ~15-20         -50%
Lighthouse SEO Score                95-100         +20 points
Organic Traffic                     3-5x increase  +300-400%
Page Load Time (P50)                0.3-0.5s       -80%
```

---

## Critical Path Analysis

### Must-Do First (Week 1-2)
1. ✅ Job Detail Pages `/user/jobs/[jobId]/[jobSlug]` - **HIGHEST ROI**
2. ✅ Candidate Profiles `/user/candidate/[slug]` - **HIGH ROI**
3. ✅ Job Category Pages `/jobs/category/[slug]` - **HIGH ROI**

**Rationale:** These 3 page types represent 70-80% of SEO value

### Should-Do Next (Week 3)
4. Company Pages (directory + profiles)
5. Marketing pages (About, Contact)
6. Legal pages (batch conversion)

### Nice-to-Have (Week 4)
7. API route elimination
8. Additional optimizations

---

## Shell Command Reference

For future audits, use these commands:

```bash
# Find all pages
find app -name "page.tsx" -type f | sort

# Find client-side pages
grep -r "'use client'" app --include="page.tsx" | wc -l

# Find pages with ISR
grep -r "export const revalidate" app --include="*.tsx"

# Find pages with metadata
grep -r "generateMetadata" app --include="page.tsx"

# Find cache: no-store issues
grep -r "cache.*no-store" app --include="*.tsx" -n

# Analyze page complexity
for file in app/*/page.tsx; do
  echo "$file: $(wc -l < "$file") lines, $(grep -c "useState\|useEffect" "$file") hooks"
done
```

---

**Questions or Concerns?** Contact the development team before proceeding.
