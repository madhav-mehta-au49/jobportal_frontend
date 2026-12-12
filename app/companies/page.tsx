import React, { Suspense } from 'react';
import { Metadata } from 'next';
import { logger } from '@/app/lib/logger';
import Footer from '@/components/footer';
import SubHeader from '@/components/subheader';
import Header from '../web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import { formatImageUrl } from '@/app/utils/url-helpers';
import CompaniesDirectoryClient from './CompaniesDirectoryClient';

// ============================================================================
// ISR Configuration
// ============================================================================

/**
 * Revalidate companies directory every 30 minutes
 * This enables Incremental Static Regeneration for optimal performance
 */
export const revalidate = 14400; // 4 hours

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface Company {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  industry: string | null;
  logo_url: string | null;
  location: string | null;
  is_following?: boolean;
  is_saved?: boolean;
  rating?: number;
  total_reviews?: number;
}

interface CompaniesResponse {
  status: string;
  data: {
    data: Company[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

interface PageProps {
  searchParams: Promise<{
    search?: string;
    industry?: string;
    size?: string;
    location?: string;
    sort_by?: string;
    page?: string;
  }>;
}

// ============================================================================
// Metadata Generation
// ============================================================================

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const resolvedSearchParams = await searchParams;
  const search = resolvedSearchParams.search || '';
  const industry = resolvedSearchParams.industry || '';
  
  // Build dynamic title based on filters
  let title = 'Browse Companies';
  if (search) {
    title = `Search Results: ${search} | Companies`;
  } else if (industry) {
    title = `${industry} Companies`;
  }
  
  const description = search
    ? `Find companies matching "${search}". Browse top employers, read reviews, and explore job opportunities.`
    : 'Browse companies hiring on JobLumin. Discover top employers, read reviews, and find your next career opportunity.';

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.joblumin.com';
  const currentUrl = `${baseUrl}/companies`;

  return {
    title: `${title} | JobLumin`,
    description,
    keywords: [
      'companies',
      'employers',
      'company directory',
      'company profiles',
      'company reviews',
      'top employers',
      industry && `${industry} companies`,
      'job opportunities'
    ].filter(Boolean).join(', '),
    openGraph: {
      title: `${title} | JobLumin`,
      description,
      url: currentUrl,
      siteName: 'JobLumin',
      type: 'website',
      images: [
        {
          url: `${baseUrl}/og-companies.png`,
          width: 1200,
          height: 630,
          alt: 'JobLumin Companies Directory'
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | JobLumin`,
      description,
      images: [`${baseUrl}/og-companies.png`]
    },
    alternates: {
      canonical: currentUrl
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1
      }
    }
  };
}

// ============================================================================
// Static Params Generation (for build-time optimization)
// ============================================================================

export async function generateStaticParams() {
  // Generate static pages for common industry filters
  const commonIndustries = [
    'Technology',
    'Healthcare',
    'Finance',
    'Education',
    'Retail',
    'Manufacturing',
    'Construction',
    'Hospitality',
    'Transportation',
    'Marketing'
  ];

  return commonIndustries.map((industry) => ({
    industry: industry.toLowerCase()
  }));
}

// ============================================================================
// Data Fetching Functions
// ============================================================================

/**
 * Fetch companies with ISR caching
 */
async function fetchCompanies(filters: {
  search?: string;
  industry?: string;
  size?: string;
  location?: string;
  sort_by?: string;
  page?: number;
  per_page?: number;
}): Promise<CompaniesResponse | null> {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  try {
    // Build query string
    const params = new URLSearchParams();
    if (filters.search) params.append('search', filters.search);
    if (filters.industry) params.append('industry', filters.industry);
    if (filters.size) params.append('size', filters.size);
    if (filters.location) params.append('location', filters.location);
    if (filters.sort_by) params.append('sort_by', filters.sort_by);
    if (filters.page) params.append('page', filters.page.toString());
    if (filters.per_page) params.append('per_page', filters.per_page.toString());

    const url = `${API_URL}/companies${params.toString() ? `?${params.toString()}` : ''}`;
    
    logger.debug(`Fetching companies from: ${url}`);

    const response = await fetch(url, {
      next: {
        revalidate: 1800, // Cache for 30 minutes
        tags: ['companies', `companies-${filters.industry || 'all'}`]
      }
    });

    if (!response.ok) {
      logger.error(`Failed to fetch companies: ${response.status} ${response.statusText}`);
      return null;
    }

    const data = await response.json();
    return data;
  } catch (error) {
    logger.error('Error fetching companies:', error);
    return null;
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Generate slug from company name
 */
function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

// ============================================================================
// Structured Data (Schema.org)
// ============================================================================

function generateStructuredData(companies: Company[], totalCompanies: number) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.joblumin.com';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Company Directory',
    description: 'Browse companies hiring on JobLumin',
    url: `${baseUrl}/companies`,
    numberOfItems: totalCompanies,
    itemListElement: companies.slice(0, 10).map((company, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Organization',
        '@id': `${baseUrl}/companies/${company.slug || company.id}`,
        name: company.name,
        description: company.description || '',
        logo: formatImageUrl(company.logo_url),
        url: `${baseUrl}/companies/${company.slug || company.id}`,
        ...(company.industry && { industry: company.industry }),
        ...(company.location && { address: { '@type': 'PostalAddress', addressLocality: company.location } })
      }
    }))
  };
}

// ============================================================================
// Main Server Component
// ============================================================================

export default async function CompaniesPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  logger.debug('CompaniesPage server component loaded with searchParams:', resolvedSearchParams);

  // Parse search params
  const filters = {
    search: resolvedSearchParams.search || '',
    industry: resolvedSearchParams.industry,
    size: resolvedSearchParams.size,
    location: resolvedSearchParams.location,
    sort_by: resolvedSearchParams.sort_by || 'name_asc',
    page: parseInt(resolvedSearchParams.page || '1', 10),
    per_page: 5
  };

  // Fetch initial companies data with ISR
  const companiesData = await fetchCompanies(filters);

  // Extract data and metadata
  const initialCompanies = companiesData?.status === 'success' ? companiesData.data.data : [];
  const initialMeta = companiesData?.status === 'success'
    ? {
        current_page: companiesData.data.current_page,
        last_page: companiesData.data.last_page,
        per_page: companiesData.data.per_page,
        total: companiesData.data.total
      }
    : null;

  // Generate structured data for SEO
  const structuredData = initialMeta ? generateStructuredData(initialCompanies, initialMeta.total) : null;

  return (
    <>
      {/* Inject structured data */}
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      )}

      <Header />
      <EmployeeHeader />
      <SubHeader />

      <div className="min-h-screen bg-gray-50">
        <Suspense
          fallback={
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
              <div className="flex justify-center items-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
              </div>
            </div>
          }
        >
          <CompaniesDirectoryClient
            initialCompanies={initialCompanies}
            initialMeta={initialMeta}
            initialFilters={filters}
          />
        </Suspense>
      </div>

      <Footer />
    </>
  );
}
