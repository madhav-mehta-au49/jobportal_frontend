'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { Calendar, Clock, Eye, User, Search, Filter, ArrowRight, Star, TrendingUp, Grid, List, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { usePageTracking } from '@/app/lib/analytics';
import { generateBlogListingSEO, generateJSONLD } from '@/app/lib/seo-utils';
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
  image?: string; // legacy field
  author: {
    id: number;
    name: string;
    slug: string;
    avatar?: string;
  };
  blog_category?: {
    id: number;
    name: string;
    slug: string;
  } | null;
  category?: {
    id: number;
    name: string;
    slug: string;
  } | null;
  tags: Array<{
    id: number;
    name: string;
    slug: string;
  }>;
  published_at: string;
  created_at: string;
  reading_time?: number;
  view_count?: number;
  featured?: boolean;
  is_popular?: boolean;
}

interface BlogCategory {
  id: number;
  name: string;
  slug: string;
  blog_count: number;
}

interface BlogTag {
  id: number;
  name: string;
  slug: string;
  blog_count: number;
}

export default function BlogList() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [tags, setTags] = useState<BlogTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  usePageTracking();

  useEffect(() => {
    fetchBlogsAndMetadata();
  }, [searchTerm, selectedCategory, selectedTag, currentPage]);

  // Fetch categories and tags on mount
  useEffect(() => {
    const fetchCategoriesAndTags = async () => {
      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
        
        logger.debug('Fetching categories and tags from:', API_URL);
        
        // Try to fetch from dedicated endpoints first
        try {
          const [categoriesResponse, tagsResponse] = await Promise.all([
            fetch(`${API_URL}/blog/categories`),
            fetch(`${API_URL}/blog/tags`)
          ]);

          logger.debug('Categories response status:', categoriesResponse.status);
          logger.debug('Tags response status:', tagsResponse.status);

          let categoriesFetched = false;
          let tagsFetched = false;

          if (categoriesResponse.ok) {
            const categoriesData = await categoriesResponse.json() as any;
            logger.debug('Categories data:', categoriesData);
            
            // Handle different response structures
            if (categoriesData.success && categoriesData.data) {
              setCategories(categoriesData.data as BlogCategory[]);
              categoriesFetched = true;
            } else if (Array.isArray(categoriesData)) {
              setCategories(categoriesData as BlogCategory[]);
              categoriesFetched = true;
            } else if (categoriesData.data) {
              setCategories(categoriesData.data as BlogCategory[]);
              categoriesFetched = true;
            }
          }

          if (tagsResponse.ok) {
            const tagsData = await tagsResponse.json() as any;
            logger.debug('Tags data:', tagsData);
            
            // Handle different response structures
            if (tagsData.success && tagsData.data) {
              setTags(tagsData.data as BlogTag[]);
              tagsFetched = true;
            } else if (Array.isArray(tagsData)) {
              setTags(tagsData as BlogTag[]);
              tagsFetched = true;
            } else if (tagsData.data) {
              setTags(tagsData.data as BlogTag[]);
              tagsFetched = true;
            }
          }

          // If dedicated endpoints didn't work, extract from all blogs
          if (!categoriesFetched || !tagsFetched) {
            logger.debug('Dedicated endpoints failed, extracting from all blogs...');
            const allBlogsResponse = await fetch(`${API_URL}/blog?per_page=100`);
            if (allBlogsResponse.ok) {
              const allBlogsData = await allBlogsResponse.json() as any;
              if (allBlogsData.success && allBlogsData.data?.data) {
                const allBlogs = allBlogsData.data.data as Blog[];
                
                if (!categoriesFetched) {
                  const uniqueCategories = new Map<string, BlogCategory>();
                  allBlogs.forEach(blog => {
                    if (blog.blog_category) {
                      const categoryKey = blog.blog_category.slug;
                      if (uniqueCategories.has(categoryKey)) {
                        const existing = uniqueCategories.get(categoryKey)!;
                        existing.blog_count++;
                      } else {
                        uniqueCategories.set(categoryKey, {
                          id: blog.blog_category.id,
                          name: blog.blog_category.name,
                          slug: blog.blog_category.slug,
                          blog_count: 1
                        });
                      }
                    }
                  });
                  setCategories(Array.from(uniqueCategories.values()));
                }
                
                if (!tagsFetched) {
                  const uniqueTags = new Map<string, BlogTag>();
                  allBlogs.forEach(blog => {
                    if (blog.tags && blog.tags.length > 0) {
                      blog.tags.forEach(tag => {
                        const tagKey = tag.slug;
                        if (uniqueTags.has(tagKey)) {
                          const existing = uniqueTags.get(tagKey)!;
                          existing.blog_count++;
                        } else {
                          uniqueTags.set(tagKey, {
                            id: tag.id,
                            name: tag.name,
                            slug: tag.slug,
                            blog_count: 1
                          });
                        }
                      });
                    }
                  });
                  setTags(Array.from(uniqueTags.values()));
                }
              }
            }
          }
        } catch (endpointError) {
          logger.error('Error with dedicated endpoints, trying fallback:', endpointError);
        }
      } catch (error) {
        logger.error('Error fetching categories and tags:', error);
      }
    };

    fetchCategoriesAndTags();
  }, []);

  const fetchBlogsAndMetadata = async () => {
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
        // Find category by slug and send its ID for filtering
        const category = categories.find(cat => cat.slug === selectedCategory);
        if (category) {
          params.append('category', category.id.toString());
        } else {
          // If category not found, use the slug directly (fallback)
          params.append('category', selectedCategory);
        }
      }
      if (selectedTag.trim()) {
        // Find tag by slug and send its ID for filtering
        const tag = tags.find(t => t.slug === selectedTag);
        if (tag) {
          params.append('tag', tag.id.toString());
        } else {
          // If tag not found, use the slug directly (fallback)
          params.append('tag', selectedTag);
        }
      }

      const finalUrl = `${API_URL}/blog?${params.toString()}`;
      logger.debug('Fetching blogs from:', finalUrl);
      logger.debug('Filter parameters:', {
        selectedCategory,
        selectedTag,
        searchTerm,
        currentPage
      });
      logger.debug('Current filters:', { searchTerm, selectedCategory, selectedTag, currentPage });

      // Fetch blogs
      const blogsResponse = await fetch(finalUrl);
      if (!blogsResponse.ok) throw new Error('Failed to fetch blogs');
      const blogsData = await blogsResponse.json() as {
        success: boolean;
        data?: { data: Blog[]; last_page: number };
        pagination?: { last_page: number };
      };
      
      logger.debug('Blogs response:', blogsData);
      
      if (blogsData.success) {
        const blogs = blogsData.data?.data || [];
        setBlogs(blogs);
        setTotalPages(blogsData.data?.last_page || blogsData.pagination?.last_page || 1);
        
        // If we don't have categories and tags, extract them from blog data
        if (categories.length === 0 && blogs.length > 0) {
          const uniqueCategories = new Map<string, BlogCategory>();
          const uniqueTags = new Map<string, BlogTag>();
          
          blogs.forEach(blog => {
                    // Extract categories
                    const blogCategory = blog.blog_category || blog.category;
                    if (blogCategory) {
                      const categoryKey = blogCategory.slug;
                      if (uniqueCategories.has(categoryKey)) {
                        const existing = uniqueCategories.get(categoryKey)!;
                        existing.blog_count++;
                      } else {
                        uniqueCategories.set(categoryKey, {
                          id: blogCategory.id,
                          name: blogCategory.name,
                          slug: blogCategory.slug,
                          blog_count: 1
                        });
                      }
                    }            // Extract tags
            if (blog.tags && blog.tags.length > 0) {
              blog.tags.forEach(tag => {
                const tagKey = tag.slug;
                if (uniqueTags.has(tagKey)) {
                  const existing = uniqueTags.get(tagKey)!;
                  existing.blog_count++;
                } else {
                  uniqueTags.set(tagKey, {
                    id: tag.id,
                    name: tag.name,
                    slug: tag.slug,
                    blog_count: 1
                  });
                }
              });
            }
          });
          
          if (uniqueCategories.size > 0) {
            setCategories(Array.from(uniqueCategories.values()));
          }
          if (uniqueTags.size > 0) {
            setTags(Array.from(uniqueTags.values()));
          }
        }
      } else {
        logger.warn('Blog API returned success: false', blogsData);
        setBlogs([]);
      }

    } catch (err: any) {
      logger.error('Error fetching blogs:', err);
      setError(err.message || 'Error fetching blogs');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchBlogsAndMetadata();
  };

  const handleCategoryChange = (categorySlug: string) => {
    setSelectedCategory(categorySlug);
    setCurrentPage(1);
  };

  const handleTagChange = (tagSlug: string) => {
    setSelectedTag(tagSlug);
    setCurrentPage(1);
  };

  // Blog Card Component for Grid View
  function BlogCard({ blog }: { blog: Blog }) {
    const truncateContent = (content: string, maxLength: number = 150) => {
      const plainText = content.replace(/<[^>]*>/g, '');
      return plainText.length > maxLength ? plainText.slice(0, maxLength) + '...' : plainText;
    };

    const formatDate = (dateString: string) => {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    };

    return (
      <article className="group bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-500 overflow-hidden transform hover:-translate-y-1">
        {/* Featured Image */}
        {(blog.featured_image || blog.image) && (
          <div className="relative h-48 overflow-hidden">
            <img
              src={blog.featured_image || blog.image || '/api/placeholder/800/400'}
              alt={blog.title}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
              onError={(e) => {
                e.currentTarget.src = '/api/placeholder/800/400';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent"></div>
            
            {/* Category Badge */}
            {(blog.blog_category || blog.category) && (
              <div className="absolute top-3 left-3">
                <Link
                  href={`/blog/category/${(blog.blog_category || blog.category).slug}`}
                  className="bg-white/90 backdrop-blur-sm text-gray-800 px-3 py-1 rounded-full text-xs font-semibold hover:bg-white transition-colors shadow-lg"
                >
                  {(blog.blog_category || blog.category).name}
                </Link>
              </div>
            )}

            {/* Featured Badge */}
            {blog.featured && (
              <div className="absolute top-3 right-3">
                <div className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                  <Star className="w-3 h-3" />
                  Featured
                </div>
              </div>
            )}
          </div>
        )}

        <div className="p-6">
          {/* Category Badge - Always visible */}
          {(blog.blog_category || blog.category) ? (
            <div className="mb-3">
              <Link
                href={`/blog/category/${(blog.blog_category || blog.category).slug}`}
                className="inline-block bg-blue-100 hover:bg-blue-200 text-blue-800 px-3 py-1 rounded-full text-xs font-semibold transition-colors"
              >
                {(blog.blog_category || blog.category).name}
              </Link>
            </div>
          ) : (
            <div className="mb-3">
              <span className="inline-block bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-xs font-semibold">
                Uncategorized
              </span>
            </div>
          )}

          {/* Title */}
          <h2 className="text-xl font-bold text-gray-800 hover:text-blue-600 transition-colors line-clamp-2 mb-3 leading-tight">
            <Link href={`/blog/${blog.slug}`}>
              {blog.title}
            </Link>
          </h2>

          {/* Excerpt */}
          <p className="text-gray-600 line-clamp-3 mb-4 text-sm leading-relaxed">
            {blog.excerpt || truncateContent(blog.content)}
          </p>

          {/* Author and Date */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                {blog.author.avatar ? (
                  <img
                    src={blog.author.avatar}
                    alt={blog.author.name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  blog.author.name.charAt(0)
                )}
              </div>
              <div>
                <Link
                  href={`/blog/author/${blog.author.slug}`}
                  className="text-sm font-medium text-gray-700 hover:text-blue-600 transition-colors"
                >
                  {blog.author.name}
                </Link>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Calendar className="w-3 h-3" />
                  <span>{formatDate(blog.published_at)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Meta Stats */}
          <div className="flex items-center gap-4 text-xs text-gray-500 mb-4">
            {blog.reading_time && (
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>{blog.reading_time} min read</span>
              </div>
            )}
            {blog.view_count && (
              <div className="flex items-center gap-1">
                <Eye className="w-3 h-3" />
                <span>{blog.view_count} views</span>
              </div>
            )}
            {blog.is_popular && (
              <div className="flex items-center gap-1 text-orange-500">
                <TrendingUp className="w-3 h-3" />
                <span>Popular</span>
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
                  className="bg-gray-100 hover:bg-blue-100 text-gray-600 hover:text-blue-600 px-2 py-1 rounded-full text-xs transition-colors"
                >
                  #{tag.name}
                </Link>
              ))}
              {blog.tags.length > 3 && (
                <span className="bg-gray-100 text-gray-500 px-2 py-1 rounded-full text-xs">
                  +{blog.tags.length - 3} more
                </span>
              )}
            </div>
          )}

          {/* Read More Button */}
          <Link
            href={`/blog/${blog.slug}`}
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-semibold text-sm group-hover:gap-3 transition-all"
          >
            Read Full Article
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </article>
    );
  }

  // Blog List Item Component for List View
  function BlogListItem({ blog }: { blog: Blog }) {
    const truncateContent = (content: string, maxLength: number = 200) => {
      const plainText = content.replace(/<[^>]*>/g, '');
      return plainText.length > maxLength ? plainText.slice(0, maxLength) + '...' : plainText;
    };

    const formatDate = (dateString: string) => {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    };

    return (
      <article className="group bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden">
        <div className="flex flex-col md:flex-row">
          {/* Featured Image */}
          {(blog.featured_image || blog.image) && (
            <div className="relative md:w-80 h-48 md:h-auto overflow-hidden flex-shrink-0">
              <img
                src={blog.featured_image || blog.image || '/api/placeholder/800/400'}
                alt={blog.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                onError={(e) => {
                  e.currentTarget.src = '/api/placeholder/800/400';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent"></div>
              
              {/* Badges */}
              <div className="absolute top-3 left-3 flex gap-2">
                {(blog.blog_category || blog.category) && (
                  <Link
                    href={`/blog/category/${(blog.blog_category || blog.category).slug}`}
                    className="bg-white/90 backdrop-blur-sm text-gray-800 px-3 py-1 rounded-full text-xs font-semibold hover:bg-white transition-colors shadow-lg"
                  >
                    {(blog.blog_category || blog.category).name}
                  </Link>
                )}
                {blog.featured && (
                  <div className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                    <Star className="w-3 h-3" />
                    Featured
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Content */}
          <div className="flex-1 p-6">
            <div className="flex flex-col h-full">
              {/* Category Badge - Always visible in list view */}
              {(blog.blog_category || blog.category) ? (
                <div className="mb-3">
                  <Link
                    href={`/blog/category/${(blog.blog_category || blog.category).slug}`}
                    className="inline-block bg-blue-100 hover:bg-blue-200 text-blue-800 px-3 py-1 rounded-full text-xs font-semibold transition-colors"
                  >
                    {(blog.blog_category || blog.category).name}
                  </Link>
                </div>
              ) : (
                <div className="mb-3">
                  <span className="inline-block bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-xs font-semibold">
                    Uncategorized
                  </span>
                </div>
              )}

              {/* Title */}
              <h2 className="text-2xl font-bold text-gray-800 hover:text-blue-600 transition-colors mb-3 leading-tight">
                <Link href={`/blog/${blog.slug}`}>
                  {blog.title}
                </Link>
              </h2>

              {/* Excerpt */}
              <p className="text-gray-600 mb-4 leading-relaxed flex-grow">
                {blog.excerpt || truncateContent(blog.content)}
              </p>

              {/* Tags */}
              {blog.tags && blog.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {blog.tags.slice(0, 4).map((tag) => (
                    <Link
                      key={tag.id}
                      href={`/blog/tag/${tag.slug}`}
                      className="bg-gray-100 hover:bg-blue-100 text-gray-600 hover:text-blue-600 px-2 py-1 rounded-full text-xs transition-colors"
                    >
                      #{tag.name}
                    </Link>
                  ))}
                  {blog.tags.length > 4 && (
                    <span className="bg-gray-100 text-gray-500 px-2 py-1 rounded-full text-xs">
                      +{blog.tags.length - 4} more
                    </span>
                  )}
                </div>
              )}

              {/* Author and Meta Info */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
                    {blog.author.avatar ? (
                      <img
                        src={blog.author.avatar}
                        alt={blog.author.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      blog.author.name.charAt(0)
                    )}
                  </div>
                  <div>
                    <Link
                      href={`/blog/author/${blog.author.slug}`}
                      className="font-semibold text-gray-800 hover:text-blue-600 transition-colors"
                    >
                      {blog.author.name}
                    </Link>
                    <div className="flex items-center gap-3 text-sm text-gray-500">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        <span>{formatDate(blog.published_at)}</span>
                      </div>
                      {blog.reading_time && (
                        <>
                          <span>•</span>
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span>{blog.reading_time} min read</span>
                          </div>
                        </>
                      )}
                      {blog.view_count && (
                        <>
                          <span>•</span>
                          <div className="flex items-center gap-1">
                            <Eye className="w-4 h-4" />
                            <span>{blog.view_count} views</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <Link
                  href={`/blog/${blog.slug}`}
                  className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-800 font-semibold group-hover:gap-3 transition-all"
                >
                  Read More
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <>
      {/* JSON-LD for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: generateJSONLD(generateBlogListingSEO({
            category: selectedCategory,
            tag: selectedTag,
            search: searchTerm
          }))
        }}
      />

      <Header />
      <EmployeeHeader />
      <SubHeader />

      <div className="relative w-full min-h-[80vh] flex flex-col items-center justify-center py-10 px-2 overflow-hidden">
        {/* Animated Gradient Background */}
        <div className="absolute inset-0 z-0 animate-gradient bg-gradient-to-br from-blue-50 via-blue-100 to-gray-100 opacity-80" />
        
        <div className="relative z-10 w-full flex flex-col items-center max-w-7xl mx-auto">
          {/* Header */}
          <div className="text-center mb-10">
            <h1 className="text-4xl md:text-5xl font-extrabold mb-4 text-blue-800 tracking-tight drop-shadow-lg">
              Career Insights & Advice
            </h1>
            <p className="text-lg md:text-xl text-blue-600 mb-8 font-medium max-w-3xl mx-auto">
              Discover expert tips, industry insights, and actionable advice to accelerate your career journey
            </p>

            {/* Search and Filters */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 mb-8 max-w-4xl mx-auto">
              <form onSubmit={handleSearch} className="mb-6">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      placeholder="Search articles..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold transition-colors flex items-center gap-2"
                  >
                    <Search className="w-4 h-4" />
                    Search
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap gap-4 items-center">
                <Filter className="text-gray-500 w-5 h-5" />
                
                {/* Category Filter */}
                <select
                  value={selectedCategory}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Categories</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.slug}>
                      {category.name} {category.blog_count > 0 && `(${category.blog_count})`}
                    </option>
                  ))}
                </select>

                {/* Tag Filter */}
                <select
                  value={selectedTag}
                  onChange={(e) => handleTagChange(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Tags</option>
                  {tags.slice(0, 10).map((tag) => (
                    <option key={tag.id} value={tag.slug}>
                      {tag.name} {tag.blog_count > 0 && `(${tag.blog_count})`}
                    </option>
                  ))}
                </select>

                {/* Clear Filters */}
                {(selectedCategory || selectedTag || searchTerm) && (
                  <button
                    onClick={() => {
                      setSelectedCategory('');
                      setSelectedTag('');
                      setSearchTerm('');
                      setCurrentPage(1);
                    }}
                    className="text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="backdrop-blur-lg bg-white/70 border border-blue-100 shadow-xl rounded-xl p-6 text-lg font-semibold text-blue-500 max-w-xl mx-auto text-center">
              Loading articles...
            </div>
          ) : error ? (
            <div className="text-center text-red-500 font-semibold bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-xl max-w-xl mx-auto">
              {error}
            </div>
          ) : (
            <>
              {/* View Mode Toggle & Results Info */}
              {blogs.length > 0 && (
            <div className="flex justify-between items-center mb-8">
              <div className="text-gray-600">
                {blogs.length === 0 ? (
                  'No articles found'
                ) : (
                  <>
                    Showing {blogs.length} article{blogs.length !== 1 ? 's' : ''}
                    {(selectedCategory || selectedTag || searchTerm) && (
                      <span className="ml-2 text-blue-600">
                        (filtered)
                      </span>
                    )}
                  </>
                )}
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-gray-600 text-sm">View:</span>
                <div className="flex bg-white rounded-lg shadow-sm border">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 rounded-l-lg transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded-r-lg transition-colors ${
                      viewMode === 'list'
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

              {/* Blog Content */}
              {blogs.length === 0 ? (
                <div className="backdrop-blur-lg bg-white/70 border border-blue-100 shadow-xl rounded-xl p-6 text-lg font-semibold text-blue-500 max-w-xl mx-auto text-center">
                  No articles found.
                </div>
              ) : (
                <>
                  {viewMode === 'grid' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full">
                      {blogs.map((blog) => (
                        <BlogCard key={blog.id} blog={blog} />
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col w-full gap-6">
                      {blogs.map((blog) => (
                        <BlogListItem key={blog.id} blog={blog} />
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* Enhanced Pagination */}
              {totalPages > 1 && (
                <div className="mt-12 flex justify-center">
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-xl p-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCurrentPage(1)}
                        disabled={currentPage === 1}
                        className="px-3 py-2 text-gray-600 hover:text-blue-600 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                        title="First Page"
                      >
                        First
                      </button>
                      
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        className="p-2 text-gray-600 hover:text-blue-600 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                        title="Previous Page"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      
                      {/* Page Numbers */}
                      <div className="flex gap-1">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          let pageNum;
                          if (totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (currentPage <= 3) {
                            pageNum = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i;
                          } else {
                            pageNum = currentPage - 2 + i;
                          }
                          
                          return (
                            <button
                              key={pageNum}
                              onClick={() => setCurrentPage(pageNum)}
                              className={`px-3 py-2 rounded-lg transition-colors ${
                                currentPage === pageNum
                                  ? 'bg-blue-600 text-white'
                                  : 'text-gray-600 hover:bg-blue-100 hover:text-blue-600'
                              }`}
                            >
                              {pageNum}
                            </button>
                          );
                        })}
                      </div>
                      
                      <button
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                        className="p-2 text-gray-600 hover:text-blue-600 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                        title="Next Page"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      
                      <button
                        onClick={() => setCurrentPage(totalPages)}
                        disabled={currentPage === totalPages}
                        className="px-3 py-2 text-gray-600 hover:text-blue-600 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                        title="Last Page"
                      >
                        Last
                      </button>
                    </div>
                    
                    <div className="text-center text-sm text-gray-500 mt-2">
                      Page {currentPage} of {totalPages}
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
