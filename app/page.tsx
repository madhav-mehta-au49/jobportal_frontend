import React, { Suspense } from "react";
import type { Metadata } from "next";
import Header from "./web/components/header";
import Footer from "@/components/footer";
import HomepageSearchClient from "./components/homepage/HomepageSearchClient";
import AuthenticatedHeaderClient from "./components/homepage/AuthenticatedHeaderClient";
import HeroSectionServer from "./components/homepage/server/HeroSectionServer";
import StatsSectionServer from "./components/homepage/server/StatsSectionServer";
import FeaturedJobsSectionServer from "./components/homepage/server/FeaturedJobsSectionServer";
import LatestJobsSectionServer from "./components/homepage/server/LatestJobsSectionServer";
import TestimonialsSectionServer from "./components/homepage/server/TestimonialsSectionServer";
import AnalyticsTrackingClient from "./components/homepage/AnalyticsTrackingClient";
import JobsByCategorySection from "@/components/JobsByCategorySection";
import FAQSection from '@/components/FAQ/FAQSection';
import { FAQSchema, FAQItem } from '@/app/lib/schema/FAQSchema';
import StructuredData from '@/app/components/seo/StructuredData';
import { generateHomepageJsonLd } from '@/app/lib/seo/homepage-seo';

// ============================================================
// HELPER FUNCTIONS - Declared at top to prevent TDZ in production builds
// ============================================================

function AuthenticatedHeaderWrapper() {
  return <AuthenticatedHeaderClient />;
}

function JobsByCategorySectionWrapper() {
  return (
    <Suspense fallback={
      <div className="bg-white py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-8">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="h-64 bg-gray-200 rounded"></div>
              <div className="h-64 bg-gray-200 rounded"></div>
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    }>
      <JobsByCategorySection />
    </Suspense>
  );
}

// Note: FAQSectionWrapper references homepageFAQs constant defined below
// This is safe because function bodies are only executed at runtime, not during module initialization
function FAQSectionWrapper() {
  return (
    <Suspense fallback={
      <div className="bg-white py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/3 mx-auto"></div>
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </div>
          </div>
        </div>
      </div>
    }>
      <FAQSection faqs={homepageFAQs} className="bg-white" />
    </Suspense>
  );
}

// ============================================================
// MODULE CONSTANTS & CONFIGURATION
// ============================================================

// ISR Configuration - Revalidate every 2 hours for fresh job/stats data
export const revalidate = 7200;

// SEO Metadata
export const metadata: Metadata = {
  title: "Find Your Dream Job Today | JobPortal - Top Job Portal",
  description: "Discover thousands of job opportunities with all the information you need to advance your career. Connect with top companies and find your perfect role.",
  keywords: "jobs, careers, employment, job search, job portal, hiring, recruitment",
  openGraph: {
    title: "Find Your Dream Job Today | JobPortal",
    description: "Discover thousands of job opportunities with all the information you need to advance your career.",
    type: "website",
    url: "https://www.JobPortal.com",
  },
  twitter: {
    card: "summary_large_image",
    title: "Find Your Dream Job Today | JobPortal",
    description: "Discover thousands of job opportunities with all the information you need to advance your career.",
  },
  alternates: {
    canonical: "https://www.JobPortal.com"
  }
};

// Static FAQ data for the homepage
const homepageFAQs: FAQItem[] = [
  {
    question: "How do I create a profile on JobPortal?",
    answer: "Creating a profile is easy! Click on 'Sign Up' and choose whether you're a job seeker or employer. Fill in your basic information, and you can start exploring opportunities right away. For job seekers, we recommend completing your profile with your resume, skills, and work experience to get better job matches."
  },
  {
    question: "Is JobPortal free to use?",
    answer: "Yes! Job seekers can create profiles, search for jobs, and apply to positions completely free. Employers have access to basic job posting features for free, with premium options available for enhanced visibility and advanced recruitment tools."
  },
  {
    question: "How do I apply for jobs on JobPortal?",
    answer: "Once you've created your profile, browse jobs using our search filters. When you find a position you're interested in, click 'Apply Now' on the job listing. You can apply with your JobPortal profile or upload a custom resume and cover letter for specific positions."
  },
  {
    question: "What types of jobs are available on JobPortal?",
    answer: "JobPortal features opportunities across all industries and experience levels, from entry-level positions to executive roles. You'll find full-time, part-time, contract, and remote work opportunities in technology, healthcare, finance, education, and many other sectors."
  },
  {
    question: "How do employers find my profile?",
    answer: "Employers can discover your profile through our candidate search when your skills match their requirements. Make sure to complete your profile with relevant keywords, skills, and experience. You can also set your profile to 'actively seeking' to increase visibility to recruiters."
  },
  {
    question: "Can I save jobs for later?",
    answer: "Absolutely! Click the bookmark icon on any job listing to save it to your 'Saved Jobs' collection. You can access all your saved jobs from your dashboard and apply to them whenever you're ready."
  }
];

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function HomePage() {
  const jsonLd = generateHomepageJsonLd();

  return (
    <div className="min-h-screen bg-slate-50 relative responsive-container">
      <Header />
      
      {/* Client component wrapper for authenticated user header */}
      <AuthenticatedHeaderWrapper />
      
      {/* Hero Section with Search */}
      <HeroSectionServer>
        <HomepageSearchClient initialSearchType="jobs" />
      </HeroSectionServer>

      {/* Stats Section with Analytics Tracking */}
      <AnalyticsTrackingClient sectionId="stats-section" eventType="stats">
        <StatsSectionServer />
      </AnalyticsTrackingClient>

      {/* Featured Jobs Section */}
      <Suspense fallback={
        <div className="container mx-auto px-4 py-8 sm:py-12">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
            <div className="flex gap-4 overflow-hidden">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="shrink-0 w-[240px] sm:w-[260px] lg:w-[280px] h-64 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      }>
        <FeaturedJobsSectionServer />
      </Suspense>

      {/* Latest Jobs Section */}
      <Suspense fallback={
        <div className="container mx-auto px-4 py-8 sm:py-12">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
            <div className="flex gap-4 overflow-hidden">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="shrink-0 w-[240px] sm:w-[260px] lg:w-[280px] h-64 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      }>
        <LatestJobsSectionServer />
      </Suspense>

      {/* Jobs By Category Section */}
      <JobsByCategorySectionWrapper />

      {/* Testimonials Section */}
      <Suspense fallback={
        <div className="bg-white py-12 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="text-center mb-12">
                <div className="h-8 bg-gray-200 rounded w-1/3 mx-auto mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3 mx-auto"></div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-48 bg-gray-200 rounded-xl"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      }>
        <TestimonialsSectionServer />
      </Suspense>

      {/* FAQ Section */}
      <FAQSectionWrapper />

      {/* Footer */}
      <Footer />

      {/* Structured Data for SEO */}
      <StructuredData data={jsonLd} />
      <FAQSchema faqs={homepageFAQs} />
    </div>
  );
}