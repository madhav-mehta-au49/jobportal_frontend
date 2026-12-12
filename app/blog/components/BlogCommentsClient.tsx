'use client';

import React, { useState } from 'react';
import { logger } from '@/app/lib/logger';
import { MessageCircle } from 'lucide-react';

/**
 * Comment data structure from backend
 */
interface Comment {
  id: number;
  name: string;
  comment: string;
  created_at: string;
}

/**
 * Props for BlogCommentsClient component
 */
interface BlogCommentsClientProps {
  /** Blog post slug for comment submission */
  blogSlug: string;
  /** Initial comments fetched from server */
  initialComments: Comment[];
}

/**
 * Client component for blog comments display and submission
 * 
 * Extracted from server component to handle:
 * - Form state management
 * - Comment submission with validation
 * - Optimistic UI updates
 * 
 * @component
 */
export default function BlogCommentsClient({ blogSlug, initialComments }: BlogCommentsClientProps) {
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [commentForm, setCommentForm] = useState({
    name: '',
    email: '',
    comment: ''
  });
  const [submittingComment, setSubmittingComment] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  /**
   * Format date string to readable format
   */
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  /**
   * Handle comment form submission
   */
  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Reset states
    setSubmitError(null);
    setSubmitSuccess(false);

    // Trim values
    const name = commentForm.name.trim();
    const email = commentForm.email.trim();
    const comment = commentForm.comment.trim();

    // Validation
    if (!name || !email || !comment) {
      setSubmitError('Please fill in all fields');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setSubmitError('Please enter a valid email address');
      return;
    }

    try {
      setSubmittingComment(true);
      setSubmitError(null);
      
      const response = await fetch(`/api/blog/${blogSlug}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, comment }),
      });

      const data = await response.json() as { error?: string; data?: Comment };

      if (response.ok) {
        setSubmitSuccess(true);
        setCommentForm({ name: '', email: '', comment: '' });
        
        // If comment was immediately approved, add to list
        if (data.data) {
          setComments(prev => [...prev, data.data!]);
        }
        
        // Clear success message after 5 seconds
        setTimeout(() => setSubmitSuccess(false), 5000);
      } else {
        setSubmitError(data.error || 'Failed to submit comment');
      }
    } catch (error) {
      logger.error('Error submitting comment:', error);
      setSubmitError('Network error. Please try again.');
    } finally {
      setSubmittingComment(false);
    }
  };

  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8">
      <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <MessageCircle className="w-6 h-6" />
        Comments ({comments.length})
      </h3>

      {/* Existing Comments */}
      {comments.length > 0 ? (
        <div className="space-y-6 mb-8">
          {comments.map((comment) => (
            <div key={comment.id} className="border-b border-gray-200 pb-4 last:border-0">
              <div className="flex items-center gap-2 mb-2">
                <span className="font-semibold text-gray-900">{comment.name}</span>
                <span className="text-gray-500 text-sm">
                  {formatDate(comment.created_at)}
                </span>
              </div>
              <p className="text-gray-700">{comment.comment}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-gray-600 mb-8">No comments yet. Be the first to comment!</p>
      )}

      {/* Comment Form */}
      <div className="border-t border-gray-200 pt-8">
        <h4 className="text-lg font-semibold text-gray-900 mb-4">Leave a Comment</h4>
        
        {/* Success Message */}
        {submitSuccess && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 text-green-800 rounded-xl">
            <p className="font-semibold">✓ Comment submitted successfully!</p>
            <p className="text-sm mt-1">Your comment will be visible after approval.</p>
          </div>
        )}

        {/* Error Message */}
        {submitError && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl">
            <p className="font-semibold">✗ Error</p>
            <p className="text-sm mt-1">{submitError}</p>
          </div>
        )}

        <form onSubmit={handleCommentSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Your Name *"
              value={commentForm.name}
              onChange={(e) => setCommentForm(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
              disabled={submittingComment}
            />
            <input
              type="email"
              placeholder="Your Email *"
              value={commentForm.email}
              onChange={(e) => setCommentForm(prev => ({ ...prev, email: e.target.value }))}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
              disabled={submittingComment}
            />
          </div>
          <textarea
            placeholder="Your Comment *"
            value={commentForm.comment}
            onChange={(e) => setCommentForm(prev => ({ ...prev, comment: e.target.value }))}
            rows={4}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            required
            disabled={submittingComment}
          />
          <button
            type="submit"
            disabled={submittingComment}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submittingComment ? 'Submitting...' : 'Submit Comment'}
          </button>
        </form>
        <p className="text-gray-500 text-sm mt-3">
          * Comments are moderated and will be visible after approval.
        </p>
      </div>
    </div>
  );
}
