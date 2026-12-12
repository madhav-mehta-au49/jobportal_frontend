import { ImageResponse } from 'next/og';
import { logger } from '@/app/lib/logger';
import { NextRequest } from 'next/server';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const title = searchParams.get('title') || 'Job Opportunity';
    const company = searchParams.get('company') || 'Company';
    const location = searchParams.get('location') || 'Location';
    const logo = searchParams.get('logo');

    return new ImageResponse(
      (
        <div
          style={{
            height: '100%',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#ffffff',
            backgroundImage: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              backgroundColor: 'white',
              borderRadius: '12px',
              padding: '40px',
              margin: '20px',
              boxShadow: '0 20px 40px -12px rgba(0, 0, 0, 0.25)',
              maxWidth: '720px',
              width: '90%',
            }}
          >
            {/* Logo */}
            {logo && (
              <img
                src={logo}
                alt={company}
                style={{
                  width: '60px',
                  height: '60px',
                  objectFit: 'contain',
                  marginBottom: '16px',
                  borderRadius: '8px',
                }}
              />
            )}
            
            {/* Job Title */}
            <div
              style={{
                fontSize: '36px',
                fontWeight: 'bold',
                textAlign: 'center',
                color: '#1f2937',
                lineHeight: '1.2',
                marginBottom: '12px',
                maxWidth: '600px',
              }}
            >
              {title}
            </div>
            
            {/* Company and Location */}
            <div
              style={{
                fontSize: '24px',
                color: '#059669',
                fontWeight: '600',
                textAlign: 'center',
                marginBottom: '6px',
              }}
            >
              {company}
            </div>
            
            <div
              style={{
                fontSize: '18px',
                color: '#6b7280',
                textAlign: 'center',
                marginBottom: '20px',
              }}
            >
              📍 {location}
            </div>
            
            {/* JobLumin Branding */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                fontSize: '16px',
                color: '#059669',
                fontWeight: '600',
              }}
            >
              💼 JobLumin
            </div>
          </div>
        </div>
      ),
      {
        width: 800,
        height: 418,
      },
    );
  } catch (e: any) {
    logger.error('Error generating job OG image:', e.message);
    return new Response(`Failed to generate the image`, {
      status: 500,
    });
  }
}
