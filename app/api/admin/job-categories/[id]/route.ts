import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const BACKEND_URL = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;

// GET: Fetch specific job category
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    logger.info('🔍 Fetching job category:', id);

    const authToken = request.headers.get('Authorization');
    
    const response = await fetch(`${BACKEND_URL}/api/admin/job-categories/${id}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(authToken && { 'Authorization': authToken }),
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('❌ Laravel API error:', errorText);
      throw new Error(`Backend API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    logger.info('✅ Job category fetched successfully');

    return NextResponse.json(data);
  } catch (error) {
    logger.error('❌ Error fetching job category:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to fetch job category',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// PUT: Update job category
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    logger.info('📝 Updating job category:', id, body);

    const authToken = request.headers.get('Authorization');
    
    const response = await fetch(`${BACKEND_URL}/api/admin/job-categories/${id}`, {
      method: 'PUT',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(authToken && { 'Authorization': authToken }),
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorData = await response.json();
      logger.error('❌ Update error:', errorData);
      return NextResponse.json(errorData, { status: response.status });
    }

    const data = await response.json();
    logger.info('✅ Job category updated successfully');

    return NextResponse.json(data);
  } catch (error) {
    logger.error('❌ Error updating job category:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to update job category',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// DELETE: Delete job category
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    logger.info('🗑️ Deleting job category:', id);

    const authToken = request.headers.get('Authorization');
    
    const response = await fetch(`${BACKEND_URL}/api/admin/job-categories/${id}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(authToken && { 'Authorization': authToken }),
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      logger.error('❌ Delete error:', errorData);
      return NextResponse.json(errorData, { status: response.status });
    }

    const data = await response.json();
    logger.info('✅ Job category deleted successfully');

    return NextResponse.json(data);
  } catch (error) {
    logger.error('❌ Error deleting job category:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to delete job category',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}