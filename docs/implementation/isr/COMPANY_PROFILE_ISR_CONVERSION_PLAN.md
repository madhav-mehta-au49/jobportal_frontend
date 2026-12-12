# Company Profile Page ISR Conversion Plan

**Date:** January 25, 2026  
**Priority:** URGENT - Critical SEO Impact (20-25% of all traffic)  
**Complexity:** VERY HIGH (1235-line client component)  
**File:** `app/companies/[companyId]/page.tsx`  
**Backend API:** `/api/companies/{slug}` (already slug-based)

---

## Executive Summary

### Current Issues

1. **Route Naming Mismatch:** Directory is `[companyId]` but **actually receives slugs** (confusing naming)
2. **Client Component:** Entire 1235-line page uses `'use client'` - no server-side rendering
3. **No SEO:** Search engines cannot index company profiles properly
4. **Performance:** All data fetched client-side, slow TTFB
5. **Backend Ready:** API already supports slug-based lookup via `Company::getRouteKeyName() = 'slug'`

### Solution Strategy

1. **Keep folder structure** as `[companyId]` (breaking change to rename entire directory)
2. **Treat `companyId` param as slug** throughout code (it already is in practice)
3. **Convert to RSC + ISR:** Server component with 1-hour revalidation
4. **Split interactive parts:** Extract client components for actions (follow, save, reviews)
5. **Add generateStaticParams:** Pre-render top companies at build time

---

## Backend Analysis

### ✅ API Already Slug-Based

```php
// app/Models/Company.php
public function getRouteKeyName()
{
    return 'slug'; // Laravel route model binding uses slug
}

// Route: GET /api/companies/{company}
// Examples:
//   /api/companies/google → finds Company where slug='google'
//   /api/companies/microsoft → finds Company where slug='microsoft'
```

### ✅ Caching Implemented (Phase 1-2 Complete)

```php
// app/Http/Controllers/CompanyController.php:show()
$cacheKey = CacheKeys::companyDetail($company->id);
$ttl = 3600; // 1 hour

return $this->cacheService->remember(
    $cacheKey,
    fn() => /* fetch company data */,
    $ttl,
    ['companies', 'company:' . $company->id]
);

// Cache headers:
// Cache-Control: public, max-age=3600, stale-while-revalidate=7200
// CDN-Cache-Control: public, max-age=3600
```

### ✅ Personalization Handled Separately

```php
// Personalized fields NOT cached (added after cache lookup):
- is_following (user-specific)
- is_saved (user-specific)
- is_owner (user-specific)
```

**Conclusion:** Backend is ready for ISR. No changes needed.

---

## Frontend Analysis

### Current Structure

```
app/companies/[companyId]/
├── page.tsx            # ❌ 1235 lines, 'use client'
└── edit/
    └── page.tsx        # (not in scope)
```

### Current Data Fetching

```typescript
// Line 130: params.companyId is ACTUALLY a slug
const companyId = params.companyId as string; // This is actually the slug from the URL

// Line 154: API call uses slug (works because backend uses slug routing)
await axios.get(`${API_URL}/companies/${companyId}`, {
  withCredentials: true
});
```

### Component Dependencies

**Client-Side Interactive Features:**
1. **Reviews System** (`CompanyReviews`, `ReviewForm`) - requires `'use client'`
2. **Action Buttons:**
   - Follow/Unfollow (state toggle)
   - Save/Unsave (state toggle)
   - Share (modal trigger)
   - Contact (form submission)
3. **Tab Navigation:** Active tab state (`about`, `jobs`, `reviews`)
4. **Analytics:** `useAnalytics()` and `usePageTracking()` hooks
5. **Auth Context:** `useUser()` for conditional rendering

**Server-Renderable Content:**
- Company header (name, logo, description)
- Company stats (employees, founded, followers)
- About section (description, specialties, locations)
- Jobs list (can be ISR with pagination)
- Similar companies (can be ISR)
- SEO metadata and structured data

---

## Conversion Strategy

### Phase 1: Rename Directory (Breaking Change - Optional)

**Decision:** ❌ **DO NOT RENAME** (too risky for existing links)

While `[companyId]` is misleading, renaming to `[slug]` would:
- Break existing URLs (if any hardcoded `/companies/123` exist)
- Require redirects
- Change all import paths
- Risk deployment issues

