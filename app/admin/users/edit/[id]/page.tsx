'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter, useParams } from 'next/navigation';
import { 
  FaArrowLeft, 
  FaUser, 
  FaSave,
  FaTimes,
  FaEnvelope,
  FaBriefcase,
  FaCheckCircle,
  FaTimesCircle
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

interface User {
  id: number;
  name: string;
  email: string;
  role: 'candidate' | 'employer';
  created_at: string;
  updated_at: string;
  email_verified_at?: string;
}

export default function EditUserPage() {
  const router = useRouter();
  const params = useParams();
  const { token } = useAdminAuth();
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const userId = params.id as string;
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'candidate' as 'candidate' | 'employer',
    password: '',
    password_confirmation: '',
    email_verified: false
  });

  // Fetch user data for editing
  const fetchUser = async () => {
    if (!token || !userId) return;
    
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/users/${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        const user = data.data || data;
        setFormData({
          name: user.name || '',
          email: user.email || '',
          role: user.role || 'candidate',
          password: '',
          password_confirmation: '',
          email_verified: !!user.email_verified_at
        });
      } else {
        // Error handling now done by centralized interceptors
        toast.error('Failed to fetch user details');
      }
    } catch (error) {
      logger.error('Error fetching user:', error);
      toast.error('Error fetching user details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchUser();
    }
  }, [token, userId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!token) return;

    // Validate passwords if provided
    if (formData.password && formData.password !== formData.password_confirmation) {
      toast.error('Passwords do not match');
      return;
    }

    try {
      setIsSubmitting(true);

      // Prepare data - only send password if it's provided
      const submitData: any = {
        name: formData.name,
        email: formData.email,
        role: formData.role,
        email_verified: formData.email_verified
      };

      if (formData.password) {
        submitData.password = formData.password;
        submitData.password_confirmation = formData.password_confirmation;
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(submitData),
      });

      if (response.ok) {
        toast.success('User updated successfully');
        router.push(`/admin/users/view/${userId}`);
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to update user');
      }
    } catch (error) {
      logger.error('Error updating user:', error);
      toast.error('Error updating user');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center">
          <button
            onClick={() => router.push('/admin/users')}
            className="mr-4 p-2 text-gray-400 hover:text-gray-600"
          >
            <FaArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Edit User</h1>
            <p className="text-sm text-gray-600 mt-1">Update user information and permissions</p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
              Full Name *
            </label>
            <input
              type="text"
              id="name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter full name"
              required
            />
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              Email Address *
            </label>
            <input
              type="email"
              id="email"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Enter email address"
              required
            />
          </div>

          {/* Role */}
          <div>
            <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">
              User Role *
            </label>
            <select
              id="role"
              value={formData.role}
              onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value as 'candidate' | 'employer' }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              required
            >
              <option value="candidate">Job Seeker</option>
              <option value="employer">Employer</option>
            </select>
          </div>

          {/* Email Verification Status */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Verification Status
            </label>
            <div className="flex items-center space-x-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  checked={formData.email_verified}
                  onChange={() => setFormData(prev => ({ ...prev, email_verified: true }))}
                  className="mr-2"
                />
                <FaCheckCircle className="w-4 h-4 text-green-500 mr-1" />
                <span className="text-sm text-gray-700">Verified</span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  checked={!formData.email_verified}
                  onChange={() => setFormData(prev => ({ ...prev, email_verified: false }))}
                  className="mr-2"
                />
                <FaTimesCircle className="w-4 h-4 text-red-500 mr-1" />
                <span className="text-sm text-gray-700">Unverified</span>
              </label>
            </div>
          </div>

          {/* New Password */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
              New Password
            </label>
            <input
              type="password"
              id="password"
              value={formData.password}
              onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Leave empty to keep current password"
            />
            <p className="text-xs text-gray-500 mt-1">Leave empty if you don't want to change the password</p>
          </div>

          {/* Confirm Password */}
          <div>
            <label htmlFor="password_confirmation" className="block text-sm font-medium text-gray-700 mb-2">
              Confirm New Password
            </label>
            <input
              type="password"
              id="password_confirmation"
              value={formData.password_confirmation}
              onChange={(e) => setFormData(prev => ({ ...prev, password_confirmation: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Confirm new password"
              disabled={!formData.password}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end space-x-3 mt-8 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={() => router.push(`/admin/users/view/${userId}`)}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            disabled={isSubmitting}
          >
            <FaTimes className="w-4 h-4 mr-2" />
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            ) : (
              <FaSave className="w-4 h-4 mr-2" />
            )}
            {isSubmitting ? 'Updating...' : 'Update User'}
          </button>
        </div>
      </form>
    </div>
  );
}