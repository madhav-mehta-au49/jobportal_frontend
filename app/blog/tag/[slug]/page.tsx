import { Metadata } from 'next';
import { logger } from '@/app/lib/logger';
import { notFound } from 'next/navigation';
import { Calendar, Clock, Eye, User, ArrowLeft, Tag } from 'lucide-react';
import Link from 'next/link';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';
import { fetchBlogTag, fetchBlogTags } from '@/app/services/blog/blogSSR';

// ============================================================================
// ISR Configuration
// ============================================================================
export const revalidate = 14400; // 4 hours

// ============================================================================
// TypeScript Interfaces
// ============================================================================

interface Blog {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  featured_image?: string;
  image?: string;
  author?: {
    id: number;
    name: string;
    slug?: string;
  };
  blog_category: {
    id: number;
    name: string;
    slug: string;
  } | null;
  published_at: string;
  reading_time?: number;
  view_count?: number;
}

interface BlogTag {
  id: number;
  name: string;
  slug: string;
  blog_count: number;
}

interface TagPageData {
  data?: {
    data: Blog[];
    last_page: number;
  };
  tag: BlogTag;
}

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

// ============================================================================
// Data Fetching
// ============================================================================

async function fetchTagBlogs(slug: string): Promise<TagPageData | null> {
  try {
    const data = await fetchBlogTag(slug, { revalidate: 1800 });
    return data;
  } catch (error) {
    logger.error(`Error fetching tag blogs for ${slug}:`, error);
    return null;
  }
}

// ============================================================================
// Static Generation
// ============================================================================

export async function generateStaticParams() {
  try {
    const tags = await fetchBlogTags({ perPage: 50 });

    return tags.map((tag: BlogTag) => ({
      slug: tag.slug
    })) || [];
  } catch (error) {
    logger.error('Error generating static params for blog tags:', error);
    return [];
  }
}

// ============================================================================
// Metadata Generation
// ============================================================================

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const tagData = await fetchTagBlogs(slug);

  if (!tagData || !tagData.tag) {
    return {
      title: 'Tag Not Found',
      description: 'The requested tag could not be found.'
    };
  }

  const { tag } = tagData;
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.joblumin.com';
  const tagUrl = `${baseUrl}/blog/tag/${slug}`;

  return {
    title: `${tag.name} - Blog Tag | JobLumin`,
    description: `Browse articles tagged with ${tag.name} on JobLumin Blog`,
    openGraph: {
      title: `${tag.name} - Blog Tag`,
      description: `Browse articles tagged with ${tag.name}`,
      url: tagUrl,
      siteName: 'JobLumin Blog',
      type: 'website'
    },
    twitter: {
      card: 'summary',
      title: `${tag.name} - Blog Tag`,
      description: `Browse articles tagged with ${tag.name}`
    },
    alternates: {
      canonical: tagUrl
    }
  };
}

// ============================================================================
// Main Page Component
// ============================================================================

export default async function BlogTagPage({ params }: PageProps) {
  const { slug } = await params;
  const tagData = await fetchTagBlogs(slug);

  if (!tagData || !tagData.tag) {
    notFound();
  }

  const { tag, data: blogData } = tagData;
  const blogs = blogData?.data || [];

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-100">
        <div className="container mx-auto px-4 py-8 max-w-6xl">
          {/* Back Button */}
          <Link 
            href="/blog"
            className="inline-flex items-center space-x-2 text-blue-600 hover:text-blue-800 mb-8 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Blog</span>
          </Link>

          {/* Tag Header */}
          <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-400 to-pink-600 rounded-lg flex items-center justify-center">
                <Tag className="h-8 w-8 text-white" />
              </div>
              
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">#{tag.name}</h1>
                <p className="text-gray-600">
                  {tag.blog_count} {tag.blog_count === 1 ? 'article' : 'articles'}
                </p>
              </div>
            </div>
          </div>

          {/* Blog Posts */}
          <div className="space-y-6">
            {blogs.length === 0 ? (
              <div className="bg-white rounded-xl shadow-lg p-12 text-center">
                <div className="text-6xl mb-4">📝</div>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">
                  No articles found
                </h3>
                <p className="text-gray-600">
                  No articles have been tagged with &quot;{tag.name}&quot; yet.
                </p>
              </div>
            ) : (
              <div className="grid gap-6">
                {blogs.map((blog) => (
                  <Link 
                    key={blog.id}
                    href={`/blog/${blog.slug}`}
                    className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-shadow overflow-hidden group"
                  >
                    <div className="flex flex-col md:flex-row">
                      {(blog.featured_image || blog.image) && (
                        <div className="md:w-1/3 h-48 md:h-auto overflow-hidden">
                          <img 
                            src={blog.featured_image || blog.image}
                            alt={blog.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      )}
                      
                      <div className="flex-1 p-6">
                        <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
                          {blog.title}
                        </h3>
                        
                        {blog.excerpt && (
                          <p className="text-gray-600 mb-4 line-clamp-2">
                            {blog.excerpt}
                          </p>
                        )}
                        
                        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-4">
                          {blog.author && (
                            <div className="flex items-center space-x-1">
                              <User className="h-4 w-4" />
                              <span>{blog.author.name}</span>
                            </div>
                          )}
                          
                          <div className="flex items-center space-x-1">
                            <Calendar className="h-4 w-4" />
                            <span>{new Date(blog.published_at).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}</span>
                          </div>
                          
                          {blog.reading_time && (
                            <div className="flex items-center space-x-1">
                              <Clock className="h-4 w-4" />
                              <span>{blog.reading_time} min read</span>
                            </div>
                          )}
                          
                          {blog.view_count && (
                            <div className="flex items-center space-x-1">
                              <Eye className="h-4 w-4" />
                              <span>{blog.view_count} views</span>
                            </div>
                          )}
                        </div>
                        
                        {blog.blog_category && (
                          <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                            {blog.blog_category.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      
      <Footer />
      
      {/* Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: `${tag.name} - Blog Tag`,
            description: `Articles tagged with ${tag.name}`,
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: blogs.length,
              itemListElement: blogs.map((blog, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                item: {
                  '@type': 'BlogPosting',
                  headline: blog.title,
                  description: blog.excerpt,
                  datePublished: blog.published_at,
                  author: blog.author ? {
                    '@type': 'Person',
                    name: blog.author.name
                  } : undefined
                }
              }))
            }
          })
        }}
      />
    </>
  );
}
