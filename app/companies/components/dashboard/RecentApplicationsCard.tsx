'use client';

import React, { useEffect, useState } from 'react';
import { logger } from '@/app/lib/logger';
import { apiGet } from '@/app/lib/api';
import { Clock, User, Briefcase, ArrowRight, Eye } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDistanceToNow } from 'date-fns';
import { formatImageUrl } from '@/app/utils/url-helpers';

interface RecentApplication {
  id: number;
  status: string;
  created_at: string;
  candidate?: {
    id: number;
    slug: string;
    name: string;
    profile_picture?: string;
    current_job_title?: string;
    relevant_experience?: string;
  };
  job_listing?: {
    id: number;
    title: string;
    slug: string;
  };
}

interface RecentApplicationsCardProps {
  companyId?: number | null;
  limit?: number;
  onViewAll: () => void;
}

export const RecentApplicationsCard: React.FC<RecentApplicationsCardProps> = ({
  companyId,
  limit = 5,
  onViewAll,
}) => {
  const [applications, setApplications] = useState<RecentApplication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (companyId !== undefined) {
      loadRecentApplications();
    }
  }, [companyId]);

  const loadRecentApplications = async () => {
    try {
      setLoading(true);
      const url = companyId
        ? `/company/dashboard/applications?company_id=${companyId}&per_page=${limit}`
        : `/company/dashboard/applications?per_page=${limit}`;
      
      const response = await apiGet(url);
      
      if (response.ok) {
        const data = await response.json() as any;
        if (data.status === 'success') {
          setApplications(data.data.slice(0, limit));
        }
      }
    } catch (error) {
      logger.error('Error loading recent applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-orange-100 text-orange-700';
      case 'reviewed':
        return 'bg-blue-100 text-blue-700';
      case 'shortlisted':
        return 'bg-purple-100 text-purple-700';
      case 'accepted':
        return 'bg-green-100 text-green-700';
      case 'rejected':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-lg font-semibold">
                Recent Applications
              </CardTitle>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (applications.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-lg font-semibold">
                Recent Applications
              </CardTitle>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <User className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500">No applications yet</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Clock className="h-5 w-5 text-blue-600" />
            <CardTitle className="text-lg font-semibold">
              Recent Applications
            </CardTitle>
          </div>
          <button
            onClick={onViewAll}
            className="text-sm text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1"
          >
            View All
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {applications.map((application) => (
            <div
              key={application.id}
              className="flex items-center space-x-3 p-3 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer group"
              onClick={onViewAll}
            >
              {/* Candidate Avatar */}
              <div className="flex-shrink-0">
                {application.candidate?.profile_picture ? (
                  <img
                    src={formatImageUrl(application.candidate.profile_picture)}
                    alt={application.candidate.name}
                    className="w-10 h-10 rounded-full object-cover border border-gray-200"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center">
                    <span className="text-white font-semibold text-sm">
                      {application.candidate?.name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
              </div>

              {/* Application Details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {application.candidate?.name}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-gray-500 truncate">
                        {application.job_listing?.title}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${getStatusColor(
                      application.status
                    )}`}
                  >
                    {application.status}
                  </span>
                </div>
                <div className="flex items-center gap-3 mt-1">
                  {application.candidate?.current_job_title && (
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      <Briefcase className="h-3 w-3" />
                      {application.candidate.current_job_title}
                    </span>
                  )}
                  {application.candidate?.relevant_experience && (
                    <span className="text-xs text-gray-500">
                      {application.candidate.relevant_experience} exp
                    </span>
                  )}
                  <span className="text-xs text-gray-400">
                    {formatDistanceToNow(new Date(application.created_at), {
                      addSuffix: true,
                    })}
                  </span>
                </div>
              </div>

              {/* View Icon */}
              <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <Eye className="h-4 w-4 text-gray-400" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
