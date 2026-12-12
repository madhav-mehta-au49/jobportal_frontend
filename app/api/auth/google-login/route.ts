import { NextRequest, NextResponse } from 'next/server'
import { logger } from '@/app/lib/logger';

/**
 * Google JavaScript-based OAuth Login Handler
 * SECURITY: Forwards httpOnly cookies from Laravel backend to frontend
 * This endpoint receives JWT credential from Google and forwards to Laravel
 * Laravel sets httpOnly cookie which we forward to the client
 */
export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json()
    
    // Type guard for credential
    if (!body || typeof body !== 'object' || !('credential' in body)) {
      return NextResponse.json(
        { error: 'Missing Google credential' },
        { status: 400 }
      )
    }
    
    const { credential, role } = body as { credential: string; role?: string }
    
    if (!credential || typeof credential !== 'string') {
      return NextResponse.json(
        { error: 'Invalid Google credential' },
        { status: 400 }
      )
    }
    
    logger.info('📱 Received Google credential (JavaScript-based, no redirect!)')
    
    // Forward to Laravel backend for verification
    const backendUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8083'
    const response = await fetch(`${backendUrl}/api/auth/google-verify`, {
      method: 'POST',
      credentials: 'include', // CRITICAL: Forward cookies
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ credential, role: role || 'candidate' }),
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      logger.error('❌ Laravel backend error:', errorText)
      // Try to parse backend's JSON error and forward its message
      let message = 'Backend authentication failed'
      try {
        const errorJson = JSON.parse(errorText)
        if (errorJson.message) message = errorJson.message
      } catch {
        // not JSON, use generic message
      }
      return NextResponse.json(
        { error: message, message, details: errorText },
        { status: response.status }
      )
    }
    
    const data = await response.json()
    logger.info('✅ Laravel backend verified Google credential')
    
    // Extract httpOnly cookie from backend response and forward to client
    const setCookieHeader = response.headers.get('set-cookie')
    const nextResponse = NextResponse.json(data)
    
    // Forward httpOnly cookie from Laravel to client
    if (setCookieHeader) {
      nextResponse.headers.set('set-cookie', setCookieHeader)
      logger.info('🍪 Forwarding httpOnly cookie from backend')
    }
    
    return nextResponse
  } catch (error) {
    logger.error('❌ Google login error:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
