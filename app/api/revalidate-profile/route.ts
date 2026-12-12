import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { logger } from '@/app/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const path = request.nextUrl.searchParams.get('path');
    if (!path) {
      return NextResponse.json({ status: 'error', message: 'Missing path param' }, { status: 400 });
    }
    revalidatePath(path);
    logger.debug(`[Revalidate Profile] Revalidated path: ${path}`);
    return NextResponse.json({ status: 'success', revalidated: path });
  } catch (error) {
    logger.error('[Revalidate Profile] Error:', error);
    return NextResponse.json({ status: 'error', message: 'Failed to revalidate' }, { status: 500 });
  }
}
