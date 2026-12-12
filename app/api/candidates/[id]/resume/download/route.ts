import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/app/lib/logger';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: candidateId } = await params;
    const { searchParams } = new URL(request.url);
    const forceDownload = searchParams.get('download') !== 'false'; // Default to download
    
    // Get the backend API URL
    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

    // Forward the session cookie from the client (auth model is httpOnly laravel_session)
    const cookieHeader = request.headers.get('cookie') || '';

    if (!cookieHeader) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }
    
    // Fetch the candidate data to get the resume URL
    const candidateResponse = await fetch(`${backendUrl}/candidates/${candidateId}`, {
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
        { error: 'No resume found for this candidate' },
        { status: 404 }
      );
    }

    // Use the Laravel backend API endpoint to serve the resume file
    const resumeApiUrl = `${backendUrl}/candidates/${candidateId}/resume/view`;
    
    logger.info('🔗 Fetching resume from backend API:', resumeApiUrl);
    
    // Fetch the actual file from the backend API
    const fileResponse = await fetch(resumeApiUrl, {
      headers: {
        'Cookie': cookieHeader,
        'Accept': 'application/pdf, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      },
    });
    
    if (!fileResponse.ok) {
      logger.error('Failed to fetch resume file:', fileResponse.status, fileResponse.statusText);
      return NextResponse.json(
        { error: 'Resume file not accessible' },
        { status: 404 }
      );
    }
    
    // Get the file content
    const fileBuffer = await fileResponse.arrayBuffer();
    
    // Get content type from backend response
    const contentType = fileResponse.headers.get('content-type') || 'application/pdf';
    
    // Get candidate name for filename  
    const candidateName = candidateData.data?.name || 'candidate';
    const sanitizedName = candidateName.replace(/[^a-zA-Z0-9]/g, '_');
    
    // Determine file extension from content type
    let fileExtension = 'pdf';
    if (contentType.includes('msword')) {
      fileExtension = 'doc';
    } else if (contentType.includes('wordprocessingml')) {
      fileExtension = 'docx';
    }
    
    const filename = `${sanitizedName}_resume.${fileExtension}`;
    
    // Set headers based on whether it's for download or view
    const headers: Record<string, string> = {
      'Content-Type': contentType,
      'Content-Length': fileBuffer.byteLength.toString(),
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
    };
    
    if (forceDownload) {
      headers['Content-Disposition'] = `attachment; filename="${filename}"`;
    } else {
      headers['Content-Disposition'] = `inline; filename="${filename}"`;
    }
    
    // Create response with proper headers
    const response = new NextResponse(fileBuffer, {
      status: 200,
      headers,
    });
    
    return response;
    
  } catch (error: any) {
    logger.error('Error processing resume request:', error);
    return NextResponse.json(
      { error: 'Internal server error while processing resume' },
      { status: 500 }
    );
  }
}
