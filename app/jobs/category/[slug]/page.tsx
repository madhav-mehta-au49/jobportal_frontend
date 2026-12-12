import { Metadata } from 'next';
import { logger } from '@/app/lib/logger';
import { notFound } from 'next/navigation';

interface JobCategoryPageProps {
  params: Promise<{
    slug: string;
  }>;
}

// Enable ISR with 4 hour revalidation
export const revalidate = 14400;

// This page will display jobs filtered by category
// SEO-friendly URLs like: /jobs/category/software-development

async function getCategoryBySlug(slug: string) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  try {
    const response = await fetch(`${apiUrl}/job-categories/slug/${slug}`, {
      next: { revalidate: 3600 } // ISR: 1 hour cache for categories
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json() as { success: boolean; data: any };
    return data.success ? data.data : null;
  } catch (error) {
    logger.error('Error fetching category:', error);
    return null;
  }
}

async function getJobsByCategory(categoryId: number, page = 1) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  try {
    const response = await fetch(
      `${apiUrl}/jobs?category_id=${categoryId}&status=active&per_page=20&page=${page}`,
      { next: { revalidate: 1800 } } // ISR: 30 minutes cache for job listings
    );

    if (!response.ok) {
      return { jobs: [], meta: null };
    }

    const data = await response.json() as { data?: { data?: any[]; meta?: any } };
    return {
      jobs: data.data?.data || [],
      meta: data.data?.meta || null,
    };
  } catch (error) {
    logger.error('Error fetching jobs:', error);
    return { jobs: [], meta: null };
  }
}

// Generate metadata for SEO
export async function generateMetadata({ params }: JobCategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return {
      title: 'Category Not Found',
    };
  }

  const title = `${category.name} Jobs | JobLumin`;
  const description = category.description || 
    `Find the latest ${category.name} job opportunities. Browse ${category.name} positions from top companies.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: 'JobLumin',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
    alternates: {
      canonical: `https://joblumin.com/jobs/category/${slug}`,
    },
  };
}

// Generate static params for top categories at build time
export async function generateStaticParams() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
  
  try {
    const response = await fetch(`${apiUrl}/job-categories?per_page=50`);
    
    if (!response.ok) {
      logger.warn(`Failed to fetch categories for generateStaticParams: ${response.status}`);
      return [];
    }

    const data = await response.json() as any;
    const categories = data.data || [];

    return categories.map((category: any) => ({
      slug: category.slug
    })) || [];
  } catch (error) {
    logger.error('Error generating static params for categories:', error);
    return [];
  }
}

export default async function JobCategoryPage({ params }: JobCategoryPageProps) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const { jobs, meta } = await getJobsByCategory(category.id);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl">
            <h1 className="text-4xl font-bold mb-4">{category.name} Jobs</h1>
            {category.description && (
              <p className="text-xl text-blue-100">{category.description}</p>
            )}
            {meta?.total && (
              <p className="mt-4 text-blue-200">
                {meta.total} {meta.total === 1 ? 'job' : 'jobs'} available
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Jobs Listing */}
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {jobs.length === 0 ? (
            <div className="text-center py-12">
              <h2 className="text-2xl font-semibold text-gray-700 mb-4">
                No jobs found in this category
              </h2>
              <p className="text-gray-600">
                Check back later for new opportunities in {category.name}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {jobs.map((job: any) => (
                <div
                  key={job.id}
                  className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h2 className="text-xl font-semibold text-gray-900 mb-2">
                        <a
                          href={`/jobs/${job.id}/${job.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                          className="hover:text-blue-600 transition-colors"
                        >
                          {job.title}
                        </a>
                      </h2>
                      
                      {job.company && (
                        <p className="text-gray-700 font-medium mb-2">
                          {job.company.name}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-3 text-sm text-gray-600 mb-3">
                        {job.location && (
                          <span className="flex items-center">
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            {job.location}
                          </span>
                        )}
                        
                        {job.job_type && (
                          <span className="flex items-center">
                            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            {job.job_type}
                          </span>
                        )}

                        {job.location_type && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                            {job.location_type}
                          </span>
                        )}
                      </div>

                      {job.description && (
                        <p className="text-gray-600 line-clamp-2">
                          {job.description.replace(/<[^>]*>/g, '').substring(0, 200)}...
                        </p>
                      )}
                    </div>

                    {job.salary_min && job.salary_max && (
                      <div className="ml-4 text-right">
                        <p className="text-sm text-gray-600">Salary</p>
                        <p className="font-semibold text-gray-900">
                          {job.salary_currency} {job.salary_min.toLocaleString()} - {job.salary_max.toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="text-sm text-gray-500">
                      Posted {new Date(job.created_at).toLocaleDateString()}
                    </div>
                    <a
                      href={`/jobs/${job.id}/${job.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      View Details
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination would go here if needed */}
        </div>
      </div>

      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: `${category.name} Jobs`,
            description: category.description,
            url: `https://joblumin.com/jobs/category/${slug}`,
            breadcrumb: {
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: 'Home',
                  item: 'https://joblumin.com',
                },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: 'Jobs',
                  item: 'https://joblumin.com/jobs',
                },
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: category.name,
                  item: `https://joblumin.com/jobs/category/${slug}`,
                },
              ],
            },
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: jobs.length,
              itemListElement: jobs.map((job: any, index: number) => ({
                '@type': 'ListItem',
                position: index + 1,
                item: {
                  '@type': 'JobPosting',
                  title: job.title,
                  description: job.description?.replace(/<[^>]*>/g, '').substring(0, 500),
                  datePosted: job.created_at,
                  validThrough: job.application_deadline || undefined,
                  employmentType: job.job_type?.toUpperCase().replace('-', '_'),
                  hiringOrganization: job.company ? {
                    '@type': 'Organization',
                    name: job.company.name,
                    sameAs: job.company.website || undefined,
                  } : undefined,
                  jobLocation: job.location ? {
                    '@type': 'Place',
                    address: {
                      '@type': 'PostalAddress',
                      addressLocality: job.location,
                      addressCountry: 'IN',
                    },
                  } : undefined,
                  baseSalary: job.salary_min && job.salary_max ? {
                    '@type': 'MonetaryAmount',
                    currency: job.salary_currency || 'INR',
                    value: {
                      '@type': 'QuantitativeValue',
                      minValue: job.salary_min,
                      maxValue: job.salary_max,
                      unitText: 'YEAR',
                    },
                  } : undefined,
                  url: `https://joblumin.com/jobs/${job.id}/${job.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
                },
              })),
            },
          }),
        }}
      />
    </div>
  );
}
