'use client';

import React from 'react';
import Link from 'next/link';
import { FiArrowRight } from 'react-icons/fi';
import CompactJobCard from './CompactJobCard';
import { JobListing } from '@/app/user/types/jobs';
import { getIconComponent, getCategoryColor } from '@/app/utils/category-icons';

interface CategoryJobsSectionProps {
  category: {
    id: number;
    name: string;
    slug: string;
    description?: string;
    icon?: string;
    color?: string;
  };
  jobs: JobListing[];
  totalJobsCount: number;
  onJobClick?: (jobId: number, jobTitle: string, categoryName: string) => void;
}

/**
 * Category Jobs Section for Homepage
 * Displays a horizontal scrollable list of pre-fetched jobs for a specific category
 * No API calls - receives data from parent component
 */
export default function CategoryJobsSection({ 
  category, 
  jobs,
  totalJobsCount,
  onJobClick 
}: CategoryJobsSectionProps) {
  // Don't render if no jobs
  if (jobs.length === 0) {
    return null;
  }

  const IconComponent = getIconComponent(category.icon || category.slug, category.name);
  const categoryColor = getCategoryColor(category.color || category.slug, category.name);

  return (
    <div className="mb-8 sm:mb-12">
      {/* Category Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 gap-2">
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Category Icon */}
          <div 
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ 
              backgroundColor: `${categoryColor}15`,
              border: `2px solid ${categoryColor}30`
            }}
          >
            <IconComponent 
              className="w-5 h-5 sm:w-6 sm:h-6"
              style={{ color: categoryColor }}
            />
          </div>

          {/* Category Title & Description */}
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-gray-900">
              {category.name}
            </h3>
            <p className="text-xs sm:text-sm text-gray-600">
              {totalJobsCount} position{totalJobsCount !== 1 ? 's' : ''} available
            </p>
          </div>
        </div>

        {/* View All Link */}
        <Link 
          href={`/jobs/category/${category.slug}`}
          className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-all duration-300 font-semibold text-xs sm:text-sm group self-start sm:self-auto"
        >
          View All
          <FiArrowRight className="w-3 h-3 sm:w-4 sm:h-4 group-hover:translate-x-1 transition-transform duration-300" />
        </Link>
      </div>

      {/* Jobs List */}
      <div className="relative">
        <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-3 -mx-2 px-2 snap-x snap-mandatory">
          {jobs.map((job) => (
            <div 
              key={job.id} 
              className="flex-shrink-0 w-[240px] sm:w-[260px] lg:w-[280px] snap-start"
              onClick={() => onJobClick?.(job.id, job.title, category.name)}
            >
              <CompactJobCard job={job} />
            </div>
          ))}
        </div>

        {/* Scroll indicator gradient - only on mobile */}
        {jobs.length > 3 && (
          <div className="absolute right-0 top-0 bottom-3 w-12 bg-gradient-to-l from-white to-transparent pointer-events-none lg:hidden"></div>
        )}
      </div>
    </div>
  );
}
