'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  PlayCircle,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/contexts/AuthContext';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import Breadcrumb from '@/components/Breadcrumb';
import { useMyCourses } from '@/hooks/useLmsCourses';
import MyCourseCard from '@/components/lms/MyCourseCard';
import { SectionLoading } from '@/components/LoadingStates';

function PageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-teal-600" />
        <p className="text-gray-600">Loading your courses...</p>
      </div>
    </div>
  );
}

type FilterKey = 'all' | 'active' | 'completed' | 'expired';

const FILTER_OPTIONS: { value: FilterKey; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'expired', label: 'Expired' },
];

export default function MyCoursesPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const { courses, loading, error, refetch } = useMyCourses();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthLoading, isAuthenticated, router]);

  const stats = useMemo(() => {
    const inProgress = courses.filter(
      (e) => e.status === 'active' && e.progress_percent < 100
    ).length;
    const completed = courses.filter(
      (e) => e.progress_percent >= 100 || e.status === 'completed'
    ).length;
    const certificates = courses.filter((e) => e.progress_percent >= 100).length;
    return { inProgress, completed, certificates, total: courses.length };
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const query = search.trim().toLowerCase();
    return courses.filter((e) => {
      if (filter === 'active' && !(e.status === 'active' && e.progress_percent < 100)) {
        return false;
      }
      if (filter === 'completed' && !(e.progress_percent >= 100 || e.status === 'completed')) {
        return false;
      }
      if (filter === 'expired' && e.status !== 'expired') {
        return false;
      }
      if (query && !(e.course?.title ?? '').toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }, [courses, filter, search]);

  if (isAuthLoading || !isAuthenticated) {
    return <PageSpinner />;
  }

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <div className="min-h-screen bg-[#F8F9FF]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <Breadcrumb
            className="mb-4"
            items={[{ name: 'My Courses', current: true }]}
          />

          {/* Header block */}
          <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#00685F]">
                My Learning
              </p>
              <h1 className="mt-1 text-3xl font-extrabold text-[#121C28]">My Courses</h1>
              <p className="mt-1 text-sm text-[#3D4947]">Continue where you left off. <a href="/my-courses/purchases" class="ml-2 inline-flex items-center gap-1 text-xs font-semibold text-[#00685F] hover:underline">View purchase history</a></p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search courses..."
                  aria-label="Search courses"
                  className="w-full rounded-lg border border-[#BCC9C6] bg-white py-2 pl-9 pr-8 text-sm text-[#121C28] placeholder:text-gray-400 focus:border-[#00685F] focus:outline-none focus:ring-2 focus:ring-teal-500/30 sm:w-64"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2 -translate-y-1/2 text-gray-400 transition-colors hover:text-gray-600"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as FilterKey)}
                aria-label="Filter courses"
                className="rounded-lg border border-[#BCC9C6] bg-white px-3 py-2 text-sm font-medium text-[#121C28] focus:border-[#00685F] focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              >
                {FILTER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <SectionLoading message="Loading your courses..." />
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
              <p className="text-sm text-red-700">{error.message}</p>
              <button
                type="button"
                onClick={refetch}
                className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
              >
                Try Again
              </button>
            </div>
          ) : courses.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-[#BCC9C6] bg-white px-6 py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#00685F]/10">
                <GraduationCap className="h-8 w-8 text-[#00685F]" aria-hidden="true" />
              </div>
              <h2 className="mt-5 text-lg font-bold text-[#121C28]">No courses yet</h2>
              <p className="mt-1 max-w-sm text-sm text-[#3D4947]">
                You haven&apos;t enrolled in any courses. Explore the catalog and start learning.
              </p>
              <Link
                href="/courses"
                className="mt-6 inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-teal-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
              >
                Explore Courses
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <>
              {/* Stats row */}
              <div className="mb-8 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                <div className="flex items-center gap-4 rounded-xl border border-[#BCC9C6] bg-white p-5 shadow-sm">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00685F]/10">
                    <PlayCircle className="h-5 w-5 text-[#00685F]" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-[#121C28]">{stats.inProgress}</p>
                    <p className="text-sm font-medium text-[#3D4947]">In Progress</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-[#BCC9C6] bg-white p-5 shadow-sm">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00685F]/10">
                    <CheckCircle2 className="h-5 w-5 text-[#00685F]" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-[#121C28]">{stats.completed}</p>
                    <p className="text-sm font-medium text-[#3D4947]">Completed</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-[#BCC9C6] bg-white p-5 shadow-sm">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00685F]/10">
                    <Award className="h-5 w-5 text-[#00685F]" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-[#121C28]">{stats.certificates}</p>
                    <p className="text-sm font-medium text-[#3D4947]">Certificates</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-[#BCC9C6] bg-white p-5 shadow-sm">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#00685F]/10">
                    <BookOpen className="h-5 w-5 text-[#00685F]" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-[#121C28]">{stats.total}</p>
                    <p className="text-sm font-medium text-[#3D4947]">Total Courses</p>
                  </div>
                </div>
              </div>

              {/* Courses grid */}
              {filteredCourses.length === 0 ? (
                <div className="flex flex-col items-center rounded-xl border border-dashed border-[#BCC9C6] bg-white px-6 py-14 text-center">
                  <BookOpen className="mb-3 h-10 w-10 text-[#BCC9C6]" aria-hidden="true" />
                  <p className="text-sm font-medium text-[#3D4947]">
                    No courses match your current search or filter.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredCourses.map((enrollment) => (
                    <MyCourseCard key={enrollment.enrollment_id} enrollment={enrollment} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Footer />
    </>
  );
}