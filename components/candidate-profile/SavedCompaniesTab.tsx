'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { FiBookmark } from 'react-icons/fi';
import { FaEye, FaBriefcase, FaTimesCircle, FaHistory, FaMapMarkerAlt } from 'react-icons/fa';
import { Trash2 } from 'lucide-react';
import { companyService } from '@/app/services/companies/companyService';
import SafeImage from '@/components/SafeImage';
import { logger } from '@/app/lib/logger';
import { formatImageUrl } from '@/app/utils/url-helpers';

interface SavedCompany {
  id: number;
  company_id: number;
  user_id: number;
  created_at: string;
  company?: {
    id: number;
    name: string;
    slug?: string;
    logo_url?: string;
    location?: string;
    industry?: string;
    description?: string;
    total_jobs?: number;
    size?: string;
  };
  // Direct properties (alternative structure)
  name?: string;
  slug?: string;
  logo?: string;
  location?: string;
  industry?: string;
  description?: string;
  total_jobs?: number;
  size?: string;
}

const formatLogoUrl = (logo: string | undefined): string => {
  if (!logo) return '/fallback-logo.svg';
  return formatImageUrl(logo);
};

export default function SavedCompaniesTab() {
  logger.debug('🏢 SavedCompaniesTab component loaded');
  const [savedCompanies, setSavedCompanies] = useState<SavedCompany[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    // Wait for user to be authenticated before fetching saved companies
    const userId = localStorage.getItem('userId');
    const userRole = localStorage.getItem('userRole');

    logger.debug('SavedCompaniesTab - userId:', userId, 'userRole:', userRole);

    if (userId && userRole === 'candidate') {
      fetchSavedCompanies();
    } else {
      // If no authentication yet, wait a bit and try again
      const timeout = setTimeout(() => {
        const retryUserId = localStorage.getItem('userId');
        const retryUserRole = localStorage.getItem('userRole');
        if (retryUserId && retryUserRole === 'candidate') {
          fetchSavedCompanies();
        } else {
          setError('Authentication required. Please log in.');
          setIsLoading(false);
        }
      }, 1000);

      return () => clearTimeout(timeout);
    }
  }, []);

  const fetchSavedCompanies = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response: any = await companyService.getSavedCompanies();

      logger.debug('Raw API response for saved companies:', response);

      if (response.status === 'success') {
        // Handle different response formats
        let companies = [];
        if (response.data?.data && Array.isArray(response.data.data)) {
          companies = response.data.data; // Paginated response: {status: 'success', data: {data: [...], pagination}}
        } else if (Array.isArray(response.data)) {
          companies = response.data; // Direct array in data: {status: 'success', data: [...]}
        } else {
          companies = [];
        }
        logger.debug('Processed saved companies:', companies);
        logger.debug('Number of saved companies found:', companies.length);
        if (companies.length > 0) {
          logger.debug('First saved company structure:', companies[0]);
        }
        setSavedCompanies(companies);
      } else {
        throw new Error(response.message || 'Failed to load saved companies');
      }
    } catch (error: any) {
      logger.error('Error fetching saved companies:', error);
      setError(error.message || 'Failed to load saved companies');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompanyUnsaved = async (companyId: string) => {
    try {
      const company = savedCompanies.find(c => {
        // Handle different company data structures
        const companyData = c.company || c;
        return companyData.id?.toString() === companyId || companyData.slug === companyId;
      });

      if (company) {
        // Handle different company data structures for API call
        const companyData = company.company || company;
        await companyService.unsaveCompany(companyData.slug || companyData.id?.toString());

        setSavedCompanies(currentCompanies =>
          currentCompanies.filter(c => {
            const data = c.company || c;
            return data.id?.toString() !== companyId && data.slug !== companyId;
          })
        );

        // If this was the last company, refetch to get fresh data
        if (savedCompanies.length <= 1) {
          setTimeout(() => {
            fetchSavedCompanies();
          }, 500);
        }
      }
    } catch (error) {
      logger.error('Error unsaving company:', error);
    }
  };

  const filteredCompanies = savedCompanies.filter(savedCompany => {
    // Debug: Check company structure 
    logger.debug('🔍 Checking company structure:', savedCompany);

    // Handle different company data structures
    let companyData = savedCompany.company || savedCompany;

    if (!companyData || !companyData.name) {
      logger.debug('⚠️ Company missing required data:', savedCompany);
      return false;
    }

    const name = companyData.name || '';
    const location = companyData.location || '';
    const industry = companyData.industry || '';

    return name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      industry.toLowerCase().includes(searchTerm.toLowerCase());
  });

  logger.debug('🔍 Saved Companies Debug:', {
    totalSavedCompanies: savedCompanies.length,
    filteredCompaniesLength: filteredCompanies.length,
    searchTerm,
    firstCompany: savedCompanies[0]
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <FiBookmark className="text-teal-600 mr-2" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Saved Companies</h3>
        </div>
        {/* Browse Companies button removed as requested */}
      </div>

      {/* Search bar */}
      <div className="relative mb-6">
        <div className="flex items-center bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg overflow-hidden">
          <div className="pl-4">
            <FaEye className="text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search saved companies by name, location, or industry..."
            className="w-full p-3 bg-transparent outline-none text-gray-900 dark:text-white placeholder-gray-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-teal-600"></div>
        </div>
      ) : error ? (
        <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 mb-6">
          <div className="flex flex-col">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <FaTimesCircle className="h-5 w-5 text-red-500" />
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
              </div>
            </div>
            <div className="mt-3 ml-8">
              <button
                onClick={fetchSavedCompanies}
                className="flex items-center text-teal-600 hover:text-teal-700 font-medium"
              >
                <FaHistory className="mr-1" /> Retry
              </button>
            </div>
          </div>
        </div>
      ) : filteredCompanies.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 dark:bg-gray-700 rounded-lg">
          {searchTerm ? (
            <div>
              <p className="text-gray-600 dark:text-gray-400 text-lg mb-4">No companies match your search criteria</p>
              <button
                onClick={() => setSearchTerm('')}
                className="text-teal-600 hover:text-teal-700"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div>
              <FaBriefcase className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">You haven&apos;t saved any companies yet</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">Start exploring companies and save the ones you&apos;re interested in</p>
              <Link
                href="/companies"
                className="bg-teal-600 text-white px-6 py-3 rounded-md hover:bg-teal-700 transition-colors inline-block"
              >
                Explore Companies
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredCompanies.slice(0, 10).map((savedCompany) => {
            // Handle different company data structures
            const companyData = savedCompany.company || savedCompany;
            if (!companyData || !companyData.name) return null;

            return (
              <div key={`saved-company-${savedCompany.id}`} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-4 flex-1">
                    <div className="flex-shrink-0">
                      <SafeImage
                        src={formatLogoUrl(savedCompany.company?.logo_url || (savedCompany as any).logo)}
                        alt={(savedCompany.company?.name || (savedCompany as any).name) || 'Company'}
                        width={48}
                        height={48}
                        className="rounded-lg object-cover"
                        fallback="/fallback-logo.svg"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                        {(savedCompany.company?.name || (savedCompany as any).name) || 'Unnamed Company'}
                      </h4>
                      {(savedCompany.company?.industry || (savedCompany as any).industry) && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {savedCompany.company?.industry || (savedCompany as any).industry}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      const companyData = savedCompany.company || savedCompany;
                      handleCompanyUnsaved(companyData.id.toString());
                    }}
                    className="text-gray-500 hover:text-red-600 p-2 rounded-md hover:bg-red-50 transition-colors flex-shrink-0"
                    title="Remove from saved companies"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>

                {(savedCompany.company?.location || (savedCompany as any).location) && (
                  <div className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-3">
                    <FaMapMarkerAlt className="mr-1" />
                    <span>{savedCompany.company?.location || (savedCompany as any).location}</span>
                  </div>
                )}

                {(savedCompany.company?.description || (savedCompany as any).description) && (
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-4 line-clamp-2">
                    {savedCompany.company?.description || (savedCompany as any).description}
                  </p>
                )}

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4 text-xs text-gray-500 dark:text-gray-400">
                    {(savedCompany.company?.total_jobs || (savedCompany as any).total_jobs) && (
                      <span>{savedCompany.company?.total_jobs || (savedCompany as any).total_jobs} jobs</span>
                    )}
                    {(savedCompany.company?.size || (savedCompany as any).size) && (
                      <span>{savedCompany.company?.size || (savedCompany as any).size} employees</span>
                    )}
                  </div>
                  <Link
                    href={`/companies/${(savedCompany.company?.slug || (savedCompany as any).slug) || (savedCompany.company?.id || savedCompany.id)}`}
                    className="text-teal-600 hover:text-teal-800 text-sm font-medium"
                  >
                    View Company →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filteredCompanies.length > 10 && (
        <div className="mt-6 text-center">
          <Link
            href="/user/candidate/saved-companies"
            className="text-teal-600 hover:text-teal-700 font-medium"
          >
            View All {savedCompanies.length} Saved Companies →
          </Link>
        </div>
      )}
    </div>
  );
}
