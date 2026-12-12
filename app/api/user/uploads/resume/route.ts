import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

// Get the backend API URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// POST: Upload resume to Laravel backend
export async function POST(request: NextRequest) {
  try {
    logger.info('📄 Uploading resume to Laravel backend...');

    // Get the form data from the request
    const formData = await request.formData();
    
    // Verify we have a resume file
    const resume = formData.get('resume') as File;
    if (!resume) {
      return NextResponse.json({
        status: 'error',
        message: 'No resume file provided'
      }, { status: 400 });
    }

    logger.debug('📤 Resume details:', {
      name: resume.name,
      size: resume.size,
      type: resume.type
    });

    // Get authorization header from the incoming request
    const authorization = request.headers.get('authorization');
    logger.debug('🔐 Authorization header:', authorization ? 'Present' : 'Missing');

    // Forward the form data to Laravel backend
    const response = await fetch(`${API_URL}/uploads/resume`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(authorization && { 'Authorization': authorization }),
      },
      body: formData, // Forward the form data as-is
    });

    logger.debug('📡 Laravel resume upload response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('❌ Laravel resume upload API error:', errorText);
      
      return NextResponse.json({
        status: 'error',
        message: 'Failed to upload resume to backend'
      }, { status: response.status });
    }

    const result = await response.json();
    logger.info('✅ Resume upload successful:', result);

    return NextResponse.json(result);

  } catch (error) {
    logger.error('❌ Resume upload error:', error);
    return NextResponse.json({
      status: 'error',
      message: 'Internal server error during resume upload'
    }, { status: 500 });
  }
}
