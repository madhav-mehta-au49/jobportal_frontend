'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { 
  FaPlus, 
  FaEdit, 
  FaTrash, 
  FaEye, 
  FaSearch, 
  FaFilter,
  FaDownload,
  FaUser,
  FaUsers,
  FaBriefcase,
  FaGraduationCap,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { formatDate, safeDateFormat } from '@/utils/dateUtils';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

interface Candidate {
  id: number;
  user_id: number;
  name: string;
  email: string;
  slug: string;
  phone?: string;
  location?: string;
  headline?: string;
  current_job_title?: string;
  current_company?: string;
  desired_job_title?: string;
  desired_salary?: string;
  relevant_experience?: string;
  notice_period?: string;
  profile_picture?: string;
  resume_url?: string;
  about?: string;
  linkedin_profile?: string;
  portfolio_url?: string;
  work_type_preference?: string;
  willing_to_relocate?: boolean;
  created_at: string;
  updated_at: string;
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
  experiences?: any[];
  educations?: any[];
  skills?: any[];
}

export default function AdminCandidatesPage() {
  const router = useRouter();
  const { token } = useAdminAuth(); // Use admin auth context
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCandidates, setTotalCandidates] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Fetch candidates from API
  const fetchCandidates = async () => {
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

      const endpoint = `${API_URL}/admin/candidates?${queryParams}`;
      logger.debug('Fetching candidates from:', endpoint);
      
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const data: any = await response.json();
        logger.debug('Candidates API response:', data);
        
        // Extract candidates data from the admin API response structure
        const candidatesData = data.candidates || [];
        
        setCandidates(candidatesData);
        
        // Extract pagination metadata from admin API
        const paginationData = data.pagination;
        if (paginationData) {
          setTotalPages(paginationData.last_page || 1);
          setTotalCandidates(paginationData.total || 0);
        }
      } else {
        toast.error('Failed to fetch candidates');
        setCandidates([]);
      }
    } catch (error: any) {
      logger.error('Error fetching candidates:', error);
      toast.error(`API Error: ${error.message}`);
      setCandidates([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchCandidates();
    }
  }, [token, currentPage, searchTerm, filterStatus]);

  // Reset to page 1 when filters change
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [searchTerm, filterStatus]);

  // Delete candidate
  const handleDelete = async (candidateId: number) => {
    if (!confirm('Are you sure you want to delete this candidate?')) return;
    if (!token) return;

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const response = await fetch(`${API_URL}/candidates/${candidateId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        toast.success('Candidate deleted successfully');
        fetchCandidates(); // Refresh the list
      } else {
        toast.error('Failed to delete candidate');
      }
    } catch (error) {
      logger.error('Error deleting candidate:', error);
      toast.error('Failed to delete candidate');
    }
  };  // Export candidates data
  const handleExport = () => {
    const csvContent = [
      ['ID', 'Name', 'Email', 'Phone', 'Location', 'Current Job', 'Desired Job', 'Created At'],
      ...candidates.map(candidate => [
        candidate.id,
        candidate.name || '',
        candidate.email || '',
        candidate.phone || '',
        candidate.location || '',
        candidate.current_job_title || '',
        candidate.desired_job_title || '',
        safeDateFormat(candidate.created_at)
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `candidates_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header with actions */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Manage Candidates</h1>
            <p className="text-sm text-gray-600 mt-1">{totalCandidates} total candidates</p>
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
              onClick={() => router.push('/admin/candidates/create')}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
            >
              <FaPlus className="w-4 h-4 mr-2" />
              Add Candidate
            </button>
          </div>
        </div>
        
        {/* Search and Filter Bar */}
        <div className="mt-4 flex items-center gap-4">
          <div className="flex-1 relative">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search candidates..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="new">New</option>
          </select>
        </div>
      </div>

      {/* Responsive Table Layout */}
      <div className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : !Array.isArray(candidates) || candidates.length === 0 ? (
          <div className="text-center py-8">
            <FaUser className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No candidates</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm ? 'No candidates match your search.' : 'Get started by creating a new candidate.'}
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
                        Candidate
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '25%' }}>
                        Contact
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '20%' }}>
                        Current Role
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '15%' }}>
                        Experience
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '10%' }}>
                        Joined
                      </th>
                      <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '15%', minWidth: '120px' }}>
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {Array.isArray(candidates) && candidates.map((candidate) => (
                      <tr key={candidate.id} className="hover:bg-gray-50">
                        <td className="px-3 py-3" style={{ width: '25%' }}>
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-8 w-8">
                              {candidate.profile_picture ? (
                                <img
                                  className="h-8 w-8 rounded-full object-cover"
                                  src={candidate.profile_picture}
                                  alt={candidate.name}
                                />
                              ) : (
                                <div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center">
                                  <FaUser className="h-4 w-4 text-gray-600" />
                                </div>
                              )}
                            </div>
                            <div className="ml-3 min-w-0 flex-1">
                              <div className="text-sm font-medium text-gray-900 truncate">{candidate.name || 'N/A'}</div>
                              <div className="text-xs text-gray-500 truncate">{candidate.headline || 'No headline'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3" style={{ width: '25%' }}>
                          <div className="text-sm text-gray-900 truncate">{candidate.email || 'N/A'}</div>
                          {candidate.phone && <div className="text-xs text-gray-500 truncate">{candidate.phone}</div>}
                          {candidate.location && <div className="text-xs text-gray-500 truncate">{candidate.location}</div>}
                        </td>
                        <td className="px-3 py-3" style={{ width: '20%' }}>
                          <div className="text-sm text-gray-900 truncate">{candidate.current_job_title || 'Not specified'}</div>
                          <div className="text-xs text-gray-500 truncate">{candidate.current_company || ''}</div>
                        </td>
                        <td className="px-3 py-3" style={{ width: '15%' }}>
                          <div className="text-sm text-gray-900 truncate">{candidate.relevant_experience || 'N/A'}</div>
                          {candidate.notice_period && (
                            <div className="text-xs text-gray-500 truncate">Notice: {candidate.notice_period}</div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-sm text-gray-500" style={{ width: '10%' }}>
                          <div className="truncate">
                            {safeDateFormat(candidate.created_at)}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right" style={{ width: '15%', minWidth: '120px' }}>
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => router.push(`/admin/candidates/${candidate.slug}`)}
                              className="px-2 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700"
                              title="View"
                            >
                              <FaEye className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => router.push(`/admin/candidates/${candidate.slug}/edit`)}
                              className="px-2 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                              title="Edit"
                            >
                              <FaEdit className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => handleDelete(candidate.id)}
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
              {Array.isArray(candidates) && candidates.map((candidate) => (
                <div key={candidate.id} className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0 h-10 w-10">
                        {candidate.profile_picture ? (
                          <img
                            className="h-10 w-10 rounded-full object-cover"
                            src={candidate.profile_picture}
                            alt={candidate.name}
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                            <FaUser className="h-5 w-5 text-gray-600" />
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">{candidate.name || 'N/A'}</div>
                        <div className="text-xs text-gray-500">{candidate.email || 'N/A'}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => router.push(`/admin/candidates/${candidate.slug}`)}
                        className="px-3 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700"
                        title="View"
                      >
                        View
                      </button>
                      <button
                        onClick={() => router.push(`/admin/candidates/${candidate.slug}/edit`)}
                        className="px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                        title="Edit"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(candidate.id)}
                        className="px-3 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700"
                        title="Delete"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Current Role:</span>
                      <span className="text-gray-900">{candidate.current_job_title || 'Not specified'}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Desired Role:</span>
                      <span className="text-gray-900">{candidate.desired_job_title || 'Open to opportunities'}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Experience:</span>
                      <span className="text-gray-900">{candidate.relevant_experience || 'N/A'}</span>
                    </div>
                    {candidate.desired_salary && (
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500">Salary:</span>
                        <span className="text-green-600">{candidate.desired_salary}</span>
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
      {totalPages > 1 && (
        <div className="px-4 py-3 flex items-center justify-between border-t border-gray-200 bg-white">
          <div className="flex-1 flex justify-between sm:hidden">
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Showing <span className="font-medium">{((currentPage - 1) * 10) + 1}</span> to{' '}
                <span className="font-medium">{Math.min(currentPage * 10, totalCandidates)}</span> of{' '}
                <span className="font-medium">{totalCandidates}</span> results
              </p>
            </div>
            <div>
              <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNumber = i + 1;
                  if (totalPages > 5) {
                    if (currentPage <= 3) {
                      pageNumber = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNumber = totalPages - 4 + i;
                    } else {
                      pageNumber = currentPage - 2 + i;
                    }
                  }
                  
                  return (
                    <button
                      key={pageNumber}
                      onClick={() => setCurrentPage(pageNumber)}
                      className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                        currentPage === pageNumber
                          ? 'z-10 bg-indigo-50 border-indigo-500 text-indigo-600'
                          : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      {pageNumber}
                    </button>
                  );
                })}
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
