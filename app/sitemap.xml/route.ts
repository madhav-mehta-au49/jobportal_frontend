import { NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

/**
 * Sitemap Proxy - Fetches and merges sitemaps from Laravel backend
 * Laravel generates optimized XML with Redis caching (1-hour TTL)
 * Merges jobs, companies, and categories sitemaps + adds static pages
 * All URLs use www.joblumin.com domain for consistent indexing
 */
export async function GET() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.joblumin.com';
  const today = new Date().toISOString().split('T')[0];
  
  try {
    // Fetch all sitemaps from Laravel in parallel
    const [jobsRes, companiesRes, categoriesRes] = await Promise.all([
      fetch(`${apiUrl}/sitemap/jobs.xml`, { next: { revalidate: 3600 } }),
      fetch(`${apiUrl}/sitemap/companies.xml`, { next: { revalidate: 3600 } }),
      fetch(`${apiUrl}/sitemap/categories.xml`, { next: { revalidate: 3600 } }),
    ]);

    // Extract <url> entries from each sitemap XML
    const extractUrls = async (res: Response, label: string): Promise<string> => {
      if (!res.ok) {
        logger.warn(`${label} sitemap returned ${res.status}`);
        return '';
      }
      const xml = await res.text();
      const matches = xml.match(/<url>[\s\S]*?<\/url>/g);
      return matches ? matches.join('\n') : '';
    };

    const [jobUrls, companyUrls, categoryUrls] = await Promise.all([
      extractUrls(jobsRes, 'Jobs'),
      extractUrls(companiesRes, 'Companies'),
      extractUrls(categoriesRes, 'Categories'),
    ]);

    // Static pages to include in sitemap
    const staticPages = [
      { loc: siteUrl, changefreq: 'daily', priority: '1.0' },
      { loc: `${siteUrl}/for-candidates`, changefreq: 'weekly', priority: '0.9' },
      { loc: `${siteUrl}/for-employers`, changefreq: 'weekly', priority: '0.9' },
      { loc: `${siteUrl}/companies`, changefreq: 'daily', priority: '0.8' },
      { loc: `${siteUrl}/blog`, changefreq: 'daily', priority: '0.8' },
      { loc: `${siteUrl}/about`, changefreq: 'monthly', priority: '0.6' },
      { loc: `${siteUrl}/contact`, changefreq: 'monthly', priority: '0.6' },
      { loc: `${siteUrl}/privacy-policy`, changefreq: 'monthly', priority: '0.4' },
      { loc: `${siteUrl}/terms`, changefreq: 'monthly', priority: '0.4' },
      { loc: `${siteUrl}/accessibility`, changefreq: 'monthly', priority: '0.4' },
    ];

    const staticUrlsXml = staticPages.map(p => `  <url>
    <loc>${p.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`).join('\n');

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticUrlsXml}
${jobUrls}
${companyUrls}
${categoryUrls}
</urlset>`;

    return new NextResponse(sitemap, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=UTF-8',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      },
    });
  } catch (error) {
    logger.error('Sitemap proxy error:', error);
    
    // Return minimal fallback sitemap
    const fallback = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;

    return new NextResponse(fallback, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=UTF-8',
        'Cache-Control': 'public, max-age=300',
      },
    });
  }
}

// Revalidate every 12 hours
export const revalidate = 43200;
