import React from 'react';
import { logger } from '@/app/lib/logger';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Calendar, Clock, ArrowLeft, ArrowRight } from 'lucide-react';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';import { fetchBlogCategory, fetchBlogCategories } from '@/app/services/blog/blogSSR';
// ============================================================================
// ISR Configuration
// ============================================================================

/**
 * Revalidate category pages every 1 hour (3600 seconds)
 * Same as individual blog posts since categories change less frequently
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
  published_at: string;
  created_at: string;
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
}

interface BlogCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  blog_count?: number;
}

interface CategoryPageData {
  category: BlogCategory;
  blogs: Blog[];
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

// ============================================================================
// Data Fetching Functions
// ============================================================================

async function fetchCategoryData(slug: string): Promise<CategoryPageData> {
  try {
    const data = await fetchBlogCategory(slug, { revalidate: 3600 });
    
    if (!data) {
      notFound();
    }

    return data;
  } catch (error) {
    logger.error(`Error fetching category data for ${slug}:`, error);
    throw error;
  }
}

/**
 * Generate static params for popular categories
 */
export async function generateStaticParams() {
  try {
    const categories = await fetchBlogCategories({ revalidate: 3600 });
    
    return categories.map((category: BlogCategory) => ({
      slug: category.slug
    }));
  } catch (error) {
    logger.error('Error generating static params for categories:', error);
    return [];
  }
}

// ============================================================================
// Metadata Generation (SEO)
// ============================================================================

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  try {
    const { slug } = await params;
    const { category, pagination } = await fetchCategoryData(slug);
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.joblumin.com';
    const canonicalUrl = `${baseUrl}/blog/category/${category.slug}`;

    return {
      title: `${category.name} - JobLumin Career Blog`,
      description: category.description || `Explore ${pagination.total} articles about ${category.name}. Expert insights, tips, and advice to accelerate your career growth.`,
      keywords: `${category.name}, career advice, job search, professional development, career tips`,
      authors: [{ name: 'JobLumin Editorial Team' }],
      
      // Canonical URL
      alternates: {
        canonical: canonicalUrl
      },

      // Open Graph
      openGraph: {
        title: `${category.name} Articles - JobLumin Career Blog`,
        description: `Discover ${pagination.total} expert articles about ${category.name}. Professional insights to advance your career.`,
        url: canonicalUrl,
        siteName: 'JobLumin Career Blog',
        type: 'website',
        locale: 'en_US',
        images: [
          {
            url: `${baseUrl}/api/og/blog?category=${category.name}`,
            width: 1200,
            height: 630,
            alt: `${category.name} - JobLumin Career Blog`
          }
        ]
      },

      // Twitter Card
      twitter: {
        card: 'summary_large_image',
        title: `${category.name} - Career Insights`,
        description: `${pagination.total} expert articles about ${category.name}`,
        images: [`${baseUrl}/api/og/blog?category=${category.name}`],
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
  } catch (error) {
    logger.error('Error generating metadata for category page:', error);
    return {
      title: 'Category - JobLumin Career Blog',
      description: 'Expert career advice and professional insights.'
    };
  }
}

// ============================================================================
// Main Page Component
// ============================================================================

export default async function CategoryPage({ params }: PageProps) {
  try {
    const { slug } = await params;
    const { category, blogs, pagination } = await fetchCategoryData(slug);

    return (
      <div className="min-h-screen bg-white">
        <Header />
        <SubHeader />
        <EmployeeHeader />

        {/* Hero Section */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-700 text-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="text-center">
              {/* Breadcrumb */}
              <div className="flex items-center justify-center mb-6 text-white/80">
                <Link href="/blog" className="hover:text-white transition-colors flex items-center">
                  <ArrowLeft size={16} className="mr-2" />
                  Back to Blog
                </Link>
              </div>

              <h1 className="text-4xl md:text-5xl font-bold mb-4">
                {category.name}
              </h1>
              
              {category.description && (
                <p className="text-xl md:text-2xl mb-6 max-w-3xl mx-auto opacity-90">
                  {category.description}
                </p>
              )}

              <div className="flex items-center justify-center text-lg">
                <span className="px-4 py-2 bg-white/10 rounded-full">
                  📚 {pagination.total} article{pagination.total !== 1 ? 's' : ''}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Blog Posts Grid */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {blogs.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600 text-lg mb-4">No articles found in this category.</p>
              <Link
                href="/blog"
                className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium"
              >
                <ArrowLeft size={16} className="mr-2" />
                Browse all articles
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {blogs.map((blog) => (
                <article
                  key={blog.id}
                  className="bg-white rounded-2xl shadow-sm hover:shadow-lg transition-shadow duration-300 overflow-hidden border border-gray-100"
                >
                  {/* Featured Image */}
                  <div className="aspect-video bg-gradient-to-r from-blue-400 to-purple-500 relative overflow-hidden">
                    {(blog.featured_image || blog.image) ? (
                      <img
                        src={blog.featured_image || blog.image}
                        alt={blog.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-white text-lg font-medium">
                        {blog.title.split(' ').slice(0, 2).join(' ')}
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-6">
                    {/* Meta Info */}
                    <div className="flex items-center gap-2 mb-3 text-sm text-gray-500">
                      <Calendar size={14} />
                      <span>
                        {new Date(blog.published_at || blog.created_at).toLocaleDateString()}
                      </span>
                      <span>•</span>
                      <Clock size={14} />
                      <span>{blog.reading_time || 5} min read</span>
                    </div>

                    {/* Title */}
                    <h2 className="text-lg font-bold text-gray-900 mb-3 line-clamp-2 hover:text-blue-600 transition-colors">
                      <Link href={`/blog/${blog.slug}`}>
                        {blog.title}
                      </Link>
                    </h2>

                    {/* Excerpt */}
                    {blog.excerpt && (
                      <p className="text-gray-600 mb-4 line-clamp-3 text-sm">
                        {blog.excerpt}
                      </p>
                    )}

                    {/* Footer */}
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <div className="flex items-center text-xs text-gray-500">
                        <span>By {blog.author.name}</span>
                      </div>
                      
                      <Link
                        href={`/blog/${blog.slug}`}
                        className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-800"
                      >
                        Read more
                        <ArrowRight size={14} className="ml-1" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Simple Navigation (ISR-optimized) */}
          {pagination.last_page > 1 && (
            <div className="flex justify-center items-center mt-12 space-x-4">
              <p className="text-gray-600">
                Page {pagination.current_page} of {pagination.last_page}
              </p>
              
              <div className="flex space-x-2">
                {pagination.current_page > 1 && (
                  <Link
                    href={`/blog/category/${category.slug}?page=${pagination.current_page - 1}`}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Previous
                  </Link>
                )}
                
                {pagination.current_page < pagination.last_page && (
                  <Link
                    href={`/blog/category/${category.slug}?page=${pagination.current_page + 1}`}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Next
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        <Footer />
      </div>
    );

  } catch (error) {
    logger.error('Error in CategoryPage:', error);
    notFound();
  }
}