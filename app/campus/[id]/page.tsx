'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useCampusDrive } from '@/hooks/campus';
import { useSubscribeToDrive, useUnsubscribeFromDrive } from '@/hooks/campus';

export default function CampusDriveDetailPage() {
  const params = useParams();
  const driveId = params?.id as string;

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    setIsAuthenticated(!!token);
  }, []);

  const { data: drive, isLoading, error } = useCampusDrive(Number(driveId) || null);
  const subscribeMutation = useSubscribeToDrive();
  const unsubscribeMutation = useUnsubscribeFromDrive();

  const handleSubscribe = () => {
    if (!drive) return;
    if (drive.is_subscribed) {
      unsubscribeMutation.mutate(drive.id);
    } else {
      subscribeMutation.mutate(drive.id);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = url;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    }
  };

  const formatDate = (dateStr: string | null): string => {
    if (!dateStr) return 'Not specified';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const statusConfig: Record<string, { label: string; classes: string }> = {
    upcoming: {
      label: 'Upcoming',
      classes: 'bg-green-100 text-green-800 border-green-200',
    },
    ongoing: {
      label: 'Ongoing',
      classes: 'bg-blue-100 text-blue-800 border-blue-200',
    },
    completed: {
      label: 'Completed',
      classes: 'bg-gray-100 text-gray-600 border-gray-200',
    },
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="animate-pulse">
            {/* Breadcrumb skeleton */}
            <div className="h-4 w-48 bg-gray-200 rounded mb-6" />

            {/* Card skeleton */}
            <div className="bg-white border border-gray-200 rounded-[var(--radius)] p-6">
              <div className="flex justify-between items-start mb-6">
                <div className="space-y-2">
                  <div className="h-6 w-20 bg-gray-200 rounded-[var(--radius-sm)]" />
                  <div className="h-8 w-72 bg-gray-200 rounded" />
                  <div className="h-5 w-48 bg-gray-200 rounded" />
                </div>
                <div className="h-10 w-32 bg-gray-200 rounded-[var(--radius-sm)]" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i}>
                    <div className="h-4 w-24 bg-gray-200 rounded mb-2" />
                    <div className="h-5 w-48 bg-gray-200 rounded" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (!isLoading && (!drive || error)) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <Link
            href="/campus"
            className="inline-flex items-center gap-1.5 text-sm text-teal-600 hover:text-teal-700 mb-6 font-medium"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Campus Drives
          </Link>

          <div className="bg-red-50 border border-red-200 rounded-[var(--radius)] p-8 text-center">
            <svg className="w-16 h-16 text-red-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <h2 className="text-xl font-semibold text-red-800 mb-2">Drive Not Found</h2>
            <p className="text-red-600 text-sm mb-2">
              {error || 'The campus drive you are looking for does not exist or has been removed.'}
            </p>
            <p className="text-red-500 text-sm mb-6">It may have expired or the URL might be incorrect.</p>
            <Link
              href="/campus"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-100 text-red-700 rounded-[var(--radius-sm)] hover:bg-red-200 transition-colors font-medium text-sm"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Browse All Drives
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const statusInfo = statusConfig[drive.status] || statusConfig.upcoming;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Back link */}
        <Link
          href="/campus"
          className="inline-flex items-center gap-1.5 text-sm text-teal-600 hover:text-teal-700 mb-6 font-medium transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Campus Drives
        </Link>

        {/* Main card */}
        <div className="bg-white border border-gray-200 rounded-[var(--radius)] overflow-hidden">
          {/* Header section */}
          <div className="p-6 pb-4 border-b border-gray-100">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className={`px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-medium border ${statusInfo.classes}`}
                  >
                    {statusInfo.label}
                  </span>
                  {drive.is_subscribed && (
                    <span className="inline-flex items-center gap-1 text-xs text-teal-600 font-medium bg-teal-50 px-2 py-1 rounded-[var(--radius-sm)]">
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
                <h1 className="text-2xl font-bold text-gray-900 mb-1">
                  {drive.college?.name || 'Unknown College'}
                </h1>
                <p className="text-teal-600 font-medium text-lg">{drive.company_name}</p>
                {drive.college && (
                  <p className="text-sm text-gray-500 mt-1">
                    {[drive.college.city, drive.college.state].filter(Boolean).join(', ')}
                    {drive.college.city && `, ${drive.college.country || 'India'}`}
                  </p>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                  {isAuthenticated && (
                    <button
                      onClick={handleSubscribe}
                      disabled={subscribeMutation.isPending || unsubscribeMutation.isPending}
                      className={`px-5 py-2.5 text-sm font-medium rounded-[var(--radius-sm)] transition-colors disabled:opacity-60 ${
                        drive.is_subscribed
                          ? 'border border-red-200 text-red-600 hover:bg-red-50'
                          : 'bg-teal-600 text-white hover:bg-teal-700'
                      }`}
                    >
                      {subscribeMutation.isPending || unsubscribeMutation.isPending
                        ? 'Please wait...'
                        : drive.is_subscribed
                        ? 'Unsubscribe'
                        : 'Subscribe for Alerts'}
                    </button>
                  )}
                <button
                  onClick={handleShare}
                  className="px-5 py-2.5 text-sm font-medium border border-gray-200 text-gray-600 rounded-[var(--radius-sm)] hover:bg-gray-50 transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                    />
                  </svg>
                  {shareCopied ? 'Copied!' : 'Share'}
                </button>
              </div>
            </div>
          </div>

          {/* Details grid */}
          <div className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Drive Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Dates */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Drive Date</h3>
                <p className="text-gray-900">
                  {formatDate(drive.drive_date)}
                  {drive.drive_end_date && (
                    <> – {formatDate(drive.drive_end_date)}</>
                  )}
                </p>
              </div>

              {/* Status */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Status</h3>
                <p className="text-gray-900 capitalize">{drive.status}</p>
              </div>

              {/* Company */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Company</h3>
                <p className="text-gray-900 font-medium">{drive.company_name}</p>
              </div>

              {/* College */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">College</h3>
                <p className="text-gray-900">{drive.college?.name || 'N/A'}</p>
                {(drive.college?.city || drive.college?.state) && (
                  <p className="text-sm text-gray-500">
                    {[drive.college?.city, drive.college?.state].filter(Boolean).join(', ')}
                  </p>
                )}
              </div>

              {/* Roles */}
              <div className="md:col-span-2">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Roles Hiring</h3>
                {drive.roles_hiring && drive.roles_hiring.length > 0 ? (
                  <div className="flex flex-wrap gap-2 mt-1">
                    {drive.roles_hiring.map((role, i) => (
                      <span
                        key={i}
                        className="px-3 py-1 bg-gray-100 text-gray-700 rounded-[var(--radius-sm)] text-sm"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">Not specified</p>
                )}
              </div>

              {/* Eligibility */}
              <div className="md:col-span-2">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                  Eligibility Criteria
                </h3>
                {drive.eligibility_criteria ? (
                  <p className="text-gray-900 text-sm whitespace-pre-wrap">{drive.eligibility_criteria}</p>
                ) : (
                  <p className="text-gray-500 text-sm">Not specified</p>
                )}
              </div>

              {/* Package */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Package Details</h3>
                <p className="text-gray-900 font-medium text-green-700">
                  {drive.package_details || 'Not disclosed'}
                </p>
              </div>

              {/* Discovered Date */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Listed On</h3>
                <p className="text-gray-900">
                  {drive.discovered_at ? formatDate(drive.discovered_at) : formatDate(drive.created_at)}
                </p>
              </div>
            </div>

            {/* Links section */}
            {(drive.registration_link || drive.source_url) && (
              <div className="mt-6 pt-6 border-t border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Links</h2>
                <div className="flex flex-wrap gap-3">
                  {drive.registration_link && (
                    <a
                      href={drive.registration_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 text-white text-sm rounded-[var(--radius-sm)] hover:bg-teal-700 transition-colors font-medium"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                        />
                      </svg>
                      Apply Now
                    </a>
                  )}
                  {drive.source_url && (
                    <a
                      href={drive.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 border border-gray-200 text-gray-600 text-sm rounded-[var(--radius-sm)] hover:bg-gray-50 transition-colors font-medium"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                        />
                      </svg>
                      View Source
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
