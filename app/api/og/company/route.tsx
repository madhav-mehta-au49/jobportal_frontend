import { ImageResponse } from 'next/og';
import { logger } from '@/app/lib/logger';
import { NextRequest } from 'next/server';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const name = searchParams.get('name') || 'Company';
    const industry = searchParams.get('industry') || 'Industry';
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
            backgroundImage: 'linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              backgroundColor: 'white',
              borderRadius: '16px',
              padding: '60px',
              margin: '40px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              maxWidth: '1000px',
              width: '90%',
            }}
          >
            {/* Logo */}
            {logo && (
              <img
                src={logo}
                alt={name}
                style={{
                  width: '120px',
                  height: '120px',
                  objectFit: 'contain',
                  marginBottom: '30px',
                  borderRadius: '16px',
                }}
              />
            )}
            
            {/* Company Name */}
            <div
              style={{
                fontSize: '56px',
                fontWeight: 'bold',
                textAlign: 'center',
                color: '#1f2937',
                lineHeight: '1.1',
                marginBottom: '20px',
                maxWidth: '800px',
              }}
            >
              {name}
            </div>
            
            {/* Industry */}
            {industry && (
              <div
                style={{
                  fontSize: '28px',
                  color: '#3b82f6',
                  fontWeight: '600',
                  textAlign: 'center',
                  marginBottom: '20px',
                  padding: '8px 24px',
                  backgroundColor: '#dbeafe',
                  borderRadius: '12px',
                }}
              >
                {industry}
              </div>
            )}
            
            {/* Call to Action */}
            <div
              style={{
                fontSize: '24px',
                color: '#6b7280',
                textAlign: 'center',
                marginBottom: '30px',
              }}
            >
              🏢 Explore Company Profile & Jobs
            </div>
            
            {/* JobLumin Branding */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                fontSize: '20px',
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
        width: 1200,
        height: 630,
      },
    );
  } catch (e: any) {
    logger.error('Error generating company OG image:', e.message);
    return new Response(`Failed to generate the image`, {
      status: 500,
    });
  }
}
