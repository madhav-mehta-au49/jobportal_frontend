import { Metadata } from 'next';
import { logger } from '@/app/lib/logger';
import { notFound } from 'next/navigation';
import { Calendar, Clock, User, Mail, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';
import { fetchBlogAuthor, fetchBlogAuthors } from '@/app/services/blog/blogSSR';

// ============================================================================
// ISR Configuration
// ============================================================================
export const revalidate = 14400; // 4 hours

// ============================================================================
// TypeScript Interfaces
// ============================================================================

interface Author {
  id: number;
  name: string;
  slug: string;
  bio?: string;
  email?: string;
  profile_image?: string;
  blog_count?: number;
}

interface Blog {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  featured_image?: string;
  published_at: string;
  reading_time?: number;
  view_count?: number;
  blog_category?: {
    name: string;
    slug: string;
  };
  tags: Array<{
    id: number;
    name: string;
    slug: string;
  }>;
}

interface AuthorPageData {
  status: string;
  data: {
    data: Blog[];
    current_page: number;
    last_page: number;
    total: number;
  };
  author: Author;
}

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

// ============================================================================
// Data Fetching
// ============================================================================

async function fetchAuthorBlogs(slug: string): Promise<AuthorPageData | null> {
  try {
    const data = await fetchBlogAuthor(slug, { revalidate: 1800 });
    return data;
  } catch (error) {
    logger.error(`Error fetching author blogs for ${slug}:`, error);
    return null;
  }
}

// ============================================================================
// Static Generation
// ============================================================================

export async function generateStaticParams() {
  try {
    const authors = await fetchBlogAuthors({ perPage: 50 });

    return authors.map((author: Author) => ({
      slug: author.slug
    })) || [];
  } catch (error) {
    logger.error('Error generating static params for blog authors:', error);
    return [];
  }
}

// ============================================================================
// Metadata Generation
// ============================================================================

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const authorData = await fetchAuthorBlogs(slug);

  if (!authorData || !authorData.author) {
    return {
      title: 'Author Not Found',
      description: 'The requested author could not be found.'
    };
  }

  const { author } = authorData;
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.joblumin.com';
  const authorUrl = `${baseUrl}/blog/author/${slug}`;

  return {
    title: `${author.name} - Author | JobLumin Blog`,
    description: author.bio || `Read articles by ${author.name} on JobLumin Blog`,
    openGraph: {
      title: `${author.name} - Author`,
      description: author.bio || `Read articles by ${author.name}`,
      url: authorUrl,
      siteName: 'JobLumin Blog',
      type: 'profile',
      images: author.profile_image ? [
        {
          url: author.profile_image,
          width: 400,
          height: 400,
          alt: author.name
        }
      ] : []
    },
    twitter: {
      card: 'summary',
      title: `${author.name} - Author`,
      description: author.bio || `Read articles by ${author.name}`,
      images: author.profile_image ? [author.profile_image] : []
    },
    alternates: {
      canonical: authorUrl
    }
  };
}

// ============================================================================
// Main Page Component
// ============================================================================

export default async function BlogAuthorPage({ params }: PageProps) {
  const { slug } = await params;
  const authorData = await fetchAuthorBlogs(slug);

  if (!authorData || !authorData.author) {
    notFound();
  }

  const { author, data: blogData } = authorData;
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

          {/* Author Info Card */}
          <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
            <div className="flex items-center space-x-6">
              <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-full flex items-center justify-center text-white text-3xl font-bold">
                {author.profile_image ? (
                  <img 
                    src={author.profile_image} 
                    alt={author.name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <User className="h-12 w-12" />
                )}
              </div>
              
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">{author.name}</h1>
                {author.bio && (
                  <p className="text-gray-600 mb-4">{author.bio}</p>
                )}
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  {author.email && (
                    <div className="flex items-center space-x-1">
                      <Mail className="h-4 w-4" />
                      <span>{author.email}</span>
                    </div>
                  )}
                  {author.blog_count !== undefined && (
                    <div className="flex items-center space-x-1">
                      <span className="font-semibold">{author.blog_count}</span>
                      <span>{author.blog_count === 1 ? 'article' : 'articles'}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Blog Posts */}
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Articles by {author.name}
            </h2>
            
            {blogs.length === 0 ? (
              <div className="bg-white rounded-xl shadow-lg p-12 text-center">
                <div className="text-6xl mb-4">📝</div>
                <h3 className="text-xl font-semibold text-gray-800 mb-2">
                  No articles yet
                </h3>
                <p className="text-gray-600">
                  {author.name} hasn&apos;t published any articles yet. Check back soon!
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
                      {blog.featured_image && (
                        <div className="md:w-1/3 h-48 md:h-auto overflow-hidden">
                          <img 
                            src={blog.featured_image}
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
                        
                        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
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
                          
                          {blog.blog_category && (
                            <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                              {blog.blog_category.name}
                            </span>
                          )}
                        </div>
                        
                        {blog.tags && blog.tags.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-4">
                            {blog.tags.slice(0, 3).map((tag) => (
                              <span 
                                key={tag.id}
                                className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs"
                              >
                                #{tag.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Pagination Info */}
          {blogData && blogData.total > 0 && (
            <div className="mt-8 text-center text-gray-600">
              Showing {blogs.length} of {blogData.total} articles
            </div>
          )}
        </div>
      </div>
      
      <Footer />
      
      {/* Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'ProfilePage',
            mainEntity: {
              '@type': 'Person',
              name: author.name,
              description: author.bio,
              email: author.email,
              image: author.profile_image
            }
          })
        }}
      />
    </>
  );
}
