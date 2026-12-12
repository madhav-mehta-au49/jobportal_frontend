"use client";

import React from "react";
import { logger } from '@/app/lib/logger';
import Link from "next/link";
import { useRouter } from "next/navigation";
import SearchBarWidget from "../widgets/SearchBarWidget";
import useSearch from "../../hooks/useSearch";
import { JobService } from "../../app/services/jobs/jobService";
import { JobListing } from "../../app/user/types/jobs";

export interface EnhancedHeaderProps {
  /** Whether to show the search bar */
  showSearch?: boolean;
  /** Initial search value */
  initialSearchValue?: string;
  /** Custom logo or brand element */
  logo?: React.ReactNode;
  /** Additional navigation items */
  navigationItems?: Array<{
    label: string;
    href: string;
    active?: boolean;
  }>;
  /** Custom CSS classes */
  className?: string;
  /** Whether to enable search suggestions */
  enableSuggestions?: boolean;
}

/**
 * EnhancedHeader - Header component with optimized search functionality
 * 
 * Features:
 * - Integrated SearchBarWidget with debounce
 * - Job search with navigation
 * - Mobile responsive design
 * - Search suggestions (optional)
 * - Performance optimized
 */
export const EnhancedHeader: React.FC<EnhancedHeaderProps> = ({
  showSearch = true,
  initialSearchValue = "",
  logo,
  navigationItems = [],
  className = "",
  enableSuggestions = false
}) => {
  const router = useRouter();

  // Search functionality using our custom hook
  const {
    query,
    setQuery,
    results: searchResults,
    isLoading: isSearching,
    error: searchError,
    search,
    clear,
    searchHistory
  } = useSearch<JobListing>(
    async (searchQuery: string) => {
      if (!searchQuery.trim()) {
        return [];
      }
      
      try {
        const results = await JobService.quickSearch(searchQuery);
        return results || [];
      } catch (error) {
        logger.error('Header search error:', error);
        throw error;
      }
    },
    {
      initialQuery: initialSearchValue,
      debounceDelay: 500,
      minSearchLength: 3,
      autoSearch: false, // We'll trigger manually for better control
      clearResultsOnEmpty: true
    }
  );

  // Handle search trigger
  const handleSearch = (searchQuery: string) => {
    const trimmedQuery = searchQuery.trim();
    
    if (!trimmedQuery) {
      clear();
      return;
    }

    if (trimmedQuery.length >= 3) {
      // Navigate to jobs page with search query
      const searchParams = new URLSearchParams({ search: trimmedQuery });
      router.push(`/jobs?${searchParams.toString()}`);
    }
  };

  // Handle search input change (for suggestions)
  const handleSearchChange = (value: string) => {
    setQuery(value);
    
    // Trigger search for suggestions if enabled
    if (enableSuggestions && value.trim().length >= 3) {
      search(value);
    }
  };

  // Handle suggestion click
  const handleSuggestionClick = (job: JobListing) => {
    const jobUrl = `/jobs/${job.id}/${job.title.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')}`;
    router.push(jobUrl);
    clear();
  };

  return (
    <header className={`bg-white shadow-sm border-b border-gray-200 ${className}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo/Brand */}
          <div className="flex items-center">
            {logo || (
              <Link href="/" className="flex items-center">
                <div className="flex-shrink-0">
                  <img 
                    src="/joblumin.png" 
                    alt="Joblumin" 
                    className="h-8 w-auto"
                  />
                </div>
              </Link>
            )}

            {/* Navigation Items */}
            {navigationItems.length > 0 && (
              <nav className="hidden md:ml-6 md:flex md:space-x-8">
                {navigationItems.map((item, index) => (
                  <Link
                    key={index}
                    href={item.href}
                    className={`inline-flex items-center px-1 pt-1 text-sm font-medium transition-colors duration-200 ${
                      item.active
                        ? "text-teal-600 border-b-2 border-teal-600"
                        : "text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            )}
          </div>

          {/* Search Bar */}
          {showSearch && (
            <div className="flex-1 max-w-2xl mx-4 relative">
              <SearchBarWidget
                placeholder="Search jobs, companies, skills..."
                initialValue={initialSearchValue}
                onSearch={handleSearch}
                onChange={handleSearchChange}
                debounceDelay={500}
                minSearchLength={3}
                isLoading={isSearching}
                showClearButton={true}
                searchOnEnter={true}
                size="md"
                variant="outline"
                className="w-full"
              />

              {/* Search Suggestions */}
              {enableSuggestions && searchResults.length > 0 && query.length >= 3 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-50 max-h-96 overflow-y-auto">
                  <div className="p-2">
                    <div className="text-xs font-medium text-gray-500 mb-2">
                      Job Suggestions ({searchResults.length})
                    </div>
                    {searchResults.slice(0, 8).map((job) => (
                      <button
                        key={job.id}
                        onClick={() => handleSuggestionClick(job)}
                        className="w-full text-left p-3 hover:bg-gray-50 rounded-md transition-colors duration-150 border-b border-gray-100 last:border-b-0"
                      >
                        <div className="font-medium text-gray-900 text-sm">
                          {job.title}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {job.company?.name} • {job.location}
                        </div>
                        {job.job_type && (
                          <div className="text-xs text-teal-600 mt-1 capitalize">
                            {job.job_type.replace('-', ' ')}
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Search History (for development) */}
              {process.env.NODE_ENV === 'development' && searchHistory.length > 0 && !searchResults.length && query.length === 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-50">
                  <div className="p-2">
                    <div className="text-xs font-medium text-gray-500 mb-2">
                      Recent Searches
                    </div>
                    {searchHistory.slice(0, 5).map((historyItem, index) => (
                      <button
                        key={index}
                        onClick={() => {
                          setQuery(historyItem);
                          handleSearch(historyItem);
                        }}
                        className="w-full text-left p-2 hover:bg-gray-50 rounded text-sm text-gray-700"
                      >
                        {historyItem}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Search Error */}
              {searchError && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-red-50 border border-red-200 rounded-md p-3 z-50">
                  <div className="text-sm text-red-600">
                    Search error: {searchError}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Right side actions */}
          <div className="flex items-center space-x-4">
            {/* Add additional header actions here */}
            <Link
              href="/jobs"
              className="text-gray-500 hover:text-gray-700 text-sm font-medium transition-colors duration-200"
            >
              Browse Jobs
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Navigation (if needed) */}
      {navigationItems.length > 0 && (
        <nav className="md:hidden border-t border-gray-200">
          <div className="px-4 pt-2 pb-3 space-y-1">
            {navigationItems.map((item, index) => (
              <Link
                key={index}
                href={item.href}
                className={`block px-3 py-2 text-base font-medium transition-colors duration-200 ${
                  item.active
                    ? "text-teal-600 bg-teal-50"
                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
};

export default EnhancedHeader;
