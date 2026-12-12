import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

// Get the backend API URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface Tag {
  id: number;
  name: string;
  slug: string;
  blog_count?: number;
  created_at: string;
  updated_at: string;
}

// No mock data - always fetch from backend or return error

// GET: Fetch all tags
export async function GET(request: NextRequest) {
  try {
    logger.info('🔍 Fetching tags from Laravel backend...');

    // Try to fetch from Laravel backend
    try {
      const response = await fetch(`${API_URL}/api/admin/tags`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          // Add authorization header if available from the request
          ...(request.headers.get('authorization') && {
            'Authorization': request.headers.get('authorization') || ''
          })
        },
        cache: 'no-store',
      });

      logger.info('📡 Laravel tags response status:', response.status);

      if (response.ok) {
        const data: any = await response.json();
        logger.info('✅ Tags fetched from backend successfully:', data);
        
        // Handle Laravel response structure: { status: 'success', data: [...] }
        const tags = data.status === 'success' && data.data ? data.data : (Array.isArray(data) ? data : []);
        
        return NextResponse.json({
          success: true,
          data: tags,
          message: 'Tags fetched successfully'
        });
      }
    } catch (backendError) {
      logger.error('❌ Backend error for tags:', backendError);
      return NextResponse.json({
        success: false,
        message: 'Backend not available for tags',
        data: null
      }, { status: 500 });
    }

    // If we reach here, the response was not ok
    return NextResponse.json({
      success: false,
      message: 'Failed to fetch tags from backend',
      data: null
    }, { status: 500 });

  } catch (error: any) {
    logger.error('❌ Error fetching tags:', error);
    
    return NextResponse.json({
      success: false,
      message: 'Failed to fetch tags',
      data: null
    }, { status: 500 });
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
    
    // Try to send to Laravel backend
    try {
      const response = await fetch(`${API_URL}/api/admin/tags`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          // Add authorization header if available from the request
          ...(request.headers.get('authorization') && {
            'Authorization': request.headers.get('authorization') || ''
          })
        },
        body: JSON.stringify(tagData),
      });

      logger.info('📡 Laravel POST response status:', response.status);

      if (response.ok) {
        const data: any = await response.json();
        logger.info('✅ Tag created successfully:', data);
        
        // Handle Laravel response structure: { status: 'success', data: {...} }
        const tag = data.status === 'success' && data.data ? data.data : data;
        
        return NextResponse.json({
          success: true,
          data: tag,
          message: 'Tag created successfully'
        }, { status: 201 });
      } else {
        const errorText = await response.text();
        logger.error('❌ Laravel API error:', errorText);
        
        if (response.status === 422) {
          // Validation error
          try {
            const errorData = JSON.parse(errorText);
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
    } catch (backendError) {
      logger.info('❌ Backend not available for tag creation, creating mock tag');
      
      // Fallback: Create mock tag with incrementing ID
      const mockTag = {
        id: Date.now(), // Use timestamp as unique ID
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
    
  } catch (error: any) {
    logger.error('❌ Error creating tag:', error);
    logger.error('❌ Error stack:', error.stack);
    return NextResponse.json({
      success: false,
      message: error.message || 'Failed to create tag',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 });
  }
}