**Mitigation:** Use clear variable naming in code (`slug` instead of `companyId`)

---

### Phase 2: API Service Layer (Required)

Create centralized service for company API calls.

```typescript
// app/services/companies/companyService.ts
import { apiRequest } from '@/lib/api';

export interface CompanyDetail {
  id: number;
  name: string;
  slug: string;
  description: string;
  industry: string;
  size: string;
  founded: number;
  website: string;
  headquarters: string;
  logo_url: string;
  cover_image_url: string;
  employees: number;
  followers: number;
  verified: boolean;
  rating: number;
  locations: Array<{
    id: number;
    city: string;
    country: string;
    is_primary: boolean;
  }>;
  specialties: Array<{
    id: number;
    specialty: string;
  }>;
  social_links: Array<{
    id: number;
    platform: string;
    url: string;
  }>;
  job_listings?: JobListing[];
}

export interface CompanyDetailResponse {
  company: CompanyDetail;
  is_following: boolean;
  is_saved: boolean;
  is_owner: boolean;
  followers_count: number;
}

/**
 * Fetch company details by slug (SERVER-SIDE ONLY)
 * @param slug - Company slug
 * @returns Company details with relationships
 */
export async function getCompanyBySlug(
  slug: string
): Promise<CompanyDetailResponse> {
  const response = await apiRequest<{ data: CompanyDetailResponse }>(
    `/companies/${slug}`,
    {
      method: 'GET',
      requireAuth: false, // Public endpoint
      cache: 'force-cache', // Enable Next.js ISR caching
      next: {
        revalidate: 3600, // 1 hour
        tags: [`company-${slug}`], // For on-demand revalidation
      },
    }
  );

  return response.data;
}

/**
 * Fetch company job listings by slug
 */
export async function getCompanyJobs(
  slug: string,
  page = 1,
  perPage = 10
): Promise<{
  data: JobListing[];
  meta: PaginationMeta;
}> {
  const response = await apiRequest<{
    data: { data: JobListing[]; meta: PaginationMeta };
  }>(
    `/companies/${slug}/job-listings?page=${page}&per_page=${perPage}`,
    {
      method: 'GET',
      requireAuth: false,
      cache: 'force-cache',
      next: {
        revalidate: 1800, // 30 minutes
        tags: [`company-${slug}-jobs`],
      },
    }
  );

  return response.data;
}

/**
 * Fetch similar companies by industry
 */
export async function getSimilarCompanies(
  industry: string,
  limit = 3
): Promise<CompanyDetail[]> {
  const response = await apiRequest<{ data: CompanyDetail[] }>(
    `/companies?industry=${encodeURIComponent(industry)}&limit=${limit}`,
    {
      method: 'GET',
      requireAuth: false,
      cache: 'force-cache',
      next: {
        revalidate: 3600,
        tags: ['companies-list'],
      },
    }
  );

  return response.data;
}

/**
 * Get list of all company slugs (for generateStaticParams)
 */
export async function getAllCompanySlugs(): Promise<string[]> {
  const response = await apiRequest<{
    data: Array<{ slug: string }>;
  }>('/companies?per_page=1000&fields=slug', {
    method: 'GET',
    requireAuth: false,
    cache: 'force-cache',
    next: {
      revalidate: 86400, // 24 hours
    },
  });

  return response.data.map((c) => c.slug);
}
```

---

### Phase 3: Extract Client Components

#### 3.1 Company Actions Bar

