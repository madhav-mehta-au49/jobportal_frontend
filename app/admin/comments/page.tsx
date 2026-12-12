'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { 
  FaEdit, 
  FaTrash, 
  FaEye, 
  FaEyeSlash,
  FaSearch, 
  FaComments,
  FaUser,
  FaCheckCircle,
  FaTimesCircle,
  FaClock
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

interface Comment {
  id: number;
  blog_id: number;
  name: string;
  email: string;
  comment: string;
  approved: boolean;
  ip_address: string;
  created_at: string;
  updated_at: string;
  blog?: {
    id: number;
    title: string;
    slug: string;
  };
}

export default function AdminCommentsPage() {
  const router = useRouter();
  const { token } = useAdminAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalComments, setTotalComments] = useState(0);

  // Fetch comments from API
  const fetchComments = async () => {
    if (!token) return;
    
    try {
      setLoading(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      const queryParams = new URLSearchParams({
        page: currentPage.toString(),
        per_page: '10'
      });

      if (searchTerm) {
        queryParams.append('search', searchTerm);
      }

      if (filterStatus !== 'all') {
        queryParams.append('status', filterStatus);
      }

      const response = await fetch(`${API_URL}/admin/comments?${queryParams}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const data: any = await response.json();
        const commentsData = data.comments || data.data || [];
        setComments(commentsData);
        
        const paginationData = data.pagination;
        if (paginationData) {
          setTotalPages(paginationData.last_page || 1);
          setTotalComments(paginationData.total || 0);
        }
      } else {
        const errorData: any = await response.json();
        toast.error(`Failed to fetch comments: ${errorData.message || 'Unknown error'}`);
      }
    } catch (error) {
      logger.error('Error fetching comments:', error);
      toast.error('Failed to fetch comments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchComments();
    }
  }, [token, currentPage, searchTerm, filterStatus]);

  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [searchTerm, filterStatus]);

  // Handle comment approval/rejection
  const handleApproval = async (commentId: number, approved: boolean) => {
    if (!token) return;

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      const response = await fetch(`${API_URL}/admin/comments/${commentId}/toggle-approval`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ approved }),
      });

      if (response.ok) {
        toast.success(`Comment ${approved ? 'approved' : 'rejected'} successfully`);
        fetchComments();
      } else {
        const errorData: any = await response.json();
        toast.error(`Failed to update comment: ${errorData.message || 'Unknown error'}`);
      }
    } catch (error) {
      logger.error('Error updating comment:', error);
      toast.error('Failed to update comment');
    }
  };

  // Delete comment
  const handleDelete = async (commentId: number) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) return;
    if (!token) return;

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      const response = await fetch(`${API_URL}/admin/comments/${commentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        toast.success('Comment deleted successfully');
        fetchComments();
      } else {
        const errorData: any = await response.json();
        toast.error(`Failed to delete comment: ${errorData.message || 'Unknown error'}`);
      }
    } catch (error) {
      logger.error('Error deleting comment:', error);
      toast.error('Failed to delete comment');
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'N/A';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header Section */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Manage Comments</h1>
            <p className="text-sm text-gray-600 mt-1">{totalComments} total comments</p>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="mt-4 flex items-center gap-4">
          <div className="flex-1 relative">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search comments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Comments</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </div>

      {/* Content */}
      <div className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : comments.length === 0 ? (
          <div className="text-center py-8">
            <FaComments className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No comments found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm || filterStatus !== 'all' 
                ? 'Try adjusting your search or filters.' 
                : 'Comments will appear here when users post them on your blog.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Commenter
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Comment
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Blog Post
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {comments.map((comment) => (
                      <tr key={comment.id} className="hover:bg-gray-50">
                        <td className="px-3 py-4">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-8 w-8">
                              <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                                <FaUser className="h-4 w-4 text-blue-600" />
                              </div>
                            </div>
                            <div className="ml-3">
                              <div className="text-sm font-medium text-gray-900">{comment.name}</div>
                              <div className="text-xs text-gray-500">{comment.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-4">
                          <div className="max-w-xs">
                            <p className="text-sm text-gray-900 break-words">
                              {comment.comment.length > 100 
                                ? `${comment.comment.substring(0, 100)}...` 
                                : comment.comment}
                            </p>
                          </div>
                        </td>
                        <td className="px-3 py-4">
                          <div className="text-sm text-gray-900">
                            {comment.blog?.title || 'N/A'}
                          </div>
                        </td>
                        <td className="px-3 py-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            comment.approved 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {comment.approved ? (
                              <>
                                <FaCheckCircle className="mr-1 h-3 w-3" />
                                Approved
                              </>
                            ) : (
                              <>
                                <FaClock className="mr-1 h-3 w-3" />
                                Pending
                              </>
                            )}
                          </span>
                        </td>
                        <td className="px-3 py-4 text-sm text-gray-500">
                          {formatDate(comment.created_at)}
                        </td>
                        <td className="px-3 py-4 text-right">
                          <div className="flex items-center justify-end space-x-1">
                            {!comment.approved ? (
                              <button
                                onClick={() => handleApproval(comment.id, true)}
                                className="px-2 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700"
                                title="Approve"
                              >
                                <FaCheckCircle className="h-3 w-3" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleApproval(comment.id, false)}
                                className="px-2 py-1 text-xs font-medium text-white bg-yellow-600 rounded hover:bg-yellow-700"
                                title="Unapprove"
                              >
                                <FaEyeSlash className="h-3 w-3" />
                              </button>
                            )}
                            <button
                              onClick={() => handleDelete(comment.id)}
                              className="px-2 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700"
                              title="Delete"
                            >
                              <FaTrash className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Card Layout */}
            <div className="block md:hidden space-y-4 p-4">
              {comments.map((comment) => (
                <div key={comment.id} className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <FaUser className="h-5 w-5 text-blue-600" />
                        </div>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">{comment.name}</div>
                        <div className="text-xs text-gray-500">{comment.email}</div>
                      </div>
                    </div>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      comment.approved 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {comment.approved ? 'Approved' : 'Pending'}
                    </span>
                  </div>
                  
                  <div className="mb-3">
                    <p className="text-sm text-gray-900">{comment.comment}</p>
                  </div>
                  
                  {comment.blog && (
                    <div className="mb-3 text-xs text-gray-500">
                      Blog: {comment.blog.title}
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <div className="text-xs text-gray-500">
                      {formatDate(comment.created_at)}
                    </div>
                    <div className="flex items-center space-x-2">
                      {!comment.approved ? (
                        <button
                          onClick={() => handleApproval(comment.id, true)}
                          className="px-3 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700"
                        >
                          Approve
                        </button>
                      ) : (
                        <button
                          onClick={() => handleApproval(comment.id, false)}
                          className="px-3 py-1 text-xs font-medium text-white bg-yellow-600 rounded hover:bg-yellow-700"
                        >
                          Unapprove
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(comment.id)}
                        className="px-3 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="px-6 py-3 border-t border-gray-200 flex items-center justify-between">
          <div className="text-sm text-gray-700">
            Showing page {currentPage} of {totalPages} ({totalComments} total comments)
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="px-3 py-1 text-sm text-gray-700">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}