'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { logger } from '@/app/lib/logger';
import { CompanyFilterMenu } from './components/directory/CompanyFilterMenu';
import { CompanySort } from './components/directory/CompanySort';
import { CompanyCard } from './components/directory/CompanyCard';
import Pagination from '@/app/components/ui/Pagination';
import { useCompanySearch } from '../hooks/useCompanies';
import { formatImageUrl } from '@/app/utils/url-helpers';
import { Company } from './page';

export interface CompanyFilter {
  sort_by?: string;
  industry?: string;
  size?: string;
  location?: string;
  search?: string;
  page?: number;
  per_page?: number;
}

// ============================================================================
// Helper Utilities (defined here to avoid passing functions as Server→Client props)
// ============================================================================

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

interface CompaniesDirectoryClientProps {
  initialCompanies: Company[];
  initialMeta: PaginationMeta | null;
  initialFilters: CompanyFilter;
}

export default function CompaniesDirectoryClient({
  initialCompanies,
  initialMeta,
  initialFilters
}: CompaniesDirectoryClientProps) {
  logger.debug('CompaniesDirectoryClient loaded');
  const router = useRouter();
  
  const [filters, setFilters] = useState<CompanyFilter>(initialFilters);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isClient, setIsClient] = useState(false);

  const { companies, loading, error, meta, searchCompanies } = useCompanySearch();

  // Use initial data from server until client-side search is triggered
  const displayCompanies = companies.length > 0 || loading ? companies : initialCompanies;
  const displayMeta = meta || initialMeta;

  // Ensure client-side hydration
  useEffect(() => {
    setIsClient(true);
    if (typeof window !== 'undefined') {
      setUserRole(localStorage.getItem('userRole'));
    }
  }, []);

  // Fetch companies when filters change (client-side only)
  useEffect(() => {
    if (isClient && filters !== initialFilters) {
      searchCompanies(filters);
    }
  }, [filters, isClient]);

  const handleSortChange = (sortBy: string) => {
    setFilters((prev) => ({ ...prev, sort_by: sortBy, page: 1 }));
    // Update URL
    const params = new URLSearchParams(window.location.search);
    params.set('sort_by', sortBy);
    params.set('page', '1');
    router.push(`/companies?${params.toString()}`);
  };

  const handleFilterChange = (newFilters: Partial<CompanyFilter>) => {
    setFilters((prev) => ({ ...prev, ...newFilters, page: 1 }));
    // Update URL
    const params = new URLSearchParams(window.location.search);
    Object.entries(newFilters).forEach(([key, value]) => {
      if (value) params.set(key, String(value));
      else params.delete(key);
    });
    params.set('page', '1');
    router.push(`/companies?${params.toString()}`);
  };

  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }));
    if (isClient && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    // Update URL
    const params = new URLSearchParams(window.location.search);
    params.set('page', String(page));
    router.push(`/companies?${params.toString()}`);
  };

  // Function to refresh companies after actions
  const handleActionComplete = () => {
    if (isClient) {
      searchCompanies(filters);
    }
  };

  // Show loading on initial server render and until client hydration
  if (!isClient) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
      {/* Mobile-First Header Section */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 mb-4 sm:mb-6">
        <div className="flex flex-col space-y-4">
          {/* Title and Results Count - Mobile Stacked */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="mb-3 sm:mb-0">
              <h1 className="text-2xl sm:text-3xl font-bold text-teal-700">Companies</h1>
              {displayMeta && displayMeta.total > 0 && (
                <p className="text-sm sm:text-base text-gray-600 mt-1">
                  {displayMeta.total} {displayMeta.total === 1 ? 'company' : 'companies'} found
                </p>
              )}
            </div>

            {/* Filter Controls - Mobile Responsive */}
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 w-full sm:w-auto">
              <div className="order-2 sm:order-1 w-full sm:w-auto">
                <CompanyFilterMenu onFilterChange={handleFilterChange} />
              </div>
              <div className="order-1 sm:order-2 w-full sm:w-auto">
                <CompanySort sortBy={filters.sort_by || 'name_asc'} onSortChange={handleSortChange} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
        </div>
      ) : error ? (
        /* Error State - Mobile Friendly */
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md mx-4 sm:mx-0">
          <p className="text-sm sm:text-base">{error}</p>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-6">
          {displayCompanies.length === 0 ? (
            /* Empty State - Mobile Optimized */
            <div className="text-center py-12 sm:py-16 bg-white rounded-lg border border-gray-200 mx-4 sm:mx-0">
              <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <svg
                  className="h-8 w-8 sm:h-10 sm:w-10 text-gray-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                  />
                </svg>
              </div>
              <h3 className="text-lg sm:text-xl font-medium text-gray-900 mb-2">No companies found</h3>
              <p className="text-gray-500 max-w-md mx-auto text-sm sm:text-base px-4">
                We couldn&apos;t find any companies matching your criteria. Try adjusting your filters or search terms.
              </p>
            </div>
          ) : (
            /* Companies Grid - Optimized Mobile-First Layout */
            <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:gap-6 max-w-none">
              {displayCompanies.map((company) => (
                <div key={company.id} className="w-full">
                  <CompanyCard
                    id={company.id}
                    name={company.name}
                    description={company.description || ''}
                    industry={company.industry || ''}
                    logoUrl={formatImageUrl(company.logo_url)}
                    location={company.location || ''}
                    hashtags={company.industry ? [company.industry] : []}
                    slug={company.slug || String(company.id)}
                    is_following={company.is_following}
                    is_saved={company.is_saved}
                    rating={company.rating}
                    totalReviews={company.total_reviews}
                    onViewProfile={() =>
                      router.push(`/companies/${company.slug || company.id}`)
                    }
                    onActionComplete={handleActionComplete}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Pagination - Mobile Responsive */}
          {displayMeta && displayMeta.total > 0 && (
            <div className="mt-6 sm:mt-8 px-4 sm:px-0">
              <Pagination
                currentPage={displayMeta.current_page}
                totalPages={displayMeta.last_page}
                onPageChange={handlePageChange}
              />
            </div>
          )}

          {/* Results Summary - Mobile Optimized */}
          {displayMeta && (
            <div className="bg-white px-4 py-3 flex items-center justify-center border border-gray-200 rounded-lg mt-4 mx-4 sm:mx-0">
              <p className="text-xs sm:text-sm text-gray-700 text-center">
                <span className="block sm:inline">
                  Showing {(displayMeta.current_page - 1) * displayMeta.per_page + 1} to{' '}
                  {Math.min(displayMeta.current_page * displayMeta.per_page, displayMeta.total)} of{' '}
                  {displayMeta.total} companies
                </span>
                <span className="block sm:inline sm:ml-2">
                  (Page {displayMeta.current_page} of {displayMeta.last_page})
                </span>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
