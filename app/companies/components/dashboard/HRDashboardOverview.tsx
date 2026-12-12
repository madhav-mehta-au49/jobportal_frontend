'use client';

import React from 'react';
import { MetricCard, StatsCard } from './MetricCard';
import {
  TrendingUp,
  Users,
  Briefcase,
  Clock,
  CheckCircle,
  AlertCircle,
  Eye,
  Activity,
  ArrowRight,
  UserCheck,
} from 'lucide-react';
import { MatchingCandidates } from './MatchingCandidates';
import { RecentApplicationsCard } from './RecentApplicationsCard';

interface Company {
  id: number;
  name: string;
  slug: string;
  logo_url?: string;
}

interface DashboardStats {
  total_jobs: number;
  active_jobs: number;
  total_applications: number;
  pending_applications: number;
  views_this_month: number;
  applications_this_month: number;
}

interface HRDashboardOverviewProps {
  stats: DashboardStats;
  selectedCompany?: Company | null;
  companyId?: number | null;
  onRefresh?: () => void;
  onTabChange: (tab: string) => void;
}

export const HRDashboardOverview: React.FC<HRDashboardOverviewProps> = ({
  stats,
  selectedCompany,
  companyId,
  onRefresh,
  onTabChange,
}) => {
  // Calculate metrics
  const avgApplicationsPerJob =
    stats.active_jobs > 0
      ? Math.round(stats.total_applications / stats.active_jobs)
      : 0;

  const pendingPercentage =
    stats.total_applications > 0
      ? Math.round((stats.pending_applications / stats.total_applications) * 100)
      : 0;

  const activeJobsPercentage =
    stats.total_jobs > 0
      ? Math.round((stats.active_jobs / stats.total_jobs) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Quick Actions Panel - Moved to Top */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex items-center space-x-2 mb-3">
          <CheckCircle className="h-5 w-5 text-teal-600" />
          <h3 className="text-base font-semibold text-gray-900">
            Quick Actions
          </h3>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() => onTabChange('applications')}
            className="flex items-center justify-between p-3 rounded-lg border-2 border-gray-200 hover:border-orange-300 hover:bg-orange-50 transition-all group"
          >
            <div className="flex items-center space-x-2">
              <div className="p-1.5 bg-orange-100 rounded-lg group-hover:bg-orange-200">
                <Clock className="h-4 w-4 text-orange-600" />
              </div>
              <div className="text-left">
                <div className="text-xs font-medium text-gray-900">
                  Pending
                </div>
                <div className="text-lg font-bold text-orange-600">
                  {stats.pending_applications}
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-gray-400 group-hover:text-orange-600" />
          </button>

          <button
            onClick={() => onTabChange('jobs')}
            className="flex items-center justify-between p-3 rounded-lg border-2 border-gray-200 hover:border-teal-300 hover:bg-teal-50 transition-all group"
          >
            <div className="flex items-center space-x-2">
              <div className="p-1.5 bg-teal-100 rounded-lg group-hover:bg-teal-200">
                <Briefcase className="h-4 w-4 text-teal-600" />
              </div>
              <div className="text-left">
                <div className="text-xs font-medium text-gray-900">
                  Active Jobs
                </div>
                <div className="text-lg font-bold text-teal-600">
                  {stats.active_jobs}
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-gray-400 group-hover:text-teal-600" />
          </button>

          <button
            onClick={() => onTabChange('connections')}
            className="flex items-center justify-between p-3 rounded-lg border-2 border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all group"
          >
            <div className="flex items-center space-x-2">
              <div className="p-1.5 bg-blue-100 rounded-lg group-hover:bg-blue-200">
                <Users className="h-4 w-4 text-blue-600" />
              </div>
              <div className="text-left">
                <div className="text-xs font-medium text-gray-900">
                  Candidates
                </div>
                <div className="text-xs text-gray-600 mt-0.5">
                  View All
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-gray-400 group-hover:text-blue-600" />
          </button>

          <button
            onClick={() => onTabChange('analytics')}
            className="flex items-center justify-between p-3 rounded-lg border-2 border-gray-200 hover:border-purple-300 hover:bg-purple-50 transition-all group"
          >
            <div className="flex items-center space-x-2">
              <div className="p-1.5 bg-purple-100 rounded-lg group-hover:bg-purple-200">
                <TrendingUp className="h-4 w-4 text-purple-600" />
              </div>
              <div className="text-left">
                <div className="text-xs font-medium text-gray-900">
                  Analytics
                </div>
                <div className="text-xs text-gray-600 mt-0.5">
                  View Insights
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-gray-400 group-hover:text-purple-600" />
          </button>
        </div>

        {/* Attention Required Section */}
        {stats.pending_applications > 0 && (
          <div className="mt-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
            <div className="flex items-start space-x-2">
              <AlertCircle className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-orange-900">
                  Action Required
                </h4>
                <p className="text-xs text-orange-700 mt-1">
                  {stats.pending_applications} application{stats.pending_applications !== 1 ? 's' : ''} waiting for review
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Key Metrics Row - More Compact */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard
          title="Total Applications"
          value={stats.total_applications}
          description="All time"
          icon={Users}
          iconColor="text-blue-600"
          onClick={() => onTabChange('applications')}
        />
        <MetricCard
          title="Pending Review"
          value={stats.pending_applications}
          description={`${pendingPercentage}% of total`}
          icon={Clock}
          iconColor="text-orange-600"
          onClick={() => onTabChange('applications')}
        />
        <MetricCard
          title="Active Jobs"
          value={stats.active_jobs}
          description={`${activeJobsPercentage}% active`}
          icon={Briefcase}
          iconColor="text-teal-600"
          onClick={() => onTabChange('jobs')}
        />
        <MetricCard
          title="This Month"
          value={stats.applications_this_month}
          description="Applications"
          icon={TrendingUp}
          iconColor="text-green-600"
        />
      </div>

      {/* Secondary Metrics Row - More Compact */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Hiring Pipeline Health */}
        <StatsCard
          title="Hiring Pipeline"
          icon={Activity}
          iconColor="text-purple-600"
          stats={[
            {
              label: 'Total Applications',
              value: stats.total_applications,
              color: 'text-blue-600',
            },
            {
              label: 'Pending Review',
              value: stats.pending_applications,
              color: 'text-orange-600',
            },
            {
              label: 'This Month',
              value: stats.applications_this_month,
              color: 'text-green-600',
            },
            {
              label: 'Avg per Job',
              value: avgApplicationsPerJob,
              color: 'text-gray-900',
            },
          ]}
          action={{
            label: 'Review Applications',
            onClick: () => onTabChange('applications'),
          }}
        />

        {/* Job Performance */}
        <StatsCard
          title="Job Performance"
          icon={Briefcase}
          iconColor="text-teal-600"
          stats={[
            {
              label: 'Total Jobs',
              value: stats.total_jobs,
              color: 'text-gray-900',
            },
            {
              label: 'Active Listings',
              value: stats.active_jobs,
              color: 'text-teal-600',
            },
            {
              label: 'Inactive/Draft',
              value: stats.total_jobs - stats.active_jobs,
              color: 'text-gray-500',
            },
            {
              label: 'Avg Apps/Job',
              value: avgApplicationsPerJob,
              color: 'text-blue-600',
            },
          ]}
          action={{
            label: 'Manage Jobs',
            onClick: () => onTabChange('jobs'),
          }}
        />

        {/* Candidate Engagement */}
        <StatsCard
          title="Engagement"
          icon={Eye}
          iconColor="text-indigo-600"
          stats={[
            {
              label: 'Views This Month',
              value: stats.views_this_month,
              color: 'text-indigo-600',
            },
            {
              label: 'Apps This Month',
              value: stats.applications_this_month,
              color: 'text-green-600',
            },
            {
              label: 'View to Apply',
              value:
                stats.views_this_month > 0
                  ? `${Math.round((stats.applications_this_month / stats.views_this_month) * 100)}%`
                  : '0%',
              color: 'text-gray-900',
            },
            {
              label: 'Active Jobs',
              value: stats.active_jobs,
              color: 'text-teal-600',
            },
          ]}
          action={{
            label: 'View Analytics',
            onClick: () => onTabChange('analytics'),
          }}
        />
      </div>

      {/* Recent Applications and Matching Candidates Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        {/* Recent Applications */}
        <RecentApplicationsCard
          companyId={companyId}
          limit={5}
          onViewAll={() => onTabChange('applications')}
        />

        {/* Matching Candidates Preview */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <UserCheck className="h-5 w-5 text-teal-600" />
              <h3 className="text-lg font-semibold text-gray-900">
                Top Matching Candidates
              </h3>
            </div>
            <button
              onClick={() => onTabChange('connections')}
              className="text-sm text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1"
            >
              View All
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <MatchingCandidates companyId={companyId} limit={5} />
        </div>
      </div>
    </div>
  );
};
