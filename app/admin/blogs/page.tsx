'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { 
  FaPlus, 
  FaEdit, 
  FaTrash, 
  FaEye, 
  FaSearch, 
  FaFilter,
  FaDownload,
  FaBlog,
  FaUser,
  FaCalendar,
  FaTags,
  FaImage,
  FaToggleOn,
  FaToggleOff
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

// Force dynamic rendering to avoid SSR issues
export const dynamic = 'force-dynamic';

interface Blog {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featured_image?: string;
  status: 'draft' | 'published' | 'archived';
  author_id: number;
  category_id: number;
  seo_title?: string;
  seo_description?: string;
  views_count: number;
  published_at: string;
  created_at: string;
  updated_at: string;
  author?: {
    id: number;
    name: string;
    email: string;
  };
  category?: {
    id: number;
    name: string;
    slug: string;
  };
  tags?: {
    id: number;
    name: string;
    slug: string;
  }[];
}

interface Author {
  id: number;
  name: string;
  email: string;
}

interface Category {
  id: number;
  name: string;
  slug: string;
}

export default function AdminBlogsPage() {
  const router = useRouter();
  const { token } = useAdminAuth();
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAuthor, setFilterAuthor] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const blogStatuses = ['draft', 'published', 'archived'];

  // Fetch blogs from API
  const fetchBlogs = async () => {
    try {
      setLoading(true);
      
      const queryParams = new URLSearchParams({
        page: currentPage.toString(),
        per_page: '10',
        search: searchTerm,
        author: filterAuthor !== 'all' ? filterAuthor : '',
        category: filterCategory !== 'all' ? filterCategory : '',
        status: filterStatus !== 'all' ? filterStatus : ''
      });
      
      logger.debug('🔍 Filter values:', {
        filterAuthor,
        filterCategory, 
        filterStatus,
        searchTerm
      });
      logger.debug('📊 Query params:', queryParams.toString());

      const response = await fetch(`/api/admin/blogs?${queryParams}`, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch blogs');
      }

      const data: any = await response.json();
      logger.debug('✅ Blogs API Response:', data);
      
      if (data.success) {
        setBlogs(data.data || []);
        setTotalPages(data.pagination?.last_page || 1);
      } else {
        logger.warn('API returned success: false', data);
        setBlogs([]);
      }
    } catch (error: any) {
      logger.error('Error fetching blogs:', error);
      toast.error('Failed to fetch blogs');
      setBlogs([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch authors for filter dropdown
  const fetchAuthors = async () => {
    try {
      const response = await fetch('/api/admin/authors', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include', // Include httpOnly cookies
      });

      if (response.ok) {
        const data: any = await response.json();
        logger.debug('✅ Authors API Response:', data);
        if (data.success && data.data) {
          logger.debug('📋 Authors Data:', data.data);
          setAuthors(data.data);
          return;
        }
      }

      // If authors endpoint fails, try to get admin users
      const usersResponse = await fetch('/api/admin/users?role=admin', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include', // Include httpOnly cookies
      });

      if (usersResponse.ok) {
        const userData: any = await usersResponse.json();
        if (userData.success && userData.data) {
          const authorData = userData.data.users || userData.data;
          setAuthors(authorData.map((user: any) => ({
            id: user.id,
            name: user.name || user.first_name + ' ' + user.last_name,
            email: user.email,
          })));
        }
      }
    } catch (error) {
      logger.error('Error fetching authors:', error);
      setAuthors([]);
    }
  };

  // Fetch categories for filter dropdown
  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/admin/categories?options=true', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data: any = await response.json();
        logger.debug('📁 Categories API Response:', data);
        if (data.success) {
          logger.debug('📋 Categories Data:', data.data);
          setCategories(data.data || []);
        }
      }
    } catch (error) {
      logger.error('Error fetching categories:', error);
    }
  };

  useEffect(() => {
    fetchBlogs();
  }, [currentPage, searchTerm, filterAuthor, filterCategory, filterStatus]);

  useEffect(() => {
    fetchAuthors();
    fetchCategories();
  }, []);

  // Debug effect to log state changes
  useEffect(() => {
    logger.debug('🎯 Authors state updated:', authors);
  }, [authors]);

  useEffect(() => {
    logger.debug('🎯 Categories state updated:', categories);
  }, [categories]);

  // Delete blog
  const handleDelete = async (blogId: number) => {
    if (!confirm('Are you sure you want to delete this blog? This action cannot be undone.')) return;

    try {
      const response = await fetch(`/api/admin/blogs?id=${blogId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete blog');
      }

      toast.success('Blog deleted successfully');
      fetchBlogs(); // Refresh the list
    } catch (error: any) {
      logger.error('Error deleting blog:', error);
      toast.error('Failed to delete blog');
    }
  };

  // Toggle blog status
  const toggleStatus = async (blogId: number, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'published' ? 'draft' : 'published';

      const response = await fetch(`/api/admin/blogs`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ id: blogId, status: newStatus }),
      });

      if (!response.ok) {
        throw new Error('Failed to update blog status');
      }

      toast.success(`Blog ${newStatus === 'published' ? 'published' : 'unpublished'} successfully`);
      fetchBlogs(); // Refresh the list
    } catch (error: any) {
      logger.error('Error updating blog status:', error);
      toast.error('Failed to update blog status');
    }
  };

  // Export blogs data
  const handleExport = () => {
    const csvContent = [
      ['ID', 'Title', 'Author', 'Category', 'Status', 'Views', 'Published At', 'Created At'],
      ...blogs.map(blog => [
        blog.id,
        blog.title || '',
        blog.author?.name || '',
        blog.category?.name || '',
        blog.status || '',
        blog.views_count || 0,
        blog.published_at ? new Date(blog.published_at).toLocaleDateString() : '',
        new Date(blog.created_at).toLocaleDateString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `blogs_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: string) => {
    const statusColors = {
      'published': 'bg-green-100 text-green-800',
      'draft': 'bg-yellow-100 text-yellow-800',
      'archived': 'bg-gray-100 text-gray-800'
    };
    
    return statusColors[status as keyof typeof statusColors] || 'bg-gray-100 text-gray-800';
  };

  const truncateText = (text: string, maxLength: number) => {
    if (!text) return '';
    return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Blogs</h1>
          <p className="text-gray-600">Create, edit, and manage blog posts</p>
        </div>
        <div className="mt-4 sm:mt-0 flex space-x-3">
          <button
            onClick={handleExport}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <FaDownload className="mr-2 h-4 w-4" />
            Export CSV
          </button>
          <button
            onClick={() => router.push('/admin/blogs/add')}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700"
          >
            <FaPlus className="mr-2 h-4 w-4" />
            Create Blog
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search blogs..."
                className="pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500 w-full"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Author</label>
            <select
              value={filterAuthor}
              onChange={(e) => {
                logger.debug('🔄 Author filter changed to:', e.target.value);
                setFilterAuthor(e.target.value);
              }}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500 w-full"
            >
              <option value="all">All Authors</option>
              {authors.map(author => (
                <option key={author.id} value={author.id}>{author.name}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              value={filterCategory}
              onChange={(e) => {
                logger.debug('🔄 Category filter changed to:', e.target.value);
                setFilterCategory(e.target.value);
              }}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500 w-full"
            >
              <option value="all">All Categories</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={filterStatus}
              onChange={(e) => {
                logger.debug('🔄 Status filter changed to:', e.target.value);
                setFilterStatus(e.target.value);
              }}
              className="px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500 w-full"
            >
              <option value="all">All Status</option>
              {blogStatuses.map(status => (
                <option key={status} value={status}>{status.charAt(0).toUpperCase() + status.slice(1)}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Blogs Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
          </div>
        ) : blogs.length === 0 ? (
          <div className="text-center py-8">
            <FaBlog className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No blogs found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm ? 'Try adjusting your search criteria.' : 'Get started by creating your first blog post.'}
            </p>
            <button
              onClick={() => router.push('/admin/blogs/add')}
              className="mt-4 inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700"
            >
              <FaPlus className="mr-2 h-4 w-4" />
              Create Blog
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Blog Post
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Author
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Category & Tags
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Stats
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Published
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {blogs.map((blog) => (
                  <tr key={blog.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-start">
                        {blog.featured_image && (
                          <div className="flex-shrink-0 mr-3">
                            <img
                              className="h-12 w-12 rounded object-cover"
                              src={blog.featured_image}
                              alt={blog.title}
                            />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900">
                            {truncateText(blog.title, 60)}
                          </div>
                          <div className="text-sm text-gray-500 mt-1">
                            {truncateText(blog.excerpt, 100)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-8 w-8">
                          <div className="h-8 w-8 rounded-full bg-teal-100 flex items-center justify-center">
                            <FaUser className="h-4 w-4 text-teal-600" />
                          </div>
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            {blog.author?.name || 'Unknown Author'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {blog.author?.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        <div className="font-medium">
                          {blog.category?.name || 'Uncategorized'}
                        </div>
                        {blog.tags && blog.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {blog.tags.slice(0, 2).map(tag => (
                              <span
                                key={tag.id}
                                className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800"
                              >
                                {tag.name}
                              </span>
                            ))}
                            {blog.tags.length > 2 && (
                              <span className="text-xs text-gray-500">
                                +{blog.tags.length - 2} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(blog.status)}`}>
                          {blog.status.charAt(0).toUpperCase() + blog.status.slice(1)}
                        </span>
                        <button
                          onClick={() => toggleStatus(blog.id, blog.status)}
                          className="ml-2 text-gray-400 hover:text-gray-600"
                          title={`Change to ${blog.status === 'published' ? 'draft' : 'published'}`}
                        >
                          {blog.status === 'published' ? (
                            <FaToggleOn className="h-4 w-4 text-green-500" />
                          ) : (
                            <FaToggleOff className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>{blog.views_count || 0} views</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center">
                        <FaCalendar className="mr-1 h-3 w-3" />
                        {blog.published_at 
                          ? new Date(blog.published_at).toLocaleDateString()
                          : 'Not published'
                        }
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end space-x-2">
                        <button
                          onClick={() => router.push(`/admin/blogs/${blog.id}`)}
                          className="text-indigo-600 hover:text-indigo-900"
                          title="View"
                        >
                          <FaEye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => router.push(`/admin/blogs/${blog.id}/edit`)}
                          className="text-teal-600 hover:text-teal-900"
                          title="Edit"
                        >
                          <FaEdit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(blog.id)}
                          className="text-red-600 hover:text-red-900"
                          title="Delete"
                        >
                          <FaTrash className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <p className="text-sm text-gray-700">
                Showing <span className="font-medium">{((currentPage - 1) * 10) + 1}</span> to{' '}
                <span className="font-medium">{Math.min(currentPage * 10, blogs.length)}</span> of{' '}
                <span className="font-medium">{blogs.length}</span> results
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="px-2 py-1 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                First
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              
              {/* Page numbers */}
              <div className="flex space-x-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNumber;
                  if (totalPages <= 5) {
                    pageNumber = i + 1;
                  } else if (currentPage <= 3) {
                    pageNumber = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNumber = totalPages - 4 + i;
                  } else {
                    pageNumber = currentPage - 2 + i;
                  }
                  
                  return (
                    <button
                      key={pageNumber}
                      onClick={() => setCurrentPage(pageNumber)}
                      className={`px-3 py-2 text-sm font-medium border rounded-md ${
                        currentPage === pageNumber
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'text-gray-700 bg-white border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                })}
              </div>
              
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="px-2 py-1 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Last
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}