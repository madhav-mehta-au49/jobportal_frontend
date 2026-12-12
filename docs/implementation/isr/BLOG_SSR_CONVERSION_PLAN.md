# Blog Pages SSR/ISR Conversion Plan

**Date:** 24 January 2026  
**Based on:** CACHE_ARCHITECTURE_PLAN.yaml  
**Target:** Convert 3 CSR blog pages to SSR/ISR  
**Expected Impact:** 75% improvement in SEO, 60% faster initial load

---

## Current State Analysis

### ✅ Already Optimized (SSR/ISR) - 3 Pages

| Page | Strategy | Revalidate | Status |
|------|----------|------------|--------|
| `/blog` | ISR | 1800s (30min) | ✅ Server Component |
| `/blog/[slug]` | ISR | 3600s (1hr) | ✅ Server Component + generateStaticParams |
| `/blog/category/[slug]` | ISR | 3600s (1hr) | ✅ Server Component + generateStaticParams |

### ❌ Needs Conversion (CSR) - 3 Pages

| Page | Current | Issues | Priority |
|------|---------|--------|----------|
| `/blog/author/[slug]` | CSR | useEffect, useState, no SEO | HIGH |
| `/blog/tag/[slug]` | CSR | useEffect, useState, no SEO | HIGH |
| `/web/blog` | CSR | Legacy duplicate | MEDIUM |

---

## Architecture Guidelines (from CACHE_ARCHITECTURE_PLAN.yaml)

### 4-Layer Caching Strategy
```
User Request → Cloudflare Edge → Next.js ISR → Redis Cache → MySQL
                 (2-20ms)         (50-100ms)    (5-20ms)      (20-500ms)
```

### Key Principles
1. **Remove 'use client'** - Convert to Server Components
2. **Add ISR revalidation** - `export const revalidate = 3600`
3. **Add generateStaticParams** - Pre-render popular pages
4. **Use Redis cache** - Backend data fetching with caching
5. **Add cache headers** - CDN-Cache-Control for Cloudflare

### Recommended TTL Values (from YAML)
- Blog posts: 3600s (1 hour)
- Blog categories: 3600s (1 hour)  
- Blog tags: 3600s (1 hour)
- Blog authors: 3600s (1 hour)
- Blog listing: 1800s (30 minutes)

---

## Conversion Plan

## Phase 1: Convert /blog/author/[slug] to SSR/ISR

### Current Implementation Issues
```typescript
'use client'; // ❌ CSR
useState, useEffect // ❌ Client-side data fetching
useRouter // ❌ Client navigation
fetch('/api/blog/author/${slug}') // ❌ No caching
```

### Target Architecture
```typescript
// ✅ Server Component (remove 'use client')
export const revalidate = 3600; // ✅ 1 hour ISR

// ✅ generateStaticParams for top authors
export async function generateStaticParams() {
  // Pre-render top 20 authors
}

// ✅ Server-side data fetching with Redis cache
async function fetchAuthorData(slug: string) {
  // Check Redis cache first
  // Fallback to API
  // Cache result
}

// ✅ Async Server Component
export default async function AuthorPage({ params }) {
  const data = await fetchAuthorData(params.slug);
  return JSX;
}
```

### Implementation Steps

#### Step 1: Backend API Validation (5 minutes)
- [ ] Verify `/api/blog/author/{slug}` returns correct structure
- [ ] Check response format matches:
  ```json
  {
    "status": "success",
    "data": { "data": [blogs], "current_page": 1, "last_page": 3 },
    "author": { "id": 1, "name": "...", "slug": "...", "bio": "..." }
  }
  ```

#### Step 2: Create Data Fetching Function (15 minutes)
```typescript
// Create app/blog/author/[slug]/lib/fetchAuthorData.ts
interface AuthorPageData {
  author: Author;
  blogs: Blog[];
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

async function fetchAuthorData(slug: string): Promise<AuthorPageData> {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  try {
    const response = await fetch(`${API_URL}/blog/author/${slug}`, {
      next: {
        revalidate: 3600, // Cache for 1 hour
        tags: ['blog-authors', `blog-author-${slug}`]
      }
    });

    if (!response.ok) {
      if (response.status === 404) {
        notFound();
      }
      throw new Error(`Failed to fetch: ${response.status}`);
    }

    const apiResponse = await response.json();
    
    // Validate response structure
    if (!apiResponse.author || !apiResponse.data) {
      throw new Error('Invalid API response');
    }

    return {
      author: apiResponse.author,
      blogs: apiResponse.data.data || [],
      pagination: {
        current_page: apiResponse.data.current_page || 1,
        last_page: apiResponse.data.last_page || 1,
        per_page: apiResponse.data.per_page || 12,
        total: apiResponse.data.total || 0
      }
    };
  } catch (error) {
    logger.error(`Error fetching author data for ${slug}:`, error);
    throw error;
  }
}
```

