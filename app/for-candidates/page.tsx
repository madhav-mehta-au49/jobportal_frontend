import React from 'react';
import { Metadata } from 'next';
import Navigation from './components/Navigation';
import HeroSection from './components/HeroSection';
import FunnelJobsByCategory from './components/FunnelJobsByCategory';
import ProblemsSection from './components/ProblemsSection';
import SolutionsSection from './components/SolutionsSection';
import FeaturesSection from './components/FeaturesSection';
import VideoSection from './components/VideoSection';
import TestimonialsSection from './components/TestimonialsSection';
import BlogSection from './components/BlogSection';
import FAQSection from './components/FAQSection';
import PricingSection from './components/PricingSection';
import HorizontalSignupSection from './components/HorizontalSignupSection';
import AIResumeSignupCTA from './components/AIResumeSignupCTA';
import Footer from '../../components/footer';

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
  title: 'For Candidates | Find Your Dream Job | JobLumin',
  description:
    'Discover thousands of job opportunities across India. Connect directly with hiring managers, get AI-powered resume reviews, and land your dream job faster with JobLumin.',
  keywords: [
    'job search',
    'career opportunities',
    'find jobs',
    'job portal India',
    'career growth',
    'resume builder',
    'direct HR connection',
    'AI resume review',
    'job listings',
    'employment opportunities'
  ].join(', '),
  openGraph: {
    title: 'For Candidates | Find Your Dream Job | JobLumin',
    description:
      'Discover thousands of job opportunities. Connect directly with hiring managers and land your dream job faster.',
    url: 'https://www.joblumin.com/for-candidates',
    siteName: 'JobLumin',
    type: 'website',
    images: [
      {
        url: 'https://www.joblumin.com/og-candidates.png',
        width: 1200,
        height: 630,
        alt: 'JobLumin - For Job Seekers'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'For Candidates | Find Your Dream Job | JobLumin',
    description:
      'Discover thousands of job opportunities. Connect directly with hiring managers and land your dream job faster.',
    images: ['https://www.joblumin.com/og-candidates.png']
  },
  alternates: {
    canonical: 'https://www.joblumin.com/for-candidates'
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

// ============================================================================
// Structured Data (Schema.org)
// ============================================================================

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'For Candidates - JobLumin',
  description:
    'Find your dream job with JobLumin. Connect directly with hiring managers, get AI-powered resume reviews, and access thousands of job opportunities.',
  url: 'https://www.joblumin.com/for-candidates',
  inLanguage: 'en-IN',
  isPartOf: {
    '@type': 'WebSite',
    name: 'JobLumin',
    url: 'https://www.joblumin.com'
  },
  about: {
    '@type': 'Thing',
    name: 'Job Search and Career Services',
    description: 'Online platform connecting job seekers with employers'
  },
  mainEntity: {
    '@type': 'Service',
    name: 'JobLumin Career Services',
    provider: {
      '@type': 'Organization',
      name: 'JobLumin',
      url: 'https://www.joblumin.com'
    },
    serviceType: 'Job Search and Career Services',
    areaServed: 'India',
    audience: {
      '@type': 'Audience',
      audienceType: 'Job Seekers'
    }
  }
};

// ============================================================================
// Server Component
// ============================================================================

export default function ForCandidatesPage() {
  return (
    <>
      {/* Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <div className="min-h-screen bg-white overflow-x-hidden">
        <Navigation />
        <HeroSection />
        <FunnelJobsByCategory />
        <ProblemsSection />
        <SolutionsSection />
        <FeaturesSection />
        {/* <VideoSection /> */}
        <AIResumeSignupCTA />
        <TestimonialsSection />
        <BlogSection />
        <FAQSection />
        <PricingSection />
        <HorizontalSignupSection />
        <Footer />
      </div>
    </>
  );
}
