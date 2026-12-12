import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const BACKEND_URL = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;

// GET: Fetch all job categories
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const queryString = searchParams.toString();
    
    logger.info('🔍 Fetching job categories with params:', queryString);

    // Build the URL for job categories with include_counts parameter
    const separator = queryString ? '&' : '';
    const fullUrl = `${BACKEND_URL}/api/admin/job-categories?${queryString}${separator}include_counts=true&per_page=100`;
    
    logger.info('📡 Job categories URL:', fullUrl);

    const authToken = request.headers.get('Authorization');
    
    const response = await fetch(fullUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(authToken && { 'Authorization': authToken }),
      },
      cache: 'no-store',
    });

    logger.info('📡 Laravel response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('❌ Laravel API error:', errorText);
      throw new Error(`Backend API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    logger.info('✅ Job categories fetched successfully');

    return NextResponse.json(data);
  } catch (error) {
    logger.error('❌ Error fetching job categories:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to fetch job categories',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// POST: Create a new job category
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    logger.info('📝 Creating job category:', body);

    const authToken = request.headers.get('Authorization');
    
    const response = await fetch(`${BACKEND_URL}/api/admin/job-categories`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(authToken && { 'Authorization': authToken }),
      },
      body: JSON.stringify(body),
    });

    logger.info('📡 Create response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json();
      logger.error('❌ Create error:', errorData);
      return NextResponse.json(errorData, { status: response.status });
    }

    const data = await response.json();
    logger.info('✅ Job category created successfully');

    return NextResponse.json(data);
  } catch (error) {
    logger.error('❌ Error creating job category:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to create job category',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}