import React, { useState } from 'react';
import { logger } from '@/app/lib/logger';
import { StarIcon, ThumbsUpIcon, ThumbsDownIcon, FlagIcon } from 'lucide-react';
import Image from 'next/image';
import Pagination from '@/app/components/ui/Pagination';

interface Review {
  id: string;
  user: {
    id: string;
    name: string;
    avatar?: string;
  } | null;
  rating: number;
  title: string;
  content: string;
  relationship: string;
  created_at: string;
  is_anonymous: boolean;
  helpful_count: number;
  unhelpful_count: number;
  user_vote: 'helpful' | 'unhelpful' | null;
}

interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

interface CompanyReviewsProps {
  reviews: Review[];
  averageRating: number;
  totalReviews: number;
  ratingCounts: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
  pagination: PaginationMeta;
  isAuthenticated: boolean;
  onAddReview: () => void;
  onMarkHelpful: (reviewId: string, isHelpful: boolean) => Promise<void>;
  onReportReview: (reviewId: string, reason: string) => Promise<void>;
  onPageChange: (page: number) => void;
}

export const CompanyReviews: React.FC<CompanyReviewsProps> = ({
  reviews,
  averageRating,
  totalReviews,
  ratingCounts,
  pagination,
  isAuthenticated,
  onAddReview,
  onMarkHelpful,
  onReportReview,
  onPageChange
}) => {
  const [loadingVotes, setLoadingVotes] = useState<Set<string>>(new Set());
  const [reportingReview, setReportingReview] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');

  // Handle voting for helpful/unhelpful
  const handleVote = async (reviewId: string, isHelpful: boolean) => {
    if (!isAuthenticated) {
      alert('Please sign in to vote on reviews');
      return;
    }

    const review = reviews.find(r => r.id === reviewId);
    if (!review) return;

    // Check if user is trying to vote the same way they already voted
    if (review.user_vote === (isHelpful ? 'helpful' : 'unhelpful')) {
      alert(`You have already marked this review as ${isHelpful ? 'helpful' : 'not helpful'}`);
      return;
    }

    setLoadingVotes(prev => new Set(prev).add(reviewId));
    try {
      await onMarkHelpful(reviewId, isHelpful);
    } catch (error: any) {
      logger.error('Error voting on review:', error);
      // Check if it's a specific error about already voting
      if (error.response?.data?.message?.includes('already marked')) {
        alert(error.response.data.message);
      } else {
        alert('Failed to record your vote. Please try again.');
      }
    } finally {
      setLoadingVotes(prev => {
        const newSet = new Set(prev);
        newSet.delete(reviewId);
        return newSet;
      });
    }
  };

  // Handle report review
  const handleReport = async (reviewId: string) => {
    if (!isAuthenticated) {
      alert('Please sign in to report reviews');
      return;
    }

    if (!reportReason.trim()) {
      alert('Please provide a reason for reporting this review');
      return;
    }

    try {
      await onReportReview(reviewId, reportReason);
      setReportingReview(null);
      setReportReason('');
      alert('Review reported successfully');
    } catch (error) {
      logger.error('Error reporting review:', error);
      alert('Failed to report review. Please try again.');
    }
  };

  // Calculate rating percentages
  const ratingPercentages = {
    5: (ratingCounts[5] / totalReviews) * 100,
    4: (ratingCounts[4] / totalReviews) * 100,
    3: (ratingCounts[3] / totalReviews) * 100,
    2: (ratingCounts[2] / totalReviews) * 100,
    1: (ratingCounts[1] / totalReviews) * 100,
  };

  // Filter reviews
  // Since we're using pagination, we'll display all reviews from the current page
  const displayedReviews = reviews;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden border border-gray-100 dark:border-gray-700">
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-4 flex items-center">
          <StarIcon className="mr-2 h-5 w-5 text-yellow-500" />
          Company Reviews
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Rating Summary */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <div className="flex flex-col items-center">
              <div className="text-4xl font-bold text-gray-900 dark:text-white mb-1">
                {averageRating.toFixed(1)}
              </div>
              <div className="flex mb-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <StarIcon
                    key={star}
                    className={`h-5 w-5 ${star <= Math.round(averageRating)
                        ? 'text-yellow-400'
                        : 'text-gray-300 dark:text-gray-600'
                      }`}
                    fill={star <= Math.round(averageRating) ? 'currentColor' : 'none'}
                  />
                ))}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                Based on {totalReviews} reviews
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {[5, 4, 3, 2, 1].map((rating) => (
                <div key={rating} className="flex items-center">
                  <div className="w-8 text-sm text-gray-600 dark:text-gray-400">
                    {rating} <StarIcon className="inline-block h-3 w-3 text-yellow-400" />
                  </div>
                  <div className="flex-1 h-2 mx-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-yellow-400"
                      style={{ width: `${ratingPercentages[rating as keyof typeof ratingPercentages]}%` }}
                    ></div>
                  </div>
                  <div className="w-8 text-xs text-gray-500 dark:text-gray-400 text-right">
                    {ratingCounts[rating as keyof typeof ratingCounts]}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add Review CTA */}
          <div className="md:col-span-2 bg-teal-50 dark:bg-teal-900/30 rounded-lg p-6 flex flex-col justify-center">
            <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Share your experience
            </h4>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              Help others make informed decisions by sharing your experience with this company.
            </p>
            <button
              onClick={onAddReview}
              className={`px-4 py-2 rounded-md text-white font-medium ${isAuthenticated
                  ? 'bg-teal-600 hover:bg-teal-700'
                  : 'bg-gray-400 cursor-not-allowed'
                } transition-colors w-full md:w-auto self-start`}
              disabled={!isAuthenticated}
            >
              Write a Review
            </button>
            {!isAuthenticated && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Please sign in to write a review
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Reviews List */}
      <div className="divide-y divide-gray-200 dark:divide-gray-700">
        {displayedReviews.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-gray-500 dark:text-gray-400">
              No reviews found.
            </p>
          </div>
        ) : (
          displayedReviews.map((review) => (
            <div key={review.id} className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center">
                  {!review.is_anonymous ? (
                    <>
                      <div className="h-10 w-10 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-600 mr-3">
                        {review.user && review.user.avatar ? (
                          <Image
                            src={review.user.avatar}
                            alt={review.user?.name || 'User avatar'}
                            width={40}
                            height={40}
                            className="object-cover w-full h-full"
                          />
                        ) : (
                          // fallback avatar or initials
                          <span className="flex items-center justify-center h-full w-full text-gray-500">
                            {review.user ? review.user.name[0] : "?"}
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white">
                          {review.user?.name || 'Anonymous'}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {review.relationship}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="h-10 w-10 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-600 mr-3 flex items-center justify-center">
                        <svg className="h-6 w-6 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white">
                          Anonymous
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {review.relationship}
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {formatDate(review.created_at)}
                </div>
              </div>

              <div className="mb-2">
                <div className="flex items-center mb-1">
                  <div className="flex mr-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <StarIcon
                        key={star}
                        className={`h-4 w-4 ${star <= review.rating
                            ? 'text-yellow-400'
                            : 'text-gray-300 dark:text-gray-600'
                          }`}
                        fill={star <= review.rating ? 'currentColor' : 'none'}
                      />
                    ))}
                  </div>
                  <h4 className="font-medium text-gray-900 dark:text-white">
                    {review.title}
                  </h4>
                </div>
                <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line">
                  {review.content}
                </p>
              </div>

              <div className="flex items-center justify-between mt-4">
                <div className="flex items-center space-x-4">
                  <button 
                    onClick={() => handleVote(review.id, true)}
                    disabled={loadingVotes.has(review.id) || review.user_vote === 'helpful'}
                    className={`flex items-center text-sm transition-colors ${
                      review.user_vote === 'helpful'
                        ? 'text-green-600 dark:text-green-400 font-medium'
                        : 'text-gray-500 dark:text-gray-400 hover:text-green-600 dark:hover:text-green-400'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <ThumbsUpIcon className="h-4 w-4 mr-1" />
                    <span>
                      {loadingVotes.has(review.id) && review.user_vote !== 'helpful' ? 'Loading...' : `Helpful (${review.helpful_count})`}
                      {review.user_vote === 'helpful' && ' ✓'}
                    </span>
                  </button>
                  <button 
                    onClick={() => handleVote(review.id, false)}
                    disabled={loadingVotes.has(review.id) || review.user_vote === 'unhelpful'}
                    className={`flex items-center text-sm transition-colors ${
                      review.user_vote === 'unhelpful'
                        ? 'text-red-600 dark:text-red-400 font-medium'
                        : 'text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <ThumbsDownIcon className="h-4 w-4 mr-1" />
                    <span>
                      {loadingVotes.has(review.id) && review.user_vote !== 'unhelpful' ? 'Loading...' : `Not Helpful (${review.unhelpful_count})`}
                      {review.user_vote === 'unhelpful' && ' ✓'}
                    </span>
                  </button>
                </div>
                <button 
                  onClick={() => setReportingReview(review.id)}
                  disabled={!isAuthenticated}
                  className="flex items-center text-sm text-gray-500 dark:text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FlagIcon className="h-4 w-4 mr-1" />
                  <span>Report</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {pagination.last_page > 1 && (
        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            {/* Results Summary */}
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Showing {pagination.from || 0} to {pagination.to || 0} of {pagination.total} reviews
              (Page {pagination.current_page} of {pagination.last_page})
            </div>
            
            {/* Pagination Component */}
            <Pagination
              currentPage={pagination.current_page}
              totalPages={pagination.last_page}
              onPageChange={onPageChange}
            />
          </div>
        </div>
      )}

      {/* Report Review Modal */}
      {reportingReview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg max-w-md w-full mx-4">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
              Report Review
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Please provide a reason for reporting this review:
            </p>
            <textarea
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              rows={4}
              placeholder="Describe why you're reporting this review..."
            />
            <div className="flex justify-end space-x-3 mt-4">
              <button
                onClick={() => {
                  setReportingReview(null);
                  setReportReason('');
                }}
                className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReport(reportingReview)}
                disabled={!reportReason.trim()}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
