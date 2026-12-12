import React from 'react';
import { logger } from '@/app/lib/logger';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Calendar, Clock, Eye, User, Tag, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';
import BlogCommentsClient from '../components/BlogCommentsClient';
import BlogShareClient from '../components/BlogShareClient';

// ============================================================================
// Helper Functions - Declared at top to prevent TDZ in production builds
// ============================================================================

/**
 * Format date string to readable format
 */
function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

// ============================================================================
// TypeScript Interfaces
// ============================================================================

interface BlogPost {
  id: number;
  title: string;
  slug: string;
  meta_title?: string;
  meta_description?: string;
  meta_keywords?: string;
  canonical_url?: string;
  og_image?: string;
  featured_image?: string;
  image?: string;
  excerpt?: string;
  content: string;
  author: {
    id: number;
    name: string;
    slug: string;
    bio?: string;
    profile_image?: string;
  };
  blog_category: {
    id: number;
    name: string;
    slug: string;
  } | null;
  tags: Array<{
    id: number;
    name: string;
    slug: string;
  }>;
  comments?: Array<{
    id: number;
    name: string;
    comment: string;
    created_at: string;
  }>;
  published_at: string;
  created_at: string;
  updated_at?: string;
}

interface BlogMeta {
  view_count: number;
  reading_time: number;
  word_count: number;
  seo_score: number;
  seo: {
    title: string;
    description: string;
    keywords?: string;
    canonical_url?: string;
    og_title?: string;
    og_description?: string;
    og_image?: string;
    og_type?: string;
    twitter_title?: string;
    twitter_description?: string;
    twitter_image?: string;
    twitter_card?: string;
    meta_robots?: string;
    focus_keyword?: string;
    schema_data?: any;
  };
}

interface BlogPostResponse {
  data: BlogPost;
  meta: BlogMeta;
}

interface BlogListResponse {
  success: boolean;
  data: {
    data: BlogPost[];
    current_page?: number;
    total?: number;
    per_page?: number;
  } | BlogPost[];
}

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

// ============================================================================
// ISR Configuration
// ============================================================================

/**
 * Revalidate blog posts every 1 hour (3600 seconds)
 * This enables Incremental Static Regeneration for optimal performance
 */
export const revalidate = 14400;

/**
 * Enable dynamic rendering for this page
 * Set to 'force-dynamic' if you need real-time data
 */
// export const dynamic = 'auto';

// ============================================================================
// Data Fetching Functions
// ============================================================================

/**
 * Fetch blog post data from API with ISR caching
 */
async function fetchBlogPost(slug: string): Promise<BlogPostResponse> {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  try {
    const response = await fetch(`${API_URL}/blog/${slug}`, {
      next: {
        revalidate: 3600, // Cache for 1 hour
        tags: ['blog-posts', `blog-${slug}`] // For tag-based revalidation
      }
    });

    if (!response.ok) {
      if (response.status === 404) {
        return notFound();
      }
      throw new Error(`Failed to fetch blog post: ${response.status}`);
    }

    const apiResponse = await response.json() as any;
    
    // Handle Laravel API response structure: { success: true, data: {...post}, meta: {...meta} }
    if (!apiResponse.success || !apiResponse.data) {
      throw new Error('Invalid API response structure');
    }

    return {
      data: apiResponse.data,
      meta: apiResponse.meta
    };
  } catch (error) {
    logger.error(`Error fetching blog post ${slug}:`, error);
    throw error;
  }
}

// ============================================================================
// Metadata Generation (SEO)
// ============================================================================

