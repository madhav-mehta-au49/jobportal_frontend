import { Metadata } from 'next';
import Header from "@/app/web/components/header";
import { EmployeeHeader } from "@/components/EmployeeHeader";
import SubHeader from "@/components/subheader";
import Footer from "@/components/footer";
import AboutPageClient from './AboutPageClient';
import { COMPANY_PHONE_E164, COMPANY_EMAIL, COMPANY_NAME, COMPANY_ADDRESS_LINES } from '@/config/site';

// ============================================================================
// ISR Configuration
// ============================================================================

/**
 * Static page - revalidate every 24 hours
 * Marketing content changes infrequently
 */
export const revalidate = 86400; // 24 hours

// ============================================================================
// Metadata Generation
// ============================================================================

export const metadata: Metadata = {
  title: 'About Us | Where Ambition Meets Opportunity',
  description: 'Learn about JobPortal\'s mission to connect talented professionals with top employers. Discover how we\'re making hiring smarter, faster, and more transparent through innovative technology and a human-first approach.',
  keywords: [
    'about JobPortal',
    'job portal mission',
    'career platform',
    'recruitment technology',
    'job search innovation',
    'employer branding',
    'talent acquisition',
    'ai-powered hiring'
  ],
  openGraph: {
    title: 'About Us | Where Ambition Meets Opportunity',
    description: 'Discover how JobPortal is transforming the way people find jobs and companies find talent. Learn about our mission, values, and innovative approach to recruitment.',
    type: 'website',
    url: 'https://www.JobPortal.com/about',
    siteName: 'JobPortal',
    images: [
      {
        url: '/og-about.jpg',
        width: 1200,
        height: 630,
        alt: 'JobPortal - About Us'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About Us | Where Ambition Meets Opportunity',
    description: 'Learn about JobPortal\'s mission to connect talented professionals with top employers through innovative technology.',
    images: ['/og-about.jpg']
  },
  alternates: {
    canonical: 'https://www.JobPortal.com/about'
  }
};

// ============================================================================
// About Page - Server Component
// ============================================================================

// Organization structured data for SEO
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.JobPortal.com';

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "JobPortal",
  "legalName": COMPANY_NAME,
  "url": BASE_URL,
  "logo": `${BASE_URL}/JobPortal.png`,
  "foundingDate": "2023",
  "description": "JobPortal is a comprehensive job portal connecting talented professionals with top employers through innovative technology and a human-first approach.",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": COMPANY_ADDRESS_LINES[0],
    "addressLocality": "Bengaluru",
    "addressRegion": "Karnataka",
    "postalCode": "560103",
    "addressCountry": "IN"
  },
  "contactPoint": {
    "@type": "ContactPoint",
    "telephone": COMPANY_PHONE_E164,
    "contactType": "Customer Service",
    "email": COMPANY_EMAIL,
    "availableLanguage": ["English", "Hindi"]
  },
  "sameAs": [],
  "slogan": "Where Ambition Meets Opportunity",
  "brand": {
    "@type": "Brand",
    "name": "JobPortal"
  }
};

export default function AboutPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-teal-50 to-blue-50">
        <Header />
        <EmployeeHeader />
        <SubHeader />

        <AboutPageClient />

        <Footer />
      </div>
    </>
  );
}
