// SEO utility functions for blog pages

interface SEOData {
  title: string;
  description: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  section?: string;
  tags?: string[];
}

export function generateBlogSEO(blog: any): SEOData {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  
  return {
    title: blog.meta_title || `${blog.title} | JobLumin Career Blog`,
    description: blog.meta_description || blog.excerpt || blog.content.replace(/<[^>]*>/g, '').substring(0, 160) + '...',
    keywords: blog.meta_keywords || blog.tags?.map((tag: any) => tag.name).join(', '),
    image: blog.og_image || blog.featured_image || `${baseUrl}/images/blog-default.jpg`,
    url: blog.canonical_url || `${baseUrl}/blog/${blog.slug}`,
    type: 'article',
    publishedTime: blog.published_at,
    modifiedTime: blog.updated_at,
    author: blog.author?.name,
    section: blog.blog_category?.name,
    tags: blog.tags?.map((tag: any) => tag.name)
  };
}

export function generateBlogListingSEO(filters?: {
  category?: string;
  tag?: string;
  author?: string;
  search?: string;
}): SEOData {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  
  let title = 'Career Blog | Job Search Tips & Career Advice | JobLumin';
  let description = 'Discover expert career advice, job search tips, resume writing guides, and interview strategies. Stay updated with the latest career trends and insights.';
  let url = `${baseUrl}/blog`;
  
  if (filters?.category) {
    title = `${filters.category} Articles | JobLumin Career Blog`;
    description = `Expert advice and tips about ${filters.category}. Learn from industry professionals and advance your career.`;
    url = `${baseUrl}/blog/category/${filters.category}`;
  } else if (filters?.tag) {
    title = `${filters.tag} Posts | JobLumin Career Blog`;
    description = `All articles tagged with ${filters.tag}. Find relevant career advice and job search strategies.`;
    url = `${baseUrl}/blog/tag/${filters.tag}`;
  } else if (filters?.author) {
    title = `Articles by ${filters.author} | JobLumin Career Blog`;
    description = `Read all articles written by ${filters.author}. Get expert insights and career advice.`;
    url = `${baseUrl}/blog/author/${filters.author}`;
  } else if (filters?.search) {
    title = `Search Results for "${filters.search}" | JobLumin Career Blog`;
    description = `Search results for "${filters.search}" in our career blog. Find relevant articles and advice.`;
  }
  
  return {
    title,
    description,
    keywords: 'career advice, job search tips, resume writing, interview tips, career development, job hunting, professional growth',
    image: `${baseUrl}/images/blog-cover.jpg`,
    url,
    type: 'website'
  };
}

export function generateMetaTagsData(seo: SEOData) {
  const metaTags = [
    { name: 'description', content: seo.description },
    { name: 'robots', content: 'index, follow' },
    { name: 'author', content: seo.author || 'JobLumin' },
    
    // Open Graph
    { property: 'og:title', content: seo.title },
    { property: 'og:description', content: seo.description },
    { property: 'og:type', content: seo.type || 'website' },
    
    // Twitter Card
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: seo.title },
    { name: 'twitter:description', content: seo.description },
  ];

  // Add optional tags
  if (seo.keywords) {
    metaTags.push({ name: 'keywords', content: seo.keywords });
  }
  
  if (seo.url) {
    metaTags.push({ property: 'og:url', content: seo.url });
  }
  
  if (seo.image) {
    metaTags.push(
      { property: 'og:image', content: seo.image },
      { name: 'twitter:image', content: seo.image }
    );
  }
  
  if (seo.publishedTime) {
    metaTags.push({ property: 'article:published_time', content: seo.publishedTime });
  }
  
  if (seo.modifiedTime) {
    metaTags.push({ property: 'article:modified_time', content: seo.modifiedTime });
  }
  
  if (seo.author) {
    metaTags.push({ property: 'article:author', content: seo.author });
  }
  
  if (seo.section) {
    metaTags.push({ property: 'article:section', content: seo.section });
  }
  
  if (seo.tags) {
    seo.tags.forEach(tag => {
      metaTags.push({ property: 'article:tag', content: tag });
    });
  }

  return {
    title: seo.title,
    metaTags,
    canonical: seo.url
  };
}

export function generateJSONLD(seo: SEOData, blog?: any): string {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  
  if (blog) {
    // Article JSON-LD
    return JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: blog.title,
      description: seo.description,
      image: seo.image,
      url: seo.url,
      datePublished: blog.published_at,
      dateModified: blog.updated_at || blog.published_at,
      author: {
        '@type': 'Person',
        name: blog.author?.name,
        url: `${baseUrl}/blog/author/${blog.author?.slug}`
      },
      publisher: {
        '@type': 'Organization',
        name: 'JobLumin',
        url: baseUrl,
        logo: {
          '@type': 'ImageObject',
          url: `${baseUrl}/images/logo.png`
        }
      },
      articleSection: blog.blog_category?.name,
      keywords: seo.keywords
    });
  } else {
    // Blog listing JSON-LD
    return JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'JobLumin Career Blog',
      description: seo.description,
      url: seo.url,
      publisher: {
        '@type': 'Organization',
        name: 'JobLumin',
        url: baseUrl
      }
    });
  }
}
