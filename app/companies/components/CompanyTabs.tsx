'use client';

import React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Info, Briefcase, Star } from 'lucide-react';

interface CompanyTabsProps {
  activeTab: string;
  jobsCount: number;
  reviewsCount?: number;
}

/**
 * Client component for company profile tabs
 * Navigates via URL search params (?tab=about|jobs|reviews)
 */
export function CompanyTabs({
  activeTab,
  jobsCount,
  reviewsCount = 0,
}: CompanyTabsProps) {
  const router = useRouter();
  const pathname = usePathname();

  const handleTabChange = (tab: string) => {
    const params = new URLSearchParams(window.location.search);
    if (tab === 'about') {
      params.delete('tab');
    } else {
      params.set('tab', tab);
    }
    const qs = params.toString();
    router.push(`${pathname}${qs ? `?${qs}` : ''}`);
  };
  const tabs = [
    { 
      id: 'about', 
      label: 'About', 
      icon: Info,
      count: null 
    },
    { 
      id: 'jobs', 
      label: 'Jobs', 
      icon: Briefcase,
      count: jobsCount 
    },
    { 
      id: 'reviews', 
      label: 'Reviews', 
      icon: Star,
      count: reviewsCount 
    },
  ];

  return (
    <div className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 sticky top-0 z-10">
      <nav className="flex space-x-4 sm:space-x-8 px-4 sm:px-6 overflow-x-auto scrollbar-hide">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`
                flex items-center gap-2 py-4 px-2 border-b-2 font-medium text-sm
                transition-colors whitespace-nowrap min-h-[44px]
                ${
                  isActive
                    ? 'border-teal-500 text-teal-600 dark:text-teal-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                }
              `}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.count !== null && tab.count > 0 && (
                <span className={`
                  ml-1 sm:ml-2 py-0.5 px-2 rounded-full text-xs font-bold
                  ${
                    isActive
                      ? 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200'
                      : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                  }
                `}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