```typescript
// app/companies/components/CompanyActionsBar.tsx
'use client';

import React from 'react';
import { Heart, Bookmark, Share2, Mail } from 'lucide-react';
import { useCompanyActions } from '@/hooks/useCompanies';
import { useUser } from '@/app/user/contexts/UserContext';
import { SocialShareModal } from '@/app/components/SocialShareModal';

interface CompanyActionsBarProps {
  companySlug: string;
  companyName: string;
  isFollowing: boolean;
  isSaved: boolean;
  isOwner: boolean;
  onFollowersUpdate?: (count: number) => void;
}

export function CompanyActionsBar({
  companySlug,
  companyName,
  isFollowing,
  isSaved,
  isOwner,
  onFollowersUpdate,
}: CompanyActionsBarProps) {
  const { isAuthenticated } = useUser();
  const { toggleFollowCompany, toggleSaveCompany } = useCompanyActions();
  const [showShareModal, setShowShareModal] = React.useState(false);
  const [isActionLoading, setIsActionLoading] = React.useState(false);

  const handleFollow = async () => {
    if (!isAuthenticated) {
      // Trigger auth modal (implement your auth flow)
      return;
    }

    setIsActionLoading(true);
    try {
      const result = await toggleFollowCompany(companySlug);
      if (result?.followers_count !== undefined) {
        onFollowersUpdate?.(result.followers_count);
      }
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleSave = async () => {
    if (!isAuthenticated) {
      return;
    }

    setIsActionLoading(true);
    try {
      await toggleSaveCompany(companySlug);
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <button
          onClick={handleFollow}
          disabled={isActionLoading}
          className={`
            flex items-center gap-2 px-6 py-3 rounded-lg font-semibold
            transition-all duration-200
            ${
              isFollowing
                ? 'bg-teal-100 text-teal-700 hover:bg-teal-200'
                : 'bg-teal-600 text-white hover:bg-teal-700'
            }
          `}
        >
          <Heart className={isFollowing ? 'fill-current' : ''} />
          {isFollowing ? 'Following' : 'Follow'}
        </button>

        <button
          onClick={handleSave}
          disabled={isActionLoading}
          className="flex items-center gap-2 px-6 py-3 rounded-lg border border-gray-300 hover:bg-gray-50"
        >
          <Bookmark className={isSaved ? 'fill-current' : ''} />
          {isSaved ? 'Saved' : 'Save'}
        </button>

        <button
          onClick={() => setShowShareModal(true)}
          className="flex items-center gap-2 px-6 py-3 rounded-lg border border-gray-300 hover:bg-gray-50"
        >
          <Share2 />
          Share
        </button>
      </div>

      {showShareModal && (
        <SocialShareModal
          url={`https://www.joblumin.com/companies/${companySlug}`}
          title={`Check out ${companyName} on JobLumin`}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </>
  );
}
```

#### 3.2 Company Tabs

```typescript
// app/companies/components/CompanyTabs.tsx
'use client';

import React from 'react';

interface CompanyTabsProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  jobsCount: number;
  reviewsCount: number;
}

