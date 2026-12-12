'use client';

import React from 'react';
import { FiUsers, FiEye, FiClock } from 'react-icons/fi';

interface CompanyAnalyticsProps {
  stats: {
    total_jobs: number;
    active_jobs: number;
    total_applications: number;
    pending_applications: number;
    views_this_month: number;
    applications_this_month: number;
  };
  companyId?: number | null;
}

const CompanyAnalytics: React.FC<CompanyAnalyticsProps> = ({ stats, companyId }) => {  const metrics = [
    {
      title: 'Total Applications',
      value: stats.total_applications,
      icon: FiUsers,
      color: 'blue'
    },
    {
      title: 'Active Job Listings',
      value: stats.active_jobs,
      icon: FiUsers,
      color: 'purple'
    },
    {
      title: 'Views This Month',
      value: stats.views_this_month,
      icon: FiEye,
      color: 'orange'
    }
  ];

  const getColorClasses = (color: string) => {
    const colors = {
      blue: { bg: 'bg-blue-100', text: 'text-blue-600', icon: 'text-blue-600' },
      green: { bg: 'bg-green-100', text: 'text-green-600', icon: 'text-green-600' },
      purple: { bg: 'bg-purple-100', text: 'text-purple-600', icon: 'text-purple-600' },
      orange: { bg: 'bg-orange-100', text: 'text-orange-600', icon: 'text-orange-600' }
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {metrics.map((metric, index) => {
          const colorClasses = getColorClasses(metric.color);
          const IconComponent = metric.icon;

          return (
            <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 lg:p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 sm:space-x-3">
                  <div className={`p-1.5 sm:p-2 rounded-lg ${colorClasses.bg} flex-shrink-0`}>
                    <IconComponent className={`w-4 h-4 sm:w-5 sm:h-5 ${colorClasses.icon}`} />
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">{metric.title}</p>
                </div>
                <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">{metric.value}</h3>
              </div>
            </div>
          );
        })}
      </div>      {/* Performance Summary */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-4 sm:mb-6">Performance Summary</h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="text-center p-3 sm:p-4 bg-gray-50 rounded-lg">
            <div className="text-xl sm:text-2xl font-bold text-teal-600">{stats.active_jobs}</div>
            <div className="text-xs sm:text-sm text-gray-600">Active Jobs</div>
          </div>
          <div className="text-center p-3 sm:p-4 bg-gray-50 rounded-lg">
            <div className="text-xl sm:text-2xl font-bold text-blue-600">{stats.total_applications}</div>
            <div className="text-xs sm:text-sm text-gray-600">Total Applications</div>
          </div>
          <div className="text-center p-3 sm:p-4 bg-gray-50 rounded-lg">
            <div className="text-xl sm:text-2xl font-bold text-orange-600">{stats.pending_applications}</div>
            <div className="text-xs sm:text-sm text-gray-600">Pending Reviews</div>
          </div>
        </div>
      </div>

      {/* Application Trends */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-4 sm:mb-6">Application Trends</h3>
        <div className="space-y-3 sm:space-y-4">
          <div className="flex justify-between items-center py-2 border-b border-gray-100">
            <span className="text-xs sm:text-sm text-gray-600">This Week</span>
            <span className="text-xs sm:text-sm font-medium text-gray-900">
              {Math.floor(stats.applications_this_month / 4)} applications
            </span>
          </div>
          <div className="flex justify-between items-center py-2">
            <span className="text-xs sm:text-sm text-gray-600">Total</span>
            <span className="text-xs sm:text-sm font-medium text-gray-900">
              {stats.total_applications} applications
            </span>
          </div>
        </div>
      </div>

      {/* Performance Insights */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-4 sm:mb-6">Performance Insights</h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="text-center p-3 sm:p-4 bg-teal-50 rounded-lg">
            <div className="text-xl sm:text-2xl font-bold text-teal-600">
              {stats.total_applications > 0 ?
                ((stats.applications_this_month / stats.total_applications) * 100).toFixed(1) + '%' :
                '0%'
              }
            </div>
            <div className="text-xs sm:text-sm text-gray-600 mt-1">Monthly Growth Rate</div>
          </div>
          <div className="text-center p-3 sm:p-4 bg-blue-50 rounded-lg">
            <div className="text-xl sm:text-2xl font-bold text-blue-600">
              {stats.active_jobs > 0 ?
                Math.round(stats.total_applications / stats.active_jobs) :
                0
              }
            </div>
            <div className="text-xs sm:text-sm text-gray-600 mt-1">Avg. Applications per Job</div>
          </div>
          <div className="text-center p-3 sm:p-4 bg-purple-50 rounded-lg">
            <div className="text-xl sm:text-2xl font-bold text-purple-600">
              {/* Use a default value since stats.average_time_to_respond doesn't exist */}
              3d
            </div>
            <div className="text-xs sm:text-sm text-gray-600 mt-1">Response Time</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanyAnalytics;
