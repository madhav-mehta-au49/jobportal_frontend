import { NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

const BACKEND_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    
    const res = await fetch(`${BACKEND_API_URL}/blog/category/${slug}`, {
      cache: 'no-store',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      }
    });
    
    if (!res.ok) {
      if (res.status === 404) {
        return NextResponse.json(
          { error: 'Category not found' }, 
          { status: 404 }
        );
      }
      throw new Error(`Backend API error: ${res.status}`);
    }
    
    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    logger.error('Error fetching category blogs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch category blogs' }, 
      { status: 500 }
    );
  }
}
