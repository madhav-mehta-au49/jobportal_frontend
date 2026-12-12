'use client';

import React, { useEffect, useState } from 'react';
import { logger } from '@/app/lib/logger';
import Link from 'next/link';
import { FiArrowRight } from 'react-icons/fi';
import CompactJobCard from './CompactJobCard';
import { JobListing } from '@/app/user/types/jobs';
import { getIconComponent, getCategoryColor } from '@/app/utils/category-icons';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://joblumin.com/api';

interface CategoryJobsSectionProps {
  category: {
    id: number;
    name: string;
    slug: string;
    description: string;
    icon?: string;
    color?: string;
  };
}

export default function CategoryJobsSection({ category }: CategoryJobsSectionProps) {
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [featuredJobs, setFeaturedJobs] = useState<JobListing[]>([]);
  const [totalJobsCount, setTotalJobsCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJobs();
  }, [category.id]);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      setError(null);

      logger.debug(`🔄 Fetching jobs for category: ${category.name} (${category.slug}, ID: ${category.id})`);
      
      // Fetch both featured and regular jobs for this category using category_id
      const [featuredResponse, regularResponse] = await Promise.all([
        fetch(`${API_BASE}/jobs/featured?limit=6&category_id=${category.id}`).then(r => r.json()),
        fetch(`${API_BASE}/jobs?limit=6&category_id=${category.id}&exclude_featured=1`).then(r => r.json())
      ]);

      logger.debug(`✅ Featured response for ${category.name}:`, featuredResponse);
      logger.debug(`✅ Regular response for ${category.name}:`, regularResponse);

      const featured: JobListing[] = Array.isArray((featuredResponse as any).data) ? (featuredResponse as any).data : [];
      const regular: JobListing[] = Array.isArray((regularResponse as any).data) ? (regularResponse as any).data : [];
      
      // Get total count from regular response meta (featured jobs don't have meta.total)
      const totalCount = (regularResponse as any).meta?.total || 0;
      setTotalJobsCount(totalCount + featured.length); // Add featured jobs to total

      logger.debug(`✅ Featured jobs for ${category.name} (${category.id}):`, featured.length);
      if (featured.length > 0) {
        logger.debug(`   📋 Featured titles:`, featured.map((j: JobListing) => `"${j.title}"`).join(', '));
      }
      logger.debug(`✅ Regular jobs for ${category.name} (${category.id}):`, regular.length);
      if (regular.length > 0) {
        logger.debug(`   📋 Regular titles:`, regular.map((j: JobListing) => `"${j.title}"`).join(', '));
      }

      setFeaturedJobs(featured);
      
      // Combine featured and regular jobs, removing duplicates
      const allJobs = [...featured];
      regular.forEach((job: JobListing) => {
        if (!featured.some((fj: JobListing) => fj.id === job.id)) {
          allJobs.push(job);
        }
      });

      logger.debug(`✅ Total jobs for ${category.name}:`, allJobs.length);
      
      // Only set jobs if we have results, otherwise show as no jobs available
      if (allJobs.length === 0) {
        logger.warn(`⚠️ No jobs found for category ${category.name} (${category.id})`);
      }
      
      setJobs(allJobs.slice(0, 12)); // Limit to 12 jobs per category
    } catch (err) {
      logger.error(`❌ Error fetching jobs for category: ${category.name}`, err);
      setError('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  // Don't render the category section if there are no jobs
  if (!loading && !error && jobs.length === 0) {
    return null;
  }

  const IconComponent = getIconComponent(category.icon || category.slug);
  const categoryColor = getCategoryColor(category.icon || category.slug);

  return (
    <div>
      {/* Category Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
        <div className="flex items-center gap-2.5">
          {/* Category Icon */}
          <div 
            className="w-10 h-10 lg:w-11 lg:h-11 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ 
              backgroundColor: `${categoryColor}15`,
              border: `2px solid ${categoryColor}30`
            }}
          >
            <IconComponent 
              className="w-5 h-5 lg:w-6 lg:h-6"
              style={{ color: categoryColor }}
            />
          </div>

          {/* Category Title & Description */}
          <div>
            <h3 className="text-lg lg:text-xl font-bold text-joblumin-text-primary">
              {category.name}
            </h3>
            <p className="text-xs text-joblumin-text-muted">
              {totalJobsCount} position{totalJobsCount !== 1 ? 's' : ''} available
            </p>
          </div>
        </div>

        {/* View All Link */}
        <Link 
          href={`/jobs?category=${category.slug}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-joblumin-primary-teal text-white rounded-lg hover:bg-joblumin-accent-purple transition-all duration-300 font-semibold text-xs group/btn"
        >
          View All
          <FiArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform duration-300" />
        </Link>
      </div>

      {loading ? (
        <div className="flex gap-3 overflow-hidden">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="min-w-[240px] sm:min-w-[260px] lg:min-w-[280px] h-48 bg-gray-200 rounded-lg animate-pulse"></div>
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-6 text-red-500 text-sm">{error}</div>
      ) : (
        <div className="relative">
          <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-3 -mx-2 px-2 snap-x snap-mandatory">
            {jobs.map((job) => (
              <div 
                key={job.id} 
                className="flex-shrink-0 w-[240px] sm:w-[260px] lg:w-[280px] snap-start"
              >
                <CompactJobCard job={job} />
              </div>
            ))}
          </div>

          {/* Scroll indicator gradient */}
          {jobs.length > 3 && (
            <div className="absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none lg:hidden">
              <div className="w-12 h-full bg-gradient-to-l from-white to-transparent"></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
