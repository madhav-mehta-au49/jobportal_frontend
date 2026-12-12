import { Metadata } from 'next';
import { logger } from '@/app/lib/logger';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  const { slug } = await params;
  
  try {
    const response = await fetch(`${apiUrl}/blog/${slug}`, {
      next: { revalidate: 3600 } // Cache for 1 hour
    });
    
    if (!response.ok) {
      return {
        title: 'Blog Post Not Found | JobLumin',
        description: 'The requested blog post could not be found.',
      };
    }
    
    const data = await response.json() as { data: any };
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
    const image = blog.og_image || blog.featured_image || `${baseUrl}/images/blog-default.jpg`;
    const url = blog.canonical_url || `${baseUrl}/blog/${blog.slug}`;

    return {
      title,
      description,
      keywords: blog.meta_keywords || blog.tags?.map((tag: any) => tag.name).join(', '),
      authors: [{ name: blog.author?.name || 'JobLumin' }],
      openGraph: {
        title,
        description,
        url,
        siteName: 'JobLumin',
        images: [{ url: image, width: 1200, height: 630, alt: blog.title }],
        type: 'article',
        publishedTime: blog.published_at,
        modifiedTime: blog.updated_at,
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [image],
      },
      robots: { index: true, follow: true },
      alternates: { canonical: url },
    };
  } catch (error) {
    logger.error('Error generating metadata:', error);
    return {
      title: 'Blog Post | JobLumin',
      description: 'Read our latest career advice and job search tips.',
    };
  }
}

export default function BlogPostLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
