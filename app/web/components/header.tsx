"use client";

import React, { useState, useRef, useEffect, Suspense } from "react";
import { logger } from '@/app/lib/logger';
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiMenu, FiX, FiSearch, FiUser, FiLogIn,
  FiHome, FiBriefcase, FiUsers, FiHelpCircle, FiPhone, FiBookOpen, FiUserPlus, FiEye
} from "react-icons/fi";
import { useAuth } from "@/app/contexts/AuthContext";
import { redirectToProfile } from "@/app/utils/auth";
import { usePathname, useRouter } from "next/navigation";
import { JobService } from "@/app/services/jobs/jobService";
import companyService from "@/app/services/companies/companyService";

// Module-level cache so remounts on navigation don't re-fetch within 5 minutes
let _companyProfileCache: { data: any; fetchedAt: number } | null = null;
const HEADER_COMPANY_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function HeaderContent() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [companyProfile, setCompanyProfile] = useState<any>(null);
  const [isLoadingCompanyProfile, setIsLoadingCompanyProfile] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { user, isAuthenticated, isLoading } = useAuth();
  const userRole = user?.role;
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  // Check if we're on funnel pages to hide certain elements
  const isForCandidatesPage = pathname === '/for-candidates';
  const isForEmployersPage = pathname === '/for-employers';
  const isFunnelPage = isForCandidatesPage || isForEmployersPage;
  const isCareerPlansPage = pathname === '/career-plans' || pathname.startsWith('/career-plans/');

  // Load company profile if user is logged in and is an employer
  useEffect(() => {
    const checkCompanyProfile = async () => {
      if (isAuthenticated && userRole === 'employer') {
        // Use module-level cache to avoid re-fetching on every page navigation
        const now = Date.now();
        if (_companyProfileCache && now - _companyProfileCache.fetchedAt < HEADER_COMPANY_CACHE_TTL) {
          setCompanyProfile(_companyProfileCache.data);
          return;
        }

        setIsLoadingCompanyProfile(true);
        try {
          // Try to fetch user's company profile from the Laravel backend
          const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/companies/me`, {
            credentials: 'include', // Include httpOnly cookies
            headers: {
              'Accept': 'application/json'
            }
          });

          if (response.ok) {
            const data: any = await response.json();
            if (data.status === 'success' && data.data && data.data.company) {
              _companyProfileCache = { data: data.data.company, fetchedAt: Date.now() };
              setCompanyProfile(data.data.company);
            } else {
              _companyProfileCache = { data: null, fetchedAt: Date.now() };
              setCompanyProfile(null);
            }
          } else if (response.status === 404) {
            // No company profile found
            _companyProfileCache = { data: null, fetchedAt: Date.now() };
            setCompanyProfile(null);
          } else {
            // Note: 401 errors are handled by centralized error handler (authErrorHandler.ts)
            setCompanyProfile(null);
          }
        } catch (error) {
          logger.error('Error fetching company profile:', error);
          setCompanyProfile(null);
        } finally {
          setIsLoadingCompanyProfile(false);
        }
      }
    };

    checkCompanyProfile();
  }, [isAuthenticated, userRole]);

  // Listen for company profile updates from EmployeeHeader
  useEffect(() => {
    const handleCompanyProfileUpdate = (event: CustomEvent) => {
      const { companyProfile: updatedProfile } = event.detail;

      if (updatedProfile && userRole === 'employer') {
        // Update module-level cache so next navigation gets fresh data
        _companyProfileCache = { data: updatedProfile, fetchedAt: Date.now() };
        setCompanyProfile(updatedProfile);
      }
    };

    // Add event listener for company profile updates
    window.addEventListener('companyProfileUpdated', handleCompanyProfileUpdate as EventListener);

    return () => {
      window.removeEventListener('companyProfileUpdated', handleCompanyProfileUpdate as EventListener);
    };
  }, [userRole]);

  // Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Focus search input when opened
  useEffect(() => {
    if (isSearchOpen && searchRef.current) {
      searchRef.current.focus();
    }
  }, [isSearchOpen]);

  // Auto-search when typing - behavior depends on current page
  useEffect(() => {
    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Determine if we're on a specific page that needs direct filtering
    const isOnJobsPage = pathname.includes('/user/jobs') || pathname.includes('/jobs');
    const isOnCompaniesPage = pathname.includes('/companies');

    // Only search if query is 3 characters or more
    if (searchQuery.trim().length >= 3) {
      if (isOnJobsPage || isOnCompaniesPage) {
        // For jobs/companies pages: auto-filter the page content (but don't close search bar)
        searchTimeoutRef.current = setTimeout(() => {
          performPageSearchWithoutClosing(searchQuery);
        }, 500);
      } else {
        // For other pages: show dropdown with mixed results
        searchTimeoutRef.current = setTimeout(() => {
          if (isSearchOpen) {
            performDropdownSearch(searchQuery);
          }
        }, 500);
      }
    } else if (searchQuery.trim().length === 0) {
      // Clear results when search is empty
      setSearchResults([]);
      setShowResults(false);

      // If on jobs/companies page, also clear the page filters
      if (isOnJobsPage || isOnCompaniesPage) {
        const currentUrl = new URL(window.location.href);
        if (currentUrl.searchParams.has('search')) {
          currentUrl.searchParams.delete('search');
          router.replace(currentUrl.pathname + currentUrl.search);
        }
      }
    }

    // Cleanup timeout on unmount
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
    // eslint-disable-next-line
  }, [searchQuery, isSearchOpen, pathname]);

  // Handle search input change
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
  };

  // Search for dropdown display (mixed results)
  const performDropdownSearch = async (query: string) => {
    if (!query || query.trim().length < 3) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    setIsSearching(true);
    setShowResults(true);

    try {
      let allResults: any[] = [];
      const trimmedQuery = query.trim();

      // Search for both jobs and companies - NO LIMIT, show ALL results
      const searchPromises = [];

      // Search for jobs (no limit)
      searchPromises.push(
        JobService.quickSearch(trimmedQuery)
          .then(jobs => ({ type: 'jobs', data: Array.isArray(jobs) ? jobs : [] }))
          .catch(error => {
            logger.error('Job search error:', error);
            return { type: 'jobs', data: [] };
          })
      );

      // Search for companies (no limit)
      searchPromises.push(
        companyService.getCompanies({ search: trimmedQuery })
          .then((response: any) => {
            // Handle Laravel paginated response structure
            let companies = [];
            if (response?.status === 'success' && response?.data?.data) {
              companies = Array.isArray(response.data.data) ? response.data.data : [];
            } else if (Array.isArray(response?.data?.companies)) {
              companies = response.data.companies;
            } else if (Array.isArray(response?.companies)) {
              companies = response.companies;
            } else if (Array.isArray(response?.data)) {
              companies = response.data;
            } else if (Array.isArray(response)) {
              companies = response;
            }
            return { type: 'companies', data: companies };
          })
          .catch(error => {
            logger.error('Company search error:', error);
            return { type: 'companies', data: [] };
          })
      );

      // Wait for all searches to complete
      const searchResults = await Promise.all(searchPromises);

      // Combine and format results
      searchResults.forEach(result => {
        if (result.data.length > 0) {
          // Add type identifier to each result
          const formattedResults = result.data.map((item: any) => ({
            ...item,
            searchType: result.type
          }));
          allResults.push(...formattedResults);
        }
      });

      setSearchResults(allResults);
    } catch (error) {
      logger.error('Ã¢ÂÅ’ Header dropdown search error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Search for page filtering (redirect with search params)
  const performPageSearch = (query: string) => {
    const trimmedQuery = query.trim();

    if (trimmedQuery.length < 3) return;

    // Update URL with search parameter to filter the current page
    const currentUrl = new URL(window.location.href);
    currentUrl.searchParams.set('search', trimmedQuery);

    // Navigate to the same page with search parameter
    router.push(currentUrl.pathname + currentUrl.search);

    // Close the search bar after a short delay to allow user to see the action
    setTimeout(() => {
      setIsSearchOpen(false);
      setSearchQuery('');
      setSearchResults([]);
      setShowResults(false);
    }, 300);
  };

  // Search for page filtering WITHOUT closing the search bar (for auto-search)
  const performPageSearchWithoutClosing = (query: string) => {
    const trimmedQuery = query.trim();

    if (trimmedQuery.length < 3) return;

    // Update URL with search parameter to filter the current page
    const currentUrl = new URL(window.location.href);
    currentUrl.searchParams.set('search', trimmedQuery);

    // Navigate to the same page with search parameter BUT keep search bar open
    router.push(currentUrl.pathname + currentUrl.search);

    // DON'T close the search bar - let user continue typing
  };

  // Handle keyboard events in search
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsSearchOpen(false);
      setSearchQuery('');
      setSearchResults([]);
      setShowResults(false);
    } else if (e.key === 'Enter' && searchQuery.trim().length >= 3) {
      // Determine which search function to use based on current page
      const isOnJobsPage = pathname.includes('/user/jobs') || pathname.includes('/jobs');
      const isOnCompaniesPage = pathname.includes('/companies');

      if (isOnJobsPage || isOnCompaniesPage) {
        // For jobs/companies pages: filter the page
        performPageSearch(searchQuery);
      } else {
        // For other pages: show dropdown results
        performDropdownSearch(searchQuery);
      }
    }
  };

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
  const toggleSearch = () => {
    setIsSearchOpen(!isSearchOpen);
    if (!isSearchOpen) {
      // Opening search
      setSearchQuery('');
      setSearchResults([]);
      setShowResults(false);
    } else {
      // Closing search
      setSearchResults([]);
      setShowResults(false);
    }
  };

  // Don't show profile buttons in main header for candidates
  const renderProfileButton = () => {
    return null; // Profile actions are handled in EmployeeHeader for authenticated users
  };

  // Don't show mobile profile buttons in main header for candidates
  const renderMobileProfileButton = () => {
    return null; // Profile actions are handled in EmployeeHeader for authenticated users
  };

  return (
    <>
      <header className="relative z-40">
        {/* Gradient background with glass effect */}
        <div className="bg-gradient-to-r from-teal-500 via-teal-400 to-teal-500 backdrop-blur-sm shadow-lg">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16 sm:h-18 md:h-20">
              {/* Logo Section - Left */}
              <div className="flex-shrink-0 flex items-center min-w-0">
                <Link href="/" className="flex items-center group">
                  <span className="text-white font-extrabold tracking-tight text-xl sm:text-2xl md:text-3xl">
                    Job<span className="text-white/80">Portal</span>
                  </span>
                </Link>
              </div>

              {/* Desktop Navigation - Better Spacing */}
              <nav className="hidden lg:flex flex-1 items-center justify-around gap-2 lg:px-2 xl:px-6">
                {[
                  // Desktop nav — kept to the essential links so every label shows in full.
                  ...(userRole === 'employer' ? [{ name: 'Dashboard', href: '/companies/dashboard', icon: FiHome }] : [{ name: 'Home', href: '/', icon: FiHome }]),
                  { name: 'Jobs', href: '/jobs', icon: FiBriefcase },
                  { name: 'Companies', href: '/companies', icon: FiUsers },
                  { name: 'Blogs', href: '/blog', icon: FiBookOpen },
                ].map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`inline-flex items-center justify-center whitespace-nowrap rounded-lg px-2 py-2 text-white group hover:bg-white/10 transition-all duration-200 ${pathname === item.href ? 'bg-white/20' : ''}`}
                  >
                    <span className="flex items-center space-x-2">
                      <item.icon className="h-4 w-4" />
                      <span className="text-sm xl:text-[15px] font-medium">{item.name}</span>
                    </span>
                    <span className="absolute bottom-1 left-3 xl:left-4 right-3 xl:right-4 h-0.5 bg-white scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left"></span>
                  </Link>
                ))}
              </nav>

              {/* Right Section: Search & Auth - Better Spacing */}
              <div className="flex items-center space-x-2 sm:space-x-3 md:space-x-4 flex-shrink-0">
                {/* Search Button - Hidden on funnel pages */}
                {!isFunnelPage && (
                  <button
                    className="p-3 rounded-full hover:bg-white/20 cursor-pointer transition-all duration-200 hover:scale-105"
                    onClick={toggleSearch}
                    aria-label="Search"
                  >
                    <FiSearch className="h-5 w-5 text-white" />
                  </button>
                )}

                {/* Profile Button (conditional) */}
                {renderProfileButton()}

                {/* Auth Buttons - Better Spacing and Alignment */}
                {!isFunnelPage && (
                  <div className="hidden lg:flex items-center space-x-3 xl:space-x-4">
                    {isLoading ? (
                      // Show nothing while loading to prevent flash
                      <div className="w-32 h-10"></div>
                    ) : !isAuthenticated ? (
                      <>
                        <Link
                          href="/login"
                          className="flex items-center space-x-2 text-white hover:text-teal-100 transition-colors px-3 py-2 rounded-lg hover:bg-white/10"
                        >
                          <FiLogIn className="h-4 w-4" />
                          <span className="font-medium">Sign In</span>
                        </Link>
                        {!isCareerPlansPage && (
                          <Link
                            href="/signup"
                            className="bg-white text-teal-600 hover:bg-teal-50 px-4 xl:px-6 py-2.5 rounded-full font-semibold shadow-md hover:shadow-lg transition-all duration-300 text-sm xl:text-base whitespace-nowrap"
                          >
                            <span>Sign Up</span>
                          </Link>
                        )}
                      </>) : null
                    }
                  </div>
                )}

                {/* Mobile Menu Button */}
                <div className="lg:hidden" ref={menuRef}>
                  <button
                    className="p-3 rounded-full hover:bg-white/20 cursor-pointer transition-all duration-200 hover:scale-105"
                    onClick={toggleMenu}
                    aria-label={isMenuOpen ? "Close menu" : "Open menu"}
                  >
                    {isMenuOpen ? (
                      <FiX className="h-6 w-6 text-white" />
                    ) : (
                      <FiMenu className="h-6 w-6 text-white" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Expandable Search Bar - Fixed positioning to prevent movement */}
      <AnimatePresence>
        {isSearchOpen && !isFunnelPage && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="fixed left-0 right-0 bg-white shadow-xl z-[100] border-b-2 border-teal-200"
            style={{
              top: isAuthenticated ? '136px' : '80px' // Adjust based on whether EmployeeHeader is present
            }}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
              <form onSubmit={e => e.preventDefault()}>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <FiSearch className="h-5 w-5 text-teal-500" />
                  </div>
                  <input
                    ref={searchRef}
                    type="text"
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onKeyDown={handleSearchKeyDown}
                    placeholder={
                      pathname.includes('/user/jobs') || pathname.includes('/jobs')
                        ? "Search jobs on this page..."
                        : pathname.includes('/companies')
                          ? "Search companies on this page..."
                          : "Search jobs, companies, skills..."
                    }
                    className="block w-full pl-12 pr-14 py-4 text-lg border-2 border-teal-300 focus:border-teal-500 focus:ring-4 focus:ring-teal-100 rounded-xl text-gray-900 bg-white shadow-lg placeholder-gray-500 transition-all duration-200 focus:shadow-xl outline-none"
                  />
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                    <button
                      type="button"
                      className="p-2 rounded-full hover:bg-gray-100 cursor-pointer transition-colors duration-200"
                      onClick={toggleSearch}
                      aria-label="Close search"
                    >
                      <FiX className="h-6 w-6 text-gray-400 hover:text-gray-600" />
                    </button>
                  </div>
                </div>
              </form>

              {/* Search Results - Only show dropdown on non-jobs/companies pages */}
              {showResults && !pathname.includes('/user/jobs') && !pathname.includes('/jobs') && !pathname.includes('/companies') && (
                <div className="border-t border-gray-200 bg-gray-50 max-h-80 overflow-y-auto">
                  {isSearching ? (
                    <div className="text-center py-8 text-gray-500">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-500 mx-auto mb-3"></div>
                      <span className="text-base">Searching...</span>
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <span className="text-base">No results found for "{searchQuery}"</span>
                    </div>
                  ) : (
                    <div className="p-4">
                      <div className="text-sm text-gray-600 mb-4 font-medium">
                        Found {searchResults.length} result{searchResults.length !== 1 ? 's' : ''}
                        <span className="text-gray-500 ml-2">
                          (
                          {searchResults.filter(r => r.searchType === 'jobs').length} job{searchResults.filter(r => r.searchType === 'jobs').length !== 1 ? 's' : ''},
                          {' '}{searchResults.filter(r => r.searchType === 'companies').length} compan{searchResults.filter(r => r.searchType === 'companies').length !== 1 ? 'ies' : 'y'}
                          )
                        </span>
                      </div>
                      <div className="space-y-3">
                        {searchResults.map((result, index) => (
                          <div
                            key={result.id || index}
                            className="p-4 bg-white rounded-lg border border-gray-200 hover:border-teal-300 hover:shadow-md transition-all duration-200 cursor-pointer"
                            onClick={() => {
                              // Navigate to the result based on searchType
                              if (result.searchType === 'jobs') {
                                // Job result
                                const jobSlug = result.title?.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-') || 'job';
                router.push(`/jobs/${result.id}/${jobSlug}`);
                              } else if (result.searchType === 'companies') {
                                // Company result
                                router.push(`/companies/${result.slug || result.id}`);
                              }
                              setIsSearchOpen(false);
                              setSearchResults([]);
                              setShowResults(false);
                            }}
                          >
                          {/* Add search type indicator */}
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-xs px-2 py-1 rounded-full ${result.searchType === 'jobs' ? 'bg-teal-100 text-teal-700' :
                                'bg-blue-100 text-blue-700'
                              }`}>
                              {result.searchType === 'jobs' ? 'Job' : 'Company'}
                            </span>
                          </div>

                          {result.searchType === 'jobs' ? (
                            // Job result display
                            <div>
                              <div className="font-semibold text-gray-900 text-sm sm:text-base line-clamp-2">{result.title}</div>
                              <div className="text-sm text-gray-600 line-clamp-1">
                                {typeof result.company === 'string'
                                  ? result.company
                                  : result.company?.name || result.company_name || 'Company'
                                }
                              </div>
                              {result.location && <div className="text-xs sm:text-sm text-gray-500 line-clamp-1">{result.location}</div>}
                              {result.job_type && (
                                <div className="text-xs text-teal-600 mt-1 capitalize">
                                  {result.job_type.replace('-', ' ')}
                                </div>
                              )}
                            </div>
                          ) : (
                            // Company result display
                            <div>
                              <div className="font-semibold text-gray-900 text-sm sm:text-base line-clamp-2">{result.name}</div>
                              <div className="text-sm text-gray-600 line-clamp-1">{result.industry || 'Company'}</div>
                              {result.headquarters && <div className="text-xs sm:text-sm text-gray-500 line-clamp-1">{result.headquarters}</div>}
                              {result.size && (
                                <div className="text-xs text-blue-600 mt-1">
                                  {result.size} employees
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Menu Dropdown */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            {/* Backdrop Overlay - Covers everything */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="md:hidden fixed inset-0 bg-black bg-opacity-60 z-[90] backdrop-blur-sm"
              onClick={() => setIsMenuOpen(false)}
            />

            {/* Sliding Menu Panel - Above all content */}
            <motion.div
              initial={{ opacity: 0, x: '100%' }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: '100%' }}
              transition={{
                duration: 0.3,
                type: "tween",
                ease: "easeInOut"
              }}
              className="md:hidden bg-white shadow-2xl border-l-2 border-gray-100 overflow-y-auto z-[100] fixed top-0 right-0 h-full w-80 max-w-sm"
            >
              {/* Menu Header with Close Button */}
              <div className="flex items-center justify-between p-5 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
                <h2 className="text-xl font-bold text-gray-900">Navigation</h2>
                <button
                  onClick={() => setIsMenuOpen(false)}
                  className="p-2 rounded-full hover:bg-white hover:shadow-md transition-all duration-200"
                >
                  <FiX className="h-6 w-6 text-gray-700" />
                </button>
              </div>

              <div className="px-2 pt-2 pb-3 space-y-1">
                {[
                  // Show Dashboard for employers, Home for others
                  ...(userRole === 'employer' ? [{ name: 'Dashboard', href: '/companies/dashboard', icon: FiHome }] : [{ name: 'Home', href: '/', icon: FiHome }]),
                  { name: 'Jobs', href: '/jobs', icon: FiBriefcase },
                  // Show Companies link for all users (guests, candidates, employers)
                  { name: 'Companies', href: '/companies', icon: FiUsers },
                  { name: 'About Us', href: '/about', icon: FiHelpCircle },
                  { name: 'Contact Us', href: '/contact', icon: FiPhone },
                  { name: 'Blogs', href: '/blog', icon: FiBookOpen },
                ].map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="flex items-center space-x-3 px-3 py-3 rounded-md text-gray-700 hover:bg-teal-50 hover:text-teal-600 transition-colors active:bg-teal-100"
                    onClick={() => {
                      setIsMenuOpen(false); // Close menu on link click
                    }}
                  >
                    <item.icon className="h-5 w-5" />
                    <span className="font-medium">{item.name}</span>
                  </Link>
                ))}
                {/* Profile Button for Mobile (conditional) */}
                {renderMobileProfileButton()}
              </div>
              {/* Auth section - Hidden on funnel pages */}
              {!isFunnelPage && (
                <div className="px-3 sm:px-5 py-4 border-t border-gray-200 space-y-3">
                  {isLoading ? (
                    // Show nothing while loading to prevent flash
                    <div className="h-24"></div>
                  ) : !isAuthenticated ? (
                    <>
                      <Link
                        href="/login"
                        className="flex items-center justify-center space-x-2 w-full bg-gray-100 text-gray-800 hover:bg-gray-200 px-4 py-3 rounded-lg font-medium transition-colors active:bg-gray-300"
                        onClick={() => setIsMenuOpen(false)}
                      >
                        <FiLogIn className="h-5 w-5" />
                        <span>Sign In</span>
                      </Link>
                      {!isCareerPlansPage && (
                        <Link
                          href="/signup"
                          className="flex items-center justify-center w-full bg-teal-500 text-white hover:bg-teal-600 px-4 py-3 rounded-lg font-medium shadow-md transition-colors active:bg-teal-700"
                          onClick={() => setIsMenuOpen(false)}
                        >
                          <FiUser className="h-5 w-5 mr-2" />
                          <span>Create Account</span>
                        </Link>
                      )}
                    </>) : null
                  }
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export default function Header() {
  return (
    <Suspense fallback={<div className="h-16 bg-white shadow-sm"></div>}>
      <HeaderContent />
    </Suspense>
  );
}
