import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

// Get the backend API URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const BACKEND_URL = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;

// GET: Fetch all categories
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const queryString = searchParams.toString();
    
    logger.info('🔍 Fetching categories with params:', queryString);
    logger.info('🌐 API_URL:', API_URL);
    logger.info('🌐 BACKEND_URL:', BACKEND_URL);

    // Always use the basic categories endpoint since options endpoint returns 404
    // Add per_page=100 to get all categories in one request
    const endpoint = 'categories';
    const separator = queryString ? '&' : '';
    const fullUrl = `${BACKEND_URL}/api/admin/${endpoint}?${queryString}${separator}per_page=100`;
    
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
    logger.info('✅ Categories fetched successfully');

    // Extract the actual categories data from Laravel's paginated response
    if (data.success && data.data && data.data.data) {
      return NextResponse.json({
        success: true,
        data: data.data.data, // Extract the actual categories array
        message: 'Categories retrieved successfully'
      });
    }

    return NextResponse.json(data);

  } catch (error: any) {
    logger.error('❌ Error fetching categories:', error);
    
    // Fallback to mock data if backend fails
    logger.info('⚠️ Using fallback mock data for categories');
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
      message: 'Categories retrieved (fallback data)'
    });
  }
}

// POST: Create a new category
export async function POST(request: NextRequest) {
  try {
    logger.info('📝 Creating new category');
    
    const body = await request.json() as {
      name: string;
      slug?: string;
      description?: string;
    };
    
    logger.info('📦 Category data:', JSON.stringify(body, null, 2));
    
    const { name, slug, description } = body;
    
    // Prepare data for Laravel backend
    const categoryData = {
      name,
      slug: slug || undefined,
      description: description || undefined,
    };
    
    logger.info('📦 Category data to send:', JSON.stringify(categoryData, null, 2));
    
    // Send to Laravel backend
    const authToken = request.headers.get('Authorization');
    const response = await fetch(`${BACKEND_URL}/api/admin/categories`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(authToken && { 'Authorization': authToken }),
      },
      body: JSON.stringify(categoryData),
    });

    logger.info('📡 Laravel POST response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('❌ Laravel API error:', errorText);
      
      if (response.status === 422) {
        // Validation error
        try {
          const errorData: any = JSON.parse(errorText);
          return NextResponse.json({
            success: false,
            message: 'Validation failed',
            errors: errorData.errors
          }, { status: 422 });
        } catch {
          // Fall through to general error
        }
      }
      
      throw new Error(`Backend API error: ${response.status} - ${errorText}`);
    }

    const data: any = await response.json();
    logger.info('✅ Category created successfully:', data);
    
    return NextResponse.json(data, { status: 201 });
    
  } catch (error: any) {
    logger.error('❌ Error creating category:', error);
    logger.error('❌ Error stack:', error.stack);
    return NextResponse.json({
      success: false,
      message: error.message || 'Failed to create category',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 });
  }
}
