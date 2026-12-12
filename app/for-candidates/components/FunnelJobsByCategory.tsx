'use client';

import React, { useEffect, useState } from 'react';
import { logger } from '@/app/lib/logger';
import Link from 'next/link';
import { FiArrowRight, FiBriefcase } from 'react-icons/fi';
import { JobCategory } from '@/app/user/types/jobs';
import CategoryJobsSection from './CategoryJobsSection';
import { getIconComponent, getCategoryColor } from '@/app/utils/category-icons';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'https://joblumin.com/api';

/**
 * Main component for displaying jobs by categories in the for-candidates funnel
 * Fetches categories and displays each category with its jobs
 */
export default function FunnelJobsByCategory() {
  const [categories, setCategories] = useState<JobCategory[]>([]);
  const [categoriesWithCounts, setCategoriesWithCounts] = useState<(JobCategory & { jobs_count?: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError(null);

      logger.debug('🔄 Fetching categories for funnel...');
      
      // Fetch categories directly from API
      const response = await fetch(`${API_BASE}/job-categories?limit=10`);
      
      if (!response.ok) {
        throw new Error(`API returned ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      logger.debug('✅ API response:', data);
      
      const allCategories: JobCategory[] = Array.isArray((data as any).data) ? (data as any).data : [];
      logger.debug('✅ All categories:', allCategories);
      
      // Take first 8 categories
      const selectedCategories = allCategories.slice(0, 8);
      setCategories(selectedCategories);
      
      // Fetch job counts for each category
      logger.debug('🔄 Fetching job counts for categories...');
      const categoriesWithCountsPromises = selectedCategories.map(async (category) => {
        try {
          const jobsResponse = await fetch(`${API_BASE}/jobs?category_id=${category.id}&limit=1`);
          const jobsData = await jobsResponse.json();
          const count = (jobsData as any).meta?.total || 0;
          logger.debug(`✅ Category ${category.name} has ${count} jobs`);
          return { ...category, jobs_count: count };
        } catch (err) {
          logger.error(`❌ Error fetching count for ${category.name}:`, err);
          return { ...category, jobs_count: 0 };
        }
      });
      
      const categoriesWithCountsResult = await Promise.all(categoriesWithCountsPromises);
      setCategoriesWithCounts(categoriesWithCountsResult);
      logger.debug('✅ Categories with counts:', categoriesWithCountsResult);
      
    } catch (err) {
      logger.error('❌ Error fetching categories:', err);
      setError(`Failed to load job categories: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <section className="py-16 lg:py-20 bg-gradient-to-br from-white to-joblumin-soft-teal-bg">
        <div className="max-w-[1200px] mx-auto px-5">
          <div className="text-center mb-12">
            <div className="h-10 bg-gray-200 rounded w-96 mx-auto mb-4 animate-pulse"></div>
            <div className="h-6 bg-gray-200 rounded w-2/3 mx-auto animate-pulse"></div>
          </div>
          <div className="space-y-12">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-48 mb-6"></div>
                <div className="flex gap-4 overflow-hidden">
                  {[1, 2, 3, 4, 5].map((j) => (
                    <div key={j} className="min-w-[320px] h-64 bg-gray-200 rounded-xl"></div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    logger.error('❌ Error state:', error);
    return (
      <section className="py-16 bg-red-50">
        <div className="max-w-[1200px] mx-auto px-5 text-center">
          <p className="text-red-600">Failed to load job categories. Please try again later.</p>
        </div>
      </section>
    );
  }

  if (categories.length === 0) {
    logger.warn('⚠️ No categories available');
    return (
      <section className="py-16 bg-yellow-50">
        <div className="max-w-[1200px] mx-auto px-5 text-center">
          <p className="text-yellow-600">No job categories available at the moment.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="py-10 lg:py-14 bg-gradient-to-br from-white to-joblumin-soft-teal-bg relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 right-10 w-64 h-64 bg-joblumin-primary-teal/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-10 left-10 w-96 h-96 bg-joblumin-bright-coral/5 rounded-full blur-3xl"></div>
      </div>

      <div className="max-w-[1200px] mx-auto px-5 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 lg:mb-12">
          <div className="flex items-center justify-center gap-2.5 mb-3">
            <div className="w-10 h-10 bg-gradient-to-br from-joblumin-primary-teal to-joblumin-seafoam-green rounded-lg flex items-center justify-center">
              <FiBriefcase className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-2xl lg:text-3xl font-bold text-joblumin-text-primary">
              Explore Opportunities by Category
            </h2>
          </div>
          <p className="text-base text-joblumin-text-muted leading-relaxed">
            Browse through thousands of jobs in your preferred field. Find the perfect role that matches your skills and career goals.
          </p>
        </div>

        {/* Category Job Sections */}
        <div className="space-y-6 lg:space-y-8">
          {categoriesWithCounts.map((category) => (
            <div key={category.id} className="last:pb-0">
              <CategoryJobsSection
                category={{
                  id: category.id,
                  name: category.name,
                  slug: category.slug,
                  description: category.description || '',
                  icon: category.icon,
                  color: category.color
                }}
              />
            </div>
          ))}
        </div>

        {/* Category Pills Navigation */}
        <div className="mt-16 lg:mt-20">
          <div className="bg-white rounded-2xl shadow-lg p-6 lg:p-8 border border-gray-100">
            <h3 className="text-xl lg:text-2xl font-bold text-joblumin-text-primary mb-6 text-center">
              Quick Category Navigation
            </h3>
            <div className="flex flex-wrap justify-center gap-3 lg:gap-4">
              {categoriesWithCounts.map((category) => {
                const IconComponent = getIconComponent(category.icon, category.name);
                const categoryColor = getCategoryColor(category.color, category.name);

                return (
                  <Link
                    key={category.id}
                    href={`/jobs?category=${category.slug}`}
                    className="group flex items-center gap-2 px-5 py-3 bg-white hover:bg-gradient-to-r from-joblumin-primary-teal to-joblumin-seafoam-green text-joblumin-text-primary hover:text-white border-2 border-gray-200 hover:border-transparent rounded-full font-medium transition-all duration-300 shadow-sm hover:shadow-md"
                  >
                    <div className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-100 group-hover:bg-white/20 transition-colors duration-300">
                      <IconComponent 
                        className="w-4 h-4"
                        style={{ color: categoryColor }}
                      />
                    </div>
                    <span>{category.name}</span>
                    <span className="text-xs bg-gray-100 group-hover:bg-white/20 px-2 py-1 rounded-full">
                      {category.jobs_count?.toLocaleString() || 0}
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* View All Categories Link */}
            <div className="text-center mt-8">
              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-joblumin-bright-coral to-joblumin-warm-coral text-white rounded-lg font-semibold text-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
              >
                Browse All Jobs
                <FiArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Custom scrollbar styles */}
      <style jsx global>{`
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </section>
  );
}
