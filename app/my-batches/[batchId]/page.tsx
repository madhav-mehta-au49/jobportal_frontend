'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { Calendar, CalendarDays } from 'lucide-react';
import { useAuth } from '@/app/contexts/AuthContext';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import Breadcrumb from '@/components/Breadcrumb';
import { studentApi } from '@/services/lms';
import type { LmsSession, LmsStudentBatch } from '@/types/lms';
import SessionList from '@/components/lms/SessionList';
import { SectionLoading } from '@/components/LoadingStates';
import { logger } from '@/app/lib/logger';

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function PageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-teal-600" />
        <p className="text-gray-600">Loading your batch...</p>
      </div>
    </div>
  );
}

export default function MyBatchPage() {
  const params = useParams();
  const batchId = Number(params?.batchId);
  const router = useRouter();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [batch, setBatch] = useState<LmsStudentBatch | null>(null);
  const [sessions, setSessions] = useState<LmsSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attendedIds, setAttendedIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated || !Number.isFinite(batchId)) return;
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([studentApi.getMyBatches(), studentApi.getBatchSessions(batchId)])
      .then(([batches, sess]) => {
        if (!active) return;
        const found = batches.find((b) => b.batch.id === batchId);
        if (!found) {
          setError('Batch not found.');
          return;
        }
        setBatch(found);
        setSessions(sess);
      })
      .catch((err) => {
        if (!active) return;
        logger.error('Batch load failed:', err);
        setError((err as { message?: string })?.message ?? 'Failed to load batch.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [batchId, isAuthenticated]);

  const handleJoin = useCallback(
    async (session: LmsSession) => {
      try {
        const res = await studentApi.joinSession(batchId, session.id);
        if (res.attended) {
          setAttendedIds((prev) => new Set(prev).add(session.id));
        }
        toast.success('Attendance recorded. Opening session…');
      } catch (err) {
        logger.error('Join failed:', err);
        toast.error((err as { message?: string })?.message ?? 'Could not open session.');
      }
    },
    [batchId]
  );

  if (isAuthLoading || !isAuthenticated) {
    return <PageSpinner />;
  }

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <div className="min-h-screen bg-gray-50">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          <Breadcrumb
            className="mb-4"
            items={[
              { name: 'My Courses', href: '/my-courses' },
              { name: batch?.batch.title ?? 'Live Sessions', current: true },
            ]}
          />

          {loading ? (
            <SectionLoading message="Loading batch..." />
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
              <p className="text-sm text-red-700">{error}</p>
              <a
                href="/my-courses"
                className="mt-3 inline-block text-sm font-semibold text-teal-700 hover:underline"
              >
                Back to My Courses
              </a>
            </div>
          ) : batch ? (
            <>
              <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium capitalize text-teal-700">
                        {batch.batch.status}
                      </span>
                      <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium capitalize text-gray-600">
                        {batch.course.type}
                      </span>
                    </div>
                    <h1 className="mt-2 text-2xl font-bold text-gray-900">{batch.batch.title}</h1>
                    <a
                      href={`/courses/${batch.course.slug}`}
                      className="mt-1 block text-sm text-teal-700 hover:underline"
                    >
                      {batch.course.title}
                    </a>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CalendarDays className="h-4 w-4 text-teal-600" aria-hidden="true" />
                    <span>
                      {formatDate(batch.batch.start_date)} – {formatDate(batch.batch.end_date)}
                    </span>
                  </div>
                </div>
              </div>

              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-gray-900">
                <Calendar className="h-5 w-5 text-teal-600" aria-hidden="true" />
                Sessions
              </h2>
              <SessionList
                sessions={sessions}
                onJoin={handleJoin}
                attendedIds={attendedIds}
              />
            </>
          ) : null}
        </div>
      </div>

      <Footer />
    </>
  );
}
