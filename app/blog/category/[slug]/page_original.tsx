'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useParams } from 'next/navigation';
import { Calendar, Clock, Eye, User, ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import Head from 'next/head';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';

interface Blog {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  featured_image?: string;
  image?: string;
  author: {
    id: number;
    name: string;
    slug: string;
  };
  tags: Array<{
    id: number;
    name: string;
    slug: string;
  }>;
  published_at: string;
  reading_time?: number;
  view_count?: number;
}

interface BlogCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  blog_count: number;
}

export default function BlogCategoryPage() {
  const params = useParams();
  const categorySlug = params.slug as string;
  
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [category, setCategory] = useState<BlogCategory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    if (categorySlug) {
      fetchCategoryBlogs();
    }
  }, [categorySlug, currentPage]);

  const fetchCategoryBlogs = async () => {
    try {
      setLoading(true);
      setError(null);

      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/blog/category/${categorySlug}?page=${currentPage}`);
      
      if (!response.ok) {
        throw new Error(`Category not found (${response.status})`);
      }

      const data = await response.json();
      setBlogs(data.data?.data || []);
      setCategory(data.category);
      setTotalPages(data.data?.last_page || 1);
    } catch (err: any) {
      logger.error('Error fetching category blogs:', err);
      setError(err.message || 'Failed to load category blogs');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const truncateContent = (content: string, maxLength: number = 150) => {
    const plainText = content.replace(/<[^>]*>/g, '');
    return plainText.length > maxLength ? plainText.slice(0, maxLength) + '...' : plainText;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-blue-100 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading category...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-blue-100 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Error</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <Link href="/blog" className="text-blue-600 hover:underline">
            ← Back to Blog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* SEO Meta Tags */}
      <Head>
        <title>{category?.name} Articles | JobLumin Career Blog</title>
        <meta name="description" content={category?.description || `Read the latest ${category?.name} articles and tips on JobLumin career blog.`} />
        <link rel="canonical" href={`/blog/category/${categorySlug}`} />
      </Head>

      <Header />
      <EmployeeHeader />
      <SubHeader />

      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-blue-100 to-gray-100">
        <div className="container mx-auto px-4 py-8 max-w-6xl">
          {/* Navigation */}
          <div className="mb-6">
            <Link 
              href="/blog" 
              className="inline-flex items-center text-blue-600 hover:text-blue-800 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Blog
            </Link>
          </div>

          {/* Category Header */}
          {category && (
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 mb-8 text-center">
              <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                {category.name}
              </h1>
              {category.description && (
                <p className="text-xl text-gray-700 mb-4">
                  {category.description}
                </p>
              )}
              <p className="text-gray-600">
                {category.blog_count} article{category.blog_count !== 1 ? 's' : ''} in this category
              </p>
            </div>
          )}

          {/* Blog Grid */}
          {blogs.length === 0 ? (
            <div className="text-center bg-white/80 backdrop-blur-sm rounded-xl p-8 shadow-xl">
              <p className="text-gray-600">No articles found in this category.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">
                {blogs.map((blog) => (
                  <article
                    key={blog.id}
                    className="group backdrop-blur-md bg-white/70 rounded-2xl shadow-xl overflow-hidden flex flex-col hover:scale-105 hover:shadow-blue-200 transition-all duration-300"
                  >
                    {/* Featured Image */}
                    {(blog.featured_image || blog.image) && (
                      <div className="relative h-48 overflow-hidden">
                        <img
                          src={blog.featured_image || blog.image}
                          alt={blog.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        />
                      </div>
                    )}

                    <div className="p-6 flex-1 flex flex-col">
                      {/* Title */}
                      <h2 className="text-xl font-bold text-gray-900 group-hover:text-blue-800 transition-colors line-clamp-2 mb-3">
                        <Link href={`/blog/${blog.slug}`}>
                          {blog.title}
                        </Link>
                      </h2>

                      {/* Excerpt */}
                      <p className="text-gray-700 line-clamp-3 mb-4 flex-1">
                        {blog.excerpt || truncateContent(blog.content)}
                      </p>

                      {/* Meta Information */}
                      <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
                        <div className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          <Link
                            href={`/blog/author/${blog.author.slug}`}
                            className="hover:text-blue-600 transition-colors"
                          >
                            {blog.author.name}
                          </Link>
                        </div>
                        
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>{formatDate(blog.published_at)}</span>
                        </div>

                        {blog.reading_time && (
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span>{blog.reading_time}min</span>
                          </div>
                        )}
                      </div>

                      {/* Tags */}
                      {blog.tags && blog.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-4">
                          {blog.tags.slice(0, 3).map((tag) => (
                            <Link
                              key={tag.id}
                              href={`/blog/tag/${tag.slug}`}
                              className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-1 rounded-full text-xs transition-colors"
                            >
                              {tag.name}
                            </Link>
                          ))}
                        </div>
                      )}

                      {/* Read More Button */}
                      <Link
                        href={`/blog/${blog.slug}`}
                        className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-semibold group-hover:gap-3 transition-all"
                      >
                        Read More
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center">
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-xl p-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:bg-gray-400 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
                      >
                        Previous
                      </button>
                      
                      <span className="px-4 py-2 text-gray-700 font-semibold">
                        Page {currentPage} of {totalPages}
                      </span>
                      
                      <button
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:bg-gray-400 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
                      >
                        Next
                      </button>
                    </div>
                  </div>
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
