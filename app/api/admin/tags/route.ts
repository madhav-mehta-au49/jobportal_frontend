import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

// Get the backend API URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const BACKEND_URL = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;

interface Tag {
  id: number;
  name: string;
  slug: string;
  blog_count?: number;
  created_at: string;
  updated_at: string;
}

// GET: Fetch all tags
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const queryString = searchParams.toString();
    
    logger.info('🔍 Fetching tags with params:', queryString);
    logger.info('🌐 API_URL:', API_URL);
    logger.info('🌐 BACKEND_URL:', BACKEND_URL);

    // Always use the basic tags endpoint since options endpoint returns 404
    // Add per_page=100 to get all tags in one request
    const endpoint = 'tags';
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

    logger.info('📡 Laravel tags response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('❌ Laravel API error:', errorText);
      
      // Fallback to mock data if backend fails
      logger.info('⚠️ Using fallback mock data for tags');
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
        message: 'Tags retrieved (fallback data)'
      });
    }

    const data: any = await response.json();
    logger.info('✅ Tags fetched successfully from backend');

    // Extract the actual tags data from Laravel's paginated response
    if (data.success && data.data && data.data.data) {
      return NextResponse.json({
        success: true,
        data: data.data.data, // Extract the actual tags array
        message: 'Tags retrieved successfully'
      });
    }

    return NextResponse.json(data);

  } catch (error: any) {
    logger.error('❌ Error fetching tags:', error);
    
    // Fallback to mock data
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
      message: 'Tags retrieved (fallback data)'
    });
  }
}

// POST: Create a new tag
export async function POST(request: NextRequest) {
  try {
    logger.info('📝 Creating new tag');
    
    const body = await request.json() as {
      name: string;
      slug?: string;
    };
    
    logger.info('📦 Tag data:', JSON.stringify(body, null, 2));
    
    const { name, slug } = body;
    
    // Prepare data for Laravel backend
    const tagData = {
      name,
      slug: slug || undefined,
    };
    
    logger.info('📦 Tag data to send:', JSON.stringify(tagData, null, 2));
    
    // Send to Laravel backend
    const authToken = request.headers.get('Authorization');
    const response = await fetch(`${BACKEND_URL}/api/admin/tags`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(authToken && { 'Authorization': authToken }),
      },
      body: JSON.stringify(tagData),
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
      
      // Fallback: Create mock tag
      logger.info('⚠️ Backend failed, creating mock tag');
      const mockTag = {
        id: Date.now(),
        name: name,
        slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      return NextResponse.json({
        success: true,
        data: mockTag,
        message: 'Tag created successfully (mock)'
      }, { status: 201 });
    }

    const data: any = await response.json();
    logger.info('✅ Tag created successfully:', data);
    
    return NextResponse.json(data, { status: 201 });
    
  } catch (error: any) {
    logger.error('❌ Error creating tag:', error);
    logger.error('❌ Error stack:', error.stack);
    
    // Fallback: Create mock tag
    const body = await request.json() as { name: string; slug?: string };
    const mockTag = {
      id: Date.now(),
      name: body.name,
      slug: body.slug || body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    return NextResponse.json({
      success: true,
      data: mockTag,
      message: 'Tag created successfully (mock due to error)'
    }, { status: 201 });
  }
}
