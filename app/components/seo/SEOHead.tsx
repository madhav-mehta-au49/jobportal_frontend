/**
 * SEO Head Component
 * Universal component for adding SEO metadata to any page
 */

'use client';

import Head from 'next/head';
import { usePathname } from 'next/navigation';
import { SEO_CONFIG } from '../lib/seo/seo-config';

export interface SEOHeadProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  nofollow?: boolean;
  structuredData?: object | object[];
  canonical?: string;
}

export default function SEOHead({
  title,
  description,
  keywords,
  image,
  url,
  type = 'website',
  noindex = false,
  nofollow = false,
  structuredData,
  canonical,
}: SEOHeadProps) {
  const pathname = usePathname();
  
  // Use defaults if not provided
  const pageTitle = title || SEO_CONFIG.defaults.title;
  const pageDescription = description || SEO_CONFIG.defaults.description;
  const pageKeywords = keywords || SEO_CONFIG.defaults.keywords;
  const pageImage = image || `${SEO_CONFIG.siteUrl}${SEO_CONFIG.defaultOgImage}`;
  const pageUrl = url || canonical || `${SEO_CONFIG.siteUrl}${pathname}`;
  
  // Build robots directive
  const robotsDirective = noindex || nofollow 
    ? `${noindex ? 'noindex' : 'index'}, ${nofollow ? 'nofollow' : 'follow'}`
    : 'index, follow';

  return (
    <Head>
      {/* Primary Meta Tags */}
      <title>{pageTitle}</title>
      <meta name="title" content={pageTitle} />
      <meta name="description" content={pageDescription} />
      {pageKeywords && <meta name="keywords" content={pageKeywords} />}
      <meta name="robots" content={robotsDirective} />
      <link rel="canonical" href={pageUrl} />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={pageUrl} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDescription} />
      <meta property="og:image" content={pageImage} />
      <meta property="og:site_name" content={SEO_CONFIG.siteName} />
      <meta property="og:locale" content="en_IN" />

      {/* Twitter */}
      <meta property="twitter:card" content="summary_large_image" />
      <meta property="twitter:url" content={pageUrl} />
      <meta property="twitter:title" content={pageTitle} />
      <meta property="twitter:description" content={pageDescription} />
      <meta property="twitter:image" content={pageImage} />
      {SEO_CONFIG.social.twitter && (
        <meta name="twitter:site" content={SEO_CONFIG.social.twitter} />
      )}

      {/* Structured Data */}
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              Array.isArray(structuredData) 
                ? { '@context': 'https://schema.org', '@graph': structuredData }
                : structuredData
            ),
          }}
        />
      )}
    </Head>
  );
}
