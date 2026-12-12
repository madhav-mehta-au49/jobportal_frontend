import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as any;
    const { user_id, current_step, form_data } = body;

    if (!user_id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    logger.debug('Received save-draft request:', { user_id, current_step, form_data });

    // Get the backend URL from environment variables
    const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
    
    // Call Laravel backend to save draft
    const response = await fetch(`${backendUrl}/api/user/candidate/save-draft`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        user_id,
        current_step,
        form_data
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      logger.error('Backend error:', response.status, errorData);
      return NextResponse.json({ 
        error: 'Failed to save draft', 
        details: errorData 
      }, { status: response.status });
    }

    const data = await response.json();
    logger.info('Backend response:', data);
    return NextResponse.json(data);

  } catch (error) {
    logger.error('Error saving candidate draft:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
