import { NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

/**
 * API endpoint to trigger sitemap regeneration and notify search engines
 * This can be called by a cron job or scheduled task
 */
export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    
    // Verify the request is from an authorized source (cron job)
    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
    
    // Ping Google to notify about sitemap update
    const googlePingUrl = `https://www.google.com/ping?sitemap=${encodeURIComponent(`${baseUrl}/sitemap.xml`)}`;
    const bingPingUrl = `https://www.bing.com/ping?sitemap=${encodeURIComponent(`${baseUrl}/sitemap.xml`)}`;
    
    const results = {
      google: { success: false, error: null as string | null },
      bing: { success: false, error: null as string | null },
      timestamp: new Date().toISOString(),
    };

    // Ping Google
    try {
      const googleResponse = await fetch(googlePingUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'JobLumin Sitemap Notifier',
        },
      });
      results.google.success = googleResponse.ok;
      if (!googleResponse.ok) {
        results.google.error = `HTTP ${googleResponse.status}`;
      }
    } catch (error) {
      results.google.error = error instanceof Error ? error.message : 'Unknown error';
    }

    // Ping Bing
    try {
      const bingResponse = await fetch(bingPingUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'JobLumin Sitemap Notifier',
        },
      });
      results.bing.success = bingResponse.ok;
      if (!bingResponse.ok) {
        results.bing.error = `HTTP ${bingResponse.status}`;
      }
    } catch (error) {
      results.bing.error = error instanceof Error ? error.message : 'Unknown error';
    }

    return NextResponse.json({
      message: 'Sitemap regeneration notification sent',
      results,
    });

  } catch (error) {
    logger.error('Error in sitemap regeneration:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Allow GET for manual testing
export async function GET() {
  return NextResponse.json({
    message: 'Sitemap regeneration endpoint',
    note: 'Use POST with proper authorization to trigger regeneration',
    endpoints: {
      main_sitemap: '/sitemap.xml',
      blog_sitemap: '/blog-sitemap.xml',
    },
  });
}
