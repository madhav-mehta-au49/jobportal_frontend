import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

// Get the backend API URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const BACKEND_URL = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;

// GET: Fetch category options for dropdown
export async function GET(request: NextRequest) {
  try {
    logger.info('🔍 Fetching category options for dropdown');
    logger.info('🌐 API_URL:', API_URL);
    logger.info('🌐 BACKEND_URL:', BACKEND_URL);
    
    const fullUrl = `${BACKEND_URL}/api/admin/categories?per_page=100`;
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
    logger.info('✅ Category options fetched successfully');

    // Extract the actual categories data from Laravel's paginated response
    if (data.success && data.data && data.data.data) {
      return NextResponse.json({
        success: true,
        data: data.data.data, // Extract the actual categories array
        message: 'Category options retrieved successfully'
      });
    }

    return NextResponse.json(data);

  } catch (error: any) {
    logger.error('❌ Error fetching category options:', error);
    
    // Fallback to mock data if backend fails
    logger.info('⚠️ Backend failed, using fallback mock data for categories');
    return NextResponse.json({
      success: true,
      data: [
        { id: 1, name: 'Career Advice', slug: 'career-advice' },
        { id: 2, name: 'Technology', slug: 'technology' },
        { id: 3, name: 'Industry News', slug: 'industry-news' },
        { id: 4, name: 'Job Search Tips', slug: 'job-search-tips' },
        { id: 5, name: 'Remote Work', slug: 'remote-work' },
        { id: 6, name: 'Professional Development', slug: 'professional-development' },
        { id: 7, name: 'Interview Prep', slug: 'interview-prep' },
        { id: 8, name: 'Resume Writing', slug: 'resume-writing' },
        { id: 9, name: 'Networking', slug: 'networking' },
        { id: 10, name: 'Salary Negotiation', slug: 'salary-negotiation' },
      ],
      message: 'Category options retrieved (fallback data)'
    });
  }
}