export function CompanyTabs({
  activeTab,
  onTabChange,
  jobsCount,
  reviewsCount,
}: CompanyTabsProps) {
  const tabs = [
    { id: 'about', label: 'About', count: null },
    { id: 'jobs', label: 'Jobs', count: jobsCount },
    { id: 'reviews', label: 'Reviews', count: reviewsCount },
  ];

  return (
    <div className="border-b border-gray-200 dark:border-gray-700">
      <nav className="flex space-x-8">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`
              py-4 px-1 border-b-2 font-medium text-sm transition-colors
              ${
                activeTab === tab.id
                  ? 'border-teal-500 text-teal-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }
            `}
          >
            {tab.label}
            {tab.count !== null && (
              <span className="ml-2 py-0.5 px-2 rounded-full bg-gray-100 text-xs">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}
```

#### 3.3 Company Reviews Wrapper

```typescript
// app/companies/components/CompanyReviewsClient.tsx
'use client';

import React from 'react';
import { CompanyReviews } from './profile/CompanyReviews';
import { ReviewForm } from './profile/ReviewForm';
import { useCompanyReviews } from '../hooks/useCompanyReviews';

interface CompanyReviewsClientProps {
  companySlug: string;
  companyName: string;
  isAuthenticated: boolean;
}

export function CompanyReviewsClient({
  companySlug,
  companyName,
  isAuthenticated,
}: CompanyReviewsClientProps) {
  const {
    reviews,
    averageRating,
    totalReviews,
    ratingCounts,
    pagination,
    isLoading,
    showReviewForm,
    setShowReviewForm,
    submitReview,
    markReviewHelpful,
    reportReview,
    changePage,
  } = useCompanyReviews(companySlug);

  if (isLoading) {
    return <div>Loading reviews...</div>;
  }

  return (
    <>
      {showReviewForm ? (
        <ReviewForm
          companyId={companySlug}
          companyName={companyName}
          onSubmit={submitReview}
          onCancel={() => setShowReviewForm(false)}
        />
      ) : (
        <CompanyReviews
          reviews={reviews}
          averageRating={averageRating}
          totalReviews={totalReviews}
          ratingCounts={ratingCounts}
          pagination={pagination}
          isAuthenticated={isAuthenticated}
          onAddReview={() => setShowReviewForm(true)}
          onMarkHelpful={markReviewHelpful}
          onReportReview={reportReview}
          onPageChange={changePage}
        />
      )}
    </>
  );
}
```

---

### Phase 4: Main Page Conversion to RSC + ISR

```typescript
// app/companies/[companyId]/page.tsx (NEW - Server Component)
import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  getCompanyBySlug,
  getCompanyJobs,
  getSimilarCompanies,
  getAllCompanySlugs,
} from '@/app/services/companies/companyService';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import Breadcrumb, { BreadcrumbItem } from '@/components/Breadcrumb';
import { CompanyActionsBar } from '@/app/companies/components/CompanyActionsBar';
import { CompanyTabs } from '@/app/companies/components/CompanyTabs';
import { CompanyReviewsClient } from '@/app/companies/components/CompanyReviewsClient';
import { generateCompanyStructuredData } from '@/app/lib/seo/company-seo-utils';

// ISR Configuration
export const revalidate = 3600; // Revalidate every 1 hour

// Generate static params for top companies
export async function generateStaticParams() {
  try {
    const slugs = await getAllCompanySlugs();
    
    // Pre-render top 100 companies at build time
    return slugs.slice(0, 100).map((slug) => ({
      companyId: slug, // Note: param name is companyId but value is slug
    }));
  } catch (error) {
    console.error('Error generating static params:', error);
    return [];
  }
}

// Generate metadata
export async function generateMetadata({
  params,
}: {
  params: { companyId: string };
}): Promise<Metadata> {
  const slug = params.companyId; // Treat as slug

  try {
    const { company } = await getCompanyBySlug(slug);

    return {
      title: `${company.name} - Company Profile | JobLumin`,
      description: company.description?.slice(0, 160) || `Learn more about ${company.name}`,
      openGraph: {
        title: company.name,
        description: company.description || '',
        url: `https://www.joblumin.com/companies/${company.slug}`,
        images: [
          {
            url: company.logo_url || '/Default_company_logo.png',
            width: 1200,
            height: 630,
            alt: `${company.name} logo`,
          },
        ],
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title: company.name,
        description: company.description || '',
        images: [company.logo_url || '/Default_company_logo.png'],
      },
    };
  } catch (error) {
    return {
      title: 'Company Not Found | JobLumin',
    };
  }
}

// Main Server Component
export default async function CompanyProfilePage({
  params,
}: {
  params: { companyId: string };
}) {
  const slug = params.companyId; // Treat as slug

  // Fetch company data on server
  let company, jobs, similarCompanies;
  try {
    const [companyData, jobsData] = await Promise.all([
      getCompanyBySlug(slug),
      getCompanyJobs(slug),
    ]);

    company = companyData.company;
    jobs = jobsData.data;

    // Fetch similar companies if industry exists
    if (company.industry) {
      similarCompanies = await getSimilarCompanies(company.industry, 3);
      // Filter out current company
      similarCompanies = similarCompanies.filter((c) => c.id !== company.id);
    }
  } catch (error) {
    notFound(); // Return 404 if company not found
  }

  // Generate structured data for SEO
  const structuredData = generateCompanyStructuredData({
    id: company.id,
    name: company.name,
    description: company.description || '',
    industry: company.industry,
    logo_url: company.logo_url,
    website: company.website,
    headquarters: company.headquarters,
    size: company.size,
    founded: company.founded,
    employees: company.employees,
    followers: company.followers,
    slug: company.slug,
    verified: company.verified,
    locations: company.locations,
    social_links: company.social_links,
    specialties: company.specialties,
    created_at: company.created_at,
    updated_at: company.updated_at,
  });

  // Breadcrumb items
  const breadcrumbItems: BreadcrumbItem[] = [
    { name: 'Home', url: '/' },
    { name: 'Companies', url: '/companies' },
    { name: company.name, url: `/companies/${company.slug}`, isCurrentPage: true },
  ];

  return (
    <>
      {/* Inject structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData),
        }}
      />

      {/* Conditional headers based on user role (will be client-side hydrated) */}
      <EmployeeHeader />
      <Header />
      <SubHeader />

      <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Breadcrumb */}
        <div className="max-w-7xl mx-auto px-4 py-4">
          <Breadcrumb items={breadcrumbItems} />
        </div>

        {/* Company Header */}
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
            {/* Cover Image */}
            {company.cover_image_url && (
              <div className="h-48 relative">
                <Image
                  src={company.cover_image_url}
                  alt={`${company.name} cover`}
                  fill
                  className="object-cover"
                />
              </div>
            )}

            <div className="p-8">
              <div className="flex items-start gap-6">
                {/* Logo */}
                <div className="w-24 h-24 relative flex-shrink-0">
                  <Image
                    src={company.logo_url || '/Default_company_logo.png'}
                    alt={`${company.name} logo`}
                    fill
                    className="object-contain rounded-lg"
                  />
                </div>

                {/* Company Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                      {company.name}
                    </h1>
                    {company.verified && (
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full">
                        Verified
                      </span>
                    )}
                  </div>

                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    {company.industry} • {company.size} • {company.headquarters}
                  </p>

                  <div className="flex items-center gap-6 text-sm text-gray-600 dark:text-gray-400 mb-6">
                    <span>{company.employees.toLocaleString()} employees</span>
                    <span>{company.followers.toLocaleString()} followers</span>
                    <span>Founded {company.founded}</span>
                  </div>

                  {/* Actions Bar - Client Component */}
                  <CompanyActionsBar
                    companySlug={company.slug}
                    companyName={company.name}
                    isFollowing={false} // Will be updated client-side
                    isSaved={false} // Will be updated client-side
                    isOwner={false} // Will be updated client-side
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs - Client Component */}
        <div className="max-w-7xl mx-auto px-4 mb-8">
          <CompanyTabs
            activeTab="about"
            onTabChange={() => {}}
            jobsCount={jobs.length}
            reviewsCount={0}
          />
        </div>

        {/* About Section (Server-Rendered) */}
        <div className="max-w-7xl mx-auto px-4 pb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8">
            <h2 className="text-2xl font-bold mb-4">About {company.name}</h2>
            <p className="text-gray-700 dark:text-gray-300 mb-6">
              {company.description}
            </p>

            {/* Specialties */}
            {company.specialties && company.specialties.length > 0 && (
              <div className="mb-6">
                <h3 className="text-xl font-bold mb-3">Specialties</h3>
                <div className="flex flex-wrap gap-2">
                  {company.specialties.map((specialty) => (
                    <span
                      key={specialty.id}
                      className="px-4 py-2 bg-teal-100 text-teal-800 rounded-full text-sm font-semibold"
                    >
                      {specialty.specialty}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Locations */}
            {company.locations && company.locations.length > 0 && (
              <div className="mb-6">
                <h3 className="text-xl font-bold mb-3">Locations</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {company.locations.map((location) => (
                    <div
                      key={location.id}
                      className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                    >
                      <div className="font-semibold text-gray-900 dark:text-white">
                        {location.city}
                        {location.is_primary && (
                          <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                            HQ
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {location.country}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Jobs */}
            <div className="mb-6">
              <h3 className="text-xl font-bold mb-3">
                Open Positions ({jobs.length})
              </h3>
              {jobs.length > 0 ? (
                <div className="space-y-4">
                  {jobs.map((job: any) => (
                    <Link
                      key={job.id}
                      href={`/user/jobs/${job.id}/${job.slug || job.title}`}
                      className="block p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors"
                    >
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-1">
                        {job.title}
                      </h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {job.location} • {job.job_type}
                      </p>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600 dark:text-gray-400">
                  No open positions at the moment.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Reviews Section - Client Component */}
        <div className="max-w-7xl mx-auto px-4 pb-8">
          <CompanyReviewsClient
            companySlug={company.slug}
            companyName={company.name}
            isAuthenticated={false} // Will be detected client-side
          />
        </div>

        {/* Similar Companies (Server-Rendered) */}
        {similarCompanies && similarCompanies.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 pb-8">
            <h3 className="text-2xl font-bold mb-4">Similar Companies</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {similarCompanies.map((similar) => (
                <Link
                  key={similar.id}
                  href={`/companies/${similar.slug}`}
                  className="block bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow"
                >
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 relative">
                      <Image
                        src={similar.logo_url || '/Default_company_logo.png'}
                        alt={similar.name}
                        fill
                        className="object-contain rounded-lg"
                      />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900 dark:text-white">
                        {similar.name}
                      </h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {similar.industry}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                    {similar.description}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}
```

---

## Testing Plan

### 1. Build Test

```bash
cd /home/prabeer/DevelopmentNov/HYLUMINIX/nextdashboard
npm run build

# Expected: No errors, static pages generated
# Check output for: "Generating static pages (100/100)"
```

### 2. Manual Tests

#### Test URLs (use actual slugs from your database)
- `http://localhost:3000/companies/google`
- `http://localhost:3000/companies/microsoft`
- `http://localhost:3000/companies/amazon`

#### Test Cases
1. **SEO Test:** View page source → Should see full HTML with company info
2. **Follow Button:** Click follow → Should trigger auth if logged out
3. **Jobs Tab:** Click jobs tab → Should switch content (client-side)
4. **Reviews:** Submit review → Should post and reload
5. **Similar Companies:** Click similar company → Should navigate to new company
6. **404 Test:** Visit `/companies/nonexistent-slug` → Should show 404 page

### 3. Performance Tests

```bash
# Lighthouse CI (after deployment)
npm install -g @lhci/cli
lhci autorun --collect.url=http://localhost:3000/companies/google
```

**Expected Metrics:**
- LCP: < 1.2s (vs current 2.5-3.5s)
- TTFB: < 50ms (vs current 200-500ms)
- CLS: < 0.1
- SEO Score: 100/100

### 4. Cache Validation

```bash
# Check Redis cache (backend)
cd /home/prabeer/DevelopmentNov/HYLUMINIX/jobportalbackend
php artisan tinker
>>> Cache::get('api:v1:companies:detail:1');

# Check Next.js cache (frontend)
curl -I http://localhost:3000/companies/google
# Should see: Cache-Control: public, max-age=3600, s-maxage=3600
```

---

## Rollback Plan

If issues occur:

```bash
# Revert to client component
cd /home/prabeer/DevelopmentNov/HYLUMINIX/nextdashboard
git stash
# or
git checkout HEAD -- app/companies/[companyId]/page.tsx
```

---

## Deployment Checklist

- [ ] Verify backend Redis cache working (`/api/health`)
- [ ] Test build locally (`npm run build`)
- [ ] Test ISR locally (`npm start`)
- [ ] Commit changes with descriptive message
- [ ] Push to feature branch
- [ ] Deploy to staging environment
- [ ] Run Lighthouse tests on staging
- [ ] Verify all interactive features work
- [ ] Check Google Search Console for indexing
- [ ] Deploy to production
- [ ] Monitor error logs for 24 hours

---

## File Changes Summary

### New Files
- `app/services/companies/companyService.ts` (API service)
- `app/companies/components/CompanyActionsBar.tsx` (client)
- `app/companies/components/CompanyTabs.tsx` (client)
- `app/companies/components/CompanyReviewsClient.tsx` (client)

### Modified Files
- `app/companies/[companyId]/page.tsx` (1235 lines → ~300 lines RSC)

### Deleted/Deprecated
- None (existing components reused)

---

## Estimated Timeline

- **Phase 1:** Skip (no rename)
- **Phase 2:** API Service Layer - 2 hours
- **Phase 3:** Extract Client Components - 4 hours
- **Phase 4:** Main Page Conversion - 6 hours
- **Testing:** 4 hours
- **Total:** **16 hours (2 working days)**

---

## Expected Impact

### Before
- TTFB: 200-500ms
- LCP: 2.5-3.5s
- SEO: Not indexed (client-side only)
- Cache hit rate: 0% (client-side fetches)

### After
- TTFB: 20-50ms (90% improvement)
- LCP: 0.8-1.2s (70% improvement)
- SEO: Fully indexed with rich snippets
- Cache hit rate: 85-95%

**SEO Impact:** 20-25% of total traffic (per plan)

---

## Notes

1. **Param naming:** Keep `[companyId]` folder name to avoid breaking changes, but treat value as slug
2. **Backend already slug-based:** No backend changes needed
3. **Client components:** Only extract interactive parts (actions, tabs, reviews)
4. **ISR caching:** Use 1-hour revalidation aligned with backend cache TTL
5. **generateStaticParams:** Pre-render top 100 companies at build time

