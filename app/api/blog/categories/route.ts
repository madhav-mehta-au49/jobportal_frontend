import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

// Get the backend API URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
  blog_count?: number;
  created_at: string;
  updated_at: string;
}

// Mock categories data (fallback)
const mockCategories: Category[] = [
  {
    id: 1,
    name: 'Career Tips',
    slug: 'career-tips',
    description: 'Tips and advice for career development',
    blog_count: 12,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  {
    id: 2,
    name: 'Job Search',
    slug: 'job-search',
    description: 'Strategies and tips for job hunting',
    blog_count: 8,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  {
    id: 3,
    name: 'Technology',
    slug: 'technology',
    description: 'Latest trends in technology and IT jobs',
    blog_count: 15,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  {
    id: 4,
    name: 'Interview Tips',
    slug: 'interview-tips',
    description: 'How to ace your job interviews',
    blog_count: 10,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  }
];

// GET: Fetch all categories
export async function GET(request: NextRequest) {
  try {
    logger.info('🔍 Fetching categories from Laravel backend...');

    // Try to fetch from Laravel backend
    try {
      const response = await fetch(`${API_URL}/api/blog/categories`, {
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

      logger.info('📡 Laravel categories response status:', response.status);

      if (response.ok) {
        const data: any = await response.json();
        logger.info('✅ Categories fetched from backend successfully:', data);
        
        const categories = Array.isArray(data) ? data : (data.data || []);
        
        return NextResponse.json({
          success: true,
          data: categories,
          message: 'Categories fetched successfully'
        });
      }
    } catch (backendError) {
      logger.info('❌ Backend not available for categories, using mock data');
    }

    // Fallback to mock data
    logger.info('📝 Using mock categories data');
    return NextResponse.json({
      success: true,
      data: mockCategories,
      message: 'Categories fetched successfully (mock data)'
    });

  } catch (error: any) {
    logger.error('❌ Error fetching categories:', error);
    
    // Return mock data on error
    return NextResponse.json({
      success: true,
      data: mockCategories,
      message: 'Categories fetched successfully (fallback)'
    });
  }
}
