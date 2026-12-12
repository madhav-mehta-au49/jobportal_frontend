import { NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

const BACKEND_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    
    // Fetch author data from Laravel backend
    const response = await fetch(`${BACKEND_API_URL}/blog/author/${slug}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      cache: 'no-store', // Ensure fresh data
    });

    if (!response.ok) {
      if (response.status === 404) {
        return NextResponse.json(
          { error: 'Author not found' }, 
          { status: 404 }
        );
      }
      throw new Error(`Backend API error: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    logger.error('Error fetching author blogs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch author blogs' }, 
      { status: 500 }
    );
  }
}
