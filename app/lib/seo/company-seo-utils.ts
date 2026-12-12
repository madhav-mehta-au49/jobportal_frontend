import { Metadata } from 'next';
import { formatImageUrl } from '@/app/utils/url-helpers';

export interface CompanySEOData {
  id: number;
  name: string;
  description: string;
  industry?: string;
  logo_url?: string;
  website?: string;
  headquarters?: string;
  size?: string;
  founded?: number;
  employees?: number;
  followers?: number;
  slug: string;
  verified?: boolean;
  locations?: Array<{
    city: string;
    country: string;
    is_primary?: boolean;
  }>;
  social_links?: Array<{
    platform: string;
    url: string;
  }>;
  specialties?: Array<{
    specialty: string;
  }>;
  created_at: string;
  updated_at: string;
}

export function generateCompanyMetadata(company: CompanySEOData): Metadata {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  const companyUrl = `${baseUrl}/companies/${company.slug}`;
  
  // Generate optimized meta title (50-60 characters)
  const metaTitle = `${company.name} Jobs & Company Profile | ${company.industry || 'Careers'} | JobLumin`;
  
  // Generate optimized meta description (150-160 characters)
  const employeeInfo = company.employees ? `${company.employees.toLocaleString()} employees. ` : '';
  const locationInfo = company.headquarters ? `Based in ${company.headquarters}. ` : '';
  const industryInfo = company.industry ? `${company.industry} industry. ` : '';
  
  const metaDescription = `Explore ${company.name} careers and company profile. ${industryInfo}${employeeInfo}${locationInfo}Find jobs, read reviews, and apply now on JobLumin!`;
  
  // Generate keywords
  const specialtiesKeywords = company.specialties ? company.specialties.map(s => s.specialty).join(', ') : '';
  const keywords = [
    company.name,
    company.industry,
    company.headquarters,
    'jobs',
    'careers',
    'company profile',
    'employer',
    'reviews',
    'hiring',
    specialtiesKeywords
  ].filter(Boolean).join(', ');

  // Clean description for social sharing (remove HTML tags)
  const cleanDescription = company.description 
    ? company.description.replace(/<[^>]*>/g, '').substring(0, 200) + '...'
    : `${company.name} is hiring! Explore career opportunities and company culture.`;
  
  // Generate Open Graph image URL
  const ogImage = company.logo_url 
    ? `${baseUrl}/api/og/company?name=${encodeURIComponent(company.name)}&industry=${encodeURIComponent(company.industry || '')}&logo=${encodeURIComponent(company.logo_url)}`
    : `${baseUrl}/api/og/company?name=${encodeURIComponent(company.name)}&industry=${encodeURIComponent(company.industry || '')}`;

  return {
    title: metaTitle,
    description: metaDescription.substring(0, 160),
    keywords,
    authors: [{ name: 'JobLumin Team' }],
    robots: { 
      index: true, 
      follow: true,
      'max-snippet': 160,
      'max-image-preview': 'large'
    },
    alternates: {
      canonical: companyUrl
    },
    openGraph: {
      title: `${company.name} - Company Profile & Jobs`,
      description: cleanDescription,
      url: companyUrl,
      siteName: 'JobLumin',
      type: 'website',
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${company.name} - Company Profile on JobLumin`
        }
      ]
    },
    twitter: {
      card: 'summary_large_image',
      title: `${company.name} - Jobs & Company Profile`,
      description: cleanDescription.substring(0, 200),
      images: [ogImage]
    },
    other: {
      'profile:username': company.slug,
      'company:name': company.name,
      'company:industry': company.industry || '',
      'company:location': company.headquarters || '',
      'company:founded': company.founded?.toString() || '',
      'company:employees': company.employees?.toString() || '',
      'company:verified': company.verified ? 'true' : 'false'
    }
  };
}

export function generateCompanyStructuredData(company: CompanySEOData) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  const companyUrl = `${baseUrl}/companies/${company.slug}`;

  // Build address for headquarters
  const address = company.headquarters ? {
    "@type": "PostalAddress",
    "addressLocality": company.headquarters.split(',')[0]?.trim() || company.headquarters,
    "addressRegion": company.headquarters.split(',')[1]?.trim() || "",
    "addressCountry": getCountryFromLocation(company.headquarters)
  } : undefined;

  // Build social media profiles
  const sameAs = company.social_links ? company.social_links.map(link => link.url) : [];
  if (company.website) {
    sameAs.push(company.website);
  }

  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": company.name,
    "description": company.description ? company.description.replace(/<[^>]*>/g, '') : undefined,
    "url": company.website || companyUrl,
    "logo": company.logo_url ? formatLogoUrl(company.logo_url) : undefined,
    "image": company.logo_url ? formatLogoUrl(company.logo_url) : undefined,
    "foundingDate": company.founded ? company.founded.toString() : undefined,
    "numberOfEmployees": company.employees ? {
      "@type": "QuantitativeValue",
      "value": company.employees
    } : undefined,
    "address": address,
    "contactPoint": company.website ? {
      "@type": "ContactPoint",
      "url": company.website,
      "contactType": "customer service"
    } : undefined,
    "sameAs": sameAs.length > 0 ? sameAs : undefined,
    "industry": company.industry,
    "knowsAbout": company.specialties ? company.specialties.map(s => s.specialty) : undefined,
    "location": company.locations && company.locations.length > 0 ? company.locations.map(location => ({
      "@type": "Place",
      "name": location.city,
      "address": {
        "@type": "PostalAddress",
        "addressLocality": location.city,
        "addressCountry": getCountryCode(location.country)
      }
    })) : undefined,
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": "4.5", // This should be dynamic based on actual reviews
      "reviewCount": "1"     // This should be dynamic based on actual reviews
    }
  };
}

export function generateBreadcrumbStructuredData(company: CompanySEOData) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": baseUrl
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Companies",
        "item": `${baseUrl}/companies`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": company.name,
        "item": `${baseUrl}/companies/${company.slug}`
      }
    ]
  };
}

// Helper functions
function formatLogoUrl(logoUrl: string): string {
  return formatImageUrl(logoUrl);
}

function getCountryFromLocation(location: string): string {
  // Simple country detection based on common patterns
  if (location.includes('USA') || location.includes('United States') || 
      location.match(/,\s*[A-Z]{2}$/)) { // e.g., "New York, NY"
    return 'US';
  }
  
  if (location.includes('Canada') || location.includes('CA')) {
    return 'CA';
  }
  
  if (location.includes('UK') || location.includes('United Kingdom') || 
      location.includes('London') || location.includes('Manchester')) {
    return 'GB';
  }
  
  // Default to US for now - this should be improved based on actual location data
  return 'US';
}

function getCountryCode(country: string): string {
  const countryMap: { [key: string]: string } = {
    'United States': 'US',
    'USA': 'US',
    'Canada': 'CA',
    'United Kingdom': 'GB',
    'UK': 'GB',
    'Germany': 'DE',
    'France': 'FR',
    'Italy': 'IT',
    'Spain': 'ES',
    'Australia': 'AU',
    'Japan': 'JP',
    'China': 'CN',
    'India': 'IN',
    'Brazil': 'BR',
    'Mexico': 'MX'
  };
  
  return countryMap[country] || country.substring(0, 2).toUpperCase();
}
