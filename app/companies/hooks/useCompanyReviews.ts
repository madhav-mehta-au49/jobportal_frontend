import { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { AxiosError } from 'axios';
import { createAxiosInstance } from '@/app/lib/authErrorHandler';

// Create axios instance using centralized factory (includes error handling interceptors)
const api = createAxiosInstance({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
  contextName: 'useCompanyReviews',
});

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

interface ReviewsResponse {
  status: string;
  data: {
    data: Review[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
}

interface ReviewData {
  rating: number;
  title: string;
  content: string;
  relationship: string;
  is_anonymous: boolean;
}

interface RatingCounts {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
}

export function useCompanyReviews(companyId: string) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [ratingCounts, setRatingCounts] = useState<RatingCounts>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0
  });
  const [pagination, setPagination] = useState<PaginationMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 5,
    total: 0,
    from: null,
    to: null
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);

  const fetchReviews = async (page: number = 1, perPage: number = 5) => {
    try {
      setIsLoading(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      logger.debug(`Fetching reviews for company: ${companyId}, page: ${page}`);
      
      // Headers for authenticated requests (httpOnly cookies sent automatically)
      const headers: any = {
        'Accept': 'application/json'
      };
      
      // Add pagination parameters
      const params = new URLSearchParams({
        page: page.toString(),
        per_page: perPage.toString()
      });
      
      try {
        const response = await api.get(`/companies/${companyId}/reviews?${params}`, { 
          headers,
        });
        logger.debug("Reviews API Response:", response);
        
        if (response.data && response.data.status === 'success') {
          const reviewsData = response.data.data;
          
          // Handle pagination object format
          if (reviewsData.data && Array.isArray(reviewsData.data)) {
            const reviewsList = reviewsData.data as Review[];
            setReviews(reviewsList);
            
            // Set pagination metadata
            setPagination({
              current_page: reviewsData.current_page,
              last_page: reviewsData.last_page,
              per_page: reviewsData.per_page,
              total: reviewsData.total,
              from: reviewsData.from,
              to: reviewsData.to
            });
            
            // For rating calculations, we need all reviews, not just paginated ones
            // So we'll calculate from the total counts returned by the API
            // For now, let's use the current page data for display
            if (reviewsList.length > 0) {
              const sum = reviewsList.reduce((acc: number, review: Review) => acc + review.rating, 0);
              setAverageRating(sum / reviewsList.length);
              
              // Count reviews by rating (1-5) - this is just for current page
              const counts: RatingCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
              reviewsList.forEach((review: Review) => {
                const rating = review.rating as keyof RatingCounts;
                counts[rating] = (counts[rating] || 0) + 1;
              });
              setRatingCounts(counts);
            }
            
            setTotalReviews(reviewsData.total);
          } else {
            // Handle legacy array format
            const reviewsList = Array.isArray(reviewsData) ? reviewsData as Review[] : [];
            setReviews(reviewsList);
            setTotalReviews(reviewsList.length);
          }
        } else {
          logger.error("API returned unsuccessfully:", response);
          setError('Failed to fetch reviews');
        }
      } catch (apiError: any) {
        logger.error("Error fetching reviews:", apiError);
        // Don't set error for 404 (no reviews yet)
        if (apiError.response?.status !== 404) {
          setError(`Failed to fetch reviews: ${apiError.message || 'Unknown error'}`);
        } else {
          // If 404, just set empty reviews
          setReviews([]);
          setTotalReviews(0);
          setPagination(prev => ({ ...prev, total: 0 }));
        }
      }

      setIsLoading(false);
    } catch (err) {
      logger.error('Error in fetchReviews:', err);
      setError('An unexpected error occurred while fetching reviews');
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews(1, 5); // Start with page 1, 5 reviews per page
  }, [companyId]);

  const submitReview = async (reviewData: ReviewData) => {
    try {
      // Configure request headers (httpOnly cookies sent automatically)
      const headers: any = {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      };
      
      logger.debug('Submitting review data:', reviewData);
      logger.debug('Request headers:', headers);
      
      const response = await api.post(
        `/companies/${companyId}/reviews`, 
        reviewData,
        { 
          headers,
          timeout: 30000 // 30 second timeout
        }
      );
      
      logger.debug('Review submission response:', response.data);
      
      // Refresh reviews after submission
      await fetchReviews();
      setShowReviewForm(false);
      
      return response.data;
    } catch (err: any) {
      logger.error('Error submitting review:', err);
      
      // Enhanced error handling
      if (err.response) {
        logger.error('Response error:', err.response.data);
        logger.error('Status code:', err.response.status);
        
        // Throw specific error message
        const errorMessage = err.response.data?.message || 
                           err.response.data?.error || 
                           `Server error (${err.response.status})`;
        throw new Error(errorMessage);
      } else if (err.request) {
        logger.error('Network error:', err.request);
        throw new Error('Network error - please check your connection');
      } else {
        logger.error('Request setup error:', err.message);
        throw new Error('Request failed - please try again');
      }
    }
  };

  const markReviewHelpful = async (reviewId: string, isHelpful: boolean) => {
    try {
      const endpoint = isHelpful ? 'helpful' : 'unhelpful';
      const response = await api.post(
        `/companies/${companyId}/reviews/${reviewId}/${endpoint}`,
        {},
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );
      
      // Update the review in the local state with the actual counts from the backend
      if (response.data.status === 'success' && response.data.data) {
        setReviews(prevReviews => 
          prevReviews.map(review => {
            if (review.id === reviewId) {
              return {
                ...review,
                helpful_count: response.data.data.helpful_count,
                unhelpful_count: response.data.data.unhelpful_count,
                user_vote: isHelpful ? 'helpful' : 'unhelpful'
              };
            }
            return review;
          })
        );
      }
    } catch (err) {
      logger.error('Error marking review as helpful:', err);
      throw err;
    }
  };

  const reportReview = async (reviewId: string, reason: string) => {
    try {
      await api.post(
        `/companies/${companyId}/reviews/${reviewId}/report`,
        { reason },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );
    } catch (err) {
      logger.error('Error reporting review:', err);
      throw err;
    }
  };

  const changePage = (page: number) => {
    fetchReviews(page, pagination.per_page);
  };

  return {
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
    fetchReviews,
    changePage
  };
}