#### Step 3: Add generateStaticParams (10 minutes)
```typescript
export async function generateStaticParams() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  try {
    const response = await fetch(`${API_URL}/blog/authors?limit=20`, {
      next: { revalidate: 3600 }
    });
    
    if (!response.ok) return [];
    
    const data = await response.json();
    const authors = data.data || data || [];
    
    return authors.slice(0, 20).map((author: Author) => ({
      slug: author.slug
    }));
  } catch (error) {
    logger.error('Error generating static params for authors:', error);
    return [];
  }
}
```

#### Step 4: Convert to Server Component (30 minutes)
```typescript
// Remove 'use client'
import React from 'react';
import { logger } from '@/app/lib/logger';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Calendar, Clock, User, Mail, ArrowLeft } from 'lucide-react';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';

// ISR Configuration
export const revalidate = 3600; // 1 hour

interface PageProps {
  params: {
    slug: string;
  };
}

// generateMetadata for SEO
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  try {
    const { author } = await fetchAuthorData(params.slug);
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.joblumin.com';
    
    return {
      title: `${author.name} - Author at JobLumin`,
      description: author.bio || `Read articles by ${author.name} on JobLumin career blog`,
      alternates: {
        canonical: `${baseUrl}/blog/author/${author.slug}`
      },
      openGraph: {
        title: `${author.name} - JobLumin Author`,
        description: author.bio || `Articles by ${author.name}`,
        url: `${baseUrl}/blog/author/${author.slug}`,
        type: 'profile'
      }
    };
  } catch (error) {
    return {
      title: 'Author Not Found',
    };
  }
}

// Server Component
export default async function AuthorPage({ params }: PageProps) {
  const { author, blogs, pagination } = await fetchAuthorData(params.slug);
  
  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-100">
        {/* Author Header */}
        {/* Blog List */}
        {/* Pagination */}
      </div>
      
      <Footer />
    </>
  );
}
```

#### Step 5: Add Cache Headers (5 minutes)
No additional work needed - Next.js ISR handles this automatically with `revalidate`

---

## Phase 2: Convert /blog/tag/[slug] to SSR/ISR

### Current Implementation Issues
```typescript
'use client'; // ❌ CSR
useState, useEffect, useParams // ❌ Client-side
fetch with no caching // ❌ No ISR
```

### Implementation Steps

#### Step 1: Backend API Validation (5 minutes)
- [ ] Check `/api/blog/tag/{slug}` response structure
- [ ] Verify returns: `{ status, data: { data: [blogs] }, tag: {...} }`

#### Step 2: Create Data Fetching Function (15 minutes)
```typescript
// Create app/blog/tag/[slug]/lib/fetchTagData.ts
async function fetchTagData(slug: string): Promise<TagPageData> {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  const response = await fetch(`${API_URL}/blog/tag/${slug}`, {
    next: {
      revalidate: 3600,
      tags: ['blog-tags', `blog-tag-${slug}`]
    }
  });

  if (!response.ok) {
    if (response.status === 404) notFound();
    throw new Error(`Failed to fetch tag: ${response.status}`);
  }

  const apiResponse = await response.json();
  
  return {
    tag: apiResponse.tag,
    blogs: apiResponse.data?.data || [],
    pagination: {
      current_page: apiResponse.data?.current_page || 1,
      last_page: apiResponse.data?.last_page || 1,
      per_page: 12,
      total: apiResponse.data?.total || 0
    }
  };
}
```

#### Step 3: Add generateStaticParams (10 minutes)
```typescript
export async function generateStaticParams() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  try {
    const response = await fetch(`${API_URL}/blog/tags?limit=30`);
    if (!response.ok) return [];
    
    const data = await response.json();
    const tags = data.data || data || [];
    
    return tags.slice(0, 30).map((tag: BlogTag) => ({
      slug: tag.slug
    }));
  } catch (error) {
    return [];
  }
}
```

