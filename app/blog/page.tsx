import React from 'react';
import { logger } from '@/app/lib/logger';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';
import BlogListingClient from './components/BlogListingClient';

// ============================================================================
// ISR Configuration
// ============================================================================

/**
 * Revalidate blog listing every 30 minutes (1800 seconds)
 * More frequent than individual posts since listing changes more often
 */
export const revalidate = 14400;

// ============================================================================
// Types
// ============================================================================

interface Blog {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  featured_image?: string;
  image?: string;
  meta_title?: string;
  meta_description?: string;
  og_image?: string;
  published_at: string;
  created_at: string;
  updated_at?: string;
  reading_time?: number;
  word_count?: number;
  author: {
    id: number;
    name: string;
    slug: string;
  };
  blog_category?: {
    id: number;
    name: string;
    slug: string;
  };
  category?: {
    id: number;
    name: string;
    slug: string;
  };
  tags?: Array<{
    id: number;
    name: string;
    slug: string;
  }>;
}

interface BlogCategory {
  id: number;
  name: string;
  slug: string;
  blog_count?: number;
}

interface BlogTag {
  id: number;
  name: string;
  slug: string;
  blog_count?: number;
}

interface BlogListResponse {
  success: boolean;
  data: {
    data: Blog[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
  };
}

// ============================================================================
// Data Fetching Functions
// ============================================================================

/**
 * Fetch initial blog data with ISR caching
 */
async function fetchInitialBlogData() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  try {
    // Fetch blogs, categories, and tags in parallel
    const [blogsResponse, categoriesResponse, tagsResponse] = await Promise.all([
      fetch(`${API_URL}/blog?per_page=12&page=1`, {
        next: {
          revalidate: 1800, // Cache for 30 minutes
          tags: ['blog-listing', 'blogs'] // For tag-based revalidation
        }
      }),
      fetch(`${API_URL}/blog/categories`, {
        next: {
          revalidate: 3600, // Categories change less frequently
          tags: ['blog-categories']
        }
      }),
      fetch(`${API_URL}/blog/tags`, {
        next: {
          revalidate: 3600, // Tags change less frequently
          tags: ['blog-tags']
        }
      })
    ]);

    if (!blogsResponse.ok) {
      throw new Error(`Failed to fetch blogs: ${blogsResponse.status}`);
    }

    const blogApiResponse = await blogsResponse.json() as any;
    
    // Handle Laravel API response structure: { success: true, data: { data: [...blogs] } }
    if (!blogApiResponse.success || !blogApiResponse.data) {
      throw new Error('Invalid blog API response structure');
    }

    const blogs = blogApiResponse.data.data || [];
    const meta = {
      currentPage: blogApiResponse.data.current_page || 1,
      totalPages: blogApiResponse.data.last_page || 1,
      perPage: blogApiResponse.data.per_page || 12,
      total: blogApiResponse.data.total || 0
    };

    // Handle categories
    let categories: BlogCategory[] = [];
    if (categoriesResponse.ok) {
      const categoriesData = await categoriesResponse.json() as any;
      if (categoriesData.success && categoriesData.data) {
        categories = categoriesData.data;
      } else if (Array.isArray(categoriesData)) {
        categories = categoriesData;
      }
    }

    // Handle tags
    let tags: BlogTag[] = [];
    if (tagsResponse.ok) {
      const tagsData = await tagsResponse.json() as any;
      if (tagsData.success && tagsData.data) {
        tags = tagsData.data;
      } else if (Array.isArray(tagsData)) {
        tags = tagsData;
      }
    }

    // If categories or tags failed, extract from blogs
    if (categories.length === 0 && blogs.length > 0) {
      const uniqueCategories = new Map<string, BlogCategory>();
      blogs.forEach((blog: Blog) => {
        const blogCategory = blog.blog_category || blog.category;
        if (blogCategory && !uniqueCategories.has(blogCategory.slug)) {
          uniqueCategories.set(blogCategory.slug, {
            id: blogCategory.id,
            name: blogCategory.name,
            slug: blogCategory.slug,
            blog_count: 1
          });
        } else if (blogCategory && uniqueCategories.has(blogCategory.slug)) {
          const existing = uniqueCategories.get(blogCategory.slug)!;
          existing.blog_count = (existing.blog_count || 0) + 1;
        }
      });
      categories = Array.from(uniqueCategories.values());
    }

    if (tags.length === 0 && blogs.length > 0) {
      const uniqueTags = new Map<string, BlogTag>();
      blogs.forEach((blog: Blog) => {
        if (blog.tags) {
          blog.tags.forEach(tag => {
            if (!uniqueTags.has(tag.slug)) {
              uniqueTags.set(tag.slug, {
                id: tag.id,
                name: tag.name,
                slug: tag.slug,
                blog_count: 1
              });
            } else {
              const existing = uniqueTags.get(tag.slug)!;
              existing.blog_count = (existing.blog_count || 0) + 1;
            }
          });
        }
      });
      tags = Array.from(uniqueTags.values());
    }

    return {
      blogs,
      categories,
      tags,
      meta
    };

  } catch (error) {
    logger.error('Error fetching initial blog data:', error);
    throw error;
  }
}

