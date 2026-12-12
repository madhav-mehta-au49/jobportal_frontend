'use client'

import React, { useState, useEffect, useCallback } from 'react';
import { logger } from '@/app/lib/logger';
import { FiSearch, FiBriefcase, FiMapPin, FiUser } from 'react-icons/fi';
import { useUser } from '@/app/user/contexts/UserContext';
import { JobService } from '@/app/services/jobs/jobService';
import { CandidateService } from '@/app/services/candidates/candidateService';
import { useAnalytics } from '@/app/components/analytics/AnalyticsProvider';
import { ANALYTICS_EVENTS, EVENT_CATEGORIES } from '@/app/lib/analytics';
import CompactJobCard from '@/components/CompactJobCard';
import DefaultAvatar from '@/components/DefaultAvatar';

interface HomepageSearchClientProps {
  initialSearchType?: 'jobs' | 'candidates';
}

interface SearchResult {
  id: number;
  title?: string;
  name?: string;
  company?: { name?: string; logo_url?: string } | string;
  location?: string;
  description?: string;
  skills?: string;
  experiences?: any[];
  job_type?: string;
  type?: string;
  [key: string]: any;
}

export default function HomepageSearchClient({ initialSearchType = 'jobs' }: HomepageSearchClientProps) {
  const { isAuthenticated, userRole } = useUser();
  const { trackEvent } = useAnalytics();
  
  // Search state
  const [searchType, setSearchType] = useState(initialSearchType);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);

  // Set search type based on user role with strict enforcement
  useEffect(() => {
    logger.debug('Setting search type based on auth state:', { isAuthenticated, userRole });
    
    if (isAuthenticated && userRole) {
      // Candidates can only search jobs
      if (userRole === 'candidate') {
        logger.debug('Setting search type to jobs for candidate');
        setSearchType('jobs');
      }
      // Companies/Employers can only search candidates
      else if (userRole === 'employer') {
        logger.debug('Setting search type to candidates for employer');
        setSearchType('candidates');
      }
    }
    // For non-authenticated users, default to jobs but allow both toggles
    else {
      logger.debug('Setting search type to jobs for unauthenticated user (but both toggles available)');
      setSearchType('jobs');
    }
  }, [isAuthenticated, userRole]);

  // Clear search results when search type changes
  useEffect(() => {
    setSearchResults([]);
    setShowResults(false);
    setSearchQuery('');
    setSearchLocation('');
  }, [searchType]);

  // Analytics tracking functions for homepage events
  const trackHeroSearchInitiated = useCallback((searchType: string, query: string, location?: string) => {
    trackEvent(ANALYTICS_EVENTS.HERO_SEARCH_INITIATED, {
      category: EVENT_CATEGORIES.JOB_DISCOVERY,
      search_type: searchType,
      search_query: query,
      search_location: location,
      page: 'homepage',
    });
  }, [trackEvent]);

  const handleSearch = useCallback(async () => {
    logger.debug('🔍 SEARCH DEBUG - handleSearch called with:', { 
      searchQuery, 
      searchLocation, 
      userRole, 
      isAuthenticated,
      searchType 
    });
    
    // Track hero search initiated
    trackHeroSearchInitiated(searchType, searchQuery, searchLocation);
    
    // Allow search if either query OR location is provided (both need 3+ chars for auto-search)
    const hasValidQuery = searchQuery && searchQuery.trim().length >= 3;
    const hasValidLocation = searchLocation && searchLocation.trim().length >= 3;
    
    if (!hasValidQuery && !hasValidLocation) {
      logger.debug('Neither valid search query nor location provided');
      return;
    }
    
    setSearching(true);
    setShowResults(true);
    
    try {
      let results = [];
      
      // 🚨 EXPLICIT ROLE-BASED SEARCH - CANDIDATES MUST ONLY SEE JOBS
      if (isAuthenticated && userRole) {
        logger.debug('🔍 Authenticated user search for role:', userRole);
        
        // ✅ SAFETY CHECK - Verify role before proceeding
        const currentRole = userRole;
        const storageRole = localStorage.getItem('userRole');
        
        if (currentRole !== storageRole) {
          logger.error('🚨 ROLE MISMATCH DETECTED:', {
            contextRole: currentRole,
            storageRole: storageRole
          });
        }
        
        if (currentRole === 'candidate') {
          logger.debug('🎯 CANDIDATE SEARCH - SEARCHING JOBS ONLY (NOT COMPANIES OR CANDIDATES)');
          logger.debug('📞 Calling JobService.quickSearch with query:', searchQuery, 'location:', searchLocation);
          
          // ✅ Candidates must ONLY search jobs - this should show job listings, not companies
          results = await JobService.quickSearch(searchQuery, searchLocation);
          logger.debug('📋 Job search results for candidate:', results);
          
          // 🔒 Extra validation - ensure we didn't accidentally get candidate or company data
          if (results && results.length > 0) {
            const firstResult = results[0];
            logger.debug('✅ First result validation:', {
              hasTitle: !!firstResult?.title,
              hasCompany: !!(firstResult?.company),
              hasDescription: !!firstResult?.description,
              hasJobType: !!firstResult?.job_type,
              isLikelyJob: !!firstResult?.title && !!(firstResult?.company),
              sampleKeys: Object.keys(firstResult || {}),
              sampleData: firstResult
            });
            
            // Filter out any non-job results as extra safety
            results = results.filter((item: any) => {
              const isJob = !!(item?.title && item?.company);
              if (!isJob) {
                logger.warn('🚨 Filtering out non-job result:', item);
              }
              return isJob;
            });
            
            logger.debug('✅ Filtered job results count:', results.length);
          }
        } 
        else if (userRole === 'employer') {
          logger.debug('🎯 EMPLOYER SEARCH - SEARCHING CANDIDATES ONLY (NOT JOBS OR COMPANIES)');
          logger.debug('📞 Calling CandidateService.quickSearch with query:', searchQuery);
          
          // ✅ Employers must ONLY search candidates - this should show candidate profiles
          results = await CandidateService.quickSearch(searchQuery, searchLocation);
          logger.debug('👥 Candidate search results for employer:', results);
          
          // 🔒 Extra validation - ensure we got candidate data, not job data
          if (results && results.length > 0) {
            const firstResult = results[0];
            logger.debug('✅ First candidate result validation:', {
              hasName: !!firstResult?.name,
              hasSkills: !!firstResult?.skills,
              hasExperiences: !!firstResult?.experiences,
              isLikelyCandidate: !!firstResult?.name && !firstResult?.title,
              sampleKeys: Object.keys(firstResult || {}),
              sampleData: firstResult
            });
            
            // Filter out any non-candidate results as extra safety
            results = results.filter((item: any) => {
              const isCandidate = !!(item?.name && !item?.title); // Candidates have names but not job titles
              if (!isCandidate) {
                logger.warn('🚨 Filtering out non-candidate result:', item);
              }
              return isCandidate;
            });
            
            logger.debug('✅ Filtered candidate results count:', results.length);
          }
        } 
        else {
          logger.debug('❓ Unknown role, defaulting to job search:', userRole);
          // Default to job search for unknown roles
          results = await JobService.quickSearch(searchQuery);
        }
      } else {
        logger.debug('🔍 Unauthenticated user search - respecting toggle:', searchType);
        // Unauthenticated users can search based on toggle selection
        if (searchType === 'candidates') {
          logger.debug('📞 Guest user searching candidates with CandidateService');
          results = await CandidateService.quickSearch(searchQuery, searchLocation);
          logger.debug('👥 Guest candidate search results:', results);
        } else {
          logger.debug('📞 Guest user searching jobs with JobService');
          results = await JobService.quickSearch(searchQuery, searchLocation);
          logger.debug('💼 Guest job search results:', results);
        }
      }
      
      logger.debug('🎯 Final search results:', results?.length || 0, 'items found');
      logger.debug('📊 Result type check:', results?.[0] ? Object.keys(results[0]) : 'No results');
      setSearchResults(results || []);
    } catch (error) {
      logger.error('❌ Search error:', error);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  }, [searchType, searchQuery, searchLocation, isAuthenticated, userRole, trackHeroSearchInitiated]);

  // Auto-search instantly when user types at least 3 characters (no delay)
  useEffect(() => {
    const hasValidQuery = searchQuery.trim().length >= 3;
    const hasValidLocation = searchLocation.trim().length >= 3;
    
    if (hasValidQuery || hasValidLocation) {
      // Instant search without delay when either field has 3+ characters
      handleSearch();
    } else if (searchQuery.trim().length === 0 && searchLocation.trim().length === 0) {
      // Clear results when both fields are empty
      setSearchResults([]);
      setShowResults(false);
    }
  }, [searchQuery, searchLocation, searchType, handleSearch]);

  // Handle enter key press in search inputs
  const handleKeyPress = (e: React.KeyboardEvent) => {
    const hasValidQuery = searchQuery && searchQuery.trim().length >= 3;
    const hasValidLocation = searchLocation && searchLocation.trim().length >= 3;
    
    if (e.key === 'Enter' && (hasValidQuery || hasValidLocation)) {
      handleSearch();
    }
  };

  return (
    <>
      {/* Search Type Tabs - Role-based rendering - Mobile responsive */}
      <div className="inline-flex bg-blue-700/30 rounded-t-lg mb-0 overflow-hidden w-full sm:w-auto max-w-full">
        {/* Show Jobs toggle - for unauthenticated users (show both) or authenticated candidates (jobs only) */}
        {(!isAuthenticated || userRole === 'candidate') && (
          <button
            className={`flex-1 sm:flex-none px-3 sm:px-6 py-3 font-medium text-sm sm:text-base flex items-center justify-center gap-1 sm:gap-2 transition-colors min-w-0 ${searchType === 'jobs' ? 'bg-white text-blue-700' : 'text-white hover:bg-blue-700/50'}`}
            onClick={() => setSearchType('jobs')}
          >
            <FiBriefcase className="flex-shrink-0" />
            <span className="truncate">Jobs</span>
          </button>
        )}
        {/* Show Candidates toggle - for unauthenticated users (show both) or authenticated employers (candidates only) */}
        {(!isAuthenticated || (isAuthenticated && (userRole === 'employer'))) && (
          <button
            className={`flex-1 sm:flex-none px-3 sm:px-6 py-3 font-medium text-sm sm:text-base flex items-center justify-center gap-1 sm:gap-2 transition-colors min-w-0 ${searchType === 'candidates' ? 'bg-white text-blue-700' : 'text-white hover:bg-blue-700/50'}`}
            onClick={() => setSearchType('candidates')}
          >
            <FiUser className="flex-shrink-0" />
            <span className="truncate">Candidates</span>
          </button>
        )}
      </div>

      {/* Search Bar - Mobile responsive with improved layout */}
      <div className="bg-white p-3 sm:p-4 md:p-5 rounded-lg rounded-tl-none shadow-xl max-w-full">
        <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row">
          <div className="flex-1 relative min-w-0">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 z-10" size={20} />
            <input
              type="text"
              placeholder={
                isAuthenticated && userRole
                  ? userRole === 'candidate'
                    ? "Job title, company, skills, experience, category"
                    : userRole === 'employer'
                    ? "Name, skills, experience, education"
                    : "Search keywords"
                  : searchType === 'jobs' 
                  ? "Job title, company, skills, experience, category" 
                  : "Name, skills, experience, education"
              }
              className="w-full pl-10 pr-4 py-3 text-sm sm:text-base rounded-md border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black placeholder:text-xs sm:placeholder:text-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={handleKeyPress}
            />
          </div>
          <div className="flex-1 relative min-w-0">
            <FiMapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 z-10" size={20} />
            <input
              type="text"
              placeholder={
                isAuthenticated && userRole
                  ? userRole === 'candidate'
                    ? "City, state, remote, hybrid, onsite"
                    : userRole === 'employer'
                    ? "City, state, remote, hybrid, onsite"
                    : "Location type"
                  : searchType === 'jobs' 
                  ? "City, state, remote, hybrid, onsite" 
                  : "City, state, remote, hybrid, onsite"
              }
              className="w-full pl-10 pr-4 py-3 text-sm sm:text-base rounded-md border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black placeholder:text-xs sm:placeholder:text-sm"
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
              onKeyPress={handleKeyPress}
            />
          </div>
          <div className="lg:w-auto">
            <button 
              className="w-full lg:w-auto bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-md font-medium transition-colors duration-200 whitespace-nowrap shadow-sm cursor-pointer text-sm sm:text-base"
              onClick={handleSearch}
            >
              {searching ? 'Searching...' : 'Search'}
            </button>
          </div>
        </div>

        {/* Search hint when user hasn't typed enough characters */}
        {((searchQuery.length > 0 && searchQuery.length < 3) || (searchLocation.length > 0 && searchLocation.length < 3)) && (
          <div className="mt-3 text-xs sm:text-sm text-green-600 text-center px-2">
            {searchQuery.length > 0 && searchQuery.length < 3 && (
              <div>
                {isAuthenticated && userRole
                  ? userRole === 'candidate'
                    ? `Type ${3 - searchQuery.length} more character${3 - searchQuery.length > 1 ? 's' : ''} to search jobs by title, company, skills, experience, or category! ⚡`
                    : userRole === 'employer'
                    ? `Type ${3 - searchQuery.length} more character${3 - searchQuery.length > 1 ? 's' : ''} to search candidates by name, skills, experience, or education! ⚡`
                    : `Type ${3 - searchQuery.length} more character${3 - searchQuery.length > 1 ? 's' : ''} for instant search results! ⚡`
                  : `Type ${3 - searchQuery.length} more character${3 - searchQuery.length > 1 ? 's' : ''} for instant search results! ⚡`
                }
              </div>
            )}
            {searchLocation.length > 0 && searchLocation.length < 3 && (
              <div>
                {isAuthenticated && userRole
                  ? userRole === 'candidate'
                    ? `Type ${3 - searchLocation.length} more character${3 - searchLocation.length > 1 ? 's' : ''} to filter by location (city, remote, hybrid, onsite)! ⚡`
                    : userRole === 'employer'
                    ? `Type ${3 - searchLocation.length} more character${3 - searchLocation.length > 1 ? 's' : ''} to filter by candidate location! ⚡`
                    : `Type ${3 - searchLocation.length} more character${3 - searchLocation.length > 1 ? 's' : ''} to filter by location! ⚡`
                  : `Type ${3 - searchLocation.length} more character${3 - searchLocation.length > 1 ? 's' : ''} to filter by location! ⚡`
                }
              </div>
            )}
          </div>
        )}
      </div>

      {/* Search Results Section - Mobile Responsive */}
      {showResults && (
        <div className="bg-white border-b border-gray-200 mt-8">
          <div className="container mx-auto px-4 py-6 sm:py-8">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 sm:mb-6 gap-2 sm:gap-0">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                {isAuthenticated && userRole
                  ? userRole === 'candidate'
                    ? 'Job Search Results'
                    : userRole === 'employer'
                    ? 'Candidate Search Results'
                    : 'Search Results'
                  : searchType === 'jobs' 
                  ? 'Job Search Results'
                  : 'Candidate Search Results'
                }
                {searchResults.length > 0 && (
                  <span className="block sm:inline text-base sm:text-lg font-normal text-gray-600 sm:ml-2">
                    ({searchResults.length} found)
                  </span>
                )}
              </h2>
              <button
                onClick={() => setShowResults(false)}
                className="self-end sm:self-auto text-gray-500 hover:text-gray-700 font-medium text-sm sm:text-base"
              >
                ✕ Close
              </button>
            </div>
            
            {searching ? (
              <div className="text-center text-gray-400 py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-500 mx-auto mb-2"></div>
                <span className="text-sm sm:text-base">
                  {isAuthenticated && userRole
                    ? userRole === 'candidate'
                      ? 'Searching for jobs...'
                      : userRole === 'employer'
                      ? 'Searching for candidates...'
                      : `Searching for ${searchType}...`
                    : `Searching for ${searchType}...`
                  }
                </span>
              </div>
            ) : searchResults.length === 0 ? (
              <div className="bg-gray-50 rounded-lg p-4 sm:p-6 text-center text-gray-500">
                <div className="text-sm sm:text-base">
                  {isAuthenticated && userRole
                    ? userRole === 'candidate'
                      ? `No jobs found for "${searchQuery}"`
                      : userRole === 'employer'
                      ? `No candidates found for "${searchQuery}"`
                      : `No ${searchType} found for "${searchQuery}"`
                    : `No ${searchType} found for "${searchQuery}"`
                  }
                  {searchLocation && ` in "${searchLocation}"`}
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:gap-6">
                {searchResults.map((result) => (
                  searchType === 'jobs' || (isAuthenticated && userRole === 'candidate') ? (
                    <div key={result.id} className="bg-white p-4 sm:p-6 rounded-lg border border-gray-200 hover:border-teal-300 transition-colors">
                      <div className="flex items-start gap-3 sm:gap-4">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-lg text-gray-900 mb-2">{result.title}</h3>
                          <p className="text-sm text-gray-600 mb-2">
                            <span className="font-medium">Company:</span> {typeof result.company === 'string' ? result.company : result.company?.name || 'Company'}
                          </p>
                          {result.location && (
                            <p className="text-sm text-gray-500 mb-2">📍 {result.location}</p>
                          )}
                          {result.description && (
                            <p className="text-sm text-gray-600 line-clamp-2">{result.description}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    // Candidate result card
                    <div key={result.id} className="bg-white p-4 sm:p-6 rounded-lg border border-gray-200 hover:border-teal-300 transition-colors">
                      <div className="flex items-start gap-3 sm:gap-4">
                        <DefaultAvatar 
                          name={result.name || 'Candidate'} 
                          className="w-12 h-12 sm:w-16 sm:h-16"
                        />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-lg text-gray-900 mb-2">{result.name}</h3>
                          {result.skills && (
                            <p className="text-sm text-gray-600 mb-2">
                              <span className="font-medium">Skills:</span> {result.skills}
                            </p>
                          )}
                          {result.location && (
                            <p className="text-sm text-gray-500">📍 {result.location}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}