/**
 * Structured Data Component
 * Component for injecting JSON-LD structured data into pages
 */

'use client';

import React, { useEffect } from 'react';

export interface StructuredDataProps {
  data: object | object[];
}

export default function StructuredData({ data }: StructuredDataProps) {
  // Handle both single schema and array of schemas
  const schemaData = Array.isArray(data)
    ? { '@context': 'https://schema.org', '@graph': data }
    : data;

  useEffect(() => {
    // Create script element
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(schemaData, null, 0);
    script.id = `structured-data-${Date.now()}`;
    
    // Append to head
    document.head.appendChild(script);
    
    // Cleanup on unmount
    return () => {
      const existingScript = document.getElementById(script.id);
      if (existingScript) {
        document.head.removeChild(existingScript);
      }
    };
  }, [schemaData]);

  // Return null since we're injecting into head
  return null;
}

/**
 * Helper component for WebSite schema with SearchAction
 */
export function WebSiteSchema({ searchUrl }: { searchUrl: string }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    url: process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: searchUrl,
      },
      'query-input': 'required name=search_term_string',
    },
  };

  return <StructuredData data={schema} />;
}

/**
 * Helper component for Organization schema
 */
export function OrganizationSchema() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'JobPortal',
    url: process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com',
    logo: `${process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com'}/images/joblumin-logo.png`,
    description: 'A job portal connecting talented professionals with top employers.',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Service',
      email: 'hello@example.com',
      areaServed: 'IN',
      availableLanguage: ['English', 'Hindi'],
    },
    sameAs: [],
  };

  return <StructuredData data={schema} />;
}

/**
 * Helper component for BreadcrumbList schema
 */
export function BreadcrumbSchema({ items }: { items: { name: string; url: string }[] }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return <StructuredData data={schema} />;
}
