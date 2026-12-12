import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

// Get the backend API URL
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
const BACKEND_URL = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;

// POST: Upload image to Laravel backend
export async function POST(request: NextRequest) {
  try {
    logger.info('🖼️ Uploading image to Laravel backend...');
    logger.info('🔗 Backend URL:', `${BACKEND_URL}/api/admin/upload`);

    // Get the form data from the request
    const formData = await request.formData();
    
    // Verify we have an image file
    const image = formData.get('image') as File;
    if (!image) {
      return NextResponse.json({
        success: false,
        message: 'No image file provided'
      }, { status: 400 });
    }

    logger.info('📤 Image details:', {
      name: image.name,
      size: image.size,
      type: image.type
    });

    // Forward the form data to Laravel backend
    const response = await fetch(`${BACKEND_URL}/api/admin/upload`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        // Add authorization header if available from the request
        ...(request.headers.get('authorization') && {
          'Authorization': request.headers.get('authorization') || ''
        })
      },
      body: formData, // Forward the form data as-is
    });

    logger.info('📡 Laravel upload response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('❌ Laravel upload API error:', errorText);
      
      // Try to parse error as JSON
      let errorMessage = 'Failed to upload image';
      try {
        const errorData: any = JSON.parse(errorText);
        errorMessage = errorData.message || errorMessage;
      } catch {
        errorMessage = errorText || errorMessage;
      }
      
      return NextResponse.json({
        success: false,
        message: errorMessage
      }, { status: response.status });
    }

    const data: any = await response.json();
    logger.info('✅ Image uploaded successfully:', data);

    return NextResponse.json({
      success: true,
      data: data.data || data,
      message: 'Image uploaded successfully'
    });

  } catch (error: any) {
    logger.error('❌ Error uploading image:', error);
    return NextResponse.json({
      success: false,
      message: error.message || 'Failed to upload image'
    }, { status: 500 });
  }
}

// DELETE: Delete image from Laravel backend
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json() as { path: string };
    const { path } = body;

    if (!path) {
      return NextResponse.json({
        success: false,
        message: 'Image path is required'
      }, { status: 400 });
    }

    logger.info('🗑️ Deleting image from Laravel backend:', path);

    // Send delete request to Laravel backend
    const response = await fetch(`${BACKEND_URL}/api/admin/upload`, {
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
      body: JSON.stringify({ path }),
    });

    logger.info('📡 Laravel delete response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('❌ Laravel delete API error:', errorText);
      
      if (response.status === 404) {
        return NextResponse.json({
          success: false,
          message: 'Image not found'
        }, { status: 404 });
      }        let errorMessage = 'Failed to delete image';
        try {
          const errorData: any = JSON.parse(errorText);
          errorMessage = errorData.message || errorMessage;
        } catch {
          errorMessage = errorText || errorMessage;
        }
      
      return NextResponse.json({
        success: false,
        message: errorMessage
      }, { status: response.status });
    }

    const data: any = await response.json();
    logger.info('✅ Image deleted successfully:', data);

    return NextResponse.json({
      success: true,
      message: 'Image deleted successfully'
    });

  } catch (error: any) {
    logger.error('❌ Error deleting image:', error);
    return NextResponse.json({
      success: false,
      message: error.message || 'Failed to delete image'
    }, { status: 500 });
  }
}

// GET: Get uploaded images from Laravel backend
export async function GET(request: NextRequest) {
  try {
    logger.info('📁 Fetching uploaded images from Laravel backend...');

    // Fetch images from Laravel backend
    const response = await fetch(`${BACKEND_URL}/api/admin/upload/images`, {
      method: 'GET',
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

    logger.info('📡 Laravel get images response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('❌ Laravel get images API error:', errorText);
      throw new Error(`Backend API error: ${response.status} - ${errorText}`);
    }

    const data: any = await response.json();
    logger.info('✅ Images fetched successfully:', data);

    return NextResponse.json({
      success: true,
      data: data.data || [],
      message: 'Images fetched successfully'
    });

  } catch (error: any) {
    logger.error('❌ Error fetching images:', error);
    return NextResponse.json({
      success: false,
      message: error.message || 'Failed to fetch images',
      data: []
    }, { status: 500 });
  }
}
