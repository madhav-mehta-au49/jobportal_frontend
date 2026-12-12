'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useCourses } from '@/hooks/useLmsCourses';
import type { LmsCourseFilters } from '@/types/lms';
import CourseFilters from '@/components/lms/CourseFilters';
import CourseGrid from '@/components/lms/CourseGrid';
import Pagination from '@/components/lms/Pagination';
import { SkeletonLoader } from '@/components/LoadingStates';
import { catalogApi } from '@/services/lms';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';

function CoursesContent() {
  const searchParams = useSearchParams();

  // Initialize filters from query params once on mount.
  const [filters, setFilters] = useState<LmsCourseFilters>(() => {
    const sort = searchParams.get('sort') as LmsCourseFilters['sort'];
    const price = searchParams.get('price') as LmsCourseFilters['price'];
    const type = searchParams.get('type') as LmsCourseFilters['type'];
    const page = Number(searchParams.get('page')) || undefined;
    return {
      type: type ?? '',
      level: searchParams.get('level') ?? undefined,
      price: price ?? '',
      q: searchParams.get('q') ?? undefined,
      sort: sort ?? 'newest',
      page,
      per_page: 12,
    };
  });

  useEffect(() => {
    document.title = 'Courses — JobLumin';
  }, []);

  const [bannerUrl, setBannerUrl] = useState('');
  useEffect(() => {
    let active = true;
    catalogApi
      .getSiteSettings()
      .then((s) => {
        if (active) setBannerUrl(s.courses_banner_url || '');
      })
      .catch(() => {
        /* banner is optional */
      });
    return () => {
      active = false;
    };
  }, []);

  const { data, meta, loading, error } = useCourses(filters);

  // Update URL query string (no navigation) so filter state is shareable.
  const handleChange = (next: LmsCourseFilters) => {
    setFilters(next);
    const params = new URLSearchParams();
    if (next.type) params.set('type', next.type);
    if (next.level) params.set('level', next.level);
    if (next.price) params.set('price', next.price);
    if (next.q) params.set('q', next.q);
    if (next.sort && next.sort !== 'newest') params.set('sort', next.sort);
    if (next.page && next.page > 1) params.set('page', String(next.page));
    const qs = params.toString();
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  };

  const handlePageChange = (page: number) => {
    handleChange({ ...filters, page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />

      {/* Courses banner — admin-configurable image (image only, no overlay) */}
      {bannerUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={bannerUrl} alt="Courses banner" className="block h-auto w-full" />
      ) : (
        <div className="h-32 w-full bg-gradient-to-br from-teal-500 to-blue-600 sm:h-40" />
      )}

      <div className="min-h-screen bg-gradient-to-br from-joblumin-bg-light to-white">
        <div className="mx-auto max-w-[1200px] px-5 py-10 lg:py-14">
          <h1 className="text-2xl font-bold text-gray-900 lg:text-3xl">Courses</h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-600 lg:text-base">
            Learn new skills with expert-led courses, live batches and hands-on projects.
          </p>

          <div className="mt-6">
            <CourseFilters value={filters} onChange={handleChange} />
          </div>

          <div className="mt-8">
            {loading && !data.length ? (
              <SkeletonLoader type="card" count={8} />
            ) : error ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
                <p className="text-sm text-red-600">{error.message}</p>
                <button
                  type="button"
                  onClick={() => handleChange({ ...filters })}
                  className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:outline-none"
                >
                  Try again
                </button>
              </div>
            ) : (
              <>
                <CourseGrid
                  courses={data}
                  emptyMessage="No courses match your filters."
                  linkFor={(course) => `/courses/${course.slug}`}
                />
                {meta && (
                  <Pagination meta={meta} onPageChange={handlePageChange} />
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}

export default function CoursesPage() {
  return (
    <Suspense fallback={null}>
      <CoursesContent />
    </Suspense>
  );
}
