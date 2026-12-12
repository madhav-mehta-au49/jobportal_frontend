'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { College } from '@/types/campus';
import { fetchColleges } from '@/app/services/campus/campusApi';

export interface CollegeAutocompleteProps {
  value: string;
  onChange: (value: string, college?: College) => void;
  placeholder?: string;
}

export default function CollegeAutocomplete({
  value,
  onChange,
  placeholder = 'Search colleges...',
}: CollegeAutocompleteProps) {
  const [query, setQuery] = useState(value);
  const [colleges, setColleges] = useState<College[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  // Sync when parent changes value externally
  useEffect(() => {
    setQuery(value);
  }, [value]);

  const doFetch = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (trimmed.length < 2) {
      setColleges([]);
      setIsOpen(false);
      return;
    }
    setLoading(true);
    try {
      const results = await fetchColleges(trimmed);
      setColleges(results.slice(0, 8));
      setIsOpen(true);
    } catch {
      setColleges([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const debouncedFetch = useCallback(
    (q: string) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => doFetch(q), 250);
    },
    [doFetch]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    onChange(val, undefined);
    setHighlightedIndex(-1);
    debouncedFetch(val);
  };

  const handleFocus = () => {
    if (query.trim().length >= 2) {
      doFetch(query);
    }
  };

  const handleSelect = (college: College) => {
    setQuery(college.name);
    onChange(college.name, college);
    setIsOpen(false);
    setHighlightedIndex(-1);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev < colleges.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : colleges.length - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < colleges.length) {
          handleSelect(colleges[highlightedIndex]!);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setHighlightedIndex(-1);
        break;
    }
  };

  // Click outside closes dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const showEmptyState = isOpen && colleges.length === 0 && !loading && query.trim().length >= 2;

  return (
    <div ref={containerRef} className="relative">
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={handleInputChange}
        onFocus={handleFocus}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 transition-colors"
        autoComplete="off"
        role="combobox"
        aria-expanded={isOpen}
        aria-autocomplete="list"
      />

      {/* Loading spinner */}
      {loading && (
        <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
          <svg
            className="animate-spin h-4 w-4 text-teal-500"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        </div>
      )}

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-[var(--radius-sm)] shadow-lg max-h-60 overflow-auto">
          {showEmptyState ? (
            <div className="px-3 py-3 text-sm text-gray-400 text-center">No colleges found</div>
          ) : (
            colleges.map((college, index) => (
              <button
                key={college.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault(); // prevent blur before click
                  handleSelect(college);
                }}
                className={`w-full text-left px-3 py-2 text-sm transition-colors ${
                  index === highlightedIndex
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span className="font-medium">{college.name}</span>
                {(college.city || college.state) && (
                  <span className="text-gray-400 ml-1">
                    &mdash; {[college.city, college.state].filter(Boolean).join(', ')}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
