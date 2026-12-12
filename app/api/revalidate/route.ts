import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';
import { revalidatePath, revalidateTag } from 'next/cache';
import { timingSafeEqual } from 'crypto';

/**
 * Interface for revalidate API request body
 */
interface RevalidateRequest {
  path?: string;
  tag?: string;
}

/**
 * Timing-safe secret comparison to prevent timing attacks
 */
function compareSecrets(a: string | null, b: string): boolean {
  if (!a || a.length !== b.length) return false;
  
  try {
    return timingSafeEqual(
      Buffer.from(a, 'utf8'),
      Buffer.from(b, 'utf8')
    );
  } catch {
    return false;
  }
}

/**
 * On-Demand ISR Revalidation API Route
 * 
 * This endpoint allows the backend (Laravel) to trigger cache invalidation
 * when content changes (blog posts, jobs, companies, etc.)
 * 
 * Usage from backend:
 * POST /api/revalidate
 * Headers: { 'x-revalidate-secret': 'your-secret-key' }
 * Body: { 
 *   path?: '/blog/post-slug',  // Revalidate specific path
 *   tag?: 'blog-posts'         // Revalidate by cache tag
 * }
 * 
 * Security: Requires REVALIDATE_SECRET environment variable
 */
export async function POST(request: NextRequest) {
  try {
    // Verify secret token for security
    const secret = request.headers.get('x-revalidate-secret');
    const expectedSecret = process.env.REVALIDATE_SECRET;

    if (!expectedSecret) {
      logger.error('[Revalidate API] REVALIDATE_SECRET not configured');
      return NextResponse.json(
        { 
          status: 'error',
          message: 'Revalidation not configured' 
        },
        { status: 500 }
      );
    }

    // Timing-safe secret comparison (prevents timing attacks)
    if (!compareSecrets(secret, expectedSecret)) {
      const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() 
                       || request.headers.get('x-real-ip') 
                       || 'unknown';
      logger.warn('[Revalidate API] Invalid secret provided', { ip: clientIp });
      return NextResponse.json(
        { 
          status: 'error',
          message: 'Invalid secret' 
        },
        { status: 401 }
      );
    }

    // IP whitelisting for production (optional additional security)
    const ALLOWED_IPS = process.env.BACKEND_ALLOWED_IPS?.split(',').map(ip => ip.trim()) || [];
    if (process.env.NODE_ENV === 'production' && ALLOWED_IPS.length > 0) {
      const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() 
                       || request.headers.get('x-real-ip') 
                       || 'unknown';
      
      if (!ALLOWED_IPS.includes(clientIp)) {
        logger.warn('[Revalidate API] Unauthorized IP', { ip: clientIp, allowed: ALLOWED_IPS });
        return NextResponse.json(
          { 
            status: 'error',
            message: 'Forbidden' 
          },
          { status: 403 }
        );
      }
    }

    // Parse request body (optional — no body means revalidate all homepage paths)
    let body: RevalidateRequest = {};
    try {
      body = await request.json() as RevalidateRequest;
    } catch {
      // No body provided — that's fine, we'll revalidate all default paths below
    }
    const { path, tag } = body;

    // Validate types when provided
    if (path && typeof path !== 'string') {
      return NextResponse.json(
        { 
          status: 'error',
          message: 'Path must be a string' 
        },
        { status: 400 }
      );
    }

    if (tag && typeof tag !== 'string') {
      return NextResponse.json(
        { 
          status: 'error',
          message: 'Tag must be a string' 
        },
        { status: 400 }
      );
    }

    // Perform revalidation
    const results: { path?: string; tag?: string }[] = [];

    if (path) {
      revalidatePath(path);
      results.push({ path });
      logger.debug(`[Revalidate API] Revalidated path: ${path}`);
    }

    if (tag) {
      revalidateTag(tag);
      results.push({ tag });
      logger.debug(`[Revalidate API] Revalidated tag: ${tag}`);
    }

    // No specific target provided — revalidate all critical homepage / listing paths
    if (!path && !tag) {
      const defaultPaths = ['/', '/jobs', '/companies', '/for-candidates'];
      for (const p of defaultPaths) {
        revalidatePath(p);
        results.push({ path: p });
        logger.debug(`[Revalidate API] Revalidated path: ${p}`);
      }
    }

    return NextResponse.json({
      status: 'success',
      message: 'Revalidation triggered successfully',
      revalidated: results,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    logger.error('[Revalidate API] Error:', error);
    return NextResponse.json(
      { 
        status: 'error',
        message: error instanceof Error ? error.message : 'Internal server error'
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint for health check
 */
export async function GET() {
  const isConfigured = !!process.env.REVALIDATE_SECRET;
  
  return NextResponse.json({
    status: 'ok',
    endpoint: '/api/revalidate',
    configured: isConfigured,
    usage: {
      method: 'POST',
      headers: {
        'x-revalidate-secret': 'your-secret-key'
      },
      body: {
        path: '/blog/post-slug (optional)',
        tag: 'blog-posts (optional)'
      }
    }
  });
}
