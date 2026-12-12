import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

// Get the backend API URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const BACKEND_URL = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;

// GET: Fetch a single blog by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    logger.info('🔍 Fetching blog with ID:', id);

    const authToken = request.headers.get('Authorization');
    // Fetch from Laravel backend
    const response = await fetch(`${BACKEND_URL}/api/admin/blogs/${id}`, {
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
      
      if (response.status === 404) {
        return NextResponse.json({
          success: false,
          message: 'Blog not found'
        }, { status: 404 });
      }
      
      throw new Error(`Backend API error: ${response.status} - ${errorText}`);
    }

    const data: any = await response.json();
    logger.info('✅ Blog fetched successfully:', data);

    // Transform the blog data to match frontend expectations
    const blog = data.data;
    const transformedBlog = {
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
    };

    return NextResponse.json({
      success: true,
      data: transformedBlog,
      message: 'Blog fetched successfully'
    });

  } catch (error: any) {
    logger.error('❌ Error fetching blog:', error);
    
    return NextResponse.json({
      success: false,
      message: error.message || 'Failed to fetch blog from backend',
      data: null
    }, { status: 500 });
  }
}

// PUT: Update a blog
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    logger.info('🔄 Updating blog with ID:', id);
    
    const body = await request.json() as {
      title?: string;
      slug?: string;
      content?: string;
      excerpt?: string;
      featured_image?: string;
      status?: 'draft' | 'published' | 'archived';
      author_id?: number;
      category_id?: number;
      tag_ids?: number[];
      published_at?: string;
      
      // SEO Meta Fields
      seo_title?: string;
      seo_description?: string;
      meta_keywords?: string;
      meta_robots?: string;
      canonical_url?: string;
      focus_keyword?: string;
      
      // Open Graph Fields
      og_title?: string;
      og_description?: string;
      og_image?: string;
      og_type?: string;
      
      // Twitter Card Fields
      twitter_title?: string;
      twitter_description?: string;
      twitter_image?: string;
      twitter_card?: string;
      
      // Social Media Fields
      facebook_app_id?: string;
      twitter_site?: string;
      twitter_creator?: string;
      
      // Advanced Fields
      schema_data?: any;
      additional_meta_tags?: any;
    };
    
    logger.info('📝 Update request body:', JSON.stringify(body, null, 2));
    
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
      published_at,
      
      // SEO Meta Fields
      seo_title,
      seo_description,
      meta_keywords,
      meta_robots,
      canonical_url,
      focus_keyword,
      
      // Open Graph Fields
      og_title,
      og_description,
      og_image,
      og_type,
      
      // Twitter Card Fields
      twitter_title,
      twitter_description,
      twitter_image,
      twitter_card,
      
      // Social Media Fields
      facebook_app_id,
      twitter_site,
      twitter_creator,
      
      // Advanced Fields
      schema_data,
      additional_meta_tags,
    } = body;
    
    // Convert string values to appropriate types
    const parsedAuthorId = typeof author_id === 'string' ? parseInt(author_id) : author_id;
    const parsedCategoryId = typeof category_id === 'string' ? parseInt(category_id) : category_id;
    
    // Prepare data for Laravel backend (matching Laravel controller expectations)
    const blogData = {
      // Basic fields
      title,
      slug,
      content,
      excerpt,
      featured_image,
      status: status || 'draft',
      author_id: parsedAuthorId,
      category_id: parsedCategoryId,
      tag_ids: tag_ids || [],
      published_at: status === 'published' ? (published_at ? new Date(published_at).toISOString() : new Date().toISOString()) : null,
      
      // SEO Meta fields (map frontend names to backend names)
      meta_title: seo_title || title,
      meta_description: seo_description,
      meta_keywords: meta_keywords || '',
      meta_robots: meta_robots || 'index,follow',
      canonical_url: canonical_url,
      focus_keyword: focus_keyword,
      
      // Open Graph fields
      og_title: og_title,
      og_description: og_description,
      og_image: og_image,
      og_type: og_type || 'article',
      
      // Twitter Card fields
      twitter_title: twitter_title,
      twitter_description: twitter_description,
      twitter_image: twitter_image,
      twitter_card: twitter_card || 'summary_large_image',
      
      // Social Media fields
      facebook_app_id: facebook_app_id,
      twitter_site: twitter_site,
      twitter_creator: twitter_creator,
      
      // Advanced fields
      schema_data: schema_data,
      additional_meta_tags: additional_meta_tags,
    };
    
    logger.info('📦 Blog data to send:', JSON.stringify(blogData, null, 2));
    
    // Send to Laravel backend
    const authToken = request.headers.get('Authorization');
    const response = await fetch(`${BACKEND_URL}/api/admin/blogs/${id}`, {
      method: 'PUT',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(authToken && { 'Authorization': authToken }),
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
    logger.error('❌ Error stack:', error.stack);
    return NextResponse.json({
      success: false,
      message: error.message || 'Failed to update blog',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 });
  }
}

// DELETE: Delete a blog
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    logger.info('🗑️ Deleting blog with ID:', id);
    
    const authToken = request.headers.get('Authorization');
    // Send to Laravel backend
    const response = await fetch(`${BACKEND_URL}/api/admin/blogs/${id}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        ...(authToken && { 'Authorization': authToken }),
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
