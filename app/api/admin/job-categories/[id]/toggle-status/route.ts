import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const BACKEND_URL = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;

// POST: Toggle job category status
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    logger.info('🔄 Toggling job category status:', id);

    const authToken = request.headers.get('Authorization');
    
    const response = await fetch(`${BACKEND_URL}/api/admin/job-categories/${id}/toggle-status`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(authToken && { 'Authorization': authToken }),
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      logger.error('❌ Toggle status error:', errorData);
      return NextResponse.json(errorData, { status: response.status });
    }

    const data = await response.json();
    logger.info('✅ Job category status toggled successfully');

    return NextResponse.json(data);
  } catch (error) {
    logger.error('❌ Error toggling job category status:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to toggle job category status',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}