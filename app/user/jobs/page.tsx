"use client";

import React, { useState, useEffect, useMemo, Suspense, useRef } from "react";
import { logger } from '@/app/lib/logger';
import Footer from '@/components/footer';
import SubHeader from '@/components/subheader';
import JobListingCard from "../components/jobs/jobCard";
import { JobFilterMenu } from "../components/jobs/JobFilterMenu";
import EnhancedJobSort from "@/components/widgets/EnhancedJobSort";
import { RightSidebarCard } from '../components/jobs/SideCards';
import Header from "@/app/web/components/header";
import { EmployeeHeader } from "@/components/EmployeeHeader";
import { useAnalytics, usePageTracking, trackFBSearch } from '@/app/lib/analytics';
import Link from "next/link";
import { useJobSearch, useJobActions } from "@/hooks/jobs";
import { JobSearchFilters } from "@/app/services/jobs";
import { JobCategoryService } from "@/app/services/jobs/jobCategoryService";
import { formatSalary } from "@/app/utils/currency";
import Pagination from "@/app/components/ui/Pagination";
import { useSearchParams } from "next/navigation";
import JobApplyWrapper from "@/app/components/jobs/JobApplyWrapper";
import { JobListing } from "@/app/user/types/jobs";
import { useToast } from "@/app/components/Toast";
import StructuredData from "@/app/components/seo/StructuredData";
import { generateJobListingsStructuredData } from "@/app/lib/seo/job-listings-seo";

// Add this utility function for creating SEO-friendly URLs
const createJobUrl = (jobId: string, jobTitle: string): string => {
  const slug = jobTitle
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-');
  return `/jobs/${jobId}/${slug}`;
};

