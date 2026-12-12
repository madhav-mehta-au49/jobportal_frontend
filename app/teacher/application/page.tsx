'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { GraduationCap } from 'lucide-react';
import { teacherApi } from '@/services/lms';
import { useAuth } from '@/app/contexts/AuthContext';
import type { ApiError, LmsTeacherApplication } from '@/types/lms';
import { StatusBadge, LoadingBlock, btnPrimary, formatDate } from '../_shared';

export default function TeacherApplicationPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [application, setApplication] = useState<LmsTeacherApplication | null | undefined>(undefined);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) return;
    teacherApi
      .getApplication()
      .then((res) => {
        if (active) setApplication(res);
      })
      .catch((err) => {
        if (active) setError(err as ApiError);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  if (authLoading || (isAuthenticated && application === undefined && !error)) {
    return (
      <PageShell>
        <LoadingBlock label="Loading application status…" />
      </PageShell>
    );
  }

  if (!isAuthenticated) {
    return (
      <PageShell>
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-teal-100">
            <GraduationCap className="h-6 w-6 text-teal-600" />
          </div>
          <p className="text-lg font-semibold text-gray-900">Teach on JobLumin</p>
          <p className="mt-1 text-sm text-gray-600">
            Sign in to apply to become an instructor and share your expertise.
          </p>
          <Link href="/login?redirect=/teacher/application" className={`${btnPrimary} mt-6`}>
            Sign in to apply
          </Link>
          <p className="mt-4 text-sm text-gray-600">
            New to JobLumin?{" "}
            <Link href="/signup?redirect=/teacher/application" className="font-semibold text-teal-600 hover:text-teal-700">
              Create an account
            </Link>
          </p>
        </div>
      </PageShell>
    );
  }

  if (error && application === undefined) {
    return (
      <PageShell>
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-700">{error.message || 'Failed to load application'}</p>
        </div>
      </PageShell>
    );
  }

  if (application === undefined) {
    return (
      <PageShell>
        <LoadingBlock label="Loading application status…" />
      </PageShell>
    );
  }

  if (!application) {
    return (
      <PageShell>
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <p className="text-lg font-semibold text-gray-900">No application found</p>
          <p className="mt-1 text-sm text-gray-600">You haven&apos;t applied to become a teacher yet.</p>
          <Link href="/teacher/register" className={`${btnPrimary} mt-6`}>
            Apply now
          </Link>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Teacher Application</h2>
            <p className="mt-1 text-sm text-gray-600">
              Applied {formatDate(application.applied_at)}
              {application.approved_at ? ` · Approved ${formatDate(application.approved_at)}` : ''}
            </p>
          </div>
          <StatusBadge status={application.status} />
        </div>

        {application.status === 'rejected' && application.rejection_reason && (
          <div className="mt-6 rounded-md border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-700">Rejection reason</p>
            <p className="mt-1 text-sm text-red-600">{application.rejection_reason}</p>
          </div>
        )}

        <dl className="mt-6 grid gap-4 border-t border-gray-100 pt-6 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Bio</dt>
            <dd className="mt-1 text-sm text-gray-900">{application.bio || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Qualifications</dt>
            <dd className="mt-1 text-sm text-gray-900">{application.qualifications || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Expertise</dt>
            <dd className="mt-1 text-sm text-gray-900">
              {application.expertise?.length ? application.expertise.join(', ') : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">YouTube channel</dt>
            <dd className="mt-1 text-sm text-gray-900">{application.youtube_channel_id || '—'}</dd>
          </div>
        </dl>

        <div className="mt-8 border-t border-gray-100 pt-6">
          {application.status === 'approved' ? (
            <button
              type="button"
              className={btnPrimary}
              onClick={() => {
                toast.success('Welcome to your dashboard');
                router.push('/teacher');
              }}
            >
              Go to Dashboard
            </button>
          ) : application.status === 'rejected' ? (
            <Link href="/teacher/register" className={btnPrimary}>
              Re-apply
            </Link>
          ) : (
            <p className="text-sm text-gray-600">Your application is under review. We&apos;ll notify you once it&apos;s decided.</p>
          )}
        </div>
      </div>
    </PageShell>
  );
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="mx-auto max-w-2xl px-4">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-blue-600 text-white">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Teacher Application</h1>
            <p className="text-sm text-gray-600">
              <Link href="/teacher/register" className="text-teal-600 hover:underline">
                Apply
              </Link>{' '}
              ·{' '}
              <Link href="/" className="text-teal-600 hover:underline">
                Home
              </Link>
            </p>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
