
import { NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

const BACKEND_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export async function GET(request: Request) {
  try {
    // Use the new SEO-friendly blog API endpoint
    const res = await fetch(`${BACKEND_API_URL}/blog`, { 
      cache: 'no-store',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      }
    });
    
    if (!res.ok) {
      throw new Error(`Backend API error: ${res.status}`);
    }
    
    const data = await res.json();
    
    // If the new API returns a structured response, extract the data
    if (data.status === 'success' && data.data) {
      return NextResponse.json(data.data);
    }
    
    // Fallback for legacy response format
    return NextResponse.json(data);
  } catch (error) {
    logger.error('Error fetching blogs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch blogs' }, 
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Forward to Laravel backend using the legacy endpoint for now
    const res = await fetch(`${BACKEND_API_URL}/blogs`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(body),
    });
    
    if (!res.ok) {
      throw new Error(`Backend API error: ${res.status}`);
    }
    
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    logger.error('Error creating blog:', error);
    return NextResponse.json(
      { error: 'Failed to create blog' }, 
      { status: 500 }
    );
  }
}
