'use client';

import React, { useState, useEffect } from 'react';
import CampusDriveCard from '@/components/CampusDriveCard';
import CampusFilterBar from '@/components/CampusFilterBar';
import { CampusFilters } from '@/types/campus';
import {
  useCampusDrives,
  useSubscribeToDrive,
  useUnsubscribeFromDrive,
} from '@/hooks/campus';

export default function CampusDrivesPage() {
  const [filters, setFilters] = useState<CampusFilters>({});
  const [page, setPage] = useState(1);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    setIsAuthenticated(!!token);
  }, []);

  const { data, isLoading, error, refetch } = useCampusDrives({ ...filters, page, per_page: 20 });
  const subscribeMutation = useSubscribeToDrive();
  const unsubscribeMutation = useUnsubscribeFromDrive();

  const drives = data?.data ?? [];
  const totalPages = data?.meta?.last_page ?? 1;
  const total = data?.meta?.total ?? 0;

  const handleSubscribe = (driveId: number) => subscribeMutation.mutate(driveId);
  const handleUnsubscribe = (driveId: number) => unsubscribeMutation.mutate(driveId);

  const handleFilterChange = (newFilters: CampusFilters) => {
    setFilters(newFilters);
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Campus Recruitment Drives</h1>
          <p className="text-gray-500 mt-2 max-w-2xl">
            Discover upcoming campus placement drives at colleges across India.
            Subscribe to get notified about new drives matching your interests.
          </p>
        </div>

        {/* Filters */}
        <CampusFilterBar onFilterChange={handleFilterChange} />

        {/* Results count */}
        {!isLoading && !error && (
          <p className="text-sm text-gray-500 mb-4">
            Showing {drives.length} of {total} campus {total === 1 ? 'drive' : 'drives'}
          </p>
        )}

        {/* Loading skeleton */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="border border-gray-200 rounded-[var(--radius)] p-4 animate-pulse bg-white">
                <div className="flex justify-between items-start mb-3">
                  <div className="h-5 w-20 bg-gray-200 rounded-[var(--radius-sm)]" />
                  <div className="h-4 w-24 bg-gray-200 rounded-[var(--radius-sm)]" />
                </div>
                <div className="h-5 bg-gray-200 rounded w-3/4 mb-2" />
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-3" />
                <div className="h-4 bg-gray-200 rounded w-2/3 mb-2" />
                <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
                <div className="h-8 bg-gray-200 rounded-[var(--radius-sm)] mt-3" />
              </div>
            ))}
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-[var(--radius)] p-6 text-center">
            <svg className="w-12 h-12 text-red-400 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
            <p className="text-red-700 font-medium mb-1">Unable to load campus drives</p>
            <p className="text-red-500 text-sm mb-4">{error instanceof Error ? error.message : 'Failed to load campus drives'}</p>
            <button
              onClick={() => refetch()}
              className="px-4 py-2 bg-red-100 text-red-700 text-sm rounded-[var(--radius-sm)] hover:bg-red-200 transition-colors font-medium"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Drives Grid */}
        {!isLoading && !error && (
          <>
            {drives.length === 0 ? (
              <div className="text-center py-16 bg-white border border-gray-200 rounded-[var(--radius)]">
                <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <p className="text-gray-400 text-lg font-medium">No campus drives found</p>
                <p className="text-gray-400 text-sm mt-1">
                  Try adjusting your filters or check back later for new drives.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {drives.map((drive) => (
                  <CampusDriveCard
                    key={drive.id}
                    drive={drive}
                    isAuthenticated={isAuthenticated}
                    onSubscribe={handleSubscribe}
                    onUnsubscribe={handleUnsubscribe}
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-3 mt-8">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm disabled:opacity-50 hover:bg-gray-50 transition-colors bg-white font-medium"
                >
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Previous
                  </span>
                </button>
                <span className="text-sm text-gray-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm disabled:opacity-50 hover:bg-gray-50 transition-colors bg-white font-medium"
                >
                  <span className="flex items-center gap-1">
                    Next
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
