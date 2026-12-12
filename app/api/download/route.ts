import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as any;
    const { file_url, candidate_id, filename } = body;
    
    // Forward the session cookie from the client (auth model is httpOnly laravel_session)
    const cookieHeader = request.headers.get('cookie') || '';
    
    if (!cookieHeader) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    if (!file_url && !candidate_id) {
      return NextResponse.json(
        { error: 'Either file_url or candidate_id must be provided' },
        { status: 400 }
      );
    }
    
    // Get the backend API URL
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
    let fullFileUrl: string;
    
    if (candidate_id) {
      // If candidate_id is provided, fetch the candidate data to get the file URL
      const candidateResponse = await fetch(`${backendUrl}/candidates/${candidate_id}`, {
        headers: {
          'Cookie': cookieHeader,
          'Accept': 'application/json',
        },
      });
      
      if (!candidateResponse.ok) {
        return NextResponse.json(
          { error: 'Candidate not found' },
          { status: 404 }
        );
      }
      
      const candidateData = await candidateResponse.json() as any;
      const resumeUrl = candidateData.data?.resume_url;
      
      if (!resumeUrl) {
        return NextResponse.json(
          { error: 'No file found for this candidate' },
          { status: 404 }
        );
      }
      
      fullFileUrl = resumeUrl;
    } else {
      // Use the provided file_url
      fullFileUrl = file_url;
    }
    
    // Construct the complete file URL
    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
    let constructedUrl: string;
    
    if (fullFileUrl.startsWith('http://') || fullFileUrl.startsWith('https://')) {
      constructedUrl = fullFileUrl;
    } else if (fullFileUrl.startsWith('/')) {
      constructedUrl = `${baseUrl}${fullFileUrl}`;
    } else {
      // Assume it's a storage path
      const cleanUrl = fullFileUrl.startsWith('storage/') ? fullFileUrl : `storage/${fullFileUrl}`;
      constructedUrl = `${baseUrl}/${cleanUrl}`;
    }
    
    logger.debug('🔗 Fetching file from:', constructedUrl);
    
    // Fetch the actual file from the backend
    const fileResponse = await fetch(constructedUrl, {
      headers: {
        'Cookie': cookieHeader,
      },
    });
    
    if (!fileResponse.ok) {
      logger.error('Failed to fetch file:', fileResponse.status, fileResponse.statusText);
      return NextResponse.json(
        { error: 'File not accessible' },
        { status: 404 }
      );
    }
    
    // Get the file content
    const fileBuffer = await fileResponse.arrayBuffer();
    
    // Determine content type and filename
    const contentType = fileResponse.headers.get('content-type') || 'application/octet-stream';
    const defaultFilename = filename || 'download';
    
    // Create response with proper headers for download
    const response = new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${defaultFilename}"`,
        'Content-Length': fileBuffer.byteLength.toString(),
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });
    
    return response;
    
  } catch (error: any) {
    logger.error('Error downloading file:', error);
    return NextResponse.json(
      { error: 'Internal server error while downloading file' },
      { status: 500 }
    );
  }
}
