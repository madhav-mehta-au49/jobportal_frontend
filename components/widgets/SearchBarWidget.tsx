"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { logger } from '@/app/lib/logger';
import { Search, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SearchBarWidgetProps {
  /** Placeholder text for the search input */
  placeholder?: string;
  /** Initial search value */
  initialValue?: string;
  /** Callback function called when search is triggered */
  onSearch?: (searchQuery: string) => void;
  /** Callback function called on every input change (debounced) */
  onChange?: (value: string) => void;
  /** Debounce delay in milliseconds */
  debounceDelay?: number;
  /** Minimum characters required before triggering search */
  minSearchLength?: number;
  /** Whether to show loading indicator */
  isLoading?: boolean;
  /** Whether the search bar is disabled */
  disabled?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Whether to show clear button */
  showClearButton?: boolean;
  /** Whether to trigger search on Enter key */
  searchOnEnter?: boolean;
  /** Whether to auto-focus the input */
  autoFocus?: boolean;
  /** Custom icon component */
  icon?: React.ReactNode;
  /** Size variant */
  size?: "sm" | "md" | "lg";
  /** Style variant */
  variant?: "default" | "outline" | "ghost";
}

/**
 * SearchBarWidget - A reusable, performant search input component with debounce logic
 * 
 * Features:
 * - Debounced search to prevent excessive API calls
 * - Minimum character length validation
 * - Loading states and visual feedback
 * - Mobile responsive design (6.94 inch optimized)
 * - Customizable appearance and behavior
 * - Accessibility support
 */
export const SearchBarWidget: React.FC<SearchBarWidgetProps> = ({
  placeholder = "Search jobs...",
  initialValue = "",
  onSearch,
  onChange,
  debounceDelay = 500,
  minSearchLength = 3,
  isLoading = false,
  disabled = false,
  className = "",
  showClearButton = true,
  searchOnEnter = true,
  autoFocus = false,
  icon,
  size = "md",
  variant = "default"
}) => {
  const [searchValue, setSearchValue] = useState(initialValue);
  const [isFocused, setIsFocused] = useState(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchCountRef = useRef(0);

  // Debounced search handler
  const debouncedSearch = useCallback(
    (value: string) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        const trimmedValue = value.trim();
        
        // Only trigger search if value meets minimum length or is empty (for clearing)
        if (trimmedValue.length === 0 || trimmedValue.length >= minSearchLength) {
          searchCountRef.current += 1;
          onSearch?.(trimmedValue);
          onChange?.(trimmedValue);
          
          // Analytics/debugging info
          if (process.env.NODE_ENV === 'development') {
            logger.debug(`SearchBarWidget: Search triggered (#${searchCountRef.current}) - "${trimmedValue}"`);
          }
        }
      }, debounceDelay);
    },
    [onSearch, onChange, debounceDelay, minSearchLength]
  );

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    debouncedSearch(value);
  };

  // Handle clear button click
  const handleClear = () => {
    setSearchValue("");
    debouncedSearch("");
    inputRef.current?.focus();
  };

  // Handle Enter key press
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchOnEnter) {
      e.preventDefault();
      const trimmedValue = searchValue.trim();
      if (trimmedValue.length >= minSearchLength) {
        // Clear debounce timer and trigger immediate search
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }
        onSearch?.(trimmedValue);
      }
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // Auto-focus effect
  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  // Update internal state when initialValue changes
  useEffect(() => {
    setSearchValue(initialValue);
  }, [initialValue]);

  // Size classes
  const sizeClasses = {
    sm: "h-8 px-3 text-sm",
    md: "h-10 px-4 text-base",
    lg: "h-12 px-5 text-lg"
  };

  // Variant classes
  const variantClasses = {
    default: "bg-white border-gray-300 focus:border-teal-500 focus:ring-teal-500",
    outline: "bg-transparent border-gray-300 focus:border-teal-500 focus:ring-teal-500",
    ghost: "bg-gray-50 border-transparent focus:bg-white focus:border-teal-500 focus:ring-teal-500"
  };

  // Icon size based on size variant
  const iconSize = {
    sm: 16,
    md: 20,
    lg: 24
  };

  // Show helper text for minimum length requirement
  const showMinLengthHelper = searchValue.length > 0 && searchValue.length < minSearchLength;

  return (
    <div className={cn("relative w-full", className)}>
      {/* Search Input Container */}
      <div
        className={cn(
          "relative flex items-center w-full rounded-md border transition-all duration-200",
          sizeClasses[size],
          variantClasses[variant],
          isFocused && "ring-2 ring-opacity-20",
          disabled && "opacity-50 cursor-not-allowed bg-gray-100",
          className
        )}
      >
        {/* Search Icon or Custom Icon */}
        <div className="flex items-center justify-center text-gray-400 mr-3">
          {isLoading ? (
            <Loader2 className="animate-spin" size={iconSize[size]} />
          ) : (
            icon || <Search size={iconSize[size]} />
          )}
        </div>

        {/* Search Input */}
        <input
          ref={inputRef}
          type="text"
          value={searchValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          disabled={disabled}
          className="flex-1 bg-transparent border-none outline-none placeholder-gray-500 text-gray-900"
          aria-label="Search input"
          aria-describedby={showMinLengthHelper ? "search-helper" : undefined}
        />

        {/* Clear Button */}
        {showClearButton && searchValue && !isLoading && (
          <button
            type="button"
            onClick={handleClear}
            disabled={disabled}
            className="flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors duration-200 ml-2"
            aria-label="Clear search"
          >
            <X size={iconSize[size] - 4} />
          </button>
        )}
      </div>

      {/* Helper Text */}
      {showMinLengthHelper && (
        <div
          id="search-helper"
          className="mt-1 text-xs text-gray-500"
          role="status"
          aria-live="polite"
        >
          Type at least {minSearchLength} characters to search
        </div>
      )}

      {/* Search Status Indicator (Development only) */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mt-1 text-xs text-gray-400 font-mono">
          Searches: {searchCountRef.current} | Debounce: {debounceDelay}ms | Min: {minSearchLength} chars
        </div>
      )}
    </div>
  );
};

// Default export
export default SearchBarWidget;
