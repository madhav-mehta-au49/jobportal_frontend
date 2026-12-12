'use client';

import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { FiBriefcase } from 'react-icons/fi';
import { JobCategory } from '@/app/user/types/jobs';
import { JobListing } from '@/app/user/types/jobs';
import { jobCacheService, CacheKeys } from '@/app/services/cache/jobCacheService';
import CategoryJobsSection from './CategoryJobsSection';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
// Fetch timeout — the endpoint is cached on the backend, but on first load
// after login all requests fire simultaneously, so don't let a slow response
// hold up the section for too long.
const FETCH_TIMEOUT_MS = 15000;
// Max retry attempts when request is aborted or times out
const MAX_RETRIES = 2;

interface JobsByCategorySectionProps {
  maxCategories?: number;
  onCategoryJobClick?: (jobId: number, jobTitle: string, categoryName: string) => void;
}

interface CategoryWithJobsData {
  category: JobCategory;
  jobs: JobListing[];
  totalCount: number;
}

/**
 * Jobs By Category Section for Homepage
 * Fetches ALL data once, caches it (1 hour), and filters on UI side
 * Optimized for performance with both client and server-side caching
 */
export default function JobsByCategorySection({ 
  maxCategories = 6,
  onCategoryJobClick 
}: JobsByCategorySectionProps) {
  const [allData, setAllData] = useState<CategoryWithJobsData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // AbortController ref so we can cancel in-flight requests on unmount
  const abortControllerRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);

  // Filter and limit categories on the client side
  const displayData = useMemo(() => {
    return allData.slice(0, maxCategories);
  }, [allData, maxCategories]);

  useEffect(() => {
    isMountedRef.current = true;
    fetchAllData();
    return () => {
      // Cancel any in-flight request when the component unmounts
      isMountedRef.current = false;
      abortControllerRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchAllData = useCallback(async (retryCount = 0): Promise<void> => {
    try {
      if (!isMountedRef.current) return;
      setLoading(true);
      setError(null);

      // Check cache first
      const cachedData = jobCacheService.get<CategoryWithJobsData[]>(CacheKeys.categories());
      if (cachedData) {
        logger.debug('✅ Using cached category data');
        if (isMountedRef.current) {
          setAllData(cachedData);
          setLoading(false);
        }
        return;
      }

      logger.debug(`🔄 Fetching categories with jobs from ${API_BASE}`);

      // Create a new AbortController for this request so it can still be
      // cancelled on unmount, and wire an AbortSignal.timeout into it for a
      // hard fetch timeout (15s) that triggers the same AbortError retry path.
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const timeoutSignal = AbortSignal.timeout(FETCH_TIMEOUT_MS);
      const handleTimeoutAbort = () => controller.abort();
      timeoutSignal.addEventListener('abort', handleTimeoutAbort);

      let response: Response | null = null;
      try {
        response = await fetch(`${API_BASE}/job-categories/with-jobs?limit=8&jobs_per_category=6`, {
          signal: controller.signal,
        });
      } catch (fetchErr: any) {
        timeoutSignal.removeEventListener('abort', handleTimeoutAbort);
        // If the component unmounted or we manually aborted, bail silently
        if (!isMountedRef.current) return;

        const isAbort = fetchErr?.name === 'AbortError';
        if (isAbort && retryCount < MAX_RETRIES) {
          // Wait 3 seconds then retry — server may have been momentarily congested
          logger.warn(`⚠️ Categories request aborted (attempt ${retryCount + 1}), retrying in 3s...`);
          await new Promise(resolve => setTimeout(resolve, 3000));
          return fetchAllData(retryCount + 1);
        }
        logger.warn('⚠️ Categories fetch failed after retries, showing empty state');
        if (isMountedRef.current) {
          setAllData([]);
          setLoading(false);
        }
        return;
      }
      timeoutSignal.removeEventListener('abort', handleTimeoutAbort);

      if (!isMountedRef.current) return;

      if (!response.ok) {
        logger.warn(`⚠️ API returned ${response.status}, skipping data fetch`);
        setAllData([]);
        setLoading(false);
        return;
      }

      const result = (await response.json()) as { data: CategoryWithJobsData[] };
      const categoriesWithJobs: CategoryWithJobsData[] = result.data || [];

      logger.debug(`✅ Fetched ${categoriesWithJobs.length} categories with jobs from backend`);

      // Cache the result on frontend for 1 hour (backend already caches for 6 hours)
      jobCacheService.set(CacheKeys.categories(), categoriesWithJobs);

      if (isMountedRef.current) {
        setAllData(categoriesWithJobs);
      }

    } catch (err: any) {
      if (!isMountedRef.current) return;
      logger.error('❌ Error fetching category data:', err);
      // Never surface abort/timeout errors to users — just show empty state
      if (err?.name !== 'AbortError') {
        setError('Unable to load job categories. Please refresh the page.');
      }
      setAllData([]);
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  if (loading) {
    return (
      <section className="bg-white py-12 sm:py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8 sm:mb-12">
            <div className="flex items-center justify-center gap-2.5 mb-3">
              <div className="w-10 h-10 bg-gray-200 rounded-lg animate-pulse"></div>
              <div className="h-8 bg-gray-200 rounded w-64 animate-pulse"></div>
            </div>
            <div className="h-6 bg-gray-200 rounded w-96 mx-auto animate-pulse"></div>
          </div>
          <div className="space-y-8 sm:space-y-12">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-48 mb-6"></div>
                <div className="flex gap-3 overflow-hidden">
                  {[1, 2, 3, 4].map((j) => (
                    <div key={j} className="min-w-[240px] sm:min-w-[260px] lg:min-w-[280px] h-48 bg-gray-200 rounded-lg"></div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="bg-white py-12 sm:py-16">
        <div className="container mx-auto px-4 text-center">
          <p className="text-gray-400 text-sm sm:text-base">Job categories are temporarily unavailable. Please try again later.</p>
        </div>
      </section>
    );
  }

  if (displayData.length === 0) {
    return null; // Don't render if no categories
  }

  return (
    <section className="bg-white py-12 sm:py-16">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
          <div className="flex items-center justify-center gap-2.5 mb-3">
            <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-teal-600 rounded-lg flex items-center justify-center">
              <FiBriefcase className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Browse Jobs by Category
            </h2>
          </div>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
            Explore thousands of job opportunities across different industries and find the perfect role for your skills
          </p>
        </div>

        {/* Category Job Sections */}
        <div className="space-y-8 sm:space-y-12">
          {displayData.map((item) => (
            <CategoryJobsSection
              key={item.category.id}
              category={{
                id: item.category.id,
                name: item.category.name,
                slug: item.category.slug,
                description: item.category.description || '',
                icon: item.category.icon,
                color: item.category.color
              }}
              jobs={item.jobs}
              totalJobsCount={item.totalCount}
              onJobClick={onCategoryJobClick}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
