import React from 'react';
import { CompanySEOData } from '../seo/company-seo-utils';
import { formatImageUrl } from '@/app/utils/url-helpers';

interface OrganizationSchemaProps {
  company: CompanySEOData;
  reviews?: {
    totalReviews: number;
    averageRating: number;
  };
}

export function generateOrganizationSchema(company: CompanySEOData, reviews?: { totalReviews: number; averageRating: number }) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://joblumin.com';
  
  // Build address for headquarters
  const address = company.headquarters ? {
    "@type": "PostalAddress",
    "addressLocality": company.headquarters.split(',')[0]?.trim() || company.headquarters,
    "addressRegion": company.headquarters.split(',')[1]?.trim() || "",
    "addressCountry": getCountryFromLocation(company.headquarters)
  } : undefined;

  // Build social media profiles
  const sameAs = [];
  if (company.social_links) {
    company.social_links.forEach(link => {
      if (link.url) sameAs.push(link.url);
    });
  }
  if (company.website) {
    sameAs.push(company.website);
  }

  // Build location data
  const locations = company.locations && company.locations.length > 0 ? 
    company.locations.map(location => ({
      "@type": "Place",
      "name": location.city,
      "address": {
        "@type": "PostalAddress",
        "addressLocality": location.city,
        "addressCountry": getCountryCode(location.country)
      }
    })) : undefined;

  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${baseUrl}/companies/${company.slug}#organization`,
    "name": company.name,
    "description": company.description ? company.description.replace(/<[^>]*>/g, '') : undefined,
    "url": company.website || `${baseUrl}/companies/${company.slug}`,
    "logo": company.logo_url ? formatLogoUrl(company.logo_url) : undefined,
    "image": company.logo_url ? formatLogoUrl(company.logo_url) : undefined,
    "foundingDate": company.founded ? company.founded.toString() : undefined,
    "numberOfEmployees": company.employees ? {
      "@type": "QuantitativeValue",
      "value": company.employees
    } : undefined,
    "address": address,
    "contactPoint": [{
      "@type": "ContactPoint",
      "contactType": "customer service",
      "url": company.website || `${baseUrl}/companies/${company.slug}`
    }],
    "sameAs": sameAs.length > 0 ? sameAs : undefined,
    "industry": company.industry,
    "knowsAbout": company.specialties && company.specialties.length > 0 ? 
      company.specialties.map(s => typeof s === 'string' ? s : s.specialty) : undefined,
    "location": locations,
    "aggregateRating": reviews && reviews.totalReviews > 0 ? {
      "@type": "AggregateRating",
      "ratingValue": reviews.averageRating.toString(),
      "reviewCount": reviews.totalReviews.toString(),
      "bestRating": "5",
      "worstRating": "1"
    } : undefined,
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `${baseUrl}/companies/${company.slug}`
    },
    "potentialAction": [
      {
        "@type": "SearchAction",
        "target": `${baseUrl}/companies/${company.slug}?query={search_term_string}`,
        "query-input": "required name=search_term_string"
      },
      {
        "@type": "ViewAction",
        "target": `${baseUrl}/companies/${company.slug}`,
        "name": `View ${company.name} profile`
      }
    ],
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": `Jobs at ${company.name}`,
      "itemListElement": [{
        "@type": "Offer",
        "category": "Employment",
        "description": `Career opportunities at ${company.name}`,
        "url": `${baseUrl}/companies/${company.slug}`
      }]
    }
  };

  // Remove undefined properties
  return JSON.parse(JSON.stringify(schema));
}

const OrganizationSchema: React.FC<OrganizationSchemaProps> = ({ company, reviews }) => {
  const schema = generateOrganizationSchema(company, reviews);
  
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
};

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

export default OrganizationSchema;
