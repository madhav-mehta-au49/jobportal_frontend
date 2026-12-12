'use client';

import React from 'react';
import Link from 'next/link';
import { CampusDrive } from '@/types/campus';

interface CampusDriveCardProps {
  drive: CampusDrive;
  isAuthenticated?: boolean;
  onSubscribe?: (driveId: number) => void;
  onUnsubscribe?: (driveId: number) => void;
}

export default function CampusDriveCard({
  drive,
  isAuthenticated = false,
  onSubscribe,
  onUnsubscribe,
}: CampusDriveCardProps) {
  const statusColors: Record<string, string> = {
    upcoming: 'bg-green-100 text-green-800 border-green-200',
    ongoing: 'bg-blue-100 text-blue-800 border-blue-200',
    completed: 'bg-gray-100 text-gray-600 border-gray-200',
  };

  const formatDate = (dateStr: string | null): string => {
    if (!dateStr) return 'TBD';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="border border-gray-200 rounded-[var(--radius)] p-4 hover:shadow-md transition-shadow bg-white flex flex-col">
      {/* Status Badge + Subscribe indicator */}
      <div className="flex justify-between items-start mb-3">
        <span
          className={`px-2 py-1 rounded-[var(--radius-sm)] text-xs font-medium border ${
            statusColors[drive.status] || statusColors.upcoming
          }`}
        >
          {drive.status.charAt(0).toUpperCase() + drive.status.slice(1)}
        </span>
        {drive.is_subscribed && (
          <span className="text-xs text-teal-600 font-medium flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
            Subscribed
          </span>
        )}
      </div>

      {/* College + Company */}
      <Link href={`/campus/${drive.id}`} className="block group">
        <h3 className="font-semibold text-gray-900 text-lg mb-1 group-hover:text-teal-600 transition-colors">
          {drive.college?.name || 'Unknown College'}
        </h3>
        <p className="text-teal-600 font-medium text-sm mb-2">{drive.company_name}</p>
      </Link>

      {/* Drive Date */}
      <div className="flex items-center gap-1.5 text-sm text-gray-500 mb-2">
        <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <span>
          <span className="font-medium">Date:</span>{' '}
          {formatDate(drive.drive_date)}
          {drive.drive_end_date && ` - ${formatDate(drive.drive_end_date)}`}
        </span>
      </div>

      {/* Roles */}
      {drive.roles_hiring && drive.roles_hiring.length > 0 && (
        <div className="mb-2">
          <p className="text-xs text-gray-500 font-medium mb-1">Roles:</p>
          <div className="flex flex-wrap gap-1">
            {drive.roles_hiring.slice(0, 3).map((role, i) => (
              <span
                key={i}
                className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-[var(--radius-sm)] text-xs"
              >
                {role}
              </span>
            ))}
            {drive.roles_hiring.length > 3 && (
              <span className="text-xs text-gray-400">
                +{drive.roles_hiring.length - 3} more
              </span>
            )}
          </div>
        </div>
      )}

      {/* Package */}
      {drive.package_details && (
        <div className="flex items-center gap-1.5 text-sm text-gray-700 mb-3">
          <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span>
            <span className="font-medium">Package:</span> {drive.package_details}
          </span>
        </div>
      )}

      {/* Eligibility snippet */}
      {drive.eligibility_criteria && (
        <div className="flex items-start gap-1.5 text-sm text-gray-500 mb-3">
          <svg className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span className="truncate">{drive.eligibility_criteria}</span>
        </div>
      )}

      {/* Spacer to push button to bottom */}
      <div className="flex-1" />

      {/* Subscribe Button */}
      {isAuthenticated && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          {drive.is_subscribed ? (
            <button
              onClick={() => onUnsubscribe?.(drive.id)}
              className="w-full text-sm text-red-600 hover:text-red-700 font-medium py-1.5 px-3 border border-red-200 rounded-[var(--radius-sm)] hover:bg-red-50 transition-colors"
            >
              Unsubscribe
            </button>
          ) : (
            <button
              onClick={() => onSubscribe?.(drive.id)}
              className="w-full text-sm text-white bg-teal-600 hover:bg-teal-700 font-medium py-1.5 px-3 rounded-[var(--radius-sm)] transition-colors"
            >
              Get Alert
            </button>
          )}
        </div>
      )}
    </div>
  );
}
