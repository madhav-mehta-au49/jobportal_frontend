"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { FiFilter, FiChevronDown } from "react-icons/fi";
import { JobSearchFilters } from "@/app/services/jobs";
import { PRIORITY_CURRENCIES, CURRENCY_SYMBOLS } from "@/app/utils/currency";

interface JobFilterMenuProps {
  onFiltersChange?: (filters: JobSearchFilters) => void;
  currentFilters?: JobSearchFilters;
}

export const JobFilterMenu = ({ onFiltersChange, currentFilters = {} }: JobFilterMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filters, setFilters] = useState<JobSearchFilters>(currentFilters);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sync internal state with prop changes
  useEffect(() => {
    setFilters(currentFilters);
  }, [currentFilters]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const toggleFilter = useCallback((category: string, value: string | null) => {
    setFilters((prev: JobSearchFilters) => {
      let newFilters = { ...prev };

      if (category === 'location_type') {
        // Handle location_type as single selection (like radio buttons)
        const currentValue = Array.isArray(prev.location_type) ? prev.location_type[0] : prev.location_type;
        if (currentValue === value) {
          // If clicking the same value, unselect it
          newFilters = { ...prev, location_type: undefined };
        } else {
          // Select the new value
          newFilters = { ...prev, location_type: value as string };
        }
      }

      if (category === 'job_type') {
        const currentArray = prev.job_type || [];
        const newArray = currentArray.includes(value as string)
          ? currentArray.filter((v: string) => v !== value)
          : [...currentArray, value as string];
        newFilters = { ...prev, job_type: newArray.length > 0 ? newArray : undefined };
      }

      if (category === 'experience_level') {
        const currentArray = prev.experience_level || [];
        const newArray = currentArray.includes(value as string)
          ? currentArray.filter((v: string) => v !== value)
          : [...currentArray, value as string];
        newFilters = { ...prev, experience_level: newArray.length > 0 ? newArray : undefined };
      }

      // Apply filters immediately when toggled
      setTimeout(() => {
        onFiltersChange?.(newFilters);
      }, 0);

      return newFilters;
    });
  }, [onFiltersChange]);

  const handleApplyFilters = useCallback(() => {
    onFiltersChange?.(filters);
    setIsOpen(false);
  }, [filters, onFiltersChange]);

  const clearFilters = useCallback(() => {
    const clearedFilters: JobSearchFilters = {
      per_page: currentFilters.per_page || 5,
      page: 1,
      search: currentFilters.search, // Keep search term
      skills: currentFilters.skills, // Keep skills filter
      category_id: currentFilters.category_id, // Keep category filter
      location: undefined, // Clear location
      job_type: undefined,
      location_type: undefined,
      experience_level: undefined,
      salary_min: undefined,
      salary_max: undefined,
      currency: undefined
    };
    setFilters(clearedFilters);
    onFiltersChange?.(clearedFilters);
    setIsOpen(false);
  }, [currentFilters, onFiltersChange]);

  const toggleDropdown = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const handleSalaryMinChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newFilters = {
      ...filters,
      salary_min: e.target.value ? parseInt(e.target.value) : undefined
    };
    setFilters(newFilters);
    // Apply filter after a short delay (debounce)
    setTimeout(() => {
      onFiltersChange?.(newFilters);
    }, 500);
  }, [filters, onFiltersChange]);

  const handleSalaryMaxChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newFilters = {
      ...filters,
      salary_max: e.target.value ? parseInt(e.target.value) : undefined
    };
    setFilters(newFilters);
    // Apply filter after a short delay (debounce)
    setTimeout(() => {
      onFiltersChange?.(newFilters);
    }, 500);
  }, [filters, onFiltersChange]);

  const handleCurrencyChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const newFilters = {
      ...filters,
      currency: e.target.value
    };
    setFilters(newFilters);
    onFiltersChange?.(newFilters);
  }, [filters, onFiltersChange]);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={toggleDropdown}
        className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
      >
        <FiFilter className="mr-2 h-4 w-4 text-gray-500" />
        Filters
        <FiChevronDown className={`ml-2 h-4 w-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="origin-top-left absolute left-0 mt-2 w-80 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-50">
          <div className="py-1 divide-y divide-gray-200">
            {/* Job Type */}
            <div className="px-4 py-3">
              <h3 className="text-sm font-medium text-gray-900">Job Type</h3>
              <div className="mt-2 space-y-2">                {['full-time', 'part-time', 'contract', 'internship'].map((type) => (
                <div key={type} className="flex items-center">
                  <input
                    id={`job-type-${type}`}
                    name={`job-type-${type}`}
                    type="checkbox"
                    className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                    checked={filters.job_type?.includes(type) || false}
                    onChange={() => toggleFilter('job_type', type)}
                  />
                  <label htmlFor={`job-type-${type}`} className="ml-2 text-sm text-gray-700 capitalize">
                    {type.replace('-', ' ')}
                  </label>
                </div>
              ))}
              </div>
            </div>

            {/* Location Type */}
            <div className="px-4 py-3">
              <h3 className="text-sm font-medium text-gray-900">Location Type</h3>
              <div className="mt-2 space-y-2">                {['remote', 'hybrid', 'onsite'].map((type) => (
                <div key={type} className="flex items-center">
                  <input
                    id={`location-type-${type}`}
                    name={`location-type-${type}`}
                    type="checkbox"
                    className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                    checked={
                      Array.isArray(filters.location_type)
                        ? filters.location_type.includes(type)
                        : filters.location_type === type
                    }
                    onChange={() => toggleFilter('location_type', type)}
                  />
                  <label htmlFor={`location-type-${type}`} className="ml-2 text-sm text-gray-700 capitalize">
                    {type}
                  </label>
                </div>
              ))}
              </div>
            </div>            {/* Experience Level */}
            <div className="px-4 py-3">
              <h3 className="text-sm font-medium text-gray-900">Experience in years</h3>
              <div className="mt-2 space-y-2">
                {[
                  { value: 'fresher', label: 'Fresher' },
                  { value: '1-3', label: '1-3 years' },
                  { value: '3-5', label: '3-5 years' },
                  { value: '5-10', label: '5-10 years' },
                  { value: '10+', label: '10+ years' }
                ].map((level) => (
                  <div key={level.value} className="flex items-center">
                    <input
                      id={`experience-${level.value}`}
                      name={`experience-${level.value}`}
                      type="checkbox"
                      className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
                      checked={filters.experience_level?.includes(level.value) || false}
                      onChange={() => toggleFilter('experience_level', level.value)}
                    />
                    <label htmlFor={`experience-${level.value}`} className="ml-2 text-sm text-gray-700">
                      {level.label}
                    </label>
                  </div>
                ))}
              </div>
            </div>

            {/* Salary Range */}
            <div className="px-4 py-3 border-t border-gray-200">
              <h3 className="text-sm font-medium text-gray-900">Salary Range</h3>
              <div className="mt-2 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Min Salary</label>
                    <input
                      type="number"
                      placeholder="Min"
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
                      value={filters.salary_min || ''}
                      onChange={handleSalaryMinChange}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Max Salary</label>
                    <input
                      type="number"
                      placeholder="Max"
                      className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
                      value={filters.salary_max || ''}
                      onChange={handleSalaryMaxChange}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Currency</label>
                  <select
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
                    value={filters.currency || 'INR'}
                    onChange={handleCurrencyChange}
                  >                    {PRIORITY_CURRENCIES.map((currency) => {
                    const currencyInfo = CURRENCY_SYMBOLS[currency];
                    if (!currencyInfo) return null;
                    return (
                      <option key={currency} value={currency}>
                        {currencyInfo.symbol} {currencyInfo.name}
                      </option>
                    );
                  })}
                  </select>
                </div>
              </div>
            </div>

            {/* Filter Actions */}
            <div className="px-4 py-3 flex gap-2">
              <button
                type="button"
                className="flex-1 inline-flex justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
                onClick={clearFilters}
              >
                Clear
              </button>
              <button
                type="button"
                className="flex-1 inline-flex justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
                onClick={handleApplyFilters}
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