// ============================================================================
// Metadata Generation (SEO)
// ============================================================================

export async function generateMetadata(): Promise<Metadata> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.joblumin.com';
  const canonicalUrl = `${baseUrl}/blog`;
  
  return {
    title: 'JobLumin Career Blog - Job Search Tips, Career Advice & Industry Insights',
    description: 'Stay ahead in your career with expert insights on job searching, resume building, interview tips, career development, and industry trends. Your guide to professional success.',
    keywords: 'career blog, job search tips, resume writing, interview preparation, career development, professional advice, job market insights',
    authors: [{ name: 'JobLumin Editorial Team' }],
    
    // Canonical URL
    alternates: {
      canonical: canonicalUrl
    },

    // Open Graph
    openGraph: {
      title: 'JobLumin Career Blog - Expert Career Advice & Job Search Tips',
      description: 'Discover expert insights on job searching, career development, resume building, and professional growth. Stay ahead in your career journey.',
      url: canonicalUrl,
      siteName: 'JobLumin Career Blog',
      type: 'website',
      locale: 'en_US',
      images: [
        {
          url: `${baseUrl}/api/og/blog`,
          width: 1200,
          height: 630,
          alt: 'JobLumin Career Blog'
        }
      ]
    },

    // Twitter Card
    twitter: {
      card: 'summary_large_image',
      title: 'JobLumin Career Blog - Expert Career Advice',
      description: 'Expert insights on job searching, career development, and professional growth.',
      images: [`${baseUrl}/api/og/blog`],
      creator: '@joblumin'
    },

    // Additional SEO
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

// ============================================================================
// Main Page Component
// ============================================================================

export default async function BlogListingPage() {
  try {
    // Fetch initial data server-side with ISR
    const { blogs, categories, tags, meta } = await fetchInitialBlogData();

    return (
      <div className="min-h-screen bg-white">
        <Header />
        <SubHeader />
        <EmployeeHeader />

        {/* Hero Section */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-700 text-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="text-center">
              <h1 className="text-4xl md:text-5xl font-bold mb-6">
                Career Insights & Expert Advice
              </h1>
              <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto opacity-90">
                Discover the latest trends, tips, and strategies to accelerate your career growth
              </p>
              <div className="flex flex-wrap justify-center gap-4 text-lg">
                <span className="px-4 py-2 bg-white/10 rounded-full">🚀 Career Growth</span>
                <span className="px-4 py-2 bg-white/10 rounded-full">💼 Job Search Tips</span>
                <span className="px-4 py-2 bg-white/10 rounded-full">🎯 Interview Prep</span>
                <span className="px-4 py-2 bg-white/10 rounded-full">📝 Resume Building</span>
              </div>
            </div>
          </div>
        </div>

        {/* Client-side Interactive Component */}
        <BlogListingClient 
          initialBlogs={blogs}
          initialCategories={categories}
          initialTags={tags}
          initialMeta={meta}
        />

        <Footer />
      </div>
    );

  } catch (error) {
    logger.error('Error in BlogListingPage:', error);
    notFound();
  }
}