import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

interface Blog {
  id: number;
  title: string;
  slug: string;
  meta_title?: string;
  meta_description?: string;
  meta_keywords?: string;
  canonical_url?: string;
  og_image?: string;
  featured_image?: string;
  excerpt?: string;
  content?: string;
  image?: string;
  category?: string;
  is_published: number;
  published_at?: string;
  created_at: string;
  updated_at: string;
  author_id?: number;
  category_id?: number;
  author?: {
    id: number;
    name: string;
    email?: string;
  };
  category_obj?: {
    id: number;
    name: string;
    slug: string;
  };
  tags?: Array<{
    id: number;
    name: string;
    slug: string;
  }>;
  views_count?: number;
}

// Get the backend API URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const BACKEND_URL = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;

// GET: Fetch all blogs from Laravel backend
export async function GET(request: NextRequest) {
  try {
    // Quick test endpoint
    const { searchParams } = new URL(request.url);
    if (searchParams.get('test') === 'true') {
      return NextResponse.json({
        success: true,
        message: 'Next.js API route is working',
        timestamp: new Date().toISOString(),
        backend_url: BACKEND_URL
      });
    }

    logger.info('🚀 Next.js API Route GET called');
    
    const { searchParams: params } = new URL(request.url);
    const page = params.get('page') || '1';
    const per_page = params.get('per_page') || '10';
    const search = params.get('search') || '';
    const status = params.get('status') || '';
    const author = params.get('author') || '';
    const category = params.get('category') || '';
    
    logger.info('🔍 Extracted parameters:', {
      page,
      per_page,
      search,
      status,
      author,
      category
    });

    // Build query parameters for Laravel backend (only include non-empty values)
    // Note: Admin\BlogController expects 'author_id' and 'category_id' parameters
    const queryParams = new URLSearchParams();
    queryParams.append('page', page);
    queryParams.append('per_page', per_page);
    
    if (search) queryParams.append('search', search);
    if (status) queryParams.append('status', status);
    if (author) queryParams.append('author_id', author);  // Changed from 'author' to 'author_id'
    if (category) queryParams.append('category_id', category);  // Changed from 'category' to 'category_id'
    
    logger.info('🔍 Final query params for Laravel (Admin\\BlogController):', queryParams.toString());

    logger.info('🔍 API_URL:', API_URL);
    logger.info('🔍 BACKEND_URL:', BACKEND_URL);
    logger.info('🔍 Fetching blogs from Laravel backend using correct admin endpoint:', `${BACKEND_URL}/api/admin/blogs?${queryParams}`);

    // Fetch from correct admin blogs endpoint (Admin\BlogController)
    const authToken = request.headers.get('Authorization');
    const response = await fetch(`${BACKEND_URL}/api/admin/blogs?${queryParams}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(authToken && { 'Authorization': authToken }),
      },
      cache: 'no-store',
    });

    logger.info('📡 Laravel response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('❌ Laravel API error:', errorText);
      throw new Error(`Backend API error: ${response.status} - ${errorText}`);
    }

    const data: any = await response.json();
    logger.info('✅ Blogs fetched successfully:', data);

    // Extract the actual blog data from Laravel's paginated response
    const laravelData = data.data || {};
    const transformedBlogs = Array.isArray(laravelData) ? laravelData : (laravelData.data || []);
    
    logger.info('🔍 Laravel data structure:', { 
      hasData: !!data.data, 
      isDataArray: Array.isArray(data.data), 
      hasNestedData: !!(data.data && data.data.data),
      blogCount: transformedBlogs.length 
    });
    
    // Transform each blog to add missing fields and proper status
    const blogs = transformedBlogs.map((blog: any) => ({
      ...blog,
      status: blog.is_published === true || blog.is_published === 1 ? 'published' : 'draft',
      views_count: blog.views_count || 0,
      author: blog.author || {
        id: blog.author_id || 1,
        name: 'Admin User',
        email: 'admin@joblumin.com'
      },
      category: blog.category || {
        id: blog.category_id || 1,
        name: 'General',
        slug: 'general'
      },
      tags: blog.tags || []
    }));

    return NextResponse.json({
      success: true,
      data: blogs,
      pagination: {
        current_page: laravelData.current_page || parseInt(page),
        last_page: laravelData.last_page || Math.ceil(blogs.length / parseInt(per_page)),
        per_page: laravelData.per_page || parseInt(per_page),
        total: laravelData.total || blogs.length
      },
      message: 'Blogs fetched successfully'
    });

  } catch (error: any) {
    logger.error('❌ Error fetching blogs:', error);
    
    return NextResponse.json({
      success: false,
      message: error.message || 'Failed to fetch blogs from backend',
      data: [],
      pagination: {
        current_page: 1,
        last_page: 1,
        per_page: 10,
        total: 0
      }
    }, { status: 500 });
  }
}

// POST: Create a new blog
export async function POST(request: NextRequest) {
  try {
    logger.info('🚀 POST request received at Next.js API route');
    
    const body = await request.json() as {
      title: string;
      slug?: string;
      content: string;
      excerpt?: string;
      featured_image?: string;
      status?: 'draft' | 'published' | 'archived';
      author_id: number;
      category_id?: number;
      tag_ids?: number[];
      seo_title?: string;
      seo_description?: string;
      meta_keywords?: string;
      published_at?: string;
    };
    
    logger.info('📝 Raw request body:', JSON.stringify(body, null, 2));
    
    const {
      title,
      slug,
      content,
      excerpt,
      featured_image,
      status,
      author_id,
      category_id,
      tag_ids,
      seo_title,
      seo_description,
      meta_keywords,
      published_at
    } = body;
    
    // Convert string values to appropriate types
    const parsedAuthorId = typeof author_id === 'string' ? parseInt(author_id) : author_id;
    const parsedCategoryId = typeof category_id === 'string' ? parseInt(category_id) : category_id;
    
    // Validate required fields
    if (!title || !content || !parsedAuthorId || parsedAuthorId === 0) {
      logger.error('❌ Validation failed:', { title: !!title, content: !!content, author_id: parsedAuthorId });
      return NextResponse.json({
        success: false,
        message: 'Title, content, and author are required',
        details: { title: !!title, content: !!content, author_id: parsedAuthorId }
      }, { status: 400 });
    }
    
    logger.info('🚀 Creating blog via Laravel backend...', {
      title,
      author_id: parsedAuthorId,
      category_id: parsedCategoryId,
      tag_ids,
      status
    });
    
    // Prepare data for Laravel backend (matching Laravel controller expectations)
    const blogData = {
      title,
      slug: slug || title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-'),
      content,
      excerpt: excerpt || content.substring(0, 150) + '...',
      featured_image: featured_image || '',
      status: status || 'draft', // Laravel expects 'status', not 'is_published'
      author_id: parsedAuthorId,
      category_id: parsedCategoryId || 1,
      tag_ids: tag_ids || [], // Include tag_ids for Laravel
      seo_title: seo_title || title, // Laravel expects 'seo_title'
      seo_description: seo_description || excerpt, // Laravel expects 'seo_description'
      meta_keywords: meta_keywords || '',
      published_at: status === 'published' ? (published_at ? new Date(published_at).toISOString() : new Date().toISOString()) : null,
    };
    
    logger.info('📝 Request body received:', JSON.stringify(body, null, 2));
    logger.info('🔗 Backend URL:', `${BACKEND_URL}/api/admin/blogs`);
    logger.info('📦 Blog data to send:', JSON.stringify(blogData, null, 2));
    
    // Send to Laravel backend
    const authToken = request.headers.get('Authorization');
    const response = await fetch(`${BACKEND_URL}/api/admin/blogs`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(authToken && { 'Authorization': authToken }),
      },
      body: JSON.stringify(blogData),
    });

    logger.info('📡 Laravel POST response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('❌ Laravel API error:', errorText);
      throw new Error(`Backend API error: ${response.status} - ${errorText}`);
    }

    const data: any = await response.json();
    logger.info('✅ Blog created successfully:', data);
    
    return NextResponse.json({
      success: true,
      data: data.data || data,
      message: 'Blog created successfully'
    }, { status: 201 });
    
  } catch (error: any) {
    logger.error('❌ Error creating blog:', error);
    logger.error('❌ Error stack:', error.stack);
    return NextResponse.json({
      success: false,
      message: error.message || 'Failed to create blog',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 });
  }
}

// PUT: Update a blog
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json() as {
      id: number;
      title?: string;
      slug?: string;
      content?: string;
      excerpt?: string;
      featured_image?: string;
      status?: 'draft' | 'published' | 'archived';
      author_id?: number;
      category_id?: number;
      tag_ids?: number[];
      meta_title?: string;
      meta_description?: string;
      meta_keywords?: string;
      published_at?: string;
    };
    
    const { id, ...updateData } = body;
    
    if (!id) {
      return NextResponse.json({
        success: false,
        message: 'Blog ID is required'
      }, { status: 400 });
    }
    
    logger.info('🔄 Updating blog via Laravel backend...', id);
    
    // Prepare data for Laravel backend
    const blogData = {
      ...updateData,
      // Convert status to is_published
      ...(updateData.status && {
        is_published: updateData.status === 'published' ? 1 : 0
      }),
      updated_at: new Date().toISOString()
    };
    
    // Send to Laravel backend
    const response = await fetch(`${BACKEND_URL}/api/admin/blogs/${id}`, {
      method: 'PUT',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        // Add authorization header if available from the request
        ...(request.headers.get('authorization') && {
          'Authorization': request.headers.get('authorization') || ''
        })
      },
      body: JSON.stringify(blogData),
    });

    logger.info('📡 Laravel PUT response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('❌ Laravel API error:', errorText);
      
      if (response.status === 404) {
        return NextResponse.json({
          success: false,
          message: 'Blog not found'
        }, { status: 404 });
      }
      
      throw new Error(`Backend API error: ${response.status} - ${errorText}`);
    }

    const data: any = await response.json();
    logger.info('✅ Blog updated successfully:', data);
    
    return NextResponse.json({
      success: true,
      data: data.data || data,
      message: 'Blog updated successfully'
    });
    
  } catch (error: any) {
    logger.error('❌ Error updating blog:', error);
    return NextResponse.json({
      success: false,
      message: error.message || 'Failed to update blog'
    }, { status: 500 });
  }
}

// DELETE: Delete a blog
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({
        success: false,
        message: 'Blog ID is required'
      }, { status: 400 });
    }
    
    logger.info('🗑️ Deleting blog via Laravel backend...', id);
    
    // Send to Laravel backend
    const response = await fetch(`${BACKEND_URL}/api/admin/blogs/${id}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        // Add authorization header if available from the request
        ...(request.headers.get('authorization') && {
          'Authorization': request.headers.get('authorization') || ''
        })
      },
    });

    logger.info('📡 Laravel DELETE response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('❌ Laravel API error:', errorText);
      
      if (response.status === 404) {
        return NextResponse.json({
          success: false,
          message: 'Blog not found'
        }, { status: 404 });
      }
      
      throw new Error(`Backend API error: ${response.status} - ${errorText}`);
    }

    const data: any = await response.json();
    logger.info('✅ Blog deleted successfully:', data);
    
    return NextResponse.json({
      success: true,
      message: 'Blog deleted successfully'
    });
    
  } catch (error: any) {
    logger.error('❌ Error deleting blog:', error);
    return NextResponse.json({
      success: false,
      message: error.message || 'Failed to delete blog'
    }, { status: 500 });
  }
}