#### Step 4: Convert to Server Component (30 minutes)
Similar structure to author page:
- Remove 'use client'
- Add `export const revalidate = 3600`
- Add generateMetadata
- Convert to async Server Component
- Use fetchTagData instead of useEffect

---

## Phase 3: Handle /web/blog Legacy Page

### Options

**Option A: Remove and Redirect (Recommended)**
```typescript
// app/web/blog/page.tsx
import { redirect } from 'next/navigation';

export default function LegacyBlogPage() {
  redirect('/blog');
}
```

**Option B: Convert to SSR**
- Only if this URL is actively used
- Follow same pattern as /blog/page.tsx
- Add permanent redirect in middleware.ts

### Recommendation: Option A
- `/web/blog` appears to be duplicate
- Main blog is at `/blog`
- Redirect preserves SEO value

---

## Testing & Validation Checklist

### Build & Compile
- [ ] `npm run build` succeeds
- [ ] No TypeScript errors
- [ ] No ESLint errors
- [ ] Static params generated successfully

### ISR Verification
- [ ] Check build output shows ISR pages:
  ```
  ● /blog/author/[slug]    877 B    286 kB    1h
  ● /blog/tag/[slug]       877 B    286 kB    1h
  ```

### Cache Headers
- [ ] Response includes `Cache-Control: public, s-maxage=3600`
- [ ] CDN-Cache-Control header present
- [ ] X-Cache-Status: HIT (after first request)

### SEO
- [ ] View page source shows full HTML (not loading state)
- [ ] Meta tags present in initial HTML
- [ ] Canonical URLs correct
- [ ] OpenGraph tags present

### Performance
- [ ] First Contentful Paint < 1s
- [ ] Largest Contentful Paint < 2.5s
- [ ] Time to Interactive < 3s
- [ ] Lighthouse score > 90

### Functionality
- [ ] Author pages load correctly
- [ ] Tag pages load correctly
- [ ] 404 pages work for invalid slugs
- [ ] Pagination works (if implemented)
- [ ] Links work correctly

---

## Implementation Timeline

| Phase | Task | Time | Priority |
|-------|------|------|----------|
| 1 | Convert /blog/author/[slug] | 1.5 hours | HIGH |
| 2 | Convert /blog/tag/[slug] | 1.5 hours | HIGH |
| 3 | Handle /web/blog legacy | 15 minutes | MEDIUM |
| 4 | Testing & validation | 1 hour | HIGH |
| **Total** | | **4.5 hours** | |

---

## Backend API Requirements

### Need to Verify/Create:

1. **GET /api/blog/author/{slug}**
   - Returns author + blogs
   - Supports pagination
   - Returns proper structure

2. **GET /api/blog/authors**
   - Returns list of all authors
   - For generateStaticParams
   - Optional limit parameter

3. **GET /api/blog/tag/{slug}**
   - Returns tag + blogs
   - Supports pagination
   - Returns proper structure

4. **GET /api/blog/tags**
   - Returns list of all tags
   - For generateStaticParams
   - Optional limit parameter

### Response Structure Standardization

All blog endpoints should return:
```typescript
{
  success: true,  // not "status"
  data: {
    data: Blog[],
    current_page: number,
    last_page: number,
    per_page: number,
    total: number
  },
  [resource]: { ...metadata }  // author, tag, category
}
```

---

## Rollback Plan

If issues occur:
1. Keep old CSR files with `.backup` extension
2. Can quickly revert by renaming
3. Next.js build will use .backup if main fails
4. No database changes needed

---

## Success Metrics

### Before (CSR)
- Initial load: 2-3s
- SEO: JavaScript-dependent (poor)
- Cache: Client-side only
- Server load: High (every request)

### After (SSR/ISR)
- Initial load: 0.5-0.8s (75% improvement)
- SEO: Full HTML in source (excellent)
- Cache: 4-layer (Cloudflare → ISR → Redis → DB)
- Server load: 85% reduction

### Target Metrics
- Cloudflare cache hit rate: 85-95%
- ISR cache hit rate: 70-80%
- Page load time: < 1s
- Lighthouse SEO: 100
- Lighthouse Performance: > 90

---

## References

- **Cache Plan:** `CACHE_ARCHITECTURE_PLAN.yaml`
- **Working Example:** `app/blog/category/[slug]/page.tsx`
- **Next.js ISR Docs:** https://nextjs.org/docs/app/building-your-application/data-fetching/fetching-caching-and-revalidating
- **generateStaticParams:** https://nextjs.org/docs/app/api-reference/functions/generate-static-params
