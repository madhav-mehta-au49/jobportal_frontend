import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

export async function GET(req: NextRequest) {
  logger.info('Candidate search API called');
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('query') || '';
  const location = searchParams.get('location') || '';
  
  logger.info('Search params:', { query, location });

  try {
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
    logger.info('API_BASE:', API_BASE);
    
    // Build search parameters for the Laravel API
    const params = new URLSearchParams();
    if (query) params.append('search', query); // Use 'search' parameter as expected by Laravel
    if (location) params.append('location', location);
    params.append('per_page', '10');
    
    const fullUrl = `${API_BASE}/candidates?${params}`;
    logger.info('Fetching from:', fullUrl);

    // Call Laravel backend candidates index with search parameters
    const response = await fetch(fullUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      }
    });
    
    logger.info('Response status:', response.status);

    if (!response.ok) {
      logger.error('Response not ok:', response.status, response.statusText);
      throw new Error(`Failed to fetch candidates from backend: ${response.status}`);
    }

    const data = await response.json() as { status?: string, data?: { data?: any[], meta?: { total?: number } } };
    logger.info('Response data structure:', Object.keys(data));
    
    // Extract data from Laravel API response structure
    const candidates = data?.data?.data || [];
    const total = data?.data?.meta?.total || 0;
    
    logger.info('Candidates found:', candidates.length);
    
    return NextResponse.json({ 
      results: candidates,
      total: total
    });
  } catch (error) {
    logger.error('Candidate search error:', error);
    return NextResponse.json({ 
      results: [], 
      total: 0,
      error: error instanceof Error ? error.message : 'Failed to search candidates' 
    }, { status: 500 });
  }
}