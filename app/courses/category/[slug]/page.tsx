'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { BookOpen, FolderOpen } from 'lucide-react';
import { useCourses, useCategories } from '@/hooks/useLmsCourses';
import type { LmsCourseFilters } from '@/types/lms';
import CourseGrid from '@/components/lms/CourseGrid';
import Pagination from '@/components/lms/Pagination';
import JSONLDScript from '@/components/lms/JSONLDScript';
import { SkeletonLoader } from '@/components/LoadingStates';
import Breadcrumb from '@/components/Breadcrumb';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';

export default function CategoryCoursesPage() {
  const { slug } = useParams<{ slug: string }>();
  const [page, setPage] = useState(1);

  const { categories, loading: loadingCategories } = useCategories();
  const { data, meta, loading, error } = useCourses({ category: slug, page, per_page: 12 });

  const category = categories.find((c) => c.slug === slug);

  useEffect(() => {
    document.title = `${category?.name ?? 'Category'} Courses — JobLumin`;
  }, [category?.name]);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  const canonical = `${siteUrl}/courses/category/${slug}`;

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${category?.name ?? slug} Courses`,
    url: canonical,
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Courses', item: `${siteUrl}/courses` },
        { '@type': 'ListItem', position: 3, name: category?.name ?? slug, item: canonical },
      ],
    },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: data.length,
      itemListElement: data.map((course, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${siteUrl}/courses/${course.slug}`,
        name: course.title,
      })),
    },
  };

  const handlePageChange = (next: number) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      <JSONLDScript data={itemList} />

      <div className="min-h-screen bg-gradient-to-br from-joblumin-bg-light to-white">
        <div className="mx-auto max-w-[1200px] px-5 py-10 lg:py-14">
          <div className="mb-6">
            <Breadcrumb
              items={[
                { name: 'Courses', href: '/courses' },
                { name: category?.name ?? slug, current: true },
              ]}
              className="mb-4"
            />
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-blue-600 text-white">
                <FolderOpen className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-joblumin-text-primary lg:text-4xl">
                  {category?.name ?? 'Category'} Courses
                </h1>
                <p className="mt-1 text-sm text-joblumin-text-muted">
                  {meta
                    ? `${meta.total} ${meta.total === 1 ? 'course' : 'courses'} in this category`
                    : 'Browse courses in this category'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8">
            {loadingCategories || (loading && !data.length) ? (
              <SkeletonLoader type="card" count={8} />
            ) : error ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
                <p className="text-sm text-red-600">{error.message}</p>
                <button
                  type="button"
                  onClick={() => handlePageChange(page)}
                  className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:outline-none"
                >
                  Try again
                </button>
              </div>
            ) : (
              <>
                <CourseGrid
                  courses={data}
                  emptyMessage="No courses in this category yet."
                />
                {meta && <Pagination meta={meta} onPageChange={handlePageChange} />}
              </>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
