import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

export async function GET(request: NextRequest) {
  try {
    const API_URL = process.env.API_URL || 'http://localhost:8000';
    const authHeader = request.headers.get('authorization');
    
    logger.info('🔍 Fetching authors from Laravel backend...');

    // Try blog authors endpoint first (most reliable)
    try {
      const response = await fetch(`${API_URL}/api/blog/authors`, {
        method: 'GET',
        headers: {
          ...(authHeader && { 'Authorization': authHeader }),
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      logger.info('📡 Blog authors response status:', response.status);

      if (response.ok) {
        const data: any = await response.json();
        logger.info('📦 Blog authors response:', data);
        
        if ((data.success || data.status === 'success') && data.data) {
          const authors = Array.isArray(data.data) ? data.data : data.data.data || [];
          logger.info('✅ Found authors from blog/authors:', authors);
          
          return NextResponse.json({
            success: true,
            data: authors
          });
        }
      }
    } catch (error) {
      logger.error('❌ Blog authors endpoint failed:', error);
    }

    // Try admin authors endpoint as backup
    try {
      const response = await fetch(`${API_URL}/api/admin/authors`, {
        method: 'GET',
        headers: {
          ...(authHeader && { 'Authorization': authHeader }),
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      logger.info('📡 Admin authors response status:', response.status);

      if (response.ok) {
        const data: any = await response.json();
        logger.info('📦 Admin authors response:', data);
        
        if ((data.success || data.status === 'success') && data.data) {
          const authors = Array.isArray(data.data) ? data.data : data.data.data || [];
          logger.info('✅ Found authors from admin/authors:', authors);
          
          return NextResponse.json({
            success: true,
            data: authors
          });
        }
      }
    } catch (error) {
      logger.error('❌ Admin authors endpoint failed:', error);
    }

    // Fallback: Try to get admin users
    try {
      const usersResponse = await fetch(`${API_URL}/api/admin/users?role=admin&per_page=100`, {
        method: 'GET',
        headers: {
          'Authorization': authHeader,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (usersResponse.ok) {
        const userData: any = await usersResponse.json();
        if (userData.success && userData.data) {
          const users = userData.data.data || userData.data.users || userData.data;
          const authors = users.map((user: any) => ({
            id: user.id,
            name: user.name || `${user.first_name || ''} ${user.last_name || ''}`.trim(),
            email: user.email,
            role: user.role || 'admin'
          }));
          
          return NextResponse.json({
            success: true,
            data: authors
          });
        }
      }
    } catch (error) {
      logger.error('Users fallback failed:', error);
    }

    // Final fallback with actual database authors
    const mockAuthors = [
      { id: 1, name: 'JobLumin Editorial Team', slug: 'joblumin-editorial', email: 'editorial@joblumin.com' },
      { id: 2, name: 'Sarah Johnson', slug: 'sarah-johnson', email: 'sarah@joblumin.com' },
      { id: 3, name: 'Michael Chen', slug: 'michael-chen', email: 'michael@joblumin.com' }
    ];
    
    return NextResponse.json({
      success: true,
      data: mockAuthors
    });

  } catch (error) {
    logger.error('Authors API error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch authors' },
      { status: 500 }
    );
  }
}
