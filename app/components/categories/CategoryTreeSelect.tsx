'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { JobCategory } from '@/app/user/types/jobs';
import { ChevronDownIcon, ChevronRightIcon, MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';

interface CategoryTreeSelectProps {
  value?: number | null;
  onChange: (categoryId: number | null, category: JobCategory | null) => void;
  placeholder?: string;
  showJobCounts?: boolean;
  allowParentSelection?: boolean;
  rootOnly?: boolean;
  categories?: JobCategory[];
  className?: string;
}

/**
 * Hierarchical category selector with tree view and search
 * Supports both parent and child category selection
 */
export default function CategoryTreeSelect({
  value,
  onChange,
  placeholder = 'Select Category',
  showJobCounts = false,
  allowParentSelection = true,
  rootOnly = false,
  categories = [],
  className = '',
}: CategoryTreeSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [selectedCategory, setSelectedCategory] = useState<JobCategory | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Find selected category from categories list
  useEffect(() => {
    if (value && categories.length > 0) {
      const findCategory = (cats: JobCategory[]): JobCategory | null => {
        for (const cat of cats) {
          if (cat.id === value) return cat;
          if (cat.children && cat.children.length > 0) {
            const found = findCategory(cat.children);
            if (found) return found;
          }
        }
        return null;
      };
      setSelectedCategory(findCategory(categories));
    } else {
      setSelectedCategory(null);
    }
  }, [value, categories]);

  // Filter and auto-expand categories based on search
  const { filteredCategories, matchedIds } = useMemo(() => {
    if (!searchQuery.trim()) {
      return { filteredCategories: categories, matchedIds: new Set<number>() };
    }

    const query = searchQuery.toLowerCase();
    const matched = new Set<number>();
    const parentsOfMatched = new Set<number>();

    // Find all matching categories and their parents
    const findMatches = (cats: JobCategory[], parentIds: number[] = []): JobCategory[] => {
      const results: JobCategory[] = [];

      for (const cat of cats) {
        const isMatch = cat.name.toLowerCase().includes(query);
        const childResults = cat.children ? findMatches(cat.children, [...parentIds, cat.id]) : [];
        const hasMatchingChildren = childResults.length > 0;

        if (isMatch) {
          matched.add(cat.id);
          // Mark all parents for expansion
          parentIds.forEach(pid => parentsOfMatched.add(pid));
        }

        if (isMatch || hasMatchingChildren) {
          results.push({
            ...cat,
            children: hasMatchingChildren ? childResults : cat.children
          });

          if (hasMatchingChildren) {
            parentsOfMatched.add(cat.id);
          }
        }
      }

      return results;
    };

    const filtered = findMatches(categories);
    return { filteredCategories: filtered, matchedIds: matched };
  }, [categories, searchQuery]);

  // Auto-expand parents of matched items when searching
  useEffect(() => {
    if (searchQuery.trim() && matchedIds.size > 0) {
      setExpandedIds(prev => {
        const newExpanded = new Set(prev);
        // Expand all parents of matched items
        const expandParents = (cats: JobCategory[]) => {
          for (const cat of cats) {
            if (cat.children && cat.children.length > 0) {
              const hasMatchedChild = cat.children.some(child => matchedIds.has(child.id));
              if (hasMatchedChild) {
                newExpanded.add(cat.id);
              }
              expandParents(cat.children);
            }
          }
        };
        expandParents(categories);
        return newExpanded;
      });
    }
  }, [searchQuery, matchedIds, categories]);

  const toggleExpand = (categoryId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  const handleSelect = (category: JobCategory) => {
    // Check if parent selection is allowed
    if (!allowParentSelection && category.has_children) {
      return; // Don't allow selecting parent categories
    }

    setSelectedCategory(category);
    onChange(category.id, category);
    setSearchQuery('');
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedCategory(null);
    onChange(null, null);
  };

  const highlightMatch = (text: string) => {
    if (!searchQuery.trim()) return text;
    
    const regex = new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, i) => 
      regex.test(part) ? (
        <mark key={i} className="bg-yellow-200 text-gray-900 font-medium">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  const renderCategory = (category: JobCategory, level: number = 0) => {
    const hasChildren = category.children && category.children.length > 0;
    const isExpanded = expandedIds.has(category.id);
    const isSelected = value === category.id;
    const isMatched = matchedIds.has(category.id);
    const canSelect = allowParentSelection || !hasChildren;

    return (
      <div key={category.id} className="w-full">
        <div
          className={`
            flex items-center justify-between px-3 py-2 cursor-pointer
            hover:bg-gray-100 transition-colors
            ${isSelected ? 'bg-blue-50 text-blue-600 font-medium' : ''}
            ${isMatched && searchQuery ? 'bg-yellow-50' : ''}
            ${!canSelect ? 'opacity-60 cursor-not-allowed' : ''}
          `}
          style={{ paddingLeft: `${12 + level * 20}px` }}
          onClick={() => canSelect && handleSelect(category)}
        >
          <div className="flex items-center gap-2 flex-1">
            {hasChildren && (
              <button
                onClick={(e) => toggleExpand(category.id, e)}
                className="p-1 hover:bg-gray-200 rounded"
              >
                {isExpanded ? (
                  <ChevronDownIcon className="w-4 h-4" />
                ) : (
                  <ChevronRightIcon className="w-4 h-4" />
                )}
              </button>
            )}
            {!hasChildren && <div className="w-6" />}
            
            <span className="text-sm">
              {highlightMatch(category.name)}
              {showJobCounts && category.jobs_count !== undefined && (
                <span className="ml-2 text-xs text-gray-500">
                  ({category.jobs_count_recursive || category.jobs_count})
                </span>
              )}
            </span>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="border-l border-gray-200 ml-3">
            {category.children?.map((child) => renderCategory(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`relative ${className}`}>
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`
          w-full px-3 py-2 border border-gray-300 rounded-md cursor-pointer
          bg-white hover:border-gray-400 transition-colors
          flex items-center justify-between
        `}
      >
        <span className={selectedCategory ? 'text-gray-900' : 'text-gray-500'}>
          {selectedCategory ? selectedCategory.name : placeholder}
        </span>
        <div className="flex items-center gap-2">
          {selectedCategory && (
            <button
              onClick={handleClear}
              className="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          )}
          <ChevronDownIcon
            className={`w-5 h-5 text-gray-400 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </div>
      </div>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute z-20 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-96 overflow-hidden flex flex-col">
            {/* Search Input */}
            <div className="p-2 border-b border-gray-200 sticky top-0 bg-white">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  placeholder="Search categories..."
                  className="w-full pl-9 pr-8 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  autoFocus
                />
                {searchQuery && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSearchQuery('');
                    }}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Categories List */}
            <div className="overflow-y-auto flex-1">
              {filteredCategories.length === 0 ? (
                <div className="px-3 py-4 text-sm text-gray-500 text-center">
                  {searchQuery ? `No categories match "${searchQuery}"` : 'No categories available'}
                </div>
              ) : (
                <div className="py-1">
                  {filteredCategories.map((category) => renderCategory(category))}
                  {searchQuery && (
                    <div className="px-3 py-2 text-xs text-gray-500 border-t border-gray-200">
                      Found {matchedIds.size} matching {matchedIds.size === 1 ? 'category' : 'categories'}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
