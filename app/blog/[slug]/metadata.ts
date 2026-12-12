import { Metadata } from 'next';
import { logger } from '@/app/lib/logger';
import { notFound } from 'next/navigation';

// This function generates dynamic metadata for individual blog posts
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  
  try {
    const response = await fetch(`${apiUrl}/blog/${params.slug}`, {
      cache: 'no-store' // Ensure fresh data for metadata
    });
    
    if (!response.ok) {
      return {
        title: 'Blog Post Not Found | JobLumin',
        description: 'The requested blog post could not be found.',
      };
    }
    
    const data = await response.json();
    const blog = data.data;
    
    if (!blog) {
      return {
        title: 'Blog Post Not Found | JobLumin',
        description: 'The requested blog post could not be found.',
      };
    }

    const title = blog.meta_title || `${blog.title} | JobLumin Career Blog`;
    const description = blog.meta_description || 
      blog.excerpt || 
      blog.content.replace(/<[^>]*>/g, '').substring(0, 160) + '...';
    const keywords = blog.meta_keywords || 
      blog.tags?.map((tag: any) => tag.name).join(', ') || 
      'career advice, job search, professional development';
    const image = blog.og_image || blog.featured_image || `${baseUrl}/images/blog-default.jpg`;
    const url = blog.canonical_url || `${baseUrl}/blog/${blog.slug}`;

    return {
      title,
      description,
      keywords,
      authors: [{ name: blog.author?.name || 'JobLumin' }],
      creator: blog.author?.name || 'JobLumin',
      publisher: 'JobLumin',
      openGraph: {
        title,
        description,
        url,
        siteName: 'JobLumin',
        images: [
          {
            url: image,
            width: 1200,
            height: 630,
            alt: blog.title,
          },
        ],
        locale: 'en_US',
        type: 'article',
        publishedTime: blog.published_at,
        modifiedTime: blog.updated_at,
        authors: [blog.author?.name],
        section: blog.blog_category?.name,
        tags: blog.tags?.map((tag: any) => tag.name) || [],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [image],
        creator: blog.author?.name ? `@${blog.author.name}` : '@JobLumin',
      },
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
      alternates: {
        canonical: url,
      },
      other: {
        'article:published_time': blog.published_at,
        'article:modified_time': blog.updated_at,
        'article:author': blog.author?.name,
        'article:section': blog.blog_category?.name,
      },
    };
  } catch (error) {
    logger.error('Error generating metadata for blog post:', error);
    return {
      title: 'Blog Post | JobLumin',
      description: 'Read our latest career advice and job search tips.',
    };
  }
}

// This is used in the blog post page component
export default generateMetadata;
