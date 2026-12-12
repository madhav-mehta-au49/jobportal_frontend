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

/**
 * Client wrapper for company reviews section
 * Handles reviews state, form display, and user interactions
 */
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
    error,
    showReviewForm,
    setShowReviewForm,
    submitReview,
    markReviewHelpful,
    reportReview,
    changePage,
  } = useCompanyReviews(companySlug);

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-4/6"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8">
        <div className="text-center text-red-600 dark:text-red-400">
          <p className="font-semibold mb-2">Failed to load reviews</p>
          <p className="text-sm text-gray-600 dark:text-gray-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
      {showReviewForm ? (
        <div className="p-6 sm:p-8">
          <ReviewForm
            companyId={companySlug}
            companyName={companyName}
            onSubmit={submitReview}
            onCancel={() => setShowReviewForm(false)}
          />
        </div>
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
    </div>
  );
}