/**
 * Generate metadata for blog post pages
 * This replaces the deprecated next/head component
 */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  try {
    const { slug } = await params;
    const { data: blog, meta } = await fetchBlogPost(slug);

    // Build base URL for canonical and OG
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.joblumin.com';
    const canonicalUrl = meta.seo.canonical_url || `${baseUrl}/blog/${blog.slug}`;
    const ogImage = meta.seo.og_image || blog.featured_image || blog.image;

    return {
      title: meta.seo.title || blog.meta_title || blog.title,
      description: meta.seo.description || blog.meta_description || blog.excerpt,
      keywords: meta.seo.keywords || blog.meta_keywords,
      authors: [{ name: blog.author.name }],
      
      // Canonical URL
      alternates: {
        canonical: canonicalUrl
      },

      // Open Graph
      openGraph: {
        title: meta.seo.og_title || meta.seo.title,
        description: meta.seo.og_description || meta.seo.description,
        url: canonicalUrl,
        siteName: 'JobLumin Career Blog',
        type: 'article',
        publishedTime: blog.published_at,
        modifiedTime: blog.updated_at || blog.published_at,
        authors: [blog.author.name],
        section: blog.blog_category?.name,
        tags: blog.tags?.map(tag => tag.name) || [],
        images: ogImage ? [
          {
            url: ogImage,
            width: 1200,
            height: 630,
            alt: blog.title
          }
        ] : []
      },

      // Twitter Card
      twitter: {
        card: (meta.seo.twitter_card as any) || 'summary_large_image',
        title: meta.seo.twitter_title || meta.seo.title,
        description: meta.seo.twitter_description || meta.seo.description,
        images: meta.seo.twitter_image ? [meta.seo.twitter_image] : (ogImage ? [ogImage] : [])
      },

      // Robots
      robots: {
        index: !meta.seo.meta_robots?.includes('noindex'),
        follow: !meta.seo.meta_robots?.includes('nofollow'),
        googleBot: {
          index: !meta.seo.meta_robots?.includes('noindex'),
          follow: !meta.seo.meta_robots?.includes('nofollow')
        }
      },

      // Additional metadata
      other: {
        'reading-time': `${meta.reading_time} minutes`,
        'word-count': meta.word_count.toString(),
        ...(meta.seo.focus_keyword && { 'focus-keyword': meta.seo.focus_keyword })
      }
    };
  } catch (error) {
    logger.error('Error generating metadata:', error);
    return {
      title: 'Blog Post Not Found',
      description: 'The requested blog post could not be found.'
    };
  }
}

/**
 * Generate static params for static generation at build time
 * This enables pre-rendering of popular blog posts
 */
export async function generateStaticParams() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  try {
    // Fetch first 100 blog posts for static generation
    const response = await fetch(`${API_URL}/blog?per_page=100`);
    
    if (!response.ok) {
      logger.warn(`Failed to fetch blog posts for generateStaticParams: ${response.status}`);
      return [];
    }

    const apiResponse = await response.json() as BlogListResponse;
    
    // Handle Laravel API response structure: { success: true, data: { data: [...posts] } }
    const posts = (apiResponse?.data as any)?.data || apiResponse?.data || [];
    
    return posts.map((post: BlogPost) => ({
      slug: post.slug
    }));
  } catch (error) {
    logger.error('Error generating static params:', error);
    return [];
  }
}

// ============================================================================
// Main Page Component (Server Component)
// ============================================================================

