'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';
import { 
  FaPlus, 
  FaEdit, 
  FaTrash, 
  FaEye, 
  FaSearch, 
  FaDownload,
  FaBuilding,
  FaToggleOn,
  FaToggleOff,
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

interface Company {
  id: number;
  name: string;
  slug: string;
  email: string;
  phone?: string;
  website?: string;
  industry: string;
  headquarters: string;
  founded: number;
  size: string;
  employees: number;
  description: string;
  logo_url?: string;
  followers_count: number;
  jobs_count: number;
  email_notifications_enabled?: boolean;
  created_at: string;
  updated_at: string;
  specialties?: string[];
  locations?: any[];
  social_links?: any;
}

export default function AdminCompaniesPage() {
  const router = useRouter();
  const { token } = useAdminAuth();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterIndustry, setFilterIndustry] = useState('all');
  const [filterSize, setFilterSize] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCompanies, setTotalCompanies] = useState(0);

  // Track page view
  usePageTracking();

  // Sample data for filters
  const industries = [
    'Technology', 'Healthcare', 'Finance', 'Education', 'Manufacturing',
    'Retail', 'Real Estate', 'Consulting', 'Media', 'Non-profit'
  ];

  const companySizes = [
    '1-10', '11-50', '51-200', '201-500', '501-1000', '1001-5000', '5001+'
  ];

  const fetchCompanies = async () => {
    if (!token) return;
    
    try {
      setLoading(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      const queryParams = new URLSearchParams({
        page: currentPage.toString(),
        per_page: '10'
      });

      if (searchTerm.trim()) {
        queryParams.append('search', searchTerm.trim());
      }

      if (filterIndustry !== 'all') {
        queryParams.append('industry', filterIndustry);
      }

      if (filterSize !== 'all') {
        queryParams.append('size', filterSize);
      }

      const endpoint = `${API_URL}/admin/companies?${queryParams.toString()}`;
      logger.debug('Fetching companies from:', endpoint);

      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const data: any = await response.json();
        logger.debug('Companies API response:', data);
        
        // Extract companies data from the admin API response structure
        const companiesData = data.companies || [];
        
        setCompanies(companiesData);
        
        // Extract pagination metadata from admin API
        const paginationData = data.pagination;
        if (paginationData) {
          setTotalPages(paginationData.last_page || 1);
          setTotalCompanies(paginationData.total || 0);
        } else {
          // Fallback if no pagination data
          setTotalPages(1);
          setTotalCompanies(companiesData.length);
        }
      } else {
        toast.error('Failed to fetch companies');
        setCompanies([]);
      }
    } catch (error: any) {
      logger.error('Error fetching companies:', error);
      logger.error('Error details:', error.message, error.stack);
      toast.error('Failed to load companies');
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchCompanies();
    }
  }, [token, currentPage, searchTerm, filterIndustry, filterSize]);

  // Reset to page 1 when filters change
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [searchTerm, filterIndustry, filterSize]);

  const handleDelete = async (companyId: number) => {
    if (!window.confirm('Are you sure you want to delete this company?')) {
      return;
    }

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/admin/companies/${companyId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        toast.success('Company deleted successfully');
        fetchCompanies();
      } else {
        toast.error('Failed to delete company');
      }
    } catch (error) {
      logger.error('Error deleting company:', error);
      toast.error('Failed to delete company');
    }
  };

  const handleToggleEmailNotifications = async (companyId: number, currentStatus: boolean) => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/admin/companies/${companyId}/toggle-email-notifications`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        toast.success(`Email notifications ${currentStatus ? 'disabled' : 'enabled'} for company`);
        fetchCompanies(); // Refresh the list
      } else {
        toast.error('Failed to toggle email notifications');
      }
    } catch (error) {
      logger.error('Error toggling email notifications:', error);
      toast.error('Failed to toggle email notifications');
    }
  };

  const handleExport = () => {
    if (!Array.isArray(companies) || companies.length === 0) {
      toast.error('No companies to export');
      return;
    }
    
    const csvContent = [
      ['ID', 'Name', 'Industry', 'Size', 'Headquarters', 'Founded', 'Website', 'Created At'],
      ...companies.map(company => [
        company.id,
        company.name || '',
        company.industry || '',
        company.size || '',
        company.headquarters || '',
        company.founded || '',
        company.website || '',
        new Date(company.created_at).toLocaleDateString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `companies_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const safeDateFormat = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString();
    } catch (error) {
      return 'Invalid Date';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header with actions */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Manage Companies</h1>
            <p className="text-sm text-gray-600 mt-1">{totalCompanies} total companies</p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleExport}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              <FaDownload className="w-4 h-4 mr-2" />
              Export
            </button>
            <button
              onClick={() => router.push('/admin/companies/create')}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
            >
              <FaPlus className="w-4 h-4 mr-2" />
              Add Company
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search companies..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <select
            value={filterIndustry}
            onChange={(e) => setFilterIndustry(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Industries</option>
            {industries.map(industry => (
              <option key={industry} value={industry}>{industry}</option>
            ))}
          </select>
          <select
            value={filterSize}
            onChange={(e) => setFilterSize(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Sizes</option>
            {companySizes.map(size => (
              <option key={size} value={size}>{size} employees</option>
            ))}
          </select>
        </div>
      </div>

      {/* Responsive Table Layout */}
      <div className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : !Array.isArray(companies) || companies.length === 0 ? (
          <div className="text-center py-8">
            <FaBuilding className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No companies</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm ? 'No companies match your search.' : 'Get started by creating a new company.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full" style={{ minWidth: '1100px' }}>
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '25%' }}>
                        Company
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '20%' }}>
                        Industry & Size
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '20%' }}>
                        Contact
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '15%' }}>
                        Location
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '12%' }}>
                        Email Notifications
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '8%' }}>
                        Created
                      </th>
                      <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '8%', minWidth: '120px' }}>
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {Array.isArray(companies) && companies.map((company) => (
                      <tr key={company.id} className="hover:bg-gray-50">
                        <td className="px-3 py-3" style={{ width: '25%' }}>
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-8 w-8">
                              {company.logo_url ? (
                                <img
                                  className="h-8 w-8 rounded object-cover"
                                  src={company.logo_url}
                                  alt={company.name}
                                />
                              ) : (
                                <div className="h-8 w-8 rounded bg-gray-300 flex items-center justify-center">
                                  <FaBuilding className="h-4 w-4 text-gray-600" />
                                </div>
                              )}
                            </div>
                            <div className="ml-3 min-w-0 flex-1">
                              <div className="text-sm font-medium text-gray-900 truncate">{company.name || 'N/A'}</div>
                              <div className="text-xs text-gray-500 truncate">Founded {company.founded || 'N/A'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3" style={{ width: '20%' }}>
                          <div className="text-sm text-gray-900 truncate">{company.industry || 'N/A'}</div>
                          <div className="text-xs text-gray-500 truncate">{company.size || 'N/A'} employees</div>
                        </td>
                        <td className="px-3 py-3" style={{ width: '20%' }}>
                          <div className="text-sm text-gray-900 truncate">{company.email || 'N/A'}</div>
                          {company.phone && <div className="text-xs text-gray-500 truncate">{company.phone}</div>}
                          {company.website && <div className="text-xs text-blue-600 truncate">{company.website}</div>}
                        </td>
                        <td className="px-3 py-3" style={{ width: '15%' }}>
                          <div className="text-sm text-gray-900 truncate">{company.headquarters || 'N/A'}</div>
                        </td>
                        <td className="px-3 py-3" style={{ width: '12%' }}>
                          <button
                            onClick={() => handleToggleEmailNotifications(company.id, company.email_notifications_enabled || false)}
                            className={`inline-flex items-center px-2 py-1 rounded-full text-sm font-medium transition-colors duration-200 ${
                              company.email_notifications_enabled 
                                ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                                : 'bg-red-100 text-red-800 hover:bg-red-200'
                            }`}
                            title={`Click to ${company.email_notifications_enabled ? 'disable' : 'enable'} email notifications`}
                          >
                            {company.email_notifications_enabled ? (
                              <>
                                <FaToggleOn className="h-3 w-3 mr-1" />
                                On
                              </>
                            ) : (
                              <>
                                <FaToggleOff className="h-3 w-3 mr-1" />
                                Off
                              </>
                            )}
                          </button>
                        </td>
                        <td className="px-3 py-3 text-sm text-gray-500" style={{ width: '8%' }}>
                          <div className="truncate">
                            {safeDateFormat(company.created_at)}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right" style={{ width: '8%', minWidth: '120px' }}>
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => router.push(`/admin/companies/${company.slug}`)}
                              className="px-2 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700"
                              title="View"
                            >
                              <FaEye className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => router.push(`/admin/companies/${company.slug}/edit`)}
                              className="px-2 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                              title="Edit"
                            >
                              <FaEdit className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => handleDelete(company.id)}
                              className="px-2 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700"
                              title="Delete"
                            >
                              <FaTrash className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Card Layout */}
            <div className="block md:hidden space-y-4">
              {Array.isArray(companies) && companies.map((company) => (
                <div key={company.id} className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0 h-10 w-10">
                        {company.logo_url ? (
                          <img
                            className="h-10 w-10 rounded object-cover"
                            src={company.logo_url}
                            alt={company.name}
                          />
                        ) : (
                          <div className="h-10 w-10 rounded bg-gray-300 flex items-center justify-center">
                            <FaBuilding className="h-5 w-5 text-gray-600" />
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">{company.name || 'N/A'}</div>
                        <div className="text-xs text-gray-500">{company.email || 'N/A'}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => router.push(`/admin/companies/${company.slug}`)}
                        className="px-3 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700"
                        title="View"
                      >
                        View
                      </button>
                      <button
                        onClick={() => router.push(`/admin/companies/${company.slug}/edit`)}
                        className="px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                        title="Edit"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(company.id)}
                        className="px-3 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700"
                        title="Delete"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Industry:</span>
                      <span className="text-gray-900">{company.industry || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Size:</span>
                      <span className="text-gray-900">{company.size || 'N/A'} employees</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Location:</span>
                      <span className="text-gray-900">{company.headquarters || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Email Notifications:</span>
                      <button
                        onClick={() => handleToggleEmailNotifications(company.id, company.email_notifications_enabled || false)}
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium transition-colors duration-200 ${
                          company.email_notifications_enabled 
                            ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                            : 'bg-red-100 text-red-800 hover:bg-red-200'
                        }`}
                        title={`Click to ${company.email_notifications_enabled ? 'disable' : 'enable'} email notifications`}
                      >
                        {company.email_notifications_enabled ? (
                          <>
                            <FaToggleOn className="h-3 w-3 mr-1" />
                            On
                          </>
                        ) : (
                          <>
                            <FaToggleOff className="h-3 w-3 mr-1" />
                            Off
                          </>
                        )}
                      </button>
                    </div>
                    {company.website && (
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500">Website:</span>
                        <span className="text-blue-600">{company.website}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Pagination */}
      <div className="px-6 py-3 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500">
              Showing page {currentPage} of {totalPages} ({totalCompanies} total companies)
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                First
              </button>
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="px-3 py-1 text-xs font-medium text-gray-900 bg-blue-50 border border-blue-200 rounded">
                {currentPage}
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Last
              </button>
            </div>
          </div>
        </div>
    </div>
  );
}