import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import SafeImage from '@/components/SafeImage';
import {
  getCompanyBySlugSSR,
  getCompanyJobsSSR,
  getSimilarCompaniesSSR,
  getAllCompanySlugsSSR,
} from '@/app/services/companies/companyService';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import Breadcrumb, { BreadcrumbItem } from '@/components/Breadcrumb';
import { CompanyActionsBar } from '@/app/companies/components/CompanyActionsBar';
import { CompanyTabs } from '@/app/companies/components/CompanyTabs';
import { CompanyReviewsClient } from '@/app/companies/components/CompanyReviewsClient';
import { generateCompanyStructuredData, generateBreadcrumbStructuredData } from '@/app/lib/seo/company-seo-utils';
import { formatImageUrl } from '@/app/utils/url-helpers';
import {
  MapPin,
  Users,
  Calendar,
  Globe,
  Briefcase,
  Award,
  CheckCircle,
  ExternalLink,
  Building2,
} from 'lucide-react';

// ISR Configuration - Revalidate every 4 hours (aligned with backend cache)
export const revalidate = 14400;

// Default logo image
const DEFAULT_LOGO_IMAGE = '/Default_company_logo.png';

// Generate static params for top companies at build time
export async function generateStaticParams() {
  try {
    const slugs = await getAllCompanySlugsSSR();
    
    // Pre-render top 100 companies at build time
    return slugs.slice(0, 100).map((slug) => ({
      companyId: slug, // Note: param name is companyId but value is slug
    }));
  } catch (error) {
    console.error('Error generating static params:', error);
    return [];
  }
}

// Generate metadata for SEO
export async function generateMetadata({
  params,
}: {
  params: Promise<{ companyId: string }>;
}): Promise<Metadata> {
  const { companyId } = await params;
  const slug = companyId; // Treat as slug

  try {
    const result = await getCompanyBySlugSSR(slug);

    if (!result) {
      return {
        title: 'Company Not Found | JobLumin',
        description: 'The company you are looking for could not be found.',
      };
    }

    const company = result.company;

    return {
      title: `${company.name} - Company Profile | JobLumin`,
      description: company.description?.slice(0, 160) || `Learn about ${company.name}, explore job opportunities, and connect with their team on JobLumin.`,
      keywords: `${company.name}, ${company.industry}, jobs, careers, company profile`,
      openGraph: {
        title: `${company.name} | JobLumin`,
        description: company.description?.slice(0, 200) || `Explore ${company.name} on JobLumin`,
        url: `https://www.joblumin.com/companies/${company.slug}`,
        siteName: 'JobLumin',
        images: [
          {
            url: formatImageUrl(company.logo_url),
            width: 1200,
            height: 630,
            alt: `${company.name} logo`,
          },
        ],
        type: 'profile',
      },
      twitter: {
        card: 'summary_large_image',
        title: `${company.name} | JobLumin`,
        description: company.description?.slice(0, 200) || `Explore ${company.name} on JobLumin`,
        images: [formatImageUrl(company.logo_url)],
      },
      alternates: {
        canonical: `https://www.joblumin.com/companies/${company.slug}`,
      },
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: 'Company Not Found | JobLumin',
    };
  }
}

