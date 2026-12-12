import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

// Get the backend API URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const BACKEND_URL = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;

// GET: Fetch tag options for dropdown
export async function GET(request: NextRequest) {
  try {
    logger.info('🔍 Fetching tag options for dropdown');
    logger.info('🌐 API_URL:', API_URL);
    logger.info('🌐 BACKEND_URL:', BACKEND_URL);
    
    const fullUrl = `${BACKEND_URL}/api/admin/tags?per_page=100`;
    logger.info('📡 Full URL being called:', fullUrl);

    const authToken = request.headers.get('Authorization');
    // Fetch from Laravel backend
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

    const data: any = await response.json();
    logger.info('✅ Tag options fetched successfully');

    // Extract the actual tags data from Laravel's paginated response
    if (data.success && data.data && data.data.data) {
      return NextResponse.json({
        success: true,
        data: data.data.data, // Extract the actual tags array
        message: 'Tag options retrieved successfully'
      });
    }

    return NextResponse.json(data);

  } catch (error: any) {
    logger.error('❌ Error fetching tag options:', error);
    
    // Fallback to mock data if backend fails
    return NextResponse.json({
      success: true,
      data: [
        { id: 1, name: 'JavaScript', slug: 'javascript' },
        { id: 2, name: 'React', slug: 'react' },
        { id: 3, name: 'Node.js', slug: 'nodejs' },
        { id: 4, name: 'Career Tips', slug: 'career-tips' },
        { id: 5, name: 'Remote Work', slug: 'remote-work' },
        { id: 6, name: 'Interview', slug: 'interview' },
        { id: 7, name: 'Resume', slug: 'resume' },
        { id: 8, name: 'Job Search', slug: 'job-search' },
        { id: 9, name: 'Web Development', slug: 'web-development' },
        { id: 10, name: 'Programming', slug: 'programming' },
      ],
      message: 'Tag options retrieved (fallback data)'
    });
  }
}