function JobsPageContent() {
  const searchParams = useSearchParams();
  const searchKeywordFromUrl = searchParams.get("search") || "";
  const skillsFromUrl = searchParams.get("skills") || "";
  const categorySlugFromUrl = searchParams.get("category") || "";
  
  // Additional URL parameters for footer filters
  const locationFromUrl = searchParams.get("location") || "";
  const jobTypeFromUrl = searchParams.get("job_type") || "";
  const locationTypeFromUrl = searchParams.get("location_type") || "";
  const experienceLevelFromUrl = searchParams.get("experience_level") || "";

  // Debug logs
  logger.debug('🔍 Jobs page loaded with params:', {
    search: searchKeywordFromUrl,
    skills: skillsFromUrl,
    category: categorySlugFromUrl,
    location: locationFromUrl,
    job_type: jobTypeFromUrl,
    location_type: locationTypeFromUrl,
    experience_level: experienceLevelFromUrl
  });

  // Extra debugging for footer filter links
  logger.debug('🔗 Footer filter debug:', {
    'URL search params': Object.fromEntries(searchParams.entries()),
    'Will create filters': {
      location: locationFromUrl || 'none',
      job_type: jobTypeFromUrl ? [jobTypeFromUrl] : 'none',
      location_type: locationTypeFromUrl || 'none',
      experience_level: experienceLevelFromUrl ? [experienceLevelFromUrl] : 'none'
    }
  });

  const [searchKeyword, setSearchKeyword] = useState(searchKeywordFromUrl);
  const [categoryId, setCategoryId] = useState<number | undefined>(undefined);
  const [categoryName, setCategoryName] = useState<string | undefined>(undefined);
  const [filters, setFilters] = useState<JobSearchFilters>({
    per_page: 5,
    page: 1,
    search: searchKeywordFromUrl,
    skills: skillsFromUrl ? [skillsFromUrl] : undefined,
    category_id: undefined, // Will be set after category lookup
    // Add initial filters from URL
    location: locationFromUrl || undefined,
    job_type: jobTypeFromUrl ? [jobTypeFromUrl] : undefined,
    location_type: locationTypeFromUrl || undefined,
    experience_level: experienceLevelFromUrl ? [experienceLevelFromUrl] : undefined,
  });

  // Deduplication state to prevent duplicate searches
  const lastSearchKey = useRef<string>('');
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Analytics tracking
  const { trackEvent } = useAnalytics();

  // Use page tracking hook
  usePageTracking();

  useEffect(() => {
    if (filters.search) {
      trackFBSearch({ search_string: filters.search, content_category: 'jobs' });
    }
  }, [filters.search]);

  // Modal state
  const [isApplicationModalOpen, setIsApplicationModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const { addToast } = useToast();

  const {
    jobs,
    loading,
    error,
    meta,
    searchJobs,
    clearResults
  } = useJobSearch(); // Use public API for jobs page

  const { initializeJobData } = useJobActions();

  // Load jobs on component mount and when filters change
  // But wait for category lookup to complete if there's a category parameter
  useEffect(() => {
    // If there's a category parameter but no category_id in filters yet, wait
    if (categorySlugFromUrl && !filters.category_id) {
      logger.debug('⏳ Jobs page: Waiting for category lookup to complete before searching...');
      return;
    }

    // Clear any pending search timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Create a unique key for this search to detect duplicates
    const searchKey = JSON.stringify(filters);
    
    // Skip if this exact search was just performed
    if (lastSearchKey.current === searchKey) {
      logger.debug('⏭️ Jobs page: Skipping duplicate search');
      return;
    }

    // Debounce the search by 300ms to prevent rapid-fire requests
    searchTimeoutRef.current = setTimeout(() => {
      logger.debug('🚀 Jobs page: About to search jobs with filters:', filters);
      lastSearchKey.current = searchKey;
      searchJobs(filters);
    }, 300);

    // Cleanup timeout on unmount
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [filters, categorySlugFromUrl, searchJobs]);

  // Initialize job data (like counts, etc.) when jobs are loaded
  useEffect(() => {
    if (jobs.length > 0) {
      initializeJobData(jobs);

      // Track search results viewed
      trackEvent('search_results_viewed', {
        results_count: jobs.length.toString(),
        current_page: filters.page?.toString() || '1',
        search_query: filters.search || '',
        filters_applied: JSON.stringify(filters),
        page: 'jobs_listing'
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobs]); // Only depend on jobs array, not the function

  // Keep filters in sync with URL search param
  useEffect(() => {
    setSearchKeyword(searchKeywordFromUrl);
    setFilters(prev => ({
      ...prev,
      search: searchKeywordFromUrl,
      page: 1,
      skills: skillsFromUrl ? [skillsFromUrl] : undefined,
      // Add URL parameter syncing for filter links
      location: locationFromUrl || undefined,
      job_type: jobTypeFromUrl ? [jobTypeFromUrl] : undefined,
      location_type: locationTypeFromUrl || undefined,
      experience_level: experienceLevelFromUrl ? [experienceLevelFromUrl] : undefined,
    }));
  }, [searchKeywordFromUrl, skillsFromUrl, locationFromUrl, jobTypeFromUrl, locationTypeFromUrl, experienceLevelFromUrl]);

  // Handle category from URL parameter with dynamic lookup and fallback
  useEffect(() => {
    if (categorySlugFromUrl) {
      logger.debug('🎯 Jobs page: Category parameter found:', categorySlugFromUrl);

      // Fallback category mapping in case API is not available (updated with production data)
      const categoryMappings: Record<string, { id: number; name: string }> = {
        'software-development': { id: 1, name: 'Software Development' },
        'data-science': { id: 2, name: 'Data Science' },
        'design-creative': { id: 3, name: 'Design & Creative' },
        'product-management': { id: 4, name: 'Product Management' },
        'marketing-advertising': { id: 5, name: 'Marketing & Advertising' },
        'sales-business-development': { id: 6, name: 'Sales & Business Development' },
        'devops-infrastructure': { id: 7, name: 'DevOps & Infrastructure' },
        'quality-assurance': { id: 8, name: 'Quality Assurance' },
        'customer-success': { id: 9, name: 'Customer Success' },
        'finance-accounting': { id: 10, name: 'Finance & Accounting' },
        'human-resources': { id: 11, name: 'Human Resources' },
        'legal-compliance': { id: 12, name: 'Legal & Compliance' },
        'operations-management': { id: 13, name: 'Operations & Management' },
        'engineering-technical': { id: 14, name: 'Engineering & Technical' },
        // Legacy mappings for backward compatibility
        'data-science-analytics': { id: 2, name: 'Data Science' },
        'marketing-sales': { id: 5, name: 'Marketing & Advertising' }
      };

      // First try dynamic API lookup
      const fetchCategoryBySlug = async () => {
        try {
          logger.debug('🚀 Jobs page: Attempting API call for category slug:', categorySlugFromUrl);
          logger.debug('🔍 Jobs page: API URL being used:', process.env.NEXT_PUBLIC_API_URL);

          const category = await JobCategoryService.getCategoryBySlug(categorySlugFromUrl);
          logger.debug('✅ Jobs page: Found category via API:', category);

          // Validate that we got a valid category
          if (!category || !category.id || !category.name) {
            throw new Error('Invalid category data received from API');
          }

          setCategoryId(category.id);
          setCategoryName(category.name);

          setFilters((prev: JobSearchFilters) => {
            const newFilters = {
              ...prev,
              category_id: category.id,
              page: 1
            };
            logger.debug('🔄 Jobs page: Updated filters via API:', newFilters);
            logger.debug('🎯 Jobs page: Category filter will be applied with ID:', category.id);
            return newFilters;
          });

          // Track category filter applied
          trackEvent('job_category_filter_applied', {
            category_slug: categorySlugFromUrl,
            category_id: category.id.toString(),
            category_name: category.name,
            source: 'homepage_category_click',
            page: 'jobs_listing',
            method: 'api_success'
          });
        } catch (error) {
          logger.error('❌ Jobs page: API failed, falling back to static mapping:', error);
          logger.error('❌ Jobs page: Error details:', error instanceof Error ? error.message : 'Unknown error');

          // Fallback to static mapping
          const fallbackCategory = categoryMappings[categorySlugFromUrl];
          if (fallbackCategory) {
            logger.debug('✅ Jobs page: Using fallback category mapping:', fallbackCategory);

            setCategoryId(fallbackCategory.id);
            setCategoryName(fallbackCategory.name);

            setFilters((prev: JobSearchFilters) => {
              const newFilters = {
                ...prev,
                category_id: fallbackCategory.id,
                page: 1
              };
              logger.debug('🔄 Jobs page: Updated filters via fallback:', newFilters);
              logger.debug('🎯 Jobs page: Category filter will be applied with fallback ID:', fallbackCategory.id);
              return newFilters;
            });

            // Track category filter applied with fallback indicator
            trackEvent('job_category_filter_applied', {
              category_slug: categorySlugFromUrl,
              category_id: fallbackCategory.id.toString(),
              category_name: fallbackCategory.name,
              source: 'homepage_category_click_fallback',
              page: 'jobs_listing',
              method: 'fallback_static'
            });
          } else {
            logger.warn('❌ Jobs page: Unknown category slug even in fallback:', categorySlugFromUrl);
            logger.warn('❌ Jobs page: Available categories in mapping:', Object.keys(categoryMappings));

            // Track failed category lookup
            trackEvent('job_category_filter_failed', {
              category_slug: categorySlugFromUrl,
              source: 'homepage_category_click',
              page: 'jobs_listing',
              available_mappings: Object.keys(categoryMappings).join(',')
            });
          }
        }
      };

      fetchCategoryBySlug();
    } else {
      logger.debug('🔄 Jobs page: No category parameter, clearing filters');
      // Clear category filter if no category in URL
      setCategoryId(undefined);
      setCategoryName(undefined);
      setFilters((prev: JobSearchFilters) => ({
        ...prev,
        category_id: undefined
      }));
    }
  }, [categorySlugFromUrl, trackEvent]);  // Handle filter changes
  const handleFilterChange = (newFilters: JobSearchFilters) => {
    const updatedFilters = { ...filters, ...newFilters, page: 1 };

    // Track job filter applied
    trackEvent('job_filter_applied', {
      filter_type: Object.keys(newFilters).join(','),
      filter_values: JSON.stringify(newFilters),
      page: 'jobs_listing'
    });

    // Update URL parameters
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      
      // Handle skills parameter
      if (updatedFilters.skills && updatedFilters.skills.length > 0 && updatedFilters.skills[0]) {
        url.searchParams.set('skills', updatedFilters.skills[0]); // For single skill support
      } else {
        url.searchParams.delete('skills');
      }
      
      // Handle search parameter
      if (updatedFilters.search) {
        url.searchParams.set('search', updatedFilters.search);
      } else {
        url.searchParams.delete('search');
      }
      
      // Handle category parameter (if we have category name)
      if (!updatedFilters.category_id) {
        url.searchParams.delete('category');
      }
      
      // Update URL without page reload
      window.history.replaceState(null, '', url.toString());
    }

    setFilters(prev => updatedFilters);
  };

  // Handle sort changes
  const handleSortChange = (sortBy: string, sortOrder: string) => {
    // Convert sortBy and sortOrder to the format expected by backend
    let sort_by_value: string;

    if (sortBy === 'salary') {
      sort_by_value = sortOrder === 'asc' ? 'salary_low' : 'salary_high';
    } else if (sortBy === 'date') {
      sort_by_value = 'date';
    } else if (sortBy === 'company') {
      sort_by_value = 'company';
    } else if (sortBy === 'title') {
      sort_by_value = sortOrder === 'asc' ? 'title_asc' : 'title_desc';
    } else {
      sort_by_value = 'relevance';
    }

    const updatedFilters = {
      ...filters,
      sort_by: sort_by_value as 'relevance' | 'date' | 'salary_high' | 'salary_low' | 'company' | 'title_asc' | 'title_desc',
      page: 1
    };

    // Track job sort changed
    trackEvent('job_sort_changed', {
      sort_by: sort_by_value,
      sort_order: sortOrder,
      original_sort_by: sortBy,
      page: 'jobs_listing'
    });

    setFilters(prev => ({
      ...prev,
      sort_by: sort_by_value as 'relevance' | 'date' | 'salary_high' | 'salary_low' | 'company' | 'title_asc' | 'title_desc',
      page: 1
    }));

    // Analytics/debugging
    if (process.env.NODE_ENV === 'development') {
      logger.debug(`Jobs page: Sort changed to ${sort_by_value} (from ${sortBy}:${sortOrder})`);
    }
  };

  // Convert backend sort format to frontend display format
  const getCurrentSortDisplay = () => {
    const sort_by = filters.sort_by || 'relevance';

    switch (sort_by) {
      case 'salary_high':
        return 'salary:desc';
      case 'salary_low':
        return 'salary:asc';
      case 'date':
        return 'date:desc';
      case 'company':
        return 'company:asc';
      case 'title_asc':
        return 'title:asc';
      case 'title_desc':
        return 'title:desc';
      case 'relevance':
      default:
        return 'relevance:desc';
    }
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    // Track pagination usage
    trackEvent('pagination_used', {
      new_page: page.toString(),
      previous_page: filters.page?.toString() || '1',
      total_pages: meta?.last_page?.toString() || 'unknown',
      page: 'jobs_listing'
    });

    setFilters((prev: JobSearchFilters) => ({ ...prev, page }));
    // Scroll to top when page changes (only in browser)
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Handle job application modal
  const handleApplyClick = (job: JobListing) => {
    logger.debug('🎯 Jobs page: Apply clicked for job:', job.id);

    // Track job apply initiated
    trackEvent('job_apply_initiated', {
      job_id: job.id.toString(),
      job_title: job.title,
      company_name: job.company?.name || 'Unknown',
      job_type: job.job_type || 'Unknown',
      salary_range: job.salary_min && job.salary_max ? `${job.salary_min}-${job.salary_max}` : 'Unknown',
      page: 'jobs_listing'
    });

    setSelectedJob(job);
    setIsApplicationModalOpen(true);
  };

  const handleApplicationModalClose = () => {
    setIsApplicationModalOpen(false);
    setSelectedJob(null);
  };

  const handleApplicationSubmitted = () => {
    logger.debug('📧 Jobs page: Application submitted for job:', selectedJob?.id);

    // Update the job's application status in the jobs array immediately for better UX
    if (selectedJob) {
      // Don't dispatch another event here - it's already been dispatched by AutoApplyHandler
      // This was causing an infinite loop with JobApplyWrapper
      logger.debug('📧 Jobs page: Skipping duplicate event dispatch to prevent infinite loop');

      // Refresh the job search to get updated data from server
      setTimeout(() => {
        searchJobs(filters);
      }, 500); // Small delay to ensure backend is updated
    }

    // Note: Toast notification is handled by AutoApplyHandler to prevent duplicates

    // Close modal
    handleApplicationModalClose();
  };

  // Get featured jobs from loaded jobs (featured ones) - memoized to avoid recalculation on every render
  const featuredJobs = useMemo(() => 
    jobs.filter(job => job && job.featured).slice(0, 3).map(job => ({
      id: job?.id?.toString?.() ?? '',
      title: job?.title ?? '',
      company: job?.company?.name ?? '',
      skills: Array.isArray(job?.required_skills) ? job.required_skills.slice(0, 2) : []
    }))
  , [jobs]);

  // Define types for sidebar data
  interface Event {
    id: string;
    title: string;
    date: string;
    link: string;
  }

  interface CareerResource {
    id: string;
    title: string;
    description: string;
    link: string;
  }

  // Define types for sidebar data
  interface Event {
    id: string;
    title: string;
    date: string;
    link: string;
  }

  interface CareerResource {
    id: string;
    title: string;
    description: string;
    link: string;
  }

  interface Skill {
    id: string;
    title: string;
    link: string;
  }

  // Default sidebar data (will be replaced with API data when available)
  const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([
    { id: "1", title: "Tech Networking Mixer", date: "May 30, 2025", link: "#" },
    { id: "2", title: "Career Fair 2025", date: "Jun 15, 2025", link: "#" },
  ]);

  const [careerResources, setCareerResources] = useState<CareerResource[]>([
    { id: "1", title: "Resume Writing Tips", description: "Learn how to craft the perfect resume", link: "#" },
    { id: "2", title: "Interview Preparation", description: "Ace your next interview with these strategies", link: "#" },
  ]);

  // Fetch sidebar data - note that we're using async/await
  useEffect(() => {
    const fetchSidebarData = async () => {
      try {
        // Try fetching events from the new API
        try {
          const eventsResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/events/featured`);
          if (eventsResponse.ok) {
            const rawData = await eventsResponse.json();
            if (Array.isArray(rawData)) {
              // Transform backend data to frontend format
              const transformedEvents = rawData.map((event: any) => ({
                id: event.id.toString(),
                title: event.title,
                date: new Date(event.event_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                link: event.registration_link || '#'
              }));
              setUpcomingEvents(transformedEvents);
            }
          }
        } catch (e) {
          logger.error('Error fetching events:', e);
          // Keep default events data
        }

        // Try fetching career resources from the new API
        try {
          const resourcesResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/resources/featured`);
          if (resourcesResponse.ok) {
            const rawData = await resourcesResponse.json();
            if (Array.isArray(rawData)) {
              // Transform backend data to frontend format
              const transformedResources = rawData.map((resource: any) => ({
                id: resource.id.toString(),
                title: resource.title,
                description: resource.description,
                link: resource.external_link || '#'
              }));
              setCareerResources(transformedResources);
            }
          }
        } catch (e) {
          logger.error('Error fetching career resources:', e);
          // Keep default resources data
        }
      } catch (error) {
        logger.error('Error in sidebar data fetching:', error);
      }
    };

    fetchSidebarData();
  }, []);

  if (loading && jobs.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <EmployeeHeader />
        <SubHeader />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-teal-500"></div>
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <EmployeeHeader />
        <SubHeader />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center py-8">
            <p className="text-red-600 mb-4">Error loading jobs: {error}</p>
            <button
              onClick={() => {
                trackEvent('job_search_performed', {
                  search_type: 'retry_after_error',
                  page: 'jobs_listing'
                });
                searchJobs({});
              }}
              className="bg-teal-600 text-white px-4 py-2 rounded hover:bg-teal-700"
            >
              Try Again
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 max-md:px-3 max-md:py-6">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 max-md:mb-6">
          <h1 className="text-3xl font-bold text-teal-700 mb-4 md:mb-0 max-md:text-2xl">
            {filters.category_id && categoryName ? `${categoryName} Jobs` : 'Find Your Dream Job'}
          </h1>
          <div className="flex gap-4 max-md:w-full max-md:justify-center">
            <JobFilterMenu onFiltersChange={handleFilterChange} currentFilters={filters} />
            <EnhancedJobSort
              currentSort={getCurrentSortDisplay()}
              onSortChange={handleSortChange}
              disabled={loading}
            />
          </div>
        </div>

        {/* Applied Filters Display */}
        {((filters.skills && filters.skills.length > 0) || filters.category_id) && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg max-md:p-3 max-md:mb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-blue-800">Applied Filters:</span>
                <div className="flex flex-wrap gap-2">
                  {/* Category Filter Display */}
                  {filters.category_id && categoryId && categoryName && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-teal-100 text-teal-800">
                      <span className="mr-2">📂</span>
                      {categoryName}
                      <button
                        onClick={() => {
                          setCategoryId(undefined);
                          setCategoryName(undefined);
                          handleFilterChange({
                            ...filters,
                            category_id: undefined
                          });
                          // Navigate back to jobs page without category parameter
                          if (typeof window !== 'undefined') {
                            const url = new URL(window.location.href);
                            url.searchParams.delete('category');
                            window.history.replaceState(null, '', url.toString());
                          }
                        }}
                        className="ml-2 text-teal-600 hover:text-teal-800"
                        title="Remove category filter"
                      >
                        ×
                      </button>
                    </span>
                  )}
                  {/* Skills Filter Display */}
                  {filters.skills && filters.skills.map((skill, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800"
                    >
                      <span className="mr-2">🎯</span>
                      {skill}
                      <button
                        onClick={() => {
                          const newSkills = filters.skills?.filter((_, i) => i !== index);
                          handleFilterChange({
                            ...filters,
                            skills: newSkills?.length ? newSkills : undefined
                          });
                        }}
                        className="ml-2 text-blue-600 hover:text-blue-800"
                        title="Remove filter"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
              <button
                onClick={() => {
                  // Clear all filters
                  setCategoryId(undefined);
                  setCategoryName(undefined);
                  
                  // Reset all filters to initial state
                  const clearedFilters: JobSearchFilters = {
                    per_page: 5,
                    page: 1,
                    search: undefined,
                    skills: undefined,
                    category_id: undefined,
                    job_type: undefined,
                    location_type: undefined,
                    experience_level: undefined,
                    salary_min: undefined,
                    salary_max: undefined,
                    currency: undefined
                  };
                  
                  handleFilterChange(clearedFilters);
                }}
                className="text-sm text-blue-600 hover:text-blue-800 underline"
              >
                Clear all filters
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8 max-md:gap-6">          {/* Job Listings */}
          <div className="w-full lg:w-2/3 space-y-6 max-md:space-y-4">
            {jobs.map((job) => (
              <div key={job?.id ?? Math.random()} className="flex">
                <div className="flex-1">
                  {/* Use a clickable container but allow interactive elements to work */}
                  <div
                    className="cursor-pointer"
                    onClick={(e) => {
                      // Only navigate if the click wasn't on an interactive element
                      const target = e.target as HTMLElement;

                      // Check if the target or any parent is an interactive element
                      const isInteractiveElement =
                        target.closest('button, input, a, form, .job-alert-widget, textarea, select, [data-share-modal]') ||
                        target.classList.contains('job-alert-widget') ||
                        target.hasAttribute('data-interactive') ||
                        target.hasAttribute('data-share-modal') ||
                        ['input', 'button', 'form', 'textarea', 'select', 'a', 'svg', 'path'].includes(target.tagName.toLowerCase()) ||
                        target.closest('[role="button"]') ||
                        target.closest('[onclick]') ||
                        target.closest('[aria-label="Share job"]') ||
                        target.closest('[aria-label="Save job"]') ||
                        target.closest('[aria-label="Like job"]') ||
                        // Check if we're inside a form or input group
                        target.closest('.job-alert-widget form') ||
                        target.closest('.job-alert-widget input');

                      logger.debug('Click target:', target, 'Is interactive:', isInteractiveElement);

                      if (!isInteractiveElement) {
                        window.location.href = createJobUrl(job?.id?.toString?.() ?? '', job?.title ?? '');
                      }
                    }}
                  >
                    <JobListingCard job={job} onApplyClick={handleApplyClick} />
                  </div>
                </div>
              </div>
            ))}            {/* Pagination */}
            {meta && meta.total > 0 && (
              <div className="mt-8">
                <Pagination
                  currentPage={meta.current_page}
                  totalPages={meta.last_page}
                  onPageChange={handlePageChange}
                />
              </div>
            )}            {/* Results Summary */}
            {meta && (
              <div className="bg-white px-4 py-3 flex items-center justify-center border border-gray-200 rounded-lg mt-4">
                <p className="text-sm text-gray-700">
                  Showing {((meta.current_page - 1) * meta.per_page) + 1} to {Math.min(meta.current_page * meta.per_page, meta.total)} of {meta.total} jobs
                  {filters.category_id && categoryName && (
                    <span className="text-teal-600 font-medium"> in {categoryName}</span>
                  )}
                  {' '}(Page {meta.current_page} of {meta.last_page})
                </p>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="w-full lg:w-1/3">
            <RightSidebarCard
              featuredJobs={featuredJobs}
              upcomingEvents={upcomingEvents}
              careerResources={careerResources}
            />
          </div>
        </div>
      </main>

      {/* SEO Structured Data for Job Listings */}
      {jobs && jobs.length > 0 && (
        <>
          <StructuredData 
            data={generateJobListingsStructuredData(jobs, {
              filters,
              totalJobs: meta?.total,
              currentPage: meta?.current_page,
              totalPages: meta?.last_page,
              categoryName: categoryName || undefined,
            })}
          />
          {/* Debug: Confirm schema is being added */}
          {process.env.NODE_ENV === 'development' && (
            <script dangerouslySetInnerHTML={{ __html: `logger.debug('Job Listings SEO: ${jobs.length} jobs, schemas added');` }} />
          )}
        </>
      )}

      <Footer />

      {/* Job Application Handler - One-click Apply */}
      {selectedJob && (
        <JobApplyWrapper
          isOpen={isApplicationModalOpen}
          onClose={handleApplicationModalClose}
          job={selectedJob}
          onApplicationSubmitted={handleApplicationSubmitted}
        />
      )}
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={<div>Loading jobs...</div>}>
      <JobsPageContent />
    </Suspense>
  );
}
