'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { FaUsers, FaBriefcase, FaBuilding, FaChartLine, FaSpinner } from 'react-icons/fa';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { toast } from 'react-hot-toast';

interface DashboardStats {
  totalUsers: number;
  totalCandidates: number;
  totalEmployers: number;
  totalJobs: number;
  totalCompanies: number;
  verifiedUsers: number;
  unverifiedUsers: number;
  weeklyGrowth: number;
  recentUsers: any[];
}

export default function DashboardPage() {
  const { admin, token, hasPermission } = useAdminAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    if (!token) return;

    try {
      setLoading(true);
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/users/statistics`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data: any = await response.json();
        setStats(data.data || data);
      } else {
        toast.error('Failed to fetch dashboard statistics');
      }
    } catch (error) {
      logger.error('Error fetching stats:', error);
      toast.error('Error loading dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchStats();
    }
  }, [token]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <FaSpinner className="animate-spin text-4xl text-teal-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Modern Header */}
      <div className="bg-white/70 backdrop-blur-xl rounded-3xl shadow-xl border border-white/20 p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center space-x-6">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600 rounded-3xl flex items-center justify-center shadow-2xl">
              <span className="text-white font-bold text-2xl">
                {admin?.name?.charAt(0)?.toUpperCase() || 'A'}
              </span>
            </div>
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-gray-900 via-blue-800 to-indigo-800 bg-clip-text text-transparent">
                Welcome back, {admin?.name}! 👋
              </h1>
              <p className="text-gray-600 font-medium mt-2 text-lg">
                Here's your comprehensive job portal overview
              </p>
            </div>
          </div>
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 rounded-2xl border-2 border-blue-200">
            <p className="text-sm font-bold text-blue-800 mb-1">Today's Date</p>
            <p className="text-sm text-blue-600 font-medium">
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Modern Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        {/* Total Users */}
        <div className="bg-white/70 backdrop-blur-xl rounded-3xl border border-white/20 p-6 hover:shadow-2xl transition-all duration-300 transform hover:scale-105 group">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-gray-600 truncate uppercase tracking-wider">Total Users</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mt-2">{stats?.totalUsers || 0}</p>
            </div>
            <div className="ml-4 flex-shrink-0">
              <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center group-hover:shadow-lg transition-all duration-300 shadow-lg">
                <FaUsers className="w-7 h-7 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Total Candidates */}
        <div className="bg-white/70 backdrop-blur-xl rounded-3xl border border-white/20 p-6 hover:shadow-2xl transition-all duration-300 transform hover:scale-105 group">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-gray-600 truncate uppercase tracking-wider">Job Seekers</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent mt-2">{stats?.totalCandidates || 0}</p>
            </div>
            <div className="ml-4 flex-shrink-0">
              <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center group-hover:shadow-lg transition-all duration-300 shadow-lg">
                <FaUsers className="w-7 h-7 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Total Employers */}
        <div className="bg-white/70 backdrop-blur-xl rounded-3xl border border-white/20 p-6 hover:shadow-2xl transition-all duration-300 transform hover:scale-105 group">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-gray-600 truncate uppercase tracking-wider">Employers</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent mt-2">{stats?.totalEmployers || 0}</p>
            </div>
            <div className="ml-4 flex-shrink-0">
              <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-violet-600 rounded-2xl flex items-center justify-center group-hover:shadow-lg transition-all duration-300 shadow-lg">
                <FaBuilding className="w-7 h-7 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Total Jobs */}
        <div className="bg-white/70 backdrop-blur-xl rounded-3xl border border-white/20 p-6 hover:shadow-2xl transition-all duration-300 transform hover:scale-105 group">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-gray-600 truncate uppercase tracking-wider">Total Jobs</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent mt-2">{stats?.totalJobs || 0}</p>
            </div>
            <div className="ml-4 flex-shrink-0">
              <div className="w-14 h-14 bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl flex items-center justify-center group-hover:shadow-lg transition-all duration-300 shadow-lg">
                <FaBriefcase className="w-7 h-7 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Growth Rate */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300 group sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-600 truncate">Weekly Growth</p>
              <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">
                {stats?.weeklyGrowth !== undefined 
                  ? `${stats.weeklyGrowth >= 0 ? '+' : ''}${stats.weeklyGrowth}%`
                  : '+0%'
                }
              </p>
            </div>
            <div className="ml-4 flex-shrink-0">
              <div className="w-12 h-12 bg-teal-50 rounded-xl flex items-center justify-center group-hover:bg-teal-100 transition-colors">
                <FaChartLine className="w-6 h-6 text-teal-600" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Users */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Recent Users</h3>
              <a 
                href="/admin/users" 
                className="text-sm text-blue-600 hover:text-blue-800 font-medium hover:underline"
              >
                View all
              </a>
            </div>
            {stats?.recentUsers && stats.recentUsers.length > 0 ? (
              <div className="space-y-4">
                {stats.recentUsers.slice(0, 5).map((user: any) => (
                  <div key={user.id} className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors">
                    <div className="flex items-center space-x-4 flex-1 min-w-0">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-semibold text-sm">
                          {user.name?.charAt(0)?.toUpperCase() || 'U'}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-900 truncate">{user.name}</p>
                        <p className="text-sm text-gray-500 truncate">{user.email}</p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 text-xs font-medium rounded-full flex-shrink-0 ${
                      user.role === 'candidate' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-purple-100 text-purple-800'
                    }`}>
                      {user.role}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <FaUsers className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No recent users</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Quick Actions</h3>
            <div className="space-y-4">
              {hasPermission('user_management') && (
                <a
                  href="/admin/users"
                  className="flex items-center p-4 bg-blue-50 hover:bg-blue-100 rounded-xl transition-all duration-200 group border border-blue-100 hover:border-blue-200"
                >
                  <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center group-hover:bg-blue-200 transition-colors mr-4">
                    <FaUsers className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <span className="text-blue-700 font-medium block">Manage Users</span>
                    <span className="text-blue-600 text-sm">View and manage all users</span>
                  </div>
                </a>
              )}
              
              <a
                href="/admin/jobs"
                className="flex items-center p-4 bg-green-50 hover:bg-green-100 rounded-xl transition-all duration-200 group border border-green-100 hover:border-green-200"
              >
                <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center group-hover:bg-green-200 transition-colors mr-4">
                  <FaBriefcase className="w-5 h-5 text-green-600" />
                </div>
                <div className="flex-1">
                  <span className="text-green-700 font-medium block">Manage Jobs</span>
                  <span className="text-green-600 text-sm">Create and edit job listings</span>
                </div>
              </a>
              
              <a
                href="/admin/companies"
                className="flex items-center p-4 bg-purple-50 hover:bg-purple-100 rounded-xl transition-all duration-200 group border border-purple-100 hover:border-purple-200"
              >
                <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center group-hover:bg-purple-200 transition-colors mr-4">
                  <FaBuilding className="w-5 h-5 text-purple-600" />
                </div>
                <div className="flex-1">
                  <span className="text-purple-700 font-medium block">Manage Companies</span>
                  <span className="text-purple-600 text-sm">Oversee company profiles</span>
                </div>
              </a>
              
              <a
                href="/admin/bulk-uploader"
                className="flex items-center p-4 bg-orange-50 hover:bg-orange-100 rounded-xl transition-all duration-200 group border border-orange-100 hover:border-orange-200"
              >
                <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center group-hover:bg-orange-200 transition-colors mr-4">
                  <FaUsers className="w-5 h-5 text-orange-600" />
                </div>
                <div className="flex-1">
                  <span className="text-orange-700 font-medium block">Bulk Upload</span>
                  <span className="text-orange-600 text-sm">Upload multiple resumes</span>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
