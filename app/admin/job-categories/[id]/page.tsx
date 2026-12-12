'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter, useParams } from 'next/navigation';
import { 
  FaArrowLeft, 
  FaTags, 
  FaEdit,
  FaToggleOn,
  FaToggleOff,
  FaEye,
  FaBriefcase
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { formatDate } from '@/utils/dateUtils';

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
}

export default function ViewJobCategoryPage() {
  const router = useRouter();
  const params = useParams();
  const { token } = useAdminAuth();
  const [loading, setLoading] = useState(true);
  const categoryId = params.id as string;
  const [category, setCategory] = useState<JobCategory | null>(null);

  // Fetch category data
  const fetchCategory = async () => {
    if (!token || !categoryId) return;
    
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/admin/job-categories/${categoryId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCategory(data.data || data);
      } else {
        // Error handling now done by centralized interceptors
        toast.error('Failed to fetch category details');
      }
    } catch (error) {
      logger.error('Error fetching category:', error);
      toast.error('Error fetching category details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchCategory();
    }
  }, [token, categoryId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="text-center py-8">
        <FaTags className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Category not found</h3>
        <p className="mt-1 text-sm text-gray-500">The category you're looking for doesn't exist.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <button
              onClick={() => router.push('/admin/job-categories')}
              className="mr-4 p-2 text-gray-400 hover:text-gray-600"
            >
              <FaArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Job Category Details</h1>
              <p className="text-sm text-gray-600 mt-1">View category information</p>
            </div>
          </div>
          <button
            onClick={() => router.push(`/admin/job-categories/${category.id}/edit`)}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
          >
            <FaEdit className="w-4 h-4 mr-2" />
            Edit Category
          </button>
        </div>
      </div>

      {/* Category Details */}
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Basic Information */}
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <FaEye className="w-5 h-5 mr-2 text-blue-600" />
                Basic Information
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Name</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 px-3 py-2 rounded-md">
                    {category.name}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Slug</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 px-3 py-2 rounded-md">
                    {category.slug}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 px-3 py-2 rounded-md min-h-[80px]">
                    {category.description || 'No description provided'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Display Settings */}
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <FaTags className="w-5 h-5 mr-2 text-blue-600" />
                Display Settings
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Icon</label>
                  <div className="mt-1 flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-md flex items-center justify-center">
                      <FaBriefcase className="w-5 h-5 text-gray-600" />
                    </div>
                    <p className="text-sm text-gray-900 bg-gray-50 px-3 py-2 rounded-md flex-1">
                      {category.icon || 'fa-briefcase'}
                    </p>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Color</label>
                  <div className="mt-1 flex items-center space-x-3">
                    <div 
                      className="w-10 h-10 rounded-md border border-gray-300"
                      style={{ backgroundColor: category.color || '#3B82F6' }}
                    ></div>
                    <p className="text-sm text-gray-900 bg-gray-50 px-3 py-2 rounded-md flex-1">
                      {category.color || '#3B82F6'}
                    </p>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Sort Order</label>
                  <p className="mt-1 text-sm text-gray-900 bg-gray-50 px-3 py-2 rounded-md">
                    {category.sort_order}
                  </p>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <div className="mt-1 flex items-center space-x-2">
                    {category.is_active ? (
                      <>
                        <FaToggleOn className="w-5 h-5 text-green-500" />
                        <span className="text-sm font-medium text-green-700">Active</span>
                      </>
                    ) : (
                      <>
                        <FaToggleOff className="w-5 h-5 text-red-500" />
                        <span className="text-sm font-medium text-red-700">Inactive</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Statistics & Metadata */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Statistics & Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center">
                <FaBriefcase className="w-8 h-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-blue-900">Total Jobs</p>
                  <p className="text-2xl font-bold text-blue-600">{category.jobs_count || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-sm font-medium text-gray-700">Created Date</p>
              <p className="text-lg font-semibold text-gray-900 mt-1">
                {formatDate(category.created_at)}
              </p>
            </div>
            
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-sm font-medium text-gray-700">Last Updated</p>
              <p className="text-lg font-semibold text-gray-900 mt-1">
                {formatDate(category.updated_at)}
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end space-x-3 mt-8 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={() => router.push('/admin/job-categories')}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Back to Categories
          </button>
          <button
            onClick={() => router.push(`/admin/job-categories/${category.id}/edit`)}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
          >
            <FaEdit className="w-4 h-4 mr-2" />
            Edit Category
          </button>
        </div>
      </div>
    </div>
  );
}