import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Get the backend URL from environment variables
    const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
    
    // Call Laravel backend to get profile data
    const response = await fetch(`${backendUrl}/api/user/candidate/profile/${userId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        // No profile found, which is fine for create page
        return NextResponse.json({ 
          success: false, 
          message: 'No profile found' 
        }, { status: 404 });
      }
      
      const errorData = await response.text();
      logger.error('Backend error:', response.status, errorData);
      return NextResponse.json({ 
        error: 'Failed to load profile', 
        details: errorData 
      }, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);

  } catch (error) {
    logger.error('Error loading candidate profile:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
