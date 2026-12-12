'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { 
  FaPlus, 
  FaEdit, 
  FaTrash, 
  FaEye, 
  FaEyeSlash,
  FaSearch, 
  FaTags,
  FaToggleOn,
  FaToggleOff,
  FaDownload,
  FaChevronDown,
  FaChevronRight
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { formatDate, safeDateFormat } from '@/utils/dateUtils';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

interface JobCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  color?: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  jobs_count?: number;
  parent_id?: number | null;
  level?: number;
  path?: string;
  has_children?: boolean;
  jobs_count_recursive?: number;
  children?: JobCategory[];
}

export default function AdminJobCategoriesPage() {
  const router = useRouter();
  const { token } = useAdminAuth(); // Use admin auth context
  const [categories, setCategories] = useState<JobCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCategories, setTotalCategories] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<number>>(new Set());
  const [viewMode, setViewMode] = useState<'tree' | 'flat'>('tree');

  // Fetch categories from API
  const fetchCategories = async () => {
    if (!token) return;
    
    try {
      setLoading(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      let endpoint: string;
      
      if (viewMode === 'tree') {
        // Use tree endpoint for hierarchical view
        endpoint = `${API_URL}/job-categories/tree`;
      } else {
        // Use paginated endpoint for flat view
        const queryParams = new URLSearchParams({
          page: currentPage.toString(),
          per_page: '10'
        });
        
        if (searchTerm.trim()) {
          queryParams.append('search', searchTerm.trim());
        }
        
        endpoint = `${API_URL}/admin/job-categories?${queryParams}`;
      }
      
      logger.debug('Fetching categories from:', endpoint);
      
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const data: any = await response.json();
        logger.debug('Categories API response:', data);
        
        if (viewMode === 'tree') {
          // Tree endpoint returns flat array with hierarchy info
          setCategories(data.data || data || []);
          setTotalCategories((data.data || data || []).length);
        } else {
          // Paginated endpoint
          if (data.success && data.data) {
            const paginatedData = data.data;
            setCategories(paginatedData.data || []);
            setTotalPages(paginatedData.last_page || 1);
            setTotalCategories(paginatedData.total || 0);
          } else {
            setCategories([]);
          }
        }
      } else {
        toast.error('Failed to fetch categories');
        setCategories([]);
      }
    } catch (error: any) {
      logger.error('Error fetching categories:', error);
      toast.error(`API Error: ${error.message}`);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  // Toggle expand/collapse for a category
  const toggleExpand = (categoryId: number) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId);
      } else {
        newSet.add(categoryId);
      }
      return newSet;
    });
  };

  // Flatten tree for rendering
  const flattenTree = (categories: JobCategory[], level: number = 0): JobCategory[] => {
    const result: JobCategory[] = [];
    for (const category of categories) {
      result.push({ ...category, level });
      if (category.children && category.children.length > 0 && expandedCategories.has(category.id)) {
        result.push(...flattenTree(category.children, level + 1));
      }
    }
    return result;
  };

  useEffect(() => {
    if (token) {
      fetchCategories();
    }
  }, [token, currentPage, searchTerm, filterStatus, viewMode]);

  // Reset to page 1 when filters change
  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [searchTerm, filterStatus]);

  // Delete category
  const handleDelete = async (categoryId: number) => {
    if (!confirm('Are you sure you want to delete this category?')) return;
    if (!token) return;

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const response = await fetch(`${API_URL}/admin/job-categories/${categoryId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        toast.success('Category deleted successfully');
        fetchCategories(); // Refresh the list
      } else {
        toast.error('Failed to delete category');
      }
    } catch (error) {
      logger.error('Error deleting category:', error);
      toast.error('Failed to delete category');
    }
  };  // Export categories data
  const handleExport = () => {
    const csvContent = [
      ['ID', 'Name', 'Slug', 'Description', 'Sort Order', 'Status', 'Jobs Count', 'Created At'],
      ...categories.map(category => [
        category.id,
        category.name || '',
        category.slug || '',
        category.description || '',
        category.sort_order || '',
        category.is_active ? 'Active' : 'Inactive',
        category.jobs_count || '0',
        safeDateFormat(category.created_at)
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `job_categories_${new Date().toISOString().split('T')[0]}.csv`;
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
            <h1 className="text-xl font-semibold text-gray-900">Manage Job Categories</h1>
            <p className="text-sm text-gray-600 mt-1">{totalCategories} total categories</p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setViewMode(viewMode === 'tree' ? 'flat' : 'tree')}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              {viewMode === 'tree' ? (
                <>
                  <FaTags className="w-4 h-4 mr-2" />
                  Flat View
                </>
              ) : (
                <>
                  <FaChevronDown className="w-4 h-4 mr-2" />
                  Tree View
                </>
              )}
            </button>
            <button
              onClick={handleExport}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              <FaDownload className="w-4 h-4 mr-2" />
              Export
            </button>
            <button
              onClick={() => router.push('/admin/job-categories/create')}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
            >
              <FaPlus className="w-4 h-4 mr-2" />
              Add Category
            </button>
          </div>
        </div>
        
        {/* Search and Filter Bar */}
        <div className="mt-4 flex items-center gap-4">
          <div className="flex-1 relative">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search categories..."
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
        ) : !Array.isArray(categories) || categories.length === 0 ? (
          <div className="text-center py-8">
            <FaTags className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No categories</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm ? 'No categories match your search.' : 'Get started by creating a new category.'}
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
                        Category
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '20%' }}>
                        Details
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '15%' }}>
                        Jobs Count
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '15%' }}>
                        Sort Order
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '10%' }}>
                        Status
                      </th>
                      <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '15%', minWidth: '120px' }}>
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {(() => {
                      const displayCategories = viewMode === 'tree' ? flattenTree(categories) : categories;
                      return displayCategories.map((category) => (
                        <tr key={category.id} className="hover:bg-gray-50">
                          <td className="px-3 py-3" style={{ width: '25%' }}>
                            <div className="flex items-center" style={{ paddingLeft: `${(category.level || 0) * 24}px` }}>
                              {viewMode === 'tree' && category.has_children && (
                                <button
                                  onClick={() => toggleExpand(category.id)}
                                  className="mr-2 p-1 hover:bg-gray-200 rounded"
                                >
                                  {expandedCategories.has(category.id) ? (
                                    <FaChevronDown className="h-3 w-3 text-gray-500" />
                                  ) : (
                                    <FaChevronRight className="h-3 w-3 text-gray-500" />
                                  )}
                                </button>
                              )}
                              {viewMode === 'tree' && category.has_children === false && (
                                <div className="w-7 mr-2" />
                              )}
                              <div className="flex-shrink-0 h-8 w-8 flex items-center justify-center rounded-full" 
                                   style={{ backgroundColor: category.color || '#3B82F6', color: 'white' }}>
                                {category.icon ? (
                                  <span className="text-sm font-semibold">{category.icon}</span>
                                ) : (
                                  <FaTags className="h-4 w-4" />
                                )}
                              </div>
                              <div className="ml-3 min-w-0 flex-1">
                                <div className="text-sm font-medium text-gray-900 truncate">{category.name || 'N/A'}</div>
                                <div className="text-xs text-gray-500 truncate">
                                  {category.slug || 'no-slug'}
                                  {viewMode === 'tree' && category.level && category.level > 0 && (
                                    <span className="ml-2 text-blue-600">Level {category.level}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3" style={{ width: '20%' }}>
                            <div className="text-sm text-gray-900 truncate">{category.description || 'No description'}</div>
                            <div className="text-xs text-gray-500 truncate">Updated: {safeDateFormat(category.updated_at)}</div>
                          </td>
                          <td className="px-3 py-3" style={{ width: '15%' }}>
                            <div className="text-sm text-gray-900">
                              {category.jobs_count || 0}
                              {viewMode === 'tree' && category.jobs_count_recursive !== undefined && 
                               category.jobs_count_recursive !== category.jobs_count && (
                                <span className="text-xs text-gray-500 ml-1">
                                  ({category.jobs_count_recursive} total)
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-gray-500">
                              {category.has_children && viewMode === 'tree' 
                                ? `${category.children?.length || 0} subcategories`
                                : 'jobs'}
                            </div>
                          </td>
                        <td className="px-3 py-3" style={{ width: '15%' }}>
                          <div className="text-sm text-gray-900">{category.sort_order}</div>
                        </td>
                        <td className="px-3 py-3" style={{ width: '10%' }}>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            category.is_active 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {category.is_active ? (
                              <>
                                <FaToggleOn className="h-3 w-3 mr-1" />
                                Active
                              </>
                            ) : (
                              <>
                                <FaToggleOff className="h-3 w-3 mr-1" />
                                Inactive
                              </>
                            )}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right" style={{ width: '15%', minWidth: '120px' }}>
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => router.push(`/admin/job-categories/${category.id}`)}
                              className="px-2 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700"
                              title="View"
                            >
                              <FaEye className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => router.push(`/admin/job-categories/${category.id}/edit`)}
                              className="px-2 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                              title="Edit"
                            >
                              <FaEdit className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => handleDelete(category.id)}
                              className="px-2 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700"
                              title="Delete"
                            >
                              <FaTrash className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Card Layout */}
            <div className="block md:hidden space-y-4">
              {(() => {
                const displayCategories = viewMode === 'tree' ? flattenTree(categories) : categories;
                return displayCategories.map((category) => (
                  <div key={category.id} className="bg-white border border-gray-200 rounded-lg p-4" 
                       style={{ marginLeft: `${(category.level || 0) * 16}px` }}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        {viewMode === 'tree' && category.has_children && (
                          <button
                            onClick={() => toggleExpand(category.id)}
                            className="p-1 hover:bg-gray-200 rounded"
                          >
                            {expandedCategories.has(category.id) ? (
                              <FaChevronDown className="h-3 w-3 text-gray-500" />
                            ) : (
                              <FaChevronRight className="h-3 w-3 text-gray-500" />
                            )}
                          </button>
                        )}
                        <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-full"
                             style={{ backgroundColor: category.color || '#3B82F6', color: 'white' }}>
                          {category.icon ? (
                            <span className="text-lg font-semibold">{category.icon}</span>
                          ) : (
                            <FaTags className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{category.name || 'N/A'}</div>
                          <div className="text-xs text-gray-500">
                            {category.slug || 'no-slug'}
                            {viewMode === 'tree' && category.level && category.level > 0 && (
                              <span className="ml-2 text-blue-600">L{category.level}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => router.push(`/admin/job-categories/${category.id}`)}
                          className="px-3 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700"
                          title="View"
                        >
                          View
                        </button>
                        <button
                          onClick={() => router.push(`/admin/job-categories/${category.id}/edit`)}
                          className="px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                          title="Edit"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(category.id)}
                          className="px-3 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700"
                        title="Delete"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Description:</span>
                      <span className="text-gray-900">{category.description || 'No description'}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Jobs Count:</span>
                      <span className="text-gray-900">{category.jobs_count || 0}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Sort Order:</span>
                      <span className="text-gray-900">{category.sort_order}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Status:</span>
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        category.is_active 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {category.is_active ? (
                          <>
                            <FaToggleOn className="h-3 w-3 mr-1" />
                            Active
                          </>
                        ) : (
                          <>
                            <FaToggleOff className="h-3 w-3 mr-1" />
                            Inactive
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                </div>
                ));
              })()}
            </div>
          </>
        )}
      </div>
        
      {/* Pagination - only in flat mode */}
      {viewMode === 'flat' && totalPages > 1 && (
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
                <span className="font-medium">{Math.min(currentPage * 10, totalCategories)}</span> of{' '}
                <span className="font-medium">{totalCategories}</span> results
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
