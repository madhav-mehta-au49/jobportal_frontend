"use client";

import React, { useState, useEffect } from "react";
import { logger } from '@/app/lib/logger';
import { FiChevronDown } from "react-icons/fi";
import { JobSearchFilters } from "@/app/services/jobs";

interface JobSortProps {
  /** Current sort value */
  currentSort?: string;
  /** Callback when sort changes */
  onSortChange?: (sortBy: string, sortOrder: string) => void;
  /** Whether the component is disabled */
  disabled?: boolean;
  /** Custom CSS classes */
  className?: string;
  /** Size variant */
  size?: "sm" | "md" | "lg";
}

interface SortOption {
  label: string;
  value: string;
  order: "asc" | "desc";
  description?: string;
}

/**
 * Enhanced JobSort component with actual sorting functionality
 * 
 * Features:
 * - Connected to search API
 * - Support for all required sort options
 * - Mobile responsive design
 * - Proper state management
 */
export const EnhancedJobSort: React.FC<JobSortProps> = ({
  currentSort = "relevance",
  onSortChange,
  disabled = false,
  className = "",
  size = "md"
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedSort, setSelectedSort] = useState(currentSort);

  // All available sort options including missing ones
  const sortOptions: SortOption[] = [
    {
      label: "Relevance",
      value: "relevance",
      order: "desc",
      description: "Best matches first"
    },
    {
      label: "Most Recent",
      value: "date",
      order: "desc",
      description: "Newest jobs first"
    },
    {
      label: "Salary: High to Low",
      value: "salary",
      order: "desc",
      description: "Highest paying jobs first"
    },
    {
      label: "Salary: Low to High", 
      value: "salary",
      order: "asc",
      description: "Lowest paying jobs first"
    },
    {
      label: "Company Name (A-Z)",
      value: "company",
      order: "asc",
      description: "Companies alphabetically"
    },
    {
      label: "Job Title: A-Z",
      value: "title",
      order: "asc",
      description: "Job titles alphabetically"
    },
    {
      label: "Job Title: Z-A",
      value: "title", 
      order: "desc",
      description: "Job titles reverse alphabetically"
    }
  ];

  // Size classes
  const sizeClasses = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2 text-sm",
    lg: "px-5 py-3 text-base"
  };

  // Find current option for display
  const getCurrentOption = () => {
    return sortOptions.find(option => {
      if (selectedSort.includes(":")) {
        // Handle compound sort keys like "salary:desc"
        const [sortBy, sortOrder] = selectedSort.split(":");
        return option.value === sortBy && option.order === sortOrder;
      }
      return option.value === selectedSort;
    }) || sortOptions[0];
  };

  const currentOption = getCurrentOption();

  // Handle sort selection
  const handleSelect = (option: SortOption) => {
    const sortKey = `${option.value}:${option.order}`;
    setSelectedSort(sortKey);
    setIsOpen(false);
    
    // Trigger callback to parent component
    onSortChange?.(option.value, option.order);

    // Analytics/debugging
    if (process.env.NODE_ENV === 'development') {
      logger.debug(`JobSort: Selected ${option.label} (${option.value}:${option.order})`);
    }
  };

  // Update internal state when prop changes
  useEffect(() => {
    setSelectedSort(currentSort);
  }, [currentSort]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (isOpen && !target.closest('[data-job-sort]')) {
        setIsOpen(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [isOpen]);

  return (
    <div 
      className={`relative ${className}`}
      data-job-sort
    >
      <button
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`
          inline-flex items-center border border-gray-300 shadow-sm font-medium rounded-md 
          text-gray-700 bg-white hover:bg-gray-50 
          focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500
          transition-colors duration-200
          ${sizeClasses[size]}
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          ${isOpen ? 'ring-2 ring-teal-500 ring-opacity-20' : ''}
        `}
        aria-label="Sort jobs"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className="truncate max-w-[150px] md:max-w-none">
          Sort: {currentOption.label}
        </span>
        <FiChevronDown 
          className={`ml-2 h-4 w-4 text-gray-500 transition-transform duration-200 ${
            isOpen ? 'transform rotate-180' : ''
          }`} 
        />
      </button>

      {isOpen && (
        <div className="origin-top-right absolute right-0 mt-2 w-64 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-50">
          <div 
            className="py-1 max-h-64 overflow-y-auto"
            role="listbox"
            aria-label="Sort options"
          >
            {sortOptions.map((option, index) => {
              const isSelected = currentOption.label === option.label;
              
              return (
                <button
                  key={`${option.value}-${option.order}`}
                  className={`
                    block px-4 py-3 text-sm w-full text-left transition-colors duration-150
                    ${isSelected 
                      ? 'bg-teal-50 text-teal-700 border-r-2 border-teal-500' 
                      : 'text-gray-700 hover:bg-gray-50'
                    }
                  `}
                  onClick={() => handleSelect(option)}
                  role="option"
                  aria-selected={isSelected}
                >
                  <div className="flex flex-col">
                    <span className="font-medium">
                      {option.label}
                    </span>
                    {option.description && (
                      <span className="text-xs text-gray-500 mt-0.5">
                        {option.description}
                      </span>
                    )}
                  </div>
                  {isSelected && (
                    <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                      <svg className="h-4 w-4 text-teal-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          
          {/* Sort info footer */}
          <div className="px-4 py-2 border-t border-gray-100 bg-gray-50">
            <p className="text-xs text-gray-600">
              Click any option to sort your job results
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

// Legacy component for backward compatibility
export const JobSort = EnhancedJobSort;

// Default export
export default EnhancedJobSort;