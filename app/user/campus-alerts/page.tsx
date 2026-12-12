'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import CampusDriveCard from '@/components/CampusDriveCard';
import { useCampusSubscriptions, useUnsubscribeFromDrive } from '@/hooks/campus';
import { DriveSubscription } from '@/types/campus';

export default function CampusAlertsPage() {
  const router = useRouter();
  const [campusAlertsEnabled, setCampusAlertsEnabled] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [page, setPage] = useState(1);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

  // Auth gate — redirect to login if no token
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      router.push('/login?returnUrl=/user/campus-alerts');
    } else {
      setIsAuthenticated(true);
    }
  }, [router]);

  const { data, isLoading, error, refetch } = useCampusSubscriptions(page);
  const unsubscribeMutation = useUnsubscribeFromDrive();

  const subscriptions = (data?.data ?? []) as DriveSubscription[];
  const totalPages = data?.meta?.last_page ?? 1;

  // Fetch user's campus alerts preference
  useEffect(() => {
    if (!isAuthenticated) return;
    const token = localStorage.getItem('auth_token');
    if (!token) return;
    fetch(`${baseUrl}/user`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const userData = data?.data || data?.user || data;
        if (userData) setCampusAlertsEnabled(!!userData.campus_alerts_enabled);
      })
      .catch(() => {});
  }, [isAuthenticated, baseUrl]);

  // Toggle campus alerts preference
  const toggleCampusAlerts = async () => {
    const token = localStorage.getItem('auth_token');
    if (!token) return;
    setUpdating(true);
    try {
      const response = await fetch(`${baseUrl}/user`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ campus_alerts_enabled: !campusAlertsEnabled }),
      });
      if (response.ok) {
        const next = !campusAlertsEnabled;
        setCampusAlertsEnabled(next);
        toast.success(`Campus alerts ${next ? 'enabled' : 'disabled'} successfully`);
      }
    } catch {
      toast.error('Failed to update preference');
    } finally {
      setUpdating(false);
    }
  };

  // Unsubscribe from a drive using mutation
  const handleUnsubscribe = (driveId: number) => {
    unsubscribeMutation.mutate(driveId, {
      onSuccess: () => {
        toast.success('Unsubscribed successfully');
      },
      onError: () => {
        toast.error('Failed to unsubscribe');
      },
    });
  };

  if (!isAuthenticated) {
    return null; // redirecting via useRouter
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My Campus Drive Subscriptions</h1>
          <p className="text-gray-500 mt-2 max-w-2xl">
            Manage your campus drive subscriptions and alert preferences. Unsubscribe from drives
            you&apos;re no longer interested in.
          </p>
        </div>

        {/* Error state */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-[var(--radius)] p-6 text-center">
            <p className="text-red-700 font-medium mb-1">Unable to load subscriptions</p>
            <p className="text-red-500 text-sm mb-4">{error instanceof Error ? error.message : 'Failed to load subscriptions'}</p>
            <button
              onClick={() => refetch()}
              className="px-4 py-2 bg-red-100 text-red-700 text-sm rounded-[var(--radius-sm)] hover:bg-red-200 transition-colors font-medium"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Alerts Toggle */}
        <div className="bg-white border border-gray-200 rounded-[var(--radius)] p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-gray-900">Enable Campus Drive Alerts</h2>
              <p className="text-sm text-gray-500 mt-1">
                Receive notifications when new campus drives matching your education background are
                discovered.
              </p>
            </div>
            <button
              onClick={toggleCampusAlerts}
              disabled={updating}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                campusAlertsEnabled ? 'bg-teal-600' : 'bg-gray-300'
              } ${updating ? 'opacity-50' : ''}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  campusAlertsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Subscriptions */}
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          Your Subscriptions{!isLoading ? ` (${subscriptions.length})` : ''}
        </h2>

        {/* Loading skeleton */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="border border-gray-200 rounded-[var(--radius)] p-4 animate-pulse bg-white">
                <div className="flex justify-between items-start mb-3">
                  <div className="h-5 w-20 bg-gray-200 rounded-[var(--radius-sm)]" />
                  <div className="h-4 w-24 bg-gray-200 rounded-[var(--radius-sm)]" />
                </div>
                <div className="h-5 bg-gray-200 rounded w-3/4 mb-2" />
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-3" />
                <div className="h-4 bg-gray-200 rounded w-2/3 mb-2" />
                <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
                <div className="h-8 bg-gray-200 rounded-[var(--radius-sm)] mt-3" />
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !error && subscriptions.length === 0 && (
          <div className="text-center py-16 bg-white border border-gray-200 rounded-[var(--radius)]">
            <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
            <p className="text-gray-400 text-lg font-medium">You haven&apos;t subscribed to any campus drives yet</p>
            <p className="text-gray-400 text-sm mt-1">
              Browse upcoming drives and subscribe to get notified about placement opportunities.
            </p>
            <Link
              href="/campus"
              className="inline-block mt-4 px-6 py-2 bg-teal-600 text-white text-sm font-medium rounded-[var(--radius-sm)] hover:bg-teal-700 transition-colors"
            >
              Browse Campus Drives
            </Link>
          </div>
        )}

        {/* Subscriptions grid */}
        {!isLoading && !error && subscriptions.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {subscriptions.map((sub) => (
                <CampusDriveCard
                  key={sub.id}
                  drive={{
                    ...(sub.campus_drive || {
                      id: sub.campus_drive_id,
                      college_id: 0,
                      company_name: 'Unknown',
                      status: 'upcoming' as const,
                      created_at: '',
                      updated_at: '',
                    }),
                    is_subscribed: true,
                    subscription_id: sub.id,
                  }}
                  isAuthenticated={true}
                  onUnsubscribe={handleUnsubscribe}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-3 mt-8">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm disabled:opacity-50 hover:bg-gray-50 transition-colors bg-white font-medium"
                >
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Previous
                  </span>
                </button>
                <span className="text-sm text-gray-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm disabled:opacity-50 hover:bg-gray-50 transition-colors bg-white font-medium"
                >
                  <span className="flex items-center gap-1">
                    Next
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
