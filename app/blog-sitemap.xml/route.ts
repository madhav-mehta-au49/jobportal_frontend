import { NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';
import {
  formatDateForSitemap,
  fetchWithErrorHandling,
  parseApiResponse,
  extractDataArray,
} from '@/lib/sitemap-utils';

const BACKEND_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';

export async function GET() {
  try {
    logger.debug('Starting blog sitemap generation...');
    
    // Fetch all blog-related data with proper error handling
    const [blogsResponse, categoriesResponse, tagsResponse, authorsResponse] = await Promise.all([
      fetchWithErrorHandling(`${BACKEND_API_URL}/blog?per_page=1000`, 'Blog Posts'),
      fetchWithErrorHandling(`${BACKEND_API_URL}/blog/categories`, 'Blog Categories'),
      fetchWithErrorHandling(`${BACKEND_API_URL}/blog/tags`, 'Blog Tags'),
      fetchWithErrorHandling(`${BACKEND_API_URL}/blog/authors`, 'Blog Authors')
    ]);

    // Parse responses with proper error handling
    const blogsData = await parseApiResponse(blogsResponse, 'Blog Posts');
    const categoriesData = await parseApiResponse(categoriesResponse, 'Blog Categories');
    const tagsData = await parseApiResponse(tagsResponse, 'Blog Tags');
    const authorsData = await parseApiResponse(authorsResponse, 'Blog Authors');

    // Extract data arrays
    const blogs = extractDataArray(blogsData, 'blog posts');
    const categories = extractDataArray(categoriesData, 'blog categories');
    const tags = extractDataArray(tagsData, 'blog tags');
    const authors = extractDataArray(authorsData, 'blog authors');

    // Generate sitemap XML
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <!-- Main blog page -->
  <url>
    <loc>${SITE_URL}/blog</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>

  <!-- Blog posts -->
${blogs.map((blog: any) => `  <url>
    <loc>${SITE_URL}/blog/${blog.slug}</loc>
    <lastmod>${blog.updated_at || blog.published_at}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`).join('\n')}

  <!-- Categories -->
${categories.map((category: any) => `  <url>
    <loc>${SITE_URL}/blog/category/${category.slug}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>`).join('\n')}

  <!-- Tags -->
${tags.map((tag: any) => `  <url>
    <loc>${SITE_URL}/blog/tag/${tag.slug}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.5</priority>
  </url>`).join('\n')}

  <!-- Authors -->
${authors.map((author: any) => `  <url>
    <loc>${SITE_URL}/blog/author/${author.slug}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.5</priority>
  </url>`).join('\n')}
</urlset>`;

    return new NextResponse(sitemap, {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    logger.error('Error generating sitemap:', error);
    
    // Return basic sitemap on error
    const basicSitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}/blog</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>`;

    return new NextResponse(basicSitemap, {
      headers: {
        'Content-Type': 'application/xml',
      },
    });
  }
}
