import { NextResponse } from 'next/server';

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  
  const robots = `User-agent: *
Allow: /

# Disallow admin and private areas
Disallow: /admin/
Disallow: /api/
Disallow: /dashboard/
Disallow: /user/*/edit
Disallow: /user/billing
Disallow: /user/wallet
Disallow: /companies/*/edit
Disallow: /debug-*
Disallow: /test-*
Disallow: /_next/
Disallow: /auth/
Disallow: /signout
Disallow: /reset-password
Disallow: /signup
Disallow: /login
Disallow: /employee/
Disallow: /admin-auth/

# Allow important public content
Allow: /jobs/
Allow: /companies/
Allow: /blog/
Allow: /about
Allow: /contact
Allow: /privacy-policy
Allow: /terms
Allow: /accessibility

# Allow specific API routes that are public
Allow: /api/blog
Allow: /api/jobs/search
Allow: /api/companies/search
Allow: /api/health
Allow: /api/sitemap

# Sitemap (only reference the sitemap index as per best practices)
Sitemap: ${baseUrl}/sitemap_index.xml

# Crawl delay to be respectful to server resources
Crawl-delay: 1

# Cache directive
Cache-delay: 3600`;

  return new NextResponse(robots, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=86400', // Cache for 24 hours
    },
  });
}