export default async function BlogPostPage({ params }: PageProps) {
  // Fetch blog post data on server
  const { slug } = await params;
  const { data: blog, meta } = await fetchBlogPost(slug);

  // Build canonical URL for sharing
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.joblumin.com';
  const canonicalUrl = meta.seo.canonical_url || `${baseUrl}/blog/${blog.slug}`;

  return (
    <>
      {/* JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(meta.seo.schema_data || {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: blog.title,
            description: blog.excerpt || blog.meta_description || '',
            image: blog.featured_image || blog.image || '',
            datePublished: blog.published_at,
            dateModified: blog.updated_at || blog.published_at,
            author: {
              '@type': 'Person',
              name: blog.author.name,
            },
            publisher: {
              '@type': 'Organization',
              name: 'JobLumin',
              logo: {
                '@type': 'ImageObject',
                url: `${baseUrl}/images/joblumin-logo.png`,
              },
            },
            mainEntityOfPage: {
              '@type': 'WebPage',
              '@id': canonicalUrl,
            },
          })
        }}
      />

      <Header />
      <EmployeeHeader />
      <SubHeader />

      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-blue-100 to-gray-100">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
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

          {/* Featured Image */}
          {(blog.featured_image || blog.image) && (
            <div className="mb-8 rounded-2xl overflow-hidden shadow-xl">
              <img
                src={blog.featured_image || blog.image}
                alt={blog.title}
                className="w-full h-64 md:h-96 object-cover"
              />
            </div>
          )}

          {/* Article Content */}
          <article className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 mb-8">
            {/* Category */}
            {blog.blog_category && (
              <div className="mb-4">
                <Link
                  href={`/blog/category/${blog.blog_category.slug}`}
                  className="inline-block bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-semibold hover:bg-blue-200 transition-colors"
                >
                  {blog.blog_category.name}
                </Link>
              </div>
            )}

            {/* Title */}
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6 leading-tight">
              {blog.title}
            </h1>

            {/* Excerpt */}
            {blog.excerpt && (
              <p className="text-xl text-gray-700 mb-6 leading-relaxed">
                {blog.excerpt}
              </p>
            )}

            {/* Meta Information */}
            <div className="flex flex-wrap items-center gap-4 mb-8 text-gray-600 text-sm border-b border-gray-200 pb-6">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4" />
                <Link
                  href={`/blog/author/${blog.author.slug}`}
                  className="hover:text-blue-600 transition-colors font-medium"
                >
                  {blog.author.name}
                </Link>
              </div>

              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>{formatDate(blog.published_at)}</span>
              </div>

              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>{meta.reading_time} min read</span>
              </div>

              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4" />
                <span>{meta.view_count} views</span>
              </div>

              {meta.word_count > 0 && (
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 text-center font-bold">W</span>
                  <span>{meta.word_count.toLocaleString()} words</span>
                </div>
              )}

              {meta.seo_score > 0 && (
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 text-center font-bold text-green-600">✓</span>
                  <span className="text-green-600">SEO Score: {meta.seo_score}%</span>
                </div>
              )}
            </div>

            {/* Content */}
            <div 
              className="prose prose-lg max-w-none prose-headings:text-gray-900 prose-p:text-gray-700 prose-a:text-blue-600 hover:prose-a:text-blue-800"
              dangerouslySetInnerHTML={{ __html: blog.content }}
            />

            {/* Tags */}
            {blog.tags && blog.tags.length > 0 && (
              <div className="mt-8 pt-6 border-t border-gray-200">
                <div className="flex items-center gap-2 flex-wrap">
                  <Tag className="w-4 h-4 text-gray-500" />
                  {blog.tags.map((tag) => (
                    <Link
                      key={tag.id}
                      href={`/blog/tag/${tag.slug}`}
                      className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-full text-sm transition-colors"
                    >
                      {tag.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Social Share Buttons (Client Component) */}
            <BlogShareClient
              title={blog.title}
              url={canonicalUrl}
              excerpt={blog.excerpt}
            />
          </article>

          {/* Author Bio */}
          {blog.author.bio && (
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 mb-8">
              <div className="flex items-start gap-4">
                {blog.author.profile_image && (
                  <img
                    src={blog.author.profile_image}
                    alt={blog.author.name}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                )}
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">
                    About {blog.author.name}
                  </h3>
                  <p className="text-gray-700">{blog.author.bio}</p>
                  <Link
                    href={`/blog/author/${blog.author.slug}`}
                    className="inline-block mt-3 text-blue-600 hover:text-blue-800 font-medium"
                  >
                    View all posts by {blog.author.name} →
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Comments Section (Client Component) */}
          <BlogCommentsClient
            blogSlug={blog.slug}
            initialComments={blog.comments || []}
          />
        </div>
      </div>
      
      <Footer />
    </>
  );
}