// Main Server Component
export default async function CompanyProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ companyId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { companyId } = await params;
  const resolvedSearchParams = await searchParams;
  const slug = companyId; // Treat as slug
  const activeTab = resolvedSearchParams.tab || 'about';

  // Fetch company data on server
  const result = await getCompanyBySlugSSR(slug);

  if (!result) {
    notFound(); // Return 404 if company not found
  }

  const { company, is_following, is_saved, is_owner, followers_count, employer_user_id } = result;

  // Fetch jobs and similar companies in parallel
  const [jobsData, similarCompanies] = await Promise.all([
    getCompanyJobsSSR(slug),
    company.industry ? getSimilarCompaniesSSR(company.industry, 3) : Promise.resolve([]),
  ]);

  const jobs = jobsData.data;
  const filteredSimilarCompanies = similarCompanies.filter((c) => c.id !== company.id);

  // Generate structured data for SEO
  const companyStructuredData = generateCompanyStructuredData({
    id: company.id,
    name: company.name,
    description: company.description || '',
    industry: company.industry,
    logo_url: formatImageUrl(company.logo_url),
    website: company.website,
    headquarters: company.headquarters,
    size: company.size,
    founded: company.founded,
    employees: company.employees,
    followers: followers_count || company.followers,
    slug: company.slug,
    verified: company.verified,
    locations: company.locations,
    social_links: company.social_links,
    specialties: company.specialties,
    created_at: company.created_at,
    updated_at: company.updated_at,
  });

  const breadcrumbStructuredData = generateBreadcrumbStructuredData({
    id: company.id,
    name: company.name,
    slug: company.slug,
  } as any);

  // Breadcrumb items
  const breadcrumbItems: BreadcrumbItem[] = [
    { name: 'Home', url: '/' },
    { name: 'Companies', url: '/companies' },
    { name: company.name, url: `/companies/\${company.slug}`, isCurrentPage: true },
  ];

  return (
    <>
      {/* Inject structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(companyStructuredData),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbStructuredData),
        }}
      />

      {/* Headers - Will hydrate client-side for user-specific content */}
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Breadcrumb */}
        <div className="max-w-7xl mx-auto px-4 py-4">
          <Breadcrumb items={breadcrumbItems} />
        </div>

        {/* Company Header Section */}
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
            {/* Cover Image */}
            {company.cover_image_url && (
              <div className="h-48 sm:h-64 relative">
                <SafeImage
                  src={company.cover_image_url}
                  alt={`${company.name} cover`}
                  fill
                  className="object-cover"
                  priority
                  fallback="/fallback-logo.svg"
                />
              </div>
            )}

            <div className="p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row items-start gap-6">
                {/* Logo */}
                <div className="w-24 h-24 sm:w-32 sm:h-32 relative flex-shrink-0">
                  <SafeImage
                    src={company.logo_url}
                    alt={`${company.name} logo`}
                    fill
                    className="object-contain rounded-lg"
                    priority
                    fallback="/fallback-logo.svg"
                  />
                </div>

                {/* Company Info */}
                <div className="flex-1 w-full">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                          {company.name}
                        </h1>
                        {company.verified && (
                          <span className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full dark:bg-blue-900 dark:text-blue-200">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Verified
                          </span>
                        )}
                      </div>
                      <p className="text-lg text-gray-600 dark:text-gray-400">
                        {company.industry}
                      </p>
                    </div>
                  </div>

                  {/* Company Stats */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                    {company.headquarters && (
                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                      <MapPin className="h-5 w-5 text-teal-500" />
                      <span className="text-sm">{company.headquarters}</span>
                    </div>
                    )}
                    {company.employees != null && (
                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                      <Users className="h-5 w-5 text-teal-500" />
                      <span className="text-sm">{Number(company.employees).toLocaleString()} employees</span>
                    </div>
                    )}
                    {company.founded && (
                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                      <Calendar className="h-5 w-5 text-teal-500" />
                      <span className="text-sm">Founded {company.founded}</span>
                    </div>
                    )}
                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                      <Users className="h-5 w-5 text-teal-500" />
                      <span className="text-sm">{(followers_count ?? 0).toLocaleString()} followers</span>
                    </div>
                  </div>

                  {/* Company Tags */}
                  <div className="flex flex-wrap gap-2 mb-6">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                      <Building2 className="h-3 w-3 mr-1" />
                      {company.size || 'Company'}
                    </span>
                    {company.website && (
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 hover:bg-blue-200 transition-colors dark:bg-blue-900 dark:text-blue-200"
                      >
                        <Globe className="h-3 w-3 mr-1" />
                        Website
                        <ExternalLink className="h-3 w-3 ml-1" />
                      </a>
                    )}
                  </div>

                  {/* Action Buttons - Client Component */}
                  <CompanyActionsBar
                    companySlug={company.slug}
                    companyName={company.name}
                    initialIsFollowing={is_following}
                    initialIsSaved={is_saved}
                    isOwner={is_owner}
                    employerUserId={employer_user_id ?? undefined}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs Navigation - Client Component */}
        <div className="max-w-7xl mx-auto px-4">
          <CompanyTabs
            activeTab={activeTab}
            jobsCount={jobs.length}
            reviewsCount={0}
          />
        </div>

        {/* Tab Content */}
        <div className="max-w-7xl mx-auto px-4 py-8">
          {/* About Tab (Server-Rendered) */}
          {activeTab === 'about' && (
            <div className="space-y-6">
              {/* About Company */}
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 sm:p-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                  About {company.name}
                </h2>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                  {company.description}
                </p>
              </div>

              {/* Specialties */}
              {company.specialties && company.specialties.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 sm:p-8">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                    <Award className="mr-3 h-6 w-6 text-teal-500" />
                    Specialties
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    {company.specialties.map((specialty) => (
                      <span
                        key={specialty.id}
                        className="inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold bg-gradient-to-r from-teal-100 to-blue-100 text-teal-800 dark:from-teal-900 dark:to-blue-900 dark:text-teal-200 border border-teal-200 dark:border-teal-700"
                      >
                        {specialty.specialty}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Locations */}
              {company.locations && company.locations.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 sm:p-8">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                    <MapPin className="mr-3 h-6 w-6 text-teal-500" />
                    Locations
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {company.locations.map((location) => (
                      <div
                        key={location.id}
                        className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 bg-gray-50 dark:bg-gray-750 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center mb-2">
                          <MapPin className={`h-5 w-5 mr-2 \${location.is_primary ? 'text-green-500' : 'text-gray-500'}`} />
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {location.city}
                            {location.is_primary && (
                              <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-bold bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                                HQ
                              </span>
                            )}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{location.country}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Jobs Tab (Server-Rendered) */}
          {activeTab === 'jobs' && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 sm:p-8">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center">
                <Briefcase className="mr-3 h-6 w-6 text-teal-500" />
                {jobs.length} {jobs.length === 1 ? 'Job' : 'Jobs'} at {company.name}
              </h3>

              {jobs.length > 0 ? (
                <div className="space-y-4">
                  {jobs.map((job) => (
                    <Link
                      key={job.id}
                      href={`/jobs/\${job.id}/\${job.slug || job.title}`}
                      prefetch={false}
                      className="block p-5 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-750 hover:shadow-md transition-all"
                    >
                      <h4 className="font-semibold text-lg text-gray-900 dark:text-white mb-2">
                        {job.title}
                      </h4>
                      <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
                        <span className="flex items-center">
                          <MapPin className="h-4 w-4 mr-1" />
                          {job.location}
                        </span>
                        <span className="flex items-center">
                          <Briefcase className="h-4 w-4 mr-1" />
                          {job.job_type}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-gray-50 dark:bg-gray-750 border border-gray-200 dark:border-gray-700 rounded-xl">
                  <div className="mx-auto w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
                    <Briefcase className="h-10 w-10 text-gray-500 dark:text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    No open positions
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto">
                    {company.name} doesn&apos;t have any open positions at the moment. Follow the company to get notified when new jobs are posted.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Reviews Tab (Client Component) */}
          {activeTab === 'reviews' && (
            <CompanyReviewsClient
              companySlug={company.slug}
              companyName={company.name}
              isAuthenticated={false}
            />
          )}
        </div>

        {/* Similar Companies (Server-Rendered) */}
        {filteredSimilarCompanies.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 py-8">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              Similar Companies in {company.industry}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {filteredSimilarCompanies.slice(0, 3).map((similar) => (
                <Link
                  key={similar.id}
                  href={`/companies/\${similar.slug}`}
                  className="block bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow"
                >
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-16 h-16 relative flex-shrink-0">
                      <SafeImage
                        src={similar.logo_url}
                        alt={similar.name}
                        fill
                        className="object-contain rounded-lg"
                        fallback="/fallback-logo.svg"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-gray-900 dark:text-white truncate">
                        {similar.name}
                      </h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                        {similar.industry}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                    {similar.description}
                  </p>
                  <div className="mt-4 flex items-center text-xs text-gray-500 dark:text-gray-400">
                    <Users className="h-4 w-4 mr-1" />
                    {(similar.employees ?? 0).toLocaleString()} employees
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}
