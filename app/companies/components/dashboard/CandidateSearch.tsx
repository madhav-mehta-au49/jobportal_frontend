'use client';

import React, { useState, useRef, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { Search, X, User, MapPin } from 'lucide-react';
import { CandidateService } from '@/app/services/candidates/candidateService';
import { useRouter } from 'next/navigation';

interface Candidate {
  id: number;
  name: string;
  slug: string;
  headline?: string;
  location?: string;
  profile_picture?: string;
  current_job_title?: string;
  skills?: Array<{ skill?: { name: string }; name?: string } | string>;
}

export const CandidateSearch: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Candidate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const router = useRouter();

  // Handle click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Debounced search
  const handleSearch = async (query: string) => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setIsLoading(true);
    try {
      const results = await CandidateService.quickSearch(query);
      setSuggestions(results.slice(0, 5)); // Show top 5 results
      setShowSuggestions(results.length > 0);
    } catch (error) {
      logger.error('Search error:', error);
      setSuggestions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);

    // Clear previous timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Set new timeout for debounced search
    timeoutRef.current = setTimeout(() => {
      handleSearch(value);
    }, 300);
  };

  const handleCandidateClick = (candidate: Candidate) => {
    router.push(`/user/candidate/${candidate.slug || candidate.id}`);
    setShowSuggestions(false);
    setSearchQuery('');
  };

  const handleViewAll = () => {
    if (searchQuery.trim()) {
      router.push(`/candidates?search=${encodeURIComponent(searchQuery)}`);
      setShowSuggestions(false);
      setSearchQuery('');
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
  };

  return (
    <div ref={searchRef} className="relative flex-1 max-w-md">
      {/* Search Input */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-gray-400" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={handleInputChange}
          onFocus={() => {
            if (suggestions.length > 0) {
              setShowSuggestions(true);
            }
          }}
          placeholder="Search candidates..."
          className="block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-md text-sm placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
        />
        {searchQuery && (
          <button
            onClick={clearSearch}
            className="absolute inset-y-0 right-0 pr-3 flex items-center hover:text-gray-700"
          >
            <X className="h-4 w-4 text-gray-400" />
          </button>
        )}
        {isLoading && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-teal-600"></div>
          </div>
        )}
      </div>

      {/* Suggestions Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-50 mt-1 w-full bg-white rounded-md shadow-lg border border-gray-200 max-h-96 overflow-auto">
          <div className="py-1">
            {suggestions.map((candidate) => (
              <button
                key={candidate.id}
                onClick={() => handleCandidateClick(candidate)}
                className="w-full px-4 py-3 hover:bg-gray-50 transition-colors text-left flex items-start gap-3"
              >
                {/* Avatar */}
                <div className="flex-shrink-0">
                  {candidate.profile_picture ? (
                    <img
                      src={candidate.profile_picture}
                      alt={candidate.name}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center">
                      <User className="h-5 w-5 text-white" />
                    </div>
                  )}
                </div>

                {/* Candidate Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {candidate.name}
                  </p>
                  {candidate.current_job_title && (
                    <p className="text-xs text-gray-600 truncate">
                      {candidate.current_job_title}
                    </p>
                  )}
                  {candidate.location && (
                    <div className="flex items-center gap-1 mt-1">
                      <MapPin className="h-3 w-3 text-gray-400" />
                      <p className="text-xs text-gray-500 truncate">
                        {candidate.location}
                      </p>
                    </div>
                  )}
                  {candidate.skills && candidate.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {candidate.skills.slice(0, 3).map((skill, index) => {
                        // Handle different skill data structures
                        const skillName = typeof skill === 'string' 
                          ? skill 
                          : skill?.skill?.name || skill?.name || '';
                        
                        if (!skillName) return null;
                        
                        return (
                          <span
                            key={index}
                            className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-teal-50 text-teal-700"
                          >
                            {skillName}
                          </span>
                        );
                      })}
                      {candidate.skills.length > 3 && (
                        <span className="text-xs text-gray-500">
                          +{candidate.skills.length - 3} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </button>
            ))}

            {/* View All Results Button */}
            <div className="border-t border-gray-100 px-4 py-2">
              <button
                onClick={handleViewAll}
                className="w-full text-center text-sm text-teal-600 hover:text-teal-700 font-medium py-1"
              >
                View all results for "{searchQuery}"
              </button>
            </div>
          </div>
        </div>
      )}

      {/* No Results Message */}
      {showSuggestions && !isLoading && searchQuery.trim().length >= 2 && suggestions.length === 0 && (
        <div className="absolute z-50 mt-1 w-full bg-white rounded-md shadow-lg border border-gray-200 px-4 py-3">
          <p className="text-sm text-gray-500 text-center">
            No candidates found for "{searchQuery}"
          </p>
        </div>
      )}
    </div>
  );
};
