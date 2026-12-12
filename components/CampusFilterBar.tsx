'use client';

import React, { useState } from 'react';
import { CampusFilters, College } from '@/types/campus';
import CollegeAutocomplete from './CollegeAutocomplete';

interface CampusFilterBarProps {
  onFilterChange: (filters: CampusFilters) => void;
  initialFilters?: CampusFilters;
}

export default function CampusFilterBar({ onFilterChange, initialFilters = {} }: CampusFilterBarProps) {
  const [collegeId, setCollegeId] = useState<number | undefined>(initialFilters.college_id);
  const [collegeName, setCollegeName] = useState(initialFilters.company_name || '');
  const [status, setStatus] = useState(initialFilters.status || '');
  const [dateFrom, setDateFrom] = useState(initialFilters.date_from || '');
  const [dateTo, setDateTo] = useState(initialFilters.date_to || '');

  const applyFilters = () => {
    const filters: CampusFilters = {};
    if (collegeName.trim()) filters.company_name = collegeName.trim();
    if (collegeId) filters.college_id = collegeId;
    if (status) filters.status = status;
    if (dateFrom) filters.date_from = dateFrom;
    if (dateTo) filters.date_to = dateTo;
    onFilterChange(filters);
  };

  const clearFilters = () => {
    setCollegeId(undefined);
    setCollegeName('');
    setStatus('');
    setDateFrom('');
    setDateTo('');
    onFilterChange({});
  };

  const handleCollegeChange = (value: string, college?: College) => {
    setCollegeName(value);
    setCollegeId(college?.id);
  };

  return (
    <div className="bg-white p-4 rounded-[var(--radius)] border border-gray-200 mb-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {/* College Search */}
        <div>
          <label className="block text-xs text-gray-500 mb-1 font-medium">
            Search College
          </label>
          <CollegeAutocomplete
            value={collegeName}
            onChange={handleCollegeChange}
            placeholder="College name..."
          />
        </div>

        {/* Status */}
        <div>
          <label htmlFor="campus-status" className="block text-xs text-gray-500 mb-1 font-medium">
            Status
          </label>
          <select
            id="campus-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 transition-colors bg-white"
          >
            <option value="">All Statuses</option>
            <option value="upcoming">Upcoming</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {/* Date From */}
        <div>
          <label htmlFor="campus-date-from" className="block text-xs text-gray-500 mb-1 font-medium">
            From Date
          </label>
          <input
            id="campus-date-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 transition-colors"
          />
        </div>

        {/* Date To */}
        <div>
          <label htmlFor="campus-date-to" className="block text-xs text-gray-500 mb-1 font-medium">
            To Date
          </label>
          <input
            id="campus-date-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 transition-colors"
          />
        </div>
      </div>

      <div className="flex gap-2 mt-3">
        <button
          onClick={applyFilters}
          className="px-4 py-2 bg-teal-600 text-white text-sm rounded-[var(--radius-sm)] hover:bg-teal-700 transition-colors font-medium"
        >
          Apply Filters
        </button>
        <button
          onClick={clearFilters}
          className="px-4 py-2 border border-gray-200 text-gray-600 text-sm rounded-[var(--radius-sm)] hover:bg-gray-50 transition-colors font-medium"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
