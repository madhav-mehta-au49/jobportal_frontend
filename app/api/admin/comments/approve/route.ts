import { NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

const BACKEND_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export async function POST(request: Request) {
  try {
    const body = await request.json() as { comment_id: number; approved: boolean };
    const { comment_id, approved } = body;

    const response = await fetch(`${BACKEND_API_URL}/admin/comments/${comment_id}/approve`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ approved })
    });

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    logger.error('Error approving/rejecting comment:', error);
    return NextResponse.json(
      { error: 'Failed to update comment' }, 
      { status: 500 }
    );
  }
}
