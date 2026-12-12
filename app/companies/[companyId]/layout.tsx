import { Metadata } from 'next';
import { logger } from '@/app/lib/logger';
import { generateCompanyMetadata, CompanySEOData } from '../../lib/seo/company-seo-utils';

interface CompanyPageParams {
  params: Promise<{
    companyId: string; // This is actually the company slug
  }>;
}

export async function generateMetadata({ params }: CompanyPageParams): Promise<Metadata> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  const { companyId } = await params;
  
  try {
    const response = await fetch(`${apiUrl}/companies/${companyId}`, {
      next: { revalidate: 3600 }, // Cache for 1 hour
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      logger.error(`Failed to fetch company ${companyId}: ${response.status}`);
      return {
        title: 'Company Not Found | JobLumin',
        description: 'The requested company profile could not be found. Browse our company directory.',
        robots: { index: false, follow: true }
      };
    }
    
    const data: any = await response.json();
    const company = data.data?.company || data.data || data;
    
    if (!company) {
      return {
        title: 'Company Not Found | JobLumin',
        description: 'The requested company profile could not be found. Browse our company directory.',
        robots: { index: false, follow: true }
      };
    }

    // Map the API response to our SEO data interface
    const companySEOData: CompanySEOData = {
      id: company.id,
      name: company.name,
      description: company.description || '',
      industry: company.industry,
      logo_url: company.logo_url,
      website: company.website,
      headquarters: company.headquarters,
      size: company.size,
      founded: company.founded,
      employees: company.employees,
      followers: company.followers,
      slug: company.slug || companyId,
      verified: company.verified || false,
      locations: company.locations || [],
      social_links: company.social_links || [],
      specialties: company.specialties || [],
      created_at: company.created_at,
      updated_at: company.updated_at
    };

    const metadata = generateCompanyMetadata(companySEOData);
    
    // Ensure canonical URL is set correctly
    const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    const canonicalUrl = `${BASE_URL}/companies/${companyId}`;
    
    return {
      ...metadata,
      alternates: {
        canonical: canonicalUrl,
      },
    };
    
  } catch (error) {
    logger.error('Error generating company metadata:', error);
    return {
      title: 'Company Profile | JobLumin',
      description: 'Discover companies, read reviews, and explore career opportunities on JobLumin.',
      robots: { index: true, follow: true }
    };
  }
}

export default function CompanyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
