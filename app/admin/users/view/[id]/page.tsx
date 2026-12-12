'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter, useParams } from 'next/navigation';
import { 
  FaArrowLeft, 
  FaUser, 
  FaEdit,
  FaEnvelope,
  FaCalendar,
  FaBriefcase,
  FaCheckCircle,
  FaTimesCircle,
  FaEye
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { formatDate, safeDateFormat } from '@/utils/dateUtils';

interface User {
  id: number;
  name: string;
  email: string;
  role: 'candidate' | 'employer';
  created_at: string;
  updated_at: string;
  email_verified_at?: string;
  profile?: {
    phone?: string;
    location?: string;
    bio?: string;
  };
}

export default function ViewUserPage() {
  const router = useRouter();
  const params = useParams();
  const { token } = useAdminAuth();
  const [loading, setLoading] = useState(true);
  const userId = params.id as string;
  const [user, setUser] = useState<User | null>(null);

  // Fetch user data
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
        const data: any = await response.json();
        logger.debug('User API response:', data); // Debug log
        const user = data.data || data.user || data;
        logger.debug('Parsed user object:', user); // Debug log
        setUser(user);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-8">
        <FaUser className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">User not found</h3>
        <p className="mt-1 text-sm text-gray-500">The user you're looking for doesn't exist.</p>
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
              onClick={() => router.push('/admin/users')}
              className="mr-4 p-2 text-gray-400 hover:text-gray-600"
            >
              <FaArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">User Details</h1>
              <p className="text-sm text-gray-600 mt-1">View user information and activity</p>
            </div>
          </div>
          <button
            onClick={() => router.push(`/admin/users/${user.id}/edit`)}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
          >
            <FaEdit className="w-4 h-4 mr-2" />
            Edit User
          </button>
        </div>
      </div>

      {/* User Details */}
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
                <div className="flex items-center space-x-4">
                  <div className="flex-shrink-0">
                    <div className="h-16 w-16 rounded-full bg-gray-300 flex items-center justify-center">
                      <FaUser className="h-8 w-8 text-gray-600" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-xl font-semibold text-gray-900">{user.name || 'No name provided'}</h4>
                    <p className="text-sm text-gray-600">{user.email || 'No email provided'}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Email</label>
                    <div className="mt-1 flex items-center space-x-2">
                      <FaEnvelope className="w-4 h-4 text-gray-400" />
                      <p className="text-sm text-gray-900">{user.email || 'No email provided'}</p>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Role</label>
                    <div className="mt-1">
                      <span className={`inline-flex items-center px-3 py-1 text-sm font-medium rounded-full ${
                        user.role === 'candidate' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-purple-100 text-purple-800'
                      }`}>
                        {user.role === 'candidate' ? (
                          <FaUser className="w-4 h-4 mr-2" />
                        ) : (
                          <FaBriefcase className="w-4 h-4 mr-2" />
                        )}
                        {user.role === 'candidate' ? 'Job Seeker' : 'Employer'}
                      </span>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Email Status</label>
                    <div className="mt-1">
                      <span className={`inline-flex items-center px-3 py-1 text-sm font-medium rounded-full ${
                        user.email_verified_at 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {user.email_verified_at ? (
                          <FaCheckCircle className="w-4 h-4 mr-2" />
                        ) : (
                          <FaTimesCircle className="w-4 h-4 mr-2" />
                        )}
                        {user.email_verified_at ? 'Verified' : 'Unverified'}
                      </span>
                    </div>
                  </div>

                  {user.profile?.phone && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Phone</label>
                      <p className="mt-1 text-sm text-gray-900">{user.profile.phone}</p>
                    </div>
                  )}

                  {user.profile?.location && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Location</label>
                      <p className="mt-1 text-sm text-gray-900">{user.profile.location}</p>
                    </div>
                  )}

                  {user.profile?.bio && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Bio</label>
                      <p className="mt-1 text-sm text-gray-900">{user.profile.bio}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Account Information */}
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <FaCalendar className="w-5 h-5 mr-2 text-blue-600" />
                Account Information
              </h3>
              
              <div className="space-y-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center">
                    <FaCalendar className="w-8 h-8 text-blue-600" />
                    <div className="ml-4">
                      <p className="text-sm font-medium text-blue-900">Member Since</p>
                      <p className="text-lg font-semibold text-blue-600">
                        {user.created_at ? safeDateFormat(user.created_at) : 'Not available'}
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm font-medium text-gray-700">Last Updated</p>
                  <p className="text-lg font-semibold text-gray-900 mt-1">
                    {user.updated_at ? safeDateFormat(user.updated_at) : 'Not available'}
                  </p>
                </div>

                {user.email_verified_at && (
                  <div className="bg-green-50 p-4 rounded-lg">
                    <p className="text-sm font-medium text-green-700">Email Verified</p>
                    <p className="text-lg font-semibold text-green-900 mt-1">
                      {safeDateFormat(user.email_verified_at)}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end space-x-3 mt-8 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={() => router.push('/admin/users')}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Back to Users
          </button>
          <button
            onClick={() => router.push(`/admin/users/${user.id}/edit`)}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
          >
            <FaEdit className="w-4 h-4 mr-2" />
            Edit User
          </button>
        </div>
      </div>
    </div>
  );
}