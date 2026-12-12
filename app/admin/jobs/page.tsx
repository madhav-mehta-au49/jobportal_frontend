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
  FaBriefcase,
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

interface Job {
  id: number;
  title: string;
  slug: string;
  description: string;
  requirements: string;
  type: string;
  location: string;
  salary_min: number;
  salary_max: number;
  experience_level: string;
  is_featured: boolean;
  is_urgent: boolean;
  status: string;
  applications_count: number;
  views_count: number;
  expires_at: string;
  created_at: string;
  updated_at: string;
  company: {
    id: number;
    name: string;
    logo_url?: string;
  };
  category?: {
    id: number;
    name: string;
  };
}

export default function AdminJobsPage() {
  const router = useRouter();
  const { token } = useAdminAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalJobs, setTotalJobs] = useState(0);

  // Track page view
  usePageTracking();

  // Sample data for filters
  const jobTypes = ['Full-time', 'Part-time', 'Contract', 'Remote', 'Internship'];
  const statusOptions = ['active', 'inactive', 'expired', 'draft'];

  const fetchJobs = async () => {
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

      if (filterStatus !== 'all') {
        queryParams.append('status', filterStatus);
      }

      if (filterType !== 'all') {
        queryParams.append('type', filterType);
      }

      const endpoint = `${API_URL}/admin/jobs?${queryParams.toString()}`;
      logger.debug('Fetching jobs from:', endpoint);

      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const data: any = await response.json();
        logger.debug('Jobs API response:', data);
        
        // Extract jobs data from the admin API response structure
        const jobsData = data.jobs || [];
        
        setJobs(jobsData);
        
        // Extract pagination metadata from admin API
        const paginationData = data.pagination;
        if (paginationData) {
          setTotalPages(paginationData.last_page || 1);
          setTotalJobs(paginationData.total || 0);
        } else {
          // Fallback if no pagination data
          setTotalPages(1);
          setTotalJobs(jobsData.length);
        }
      } else {
        toast.error('Failed to fetch jobs');
        setJobs([]);
      }
    } catch (error: any) {
      logger.error('Error fetching jobs:', error);
      toast.error('Failed to load jobs');
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchJobs();
    }
  }, [token, currentPage, searchTerm, filterStatus, filterType]);

  // Reset to page 1 when filters change
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [searchTerm, filterStatus, filterType]);

  const handleDelete = async (jobId: number) => {
    if (!window.confirm('Are you sure you want to delete this job?')) {
      return;
    }

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/admin/jobs/${jobId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        toast.success('Job deleted successfully');
        fetchJobs();
      } else {
        toast.error('Failed to delete job');
      }
    } catch (error) {
      logger.error('Error deleting job:', error);
      toast.error('Failed to delete job');
    }
  };

  const handleExport = () => {
    if (!Array.isArray(jobs) || jobs.length === 0) {
      toast.error('No jobs to export');
      return;
    }
    
    const csvContent = [
      ['ID', 'Title', 'Company', 'Type', 'Location', 'Status', 'Applications', 'Created At'],
      ...jobs.map(job => [
        job.id,
        job.title || '',
        job.company?.name || '',
        job.type || '',
        job.location || '',
        job.status || '',
        job.applications_count || 0,
        new Date(job.created_at).toLocaleDateString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jobs_${new Date().toISOString().split('T')[0]}.csv`;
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

  const formatSalary = (min?: number, max?: number) => {
    if (!min && !max) return 'Not specified';
    if (min && max) return `$${min.toLocaleString()} - $${max.toLocaleString()}`;
    if (min) return `From $${min.toLocaleString()}`;
    if (max) return `Up to $${max.toLocaleString()}`;
    return 'Not specified';
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header with actions */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Manage Jobs</h1>
            <p className="text-sm text-gray-600 mt-1">{totalJobs} total jobs</p>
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
              onClick={() => router.push('/admin/jobs/create')}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
            >
              <FaPlus className="w-4 h-4 mr-2" />
              Add Job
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
              placeholder="Search jobs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Status</option>
            {statusOptions.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Types</option>
            {jobTypes.map(type => (
              <option key={type} value={type}>{type}</option>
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
        ) : !Array.isArray(jobs) || jobs.length === 0 ? (
          <div className="text-center py-8">
            <FaBriefcase className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No jobs</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm ? 'No jobs match your search.' : 'Get started by creating a new job.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full" style={{ minWidth: '1000px' }}>
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '25%' }}>
                        Job
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '20%' }}>
                        Company & Type
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '15%' }}>
                        Location
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '15%' }}>
                        Status & Stats
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '10%' }}>
                        Created
                      </th>
                      <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '15%', minWidth: '120px' }}>
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {Array.isArray(jobs) && jobs.map((job) => (
                      <tr key={job.id} className="hover:bg-gray-50">
                        <td className="px-3 py-3" style={{ width: '25%' }}>
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-8 w-8">
                              <div className="h-8 w-8 rounded bg-blue-100 flex items-center justify-center">
                                <FaBriefcase className="h-4 w-4 text-blue-600" />
                              </div>
                            </div>
                            <div className="ml-3 min-w-0 flex-1">
                              <div className="text-sm font-medium text-gray-900 truncate">{job.title || 'N/A'}</div>
                              <div className="text-xs text-gray-500 truncate">{formatSalary(job.salary_min, job.salary_max)}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3" style={{ width: '20%' }}>
                          <div className="text-sm text-gray-900 truncate">{job.company?.name || 'N/A'}</div>
                          <div className="text-xs text-gray-500 truncate">{job.type || 'N/A'}</div>
                        </td>
                        <td className="px-3 py-3" style={{ width: '15%' }}>
                          <div className="text-sm text-gray-900 truncate">{job.location || 'N/A'}</div>
                        </td>
                        <td className="px-3 py-3" style={{ width: '15%' }}>
                          <div className="text-sm text-gray-900 truncate capitalize">{job.status || 'N/A'}</div>
                          <div className="text-xs text-gray-500 truncate">{job.applications_count || 0} applications</div>
                        </td>
                        <td className="px-3 py-3 text-sm text-gray-500" style={{ width: '10%' }}>
                          <div className="truncate">
                            {safeDateFormat(job.created_at)}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right" style={{ width: '15%', minWidth: '120px' }}>
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => router.push(`/admin/jobs/${job.id}`)}
                              className="px-2 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700"
                              title="View"
                            >
                              <FaEye className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => router.push(`/admin/jobs/${job.id}/edit`)}
                              className="px-2 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                              title="Edit"
                            >
                              <FaEdit className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => handleDelete(job.id)}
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
              {Array.isArray(jobs) && jobs.map((job) => (
                <div key={job.id} className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded bg-blue-100 flex items-center justify-center">
                          <FaBriefcase className="h-5 w-5 text-blue-600" />
                        </div>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">{job.title || 'N/A'}</div>
                        <div className="text-xs text-gray-500">{job.company?.name || 'N/A'}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => router.push(`/admin/jobs/${job.id}`)}
                        className="px-3 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700"
                        title="View"
                      >
                        View
                      </button>
                      <button
                        onClick={() => router.push(`/admin/jobs/${job.id}/edit`)}
                        className="px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                        title="Edit"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(job.id)}
                        className="px-3 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700"
                        title="Delete"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Type:</span>
                      <span className="text-gray-900">{job.type || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Location:</span>
                      <span className="text-gray-900">{job.location || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Status:</span>
                      <span className="text-gray-900 capitalize">{job.status || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Applications:</span>
                      <span className="text-gray-900">{job.applications_count || 0}</span>
                    </div>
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
            Showing page {currentPage} of {totalPages} ({totalJobs} total jobs)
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