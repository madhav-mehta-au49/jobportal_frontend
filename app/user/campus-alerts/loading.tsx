import React from 'react';

export default function CampusAlertsLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="h-8 bg-gray-200 rounded w-64 mb-6 animate-pulse" />

      {/* Toggle Skeleton */}
      <div className="bg-white border border-gray-200 rounded-[var(--radius)] p-6 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <div className="h-5 bg-gray-200 rounded w-48 mb-2 animate-pulse" />
            <div className="h-4 bg-gray-200 rounded w-96 animate-pulse" />
          </div>
          <div className="h-6 w-11 bg-gray-200 rounded-full animate-pulse" />
        </div>
      </div>

      {/* Subscriptions List Skeleton */}
      <div className="bg-white border border-gray-200 rounded-[var(--radius)] p-6">
        <div className="h-5 bg-gray-200 rounded w-48 mb-4 animate-pulse" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 border border-gray-100 rounded-[var(--radius-sm)]">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2 animate-pulse" />
              <div className="h-3 bg-gray-200 rounded w-1/2 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
