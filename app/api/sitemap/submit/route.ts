import { NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

/**
 * API endpoint to manually submit sitemap to search engines
 * This is useful for immediate submission after major content updates
 */
export async function POST(request: Request) {
  try {
    const body = await request.json() as { searchEngine?: string };
    const { searchEngine } = body;
    
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
    const sitemaps = [
      `${baseUrl}/sitemap.xml`,
      `${baseUrl}/blog-sitemap.xml`,
    ];

    const results: any[] = [];

    if (!searchEngine || searchEngine === 'google') {
      // Submit to Google
      for (const sitemapUrl of sitemaps) {
        const googlePingUrl = `https://www.google.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`;
        try {
          const response = await fetch(googlePingUrl, {
            method: 'GET',
            headers: { 'User-Agent': 'JobLumin Sitemap Submitter' },
          });
          results.push({
            searchEngine: 'Google',
            sitemap: sitemapUrl,
            success: response.ok,
            status: response.status,
            timestamp: new Date().toISOString(),
          });
        } catch (error) {
          results.push({
            searchEngine: 'Google',
            sitemap: sitemapUrl,
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date().toISOString(),
          });
        }
      }
    }

    if (!searchEngine || searchEngine === 'bing') {
      // Submit to Bing
      for (const sitemapUrl of sitemaps) {
        const bingPingUrl = `https://www.bing.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`;
        try {
          const response = await fetch(bingPingUrl, {
            method: 'GET',
            headers: { 'User-Agent': 'JobLumin Sitemap Submitter' },
          });
          results.push({
            searchEngine: 'Bing',
            sitemap: sitemapUrl,
            success: response.ok,
            status: response.status,
            timestamp: new Date().toISOString(),
          });
        } catch (error) {
          results.push({
            searchEngine: 'Bing',
            sitemap: sitemapUrl,
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date().toISOString(),
          });
        }
      }
    }

    const allSuccess = results.every(r => r.success);

    return NextResponse.json({
      message: allSuccess ? 'All sitemaps submitted successfully' : 'Some submissions failed',
      results,
      totalSubmitted: results.length,
      successCount: results.filter(r => r.success).length,
    }, {
      status: allSuccess ? 200 : 207, // 207 Multi-Status for partial success
    });

  } catch (error) {
    logger.error('Error submitting sitemap:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

// GET endpoint to view submission status
export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  
  return NextResponse.json({
    message: 'Sitemap submission endpoint',
    usage: {
      method: 'POST',
      body: {
        searchEngine: 'google | bing | undefined (submits to all)',
      },
    },
    availableSitemaps: [
      `${baseUrl}/sitemap.xml`,
      `${baseUrl}/blog-sitemap.xml`,
    ],
    searchEngines: ['Google', 'Bing'],
    note: 'Use POST to submit sitemaps to search engines',
  });
}
