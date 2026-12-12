import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

// Get the backend API URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface Author {
  id: number;
  name: string;
  email: string;
  bio?: string;
  avatar?: string;
  created_at: string;
  updated_at: string;
}

// Mock authors data (fallback)
const mockAuthors: Author[] = [
  {
    id: 1,
    name: 'John Doe',
    email: 'john@joblumin.com',
    bio: 'Senior Content Writer and Career Expert',
    avatar: '',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  {
    id: 2,
    name: 'Jane Smith',
    email: 'jane@joblumin.com',
    bio: 'HR Specialist and Recruitment Expert',
    avatar: '',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  {
    id: 3,
    name: 'Mike Johnson',
    email: 'mike@joblumin.com',
    bio: 'Tech Industry Analyst',
    avatar: '',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  }
];

// GET: Fetch all authors
export async function GET(request: NextRequest) {
  try {
    logger.info('🔍 Fetching authors from Laravel backend...');

    // Try to fetch from Laravel backend
    try {
      const response = await fetch(`${API_URL}/blog/authors`, {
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

      logger.info('📡 Laravel authors response status:', response.status);

      if (response.ok) {
        const data: any = await response.json();
        logger.info('✅ Authors fetched from backend successfully:', data);
        
        const authors = Array.isArray(data) ? data : (data.data || []);
        
        return NextResponse.json({
          success: true,
          data: authors,
          message: 'Authors fetched successfully'
        });
      }
    } catch (backendError) {
      logger.info('❌ Backend not available for authors, using mock data');
    }

    // Fallback to mock data
    logger.info('📝 Using mock authors data');
    return NextResponse.json({
      success: true,
      data: mockAuthors,
      message: 'Authors fetched successfully (mock data)'
    });

  } catch (error: any) {
    logger.error('❌ Error fetching authors:', error);
    
    // Return mock data on error
    return NextResponse.json({
      success: true,
      data: mockAuthors,
      message: 'Authors fetched successfully (fallback)'
    });
  }
}
