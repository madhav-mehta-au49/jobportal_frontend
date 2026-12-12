import React from 'react';
import { JobListing } from '@/app/user/types/jobs';
import { Briefcase, MapPin, DollarSign, Clock } from 'lucide-react';
import { useRouter } from 'next/navigation';
import CompanyLogo from '@/components/CompanyLogo';

interface CompactJobCardProps {
  job: JobListing;
}

/**
 * Compact Job Card for Homepage
 * Similar design to for-candidates page but tailored for homepage display
 * Optimized for smaller size and better visual hierarchy
 */
const CompactJobCard: React.FC<CompactJobCardProps> = ({ job }) => {
  const router = useRouter();

  const handleCardClick = () => {
    // Create slug from title for SEO-friendly URL
    const slug = job.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    router.push(`/jobs/${job.id}/${slug}`);
  };

  return (
    <div
      onClick={handleCardClick}
      className="bg-white rounded-lg border border-gray-200 hover:border-joblumin-primary-teal hover:shadow-lg transition-all duration-300 cursor-pointer overflow-hidden group h-full flex flex-col"
    >
      {/* Header Section */}
      <div className="p-4 flex-1">
        <div className="flex gap-3 mb-3">
          {/* Company Logo */}
          <div className="flex-shrink-0">
            <CompanyLogo
              logo_url={job.company?.logo_url}
              company_name={job.company?.name || 'Company'}
              size="sm"
              className="w-10 h-10"
            />
          </div>

          {/* Job Info */}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm text-gray-900 line-clamp-2 group-hover:text-joblumin-primary-teal transition-colors mb-1">
              {job.title}
            </h3>
            <p className="text-xs text-gray-600 truncate">
              {job.company?.name || 'Company'}
            </p>
          </div>

          {/* Featured Badge */}
          {job.featured && (
            <div className="flex-shrink-0">
              <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                ⭐ Featured
              </span>
            </div>
          )}
        </div>

        {/* Job Details */}
        <div className="space-y-1.5">
          {/* Location */}
          <div className="flex items-center gap-1.5 text-xs text-gray-600">
            <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="truncate">{job.location}</span>
            {job.location_type && (
              <span className="text-xs px-1.5 py-0.5 bg-gray-100 rounded">
                {job.location_type}
              </span>
            )}
          </div>

          {/* Job Type & Experience */}
          <div className="flex items-center gap-1.5 text-xs text-gray-600">
            <Briefcase className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="truncate">
              {job.job_type?.replace('-', ' ')} • {job.experience_level}
            </span>
          </div>

          {/* Salary */}
          {job.salary_range && (
            <div className="flex items-center gap-1.5 text-xs text-gray-600">
              <DollarSign className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate font-medium text-gray-900">
                {job.salary_range}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-1 text-xs text-gray-500">
          <Clock className="w-3 h-3" />
          <span>
            {job.created_at
              ? new Date(job.created_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })
              : 'Recently'}
          </span>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            handleCardClick();
          }}
          className="text-xs font-semibold text-joblumin-primary-teal hover:text-joblumin-accent-purple transition-colors"
        >
          View Details →
        </button>
      </div>
    </div>
  );
};

export default CompactJobCard;
