import { NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

// Helper function to check admin authorization
function checkAdminAuth(request: Request) {
  const authHeader = request.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '');
  
  // Check if token matches admin token from environment
  if (token !== process.env.ADMIN_TOKEN) {
    return false;
  }
  
  return true;
}

// Helper function to make API calls to Laravel backend
async function makeApiCall(endpoint: string, options: RequestInit = {}) {
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8083';
  const adminToken = process.env.ADMIN_TOKEN;
  
  const response = await fetch(`${baseUrl}/api/admin/${endpoint}`, {
    ...options,
    headers: {
      'Authorization': `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...options.headers,
    },
  });
  
  return response;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // Check admin authorization
  if (!checkAdminAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const response = await makeApiCall(`users/${id}`);
    
    if (response.ok) {
      const data = await response.json();
      return NextResponse.json(data);
    } else {
      const errorData = await response.json();
      return NextResponse.json(
        { error: 'Failed to fetch user', details: errorData },
        { status: response.status }
      );
    }
  } catch (error) {
    logger.error('Error fetching user:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // Check admin authorization
  if (!checkAdminAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const userData = await request.json();
    const { id } = await params;
    
    const response = await makeApiCall(`users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
    
    if (response.ok) {
      const data = await response.json();
      return NextResponse.json(data);
    } else {
      const errorData = await response.json();
      return NextResponse.json(
        { error: 'Failed to update user', details: errorData },
        { status: response.status }
      );
    }
  } catch (error) {
    logger.error('Error updating user:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // Check admin authorization
  if (!checkAdminAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const response = await makeApiCall(`users/${id}`, {
      method: 'DELETE',
    });
    
    if (response.ok) {
      const data = await response.json();
      return NextResponse.json(data);
    } else {
      const errorData = await response.json();
      return NextResponse.json(
        { error: 'Failed to delete user', details: errorData },
        { status: response.status }
      );
    }
  } catch (error) {
    logger.error('Error deleting user:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
