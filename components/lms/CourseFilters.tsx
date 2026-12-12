'use client';

import React from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import type { LmsCourseFilters } from '@/types/lms';

interface CourseFiltersProps {
  value: LmsCourseFilters;
  onChange: (filters: LmsCourseFilters) => void;
}

const selectClasses =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500';

const labelClasses = 'block text-xs font-medium uppercase tracking-wide text-gray-500 mb-1';

/** Controlled filter bar for the course catalog. */
const CourseFilters: React.FC<CourseFiltersProps> = ({ value, onChange }) => {
  const set = (patch: Partial<LmsCourseFilters>) => onChange({ ...value, ...patch });

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
        <SlidersHorizontal className="h-4 w-4 text-teal-600" />
        Filters
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {/* Search */}
        <div className="lg:col-span-1">
          <label htmlFor="lms-search" className={labelClasses}>
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              id="lms-search"
              type="search"
              value={value.q ?? ''}
              onChange={(e) => set({ q: e.target.value })}
              placeholder="Search courses…"
              className={`${selectClasses} pl-9`}
            />
          </div>
        </div>

        {/* Type */}
        <div>
          <label htmlFor="lms-type" className={labelClasses}>
            Type
          </label>
          <select
            id="lms-type"
            value={value.type ?? ''}
            onChange={(e) => set({ type: e.target.value as LmsCourseFilters['type'] })}
            className={selectClasses}
          >
            <option value="">All types</option>
            <option value="recorded">Recorded</option>
            <option value="live">Live</option>
            <option value="stream">Stream</option>
          </select>
        </div>

        {/* Level */}
        <div>
          <label htmlFor="lms-level" className={labelClasses}>
            Level
          </label>
          <select
            id="lms-level"
            value={value.level ?? ''}
            onChange={(e) => set({ level: e.target.value })}
            className={selectClasses}
          >
            <option value="">All levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="all">All levels</option>
          </select>
        </div>

        {/* Price */}
        <div>
          <label htmlFor="lms-price" className={labelClasses}>
            Price
          </label>
          <select
            id="lms-price"
            value={value.price ?? ''}
            onChange={(e) => set({ price: e.target.value as LmsCourseFilters['price'] })}
            className={selectClasses}
          >
            <option value="">All prices</option>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>
        </div>

        {/* Sort */}
        <div>
          <label htmlFor="lms-sort" className={labelClasses}>
            Sort by
          </label>
          <select
            id="lms-sort"
            value={value.sort ?? 'newest'}
            onChange={(e) => set({ sort: e.target.value as LmsCourseFilters['sort'] })}
            className={selectClasses}
          >
            <option value="newest">Newest</option>
            <option value="popular">Most popular</option>
            <option value="rating">Top rated</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default CourseFilters;
