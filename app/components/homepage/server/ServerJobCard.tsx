import React from 'react';
import Link from 'next/link';
import { JobListing } from '@/app/user/types/jobs';
import { Briefcase, MapPin, DollarSign, Clock } from 'lucide-react';
import CompanyLogo from '@/components/CompanyLogo';
import { formatSalary } from '@/app/utils/currency';

interface ServerJobCardProps {
  job: JobListing;
}

/**
 * Server-Compatible Job Card for Homepage
 * Similar design to CompactJobCard but using Link instead of useRouter
 * Optimized for server-side rendering and ISR
 */
const ServerJobCard: React.FC<ServerJobCardProps> = ({ job }) => {
  // Create slug from title for SEO-friendly URL
  const slug = job.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const jobUrl = `/jobs/${job.id}/${slug}`;

  // Get the formatted salary to display
  // First try backend's pre-formatted salary_range, then fallback to formatting ourselves
  const getSalaryDisplay = () => {
    if (job.salary_range) {
      return job.salary_range;
    }
    // Fallback to formatting with proper currency handling
    return formatSalary(job.salary_min, job.salary_max, job.currency || 'INR');
  };

  const salaryDisplay = getSalaryDisplay();

  return (
    <Link href={jobUrl} prefetch={false} className="block">
      <div className="bg-white rounded-lg border border-gray-200 p-4 hover:border-teal-300 hover:shadow-md transition-all duration-200 cursor-pointer h-full">
        {/* Header with company logo and featured badge */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <CompanyLogo
              company_name={typeof job.company === 'string' ? job.company : job.company?.name || ''}
              logo_url={typeof job.company === 'object' ? job.company?.logo_url : undefined}
              size="sm"
            />
            {job.featured && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                Featured
              </span>
            )}
          </div>
          
          {/* Job type badge */}
          {job.job_type && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              {job.job_type}
            </span>
          )}
        </div>

        {/* Job Title */}
        <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2 text-sm">
          {job.title}
        </h3>

        {/* Company Name */}
        <p className="text-gray-600 mb-2 text-sm">
          {typeof job.company === 'string' ? job.company : job.company?.name || 'Company'}
        </p>

        {/* Location and Remote/Hybrid info */}
        <div className="flex items-center gap-1 text-gray-500 mb-3 text-xs">
          <MapPin size={14} className="flex-shrink-0" />
          <span className="line-clamp-1">
            {job.location || 'Location not specified'}
            {job.location_type && job.location_type !== 'onsite' && (
              <span className="ml-1 px-1.5 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">
                {job.location_type === 'remote' ? 'Remote' : 'Hybrid'}
              </span>
            )}
          </span>
        </div>

        {/* Experience Level */}
        {job.experience_level && (
          <div className="flex items-center gap-1 text-gray-500 mb-3 text-xs">
            <Briefcase size={14} className="flex-shrink-0" />
            <span>{job.experience_level} experience</span>
          </div>
        )}

        {/* Salary Range */}
        {salaryDisplay && salaryDisplay !== 'Salary not specified' && (
          <div className="flex items-center gap-1 text-gray-500 mb-3 text-xs">
            <DollarSign size={14} className="flex-shrink-0" />
            <span className="line-clamp-1">{salaryDisplay}</span>
          </div>
        )}

        {/* Job Description Preview */}
        {job.description && (
          <p className="text-gray-600 text-xs line-clamp-3 mb-3">
            {job.description.replace(/<[^>]*>/g, '')}
          </p>
        )}

        {/* Footer with posted time */}
        <div className="flex items-center justify-between mt-auto pt-2 border-t border-gray-100">
          <div className="flex items-center gap-1 text-gray-400 text-xs">
            <Clock size={12} />
            <span>
              {job.created_at 
                ? new Date(job.created_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric'
                  })
                : 'Recently posted'
              }
            </span>
          </div>
          
          <span className="text-teal-600 text-xs font-medium">
            View Details →
          </span>
        </div>
      </div>
    </Link>
  );
};

export default ServerJobCard;