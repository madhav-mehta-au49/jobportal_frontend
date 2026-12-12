'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import Image from 'next/image';
import { Search, Filter, Grid, List, ChevronLeft, ChevronRight } from 'lucide-react';
import { Blog, BlogCategory, BlogTag, BlogListResponse } from '../types';

interface BlogListingClientProps {
  initialBlogs: Blog[];
  initialCategories: BlogCategory[];
  initialTags: BlogTag[];
  initialMeta: {
    currentPage: number;
    totalPages: number;
    perPage: number;
    total: number;
  };
}

export default function BlogListingClient({ 
  initialBlogs, 
  initialCategories, 
  initialTags, 
  initialMeta 
}: BlogListingClientProps) {
  const [blogs, setBlogs] = useState(initialBlogs);
  const [categories] = useState(initialCategories);
  const [tags] = useState(initialTags);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [currentPage, setCurrentPage] = useState(initialMeta.currentPage);
  const [totalPages, setTotalPages] = useState(initialMeta.totalPages);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Fetch filtered blogs based on current filters
  const fetchFilteredBlogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      // Build query parameters
      const params = new URLSearchParams({
        page: currentPage.toString(),
        per_page: '12'
      });
      
      if (searchTerm.trim()) params.append('search', searchTerm.trim());
      if (selectedCategory.trim()) {
        const category = categories.find((cat: any) => cat.slug === selectedCategory);
        if (category) {
          params.append('category', category.id.toString());
        } else {
          params.append('category', selectedCategory);
        }
      }
      if (selectedTag.trim()) {
        const tag = tags.find((t: any) => t.slug === selectedTag);
        if (tag) {
          params.append('tag', tag.id.toString());
        } else {
          params.append('tag', selectedTag);
        }
      }

      const response = await fetch(`${API_URL}/blog?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch blogs');
      
      const responseData = await response.json() as any;
      const apiResponse: BlogListResponse = responseData;
      
      if (apiResponse.success) {
        const blogs = apiResponse.data?.data || [];
        setBlogs(blogs);
        setTotalPages(apiResponse.data?.last_page || 1);
      } else {
        throw new Error('Failed to load blogs');
      }
    } catch (error) {
      logger.error('Error fetching filtered blogs:', error);
      setError('Failed to load blogs. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedCategory, selectedTag, currentPage, categories, tags]);

  // Effect to refetch when filters change
  useEffect(() => {
    // Don't fetch on initial load (we have initial data)
    if (searchTerm || selectedCategory || selectedTag || currentPage !== initialMeta.currentPage) {
      fetchFilteredBlogs();
    }
  }, [fetchFilteredBlogs, searchTerm, selectedCategory, selectedTag, currentPage, initialMeta.currentPage]);

  // Render pagination
  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pages = [];
    const showEllipsis = totalPages > 7;

    if (showEllipsis) {
      // Show first page, ellipsis, current range, ellipsis, last page
      pages.push(1);
      
      if (currentPage > 4) {
        pages.push('...');
      }

      const start = Math.max(2, currentPage - 2);
      const end = Math.min(totalPages - 1, currentPage + 2);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (currentPage < totalPages - 3) {
        pages.push('...');
      }

      if (totalPages > 1) {
        pages.push(totalPages);
      }
    } else {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    }

    return (
      <div className="flex justify-center items-center space-x-2 mt-8">
        {currentPage > 1 && (
          <>
            <button
              onClick={() => setCurrentPage(1)}
              className="px-3 py-2 border rounded-md hover:bg-gray-50 text-sm"
              disabled={loading}
            >
              First
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              className="px-3 py-2 border rounded-md hover:bg-gray-50 flex items-center"
              disabled={loading}
            >
              <ChevronLeft size={16} />
            </button>
          </>
        )}

        {pages.map((page, index) => (
          <React.Fragment key={index}>
            {page === '...' ? (
              <span className="px-3 py-2 text-gray-500">...</span>
            ) : (
              <button
                onClick={() => setCurrentPage(page as number)}
                className={`px-3 py-2 border rounded-md text-sm ${
                  currentPage === page
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'hover:bg-gray-50'
                }`}
                disabled={loading}
              >
                {page}
              </button>
            )}
          </React.Fragment>
        ))}

        {currentPage < totalPages && (
          <>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              className="px-3 py-2 border rounded-md hover:bg-gray-50 flex items-center"
              disabled={loading}
            >
              <ChevronRight size={16} />
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              className="px-3 py-2 border rounded-md hover:bg-gray-50 text-sm"
              disabled={loading}
            >
              Last
            </button>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Search and Filters Section */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Search Bar */}
            <div className="lg:col-span-2">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search blog posts..."
                  className="block w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Category Filter */}
            <div>
              <select
                className="block w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                disabled={loading}
              >
                <option value="">All Categories</option>
                {categories.map((category: any) => (
                  <option key={category.id} value={category.slug}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Tag Filter */}
            <div>
              <select
                className="block w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
                disabled={loading}
              >
                <option value="">All Tags</option>
                {tags.map((tag: any) => (
                  <option key={tag.id} value={tag.slug}>
                    {tag.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* View Mode Toggle */}
          <div className="flex justify-between items-center mt-6">
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">
                {blogs.length} post{blogs.length !== 1 ? 's' : ''} found
              </span>
              {(searchTerm || selectedCategory || selectedTag) && (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedCategory('');
                    setSelectedTag('');
                    setCurrentPage(1);
                  }}
                  className="text-sm text-blue-600 hover:text-blue-800"
                  disabled={loading}
                >
                  Clear filters
                </button>
              )}
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-blue-100 text-blue-600'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                disabled={loading}
              >
                <Grid size={20} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-colors ${
                  viewMode === 'list'
                    ? 'bg-blue-100 text-blue-600'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                disabled={loading}
              >
                <List size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Blog Posts Grid/List */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {loading && (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="mt-2 text-gray-600">Loading blogs...</p>
          </div>
        )}

        {!loading && blogs.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">No blog posts found.</p>
            {(searchTerm || selectedCategory || selectedTag) && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategory('');
                  setSelectedTag('');
                  setCurrentPage(1);
                }}
                className="mt-4 text-blue-600 hover:text-blue-800"
              >
                View all posts
              </button>
            )}
          </div>
        )}

        {!loading && blogs.length > 0 && (
          <>
            <div className={`grid gap-8 ${
              viewMode === 'grid' 
                ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' 
                : 'grid-cols-1'
            }`}>
              {blogs.map((blog: any) => (
                <article
                  key={blog.id}
                  className={`bg-white rounded-2xl shadow-sm hover:shadow-lg transition-shadow duration-300 overflow-hidden ${
                    viewMode === 'list' ? 'flex flex-col md:flex-row' : ''
                  }`}
                >
                  {/* Blog Post Content - This would be the same as the original blog card */}
                  <div className={viewMode === 'list' ? 'md:w-1/3' : 'w-full'}>
                    <div className="aspect-video bg-gradient-to-r from-blue-400 to-purple-500 relative overflow-hidden">
                      {(blog.featured_image || blog.image) ? (
                        <Image
                          src={blog.featured_image || blog.image}
                          alt={blog.title}
                          fill
                          className="object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full text-white text-lg font-medium">
                          {blog.title.split(' ').slice(0, 2).join(' ')}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className={`p-6 ${viewMode === 'list' ? 'md:w-2/3 flex flex-col justify-between' : ''}`}>
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        {blog.blog_category && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                            {blog.blog_category.name || blog.category?.name}
                          </span>
                        )}
                        <span className="text-xs text-gray-500">
                          {new Date(blog.published_at || blog.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      <h2 className={`font-bold text-gray-900 mb-3 line-clamp-2 hover:text-blue-600 transition-colors ${
                        viewMode === 'list' ? 'text-xl' : 'text-lg'
                      }`}>
                        <a href={`/blog/${blog.slug}`}>
                          {blog.title}
                        </a>
                      </h2>

                      {blog.excerpt && (
                        <p className={`text-gray-600 mb-4 line-clamp-3 ${
                          viewMode === 'list' ? 'text-base' : 'text-sm'
                        }`}>
                          {blog.excerpt}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        <span className="flex items-center">
                          <span>{blog.reading_time || 5} min read</span>
                        </span>
                      </div>
                      
                      <a
                        href={`/blog/${blog.slug}`}
                        className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-800"
                      >
                        Read more
                        <svg className="ml-1 w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 111.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                        </svg>
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* Pagination */}
            {renderPagination()}
          </>
        )}
      </div>
    </div>
  );
}