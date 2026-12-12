// Featured Jobs Page
// This page lists all featured jobs using the project theme and existing components.
// TODO: Implement fetching featured jobs from thebackend API and display them with pagination and filters.
"use client"
import React from 'react';
import Link from 'next/link';
import { FiStar, FiMapPin, FiBriefcase, FiArrowLeft, FiArrowRight } from 'react-icons/fi';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import JobCardFeatured from '@/app/user/components/jobs/JobCardFeatured';
import type { JobListing } from '@/app/user/types/jobs';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';

const PAGE_SIZE = 8;

const FeaturedJobsPage = async ({ searchParams }: { searchParams: { page?: string; search?: string } }) => {
  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  const page = searchParams.page || '1';
  const search = searchParams.search || '';

  let jobs: JobListing[] = [];
  let totalPages = 1;
  let error = null;

  try {
    const res = await fetch(`${API_BASE}/jobs/featured?page=${page}&search=${encodeURIComponent(search)}`);
    if (!res.ok) throw new Error('Failed to fetch featured jobs');
    const data = await res.json();
    jobs = Array.isArray(data.data) ? data.data : [];
    totalPages = typeof data.last_page === 'number' ? data.last_page : 1;
  } catch (e) {
    error = e.message;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <EmployeeHeader />
      <SubHeader />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-teal-700 mb-8">Featured Jobs</h1>
        {error ? (
          <div className="text-center py-10 text-red-500">{error}</div>
        ) : jobs.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500">No featured jobs to display yet.</div>
        ) : (
          <>
            <div className="flex flex-wrap justify-center gap-6 mb-8">
              {jobs.map(job => (
                <JobCardFeatured key={job.id} job={job} />
              ))}
            </div>
            {/* Pagination */}
            <div className="flex justify-center items-center gap-2">
              <Link
                href={`/jobs/featured?page=${Math.max(1, parseInt(page) - 1)}&search=${encodeURIComponent(search)}`}
                className="px-3 py-1 rounded border bg-white disabled:opacity-50"
              >
                <FiArrowLeft />
              </Link>
              <span className="px-2 text-sm">Page {page} of {totalPages}</span>
              <Link
                href={`/jobs/featured?page=${Math.min(totalPages, parseInt(page) + 1)}&search=${encodeURIComponent(search)}`}
                className="px-3 py-1 rounded border bg-white disabled:opacity-50"
              >
                <FiArrowRight />
              </Link>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default FeaturedJobsPage;
