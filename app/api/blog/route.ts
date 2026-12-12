import { NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

const BACKEND_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export async function GET(request: Request) {
  try {
    // Parse URL parameters from the request
    const { searchParams } = new URL(request.url);
    const params = new URLSearchParams();
    
    // Forward search parameters to Laravel backend
    if (searchParams.get('search')) {
      params.append('search', searchParams.get('search')!);
    }
    if (searchParams.get('category')) {
      params.append('category', searchParams.get('category')!);
    }
    if (searchParams.get('tag')) {
      params.append('tag', searchParams.get('tag')!);
    }
    if (searchParams.get('page')) {
      params.append('page', searchParams.get('page')!);
    }
    if (searchParams.get('per_page')) {
      params.append('per_page', searchParams.get('per_page')!);
    }

    // Build the API URL with parameters
    const apiUrl = `${BACKEND_API_URL}/blog${params.toString() ? `?${params.toString()}` : ''}`;
    
    logger.debug('📡 Fetching blogs from Laravel:', apiUrl);
    
    const res = await fetch(apiUrl, { 
      cache: 'no-store',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      }
    });
    
    if (!res.ok) {
      logger.error('❌ Laravel backend error:', res.status, res.statusText);
      throw new Error(`Backend API error: ${res.status}`);
    }
    
    const data = await res.json() as any;
    logger.info('✅ Blog data received from Laravel:', data);
    
    // If the new API returns a structured response, extract the data
    if (data.success === true && data.data) {
      return NextResponse.json(data.data);
    }
    
    // Fallback for legacy response format
    return NextResponse.json(data);
  } catch (error) {
    logger.error('❌ Error fetching blogs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch blogs' }, 
      { status: 500 }
    );
  }
}
