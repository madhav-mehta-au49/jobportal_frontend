'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Plus, ChevronDown, ChevronRight, Trash2, Radio, Video } from 'lucide-react';
import TeacherLayout from '@/components/lms/TeacherLayout';
import Breadcrumb from '@/components/Breadcrumb';
import { useTeacherCourse } from '@/hooks/useTeacherCourses';
import { teacherApi } from '@/services/lms';
import type {
  ApiError,
  LmsBatch,
  LmsSession,
  LmsStreamSessionResult,
  LmsSessionInput,
} from '@/types/lms';
import {
  ErrorNote,
  StatusBadge,
  btnPrimary,
  btnSecondary,
  btnDanger,
  inputClass,
  labelClass,
  formatDateTime,
  LoadingBlock,
} from '../../../_shared';

interface BatchForm {
  title: string;
  start_date: string;
  end_date: string;
  capacity: string;
}

interface SessionForm {
  title: string;
  scheduled_at: string;
  duration_minutes: string;
  session_kind: 'meet' | 'stream';
}

const emptyBatchForm: BatchForm = { title: '', start_date: '', end_date: '', capacity: '50' };
const emptySessionForm: SessionForm = { title: '', scheduled_at: '', duration_minutes: '60', session_kind: 'meet' };

export default function LiveCoursePage() {
  const params = useParams();
  const courseId = Number(Array.isArray(params.id) ? params.id[0] : params.id);

  const { course, loading: courseLoading } = useTeacherCourse(courseId);
  const [batches, setBatches] = useState<LmsBatch[]>([]);
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [batchesError, setBatchesError] = useState<ApiError | null>(null);

  const [expandedBatchId, setExpandedBatchId] = useState<number | null>(null);
  const [sessionsByBatch, setSessionsByBatch] = useState<Record<number, LmsSession[]>>({});
  const [sessionsLoading, setSessionsLoading] = useState<number | null>(null);

  const [batchForm, setBatchForm] = useState<BatchForm>(emptyBatchForm);
  const [sessionForm, setSessionForm] = useState<SessionForm>(emptySessionForm);
  const [streamResult, setStreamResult] = useState<{ streamKey: string; watchUrl: string | null } | null>(null);
  const [submittingBatch, setSubmittingBatch] = useState(false);
  const [submittingSession, setSubmittingSession] = useState(false);

  const loadBatches = useCallback(async () => {
    setLoadingBatches(true);
    setBatchesError(null);
    try {
      setBatches(await teacherApi.getBatches(courseId));
    } catch (err) {
      setBatchesError(err as ApiError);
    } finally {
      setLoadingBatches(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  const loadSessions = async (batchId: number) => {
    setSessionsLoading(batchId);
    try {
      const sessions = await teacherApi.getTeacherSessions(batchId);
      setSessionsByBatch((prev) => ({ ...prev, [batchId]: sessions }));
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load sessions');
    } finally {
      setSessionsLoading(null);
    }
  };

  const toggleBatch = (batch: LmsBatch) => {
    if (expandedBatchId === batch.id) {
      setExpandedBatchId(null);
      return;
    }
    setExpandedBatchId(batch.id);
    if (!sessionsByBatch[batch.id]) loadSessions(batch.id);
  };

  const createBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingBatch(true);
    try {
      await teacherApi.createBatch(courseId, {
        title: batchForm.title,
        start_date: batchForm.start_date || undefined,
        end_date: batchForm.end_date || undefined,
        capacity: Number(batchForm.capacity) || 50,
      });
      toast.success('Batch created');
      setBatchForm(emptyBatchForm);
      await loadBatches();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to create batch');
    } finally {
      setSubmittingBatch(false);
    }
  };

  const deleteBatch = async (batch: LmsBatch) => {
    if (!window.confirm(`Delete batch "${batch.title}"?`)) return;
    try {
      await teacherApi.deleteBatch(courseId, batch.id);
      toast.success('Batch deleted');
      if (expandedBatchId === batch.id) setExpandedBatchId(null);
      await loadBatches();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to delete batch');
    }
  };

  const createSession = async (e: React.FormEvent, kind?: 'meet' | 'stream') => {
    e.preventDefault();
    const batch = batches.find((b) => b.id === expandedBatchId);
    if (!batch) return;
    const sessionKind = kind ?? sessionForm.session_kind;
    const body: LmsSessionInput = {
      title: sessionForm.title,
      scheduled_at: new Date(sessionForm.scheduled_at).toISOString(),
      duration_minutes: Number(sessionForm.duration_minutes) || 60,
      session_kind: sessionKind,
    };

    if (sessionKind === 'stream') {
      setSubmittingSession(true);
      try {
        const result = (await teacherApi.createSession(batch.id, body)) as LmsStreamSessionResult;
        setStreamResult({ streamKey: result.stream_key, watchUrl: result.watch_url ?? null });
        toast.success('Stream session created');
        setSessionForm(emptySessionForm);
        await loadSessions(batch.id);
      } catch (err) {
        toast.error((err as ApiError).message || 'Failed to create stream session');
      } finally {
        setSubmittingSession(false);
      }
      return;
    }

    setSubmittingSession(true);
    try {
      await teacherApi.createSession(batch.id, body);
      toast.success('Session created');
      setSessionForm(emptySessionForm);
      await loadSessions(batch.id);
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to create session');
    } finally {
      setSubmittingSession(false);
    }
  };

  const deleteSession = async (batchId: number, session: LmsSession) => {
    if (!window.confirm(`Delete session "${session.title}"?`)) return;
    try {
      await teacherApi.deleteSession(batchId, session.id);
      toast.success('Session deleted');
      await loadSessions(batchId);
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to delete session');
    }
  };

  const expandedBatch = batches.find((b) => b.id === expandedBatchId);
  const expandedSessions = expandedBatchId ? (sessionsByBatch[expandedBatchId] ?? []) : [];

  if (courseLoading) {
    return (
      <TeacherLayout title="Live & Batches">
        <Breadcrumb
          items={[
            { name: 'Courses', href: '/teacher/courses' },
            { name: `Course ${courseId}`, href: `/teacher/courses/${courseId}` },
            { name: 'Live & Batches', current: true },
          ]}
        />
        <div className="mt-6">
          <LoadingBlock label="Loading…" />
        </div>
      </TeacherLayout>
    );
  }

  return (
    <TeacherLayout title="Live & Batches" subtitle="Manage batches and live sessions for your course">
      <Breadcrumb
        className="mb-6"
        items={[
          { name: 'Courses', href: '/teacher/courses' },
          { name: course?.title ?? `Course ${courseId}`, href: `/teacher/courses/${courseId}` },
          { name: 'Live & Batches', current: true },
        ]}
      />

      {course && (course.type === 'recorded' || course.type === undefined) && (
        <div className="mb-6 rounded-md border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm text-amber-800">
            This course is type &quot;{course.type}&quot;. Batches and live sessions are only used for live or stream
            courses.
          </p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Batches list */}
        <div className="space-y-4">
          {batchesError && <ErrorNote error={batchesError} />}
          {loadingBatches && <LoadingBlock label="Loading batches…" />}

          {!loadingBatches && batches.length === 0 && (
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
              <p className="text-sm text-gray-600">No batches yet. Create one to schedule live sessions.</p>
            </div>
          )}

          {batches.map((batch) => {
            const isOpen = expandedBatchId === batch.id;
            return (
              <div key={batch.id} className="rounded-xl border border-gray-200 bg-white shadow-sm">
                <button
                  type="button"
                  onClick={() => toggleBatch(batch)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                    {isOpen ? <ChevronDown className="h-4 w-4 text-gray-400" /> : <ChevronRight className="h-4 w-4 text-gray-400" />}
                    {batch.title}
                  </span>
                  <span className="flex items-center gap-3 text-xs text-gray-500">
                    <span>
                      {formatDateTime(batch.start_date)} → {formatDateTime(batch.end_date)}
                    </span>
                    <StatusBadge status={batch.status} />
                    <span>
                      {batch.enrolled_count}/{batch.capacity}
                    </span>
                  </span>
                </button>

                {isOpen && (
                  <div className="border-t border-gray-100 px-5 py-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Sessions</span>
                      <Link
                        href={`/teacher/batches/${batch.id}/students`}
                        className="text-xs font-medium text-teal-600 hover:underline"
                      >
                        View batch students
                      </Link>
                    </div>

                    {sessionsLoading === batch.id ? (
                      <LoadingBlock label="Loading sessions…" />
                    ) : (
                      <ul className="space-y-2">
                        {expandedSessions.length === 0 && (
                          <li className="text-sm text-gray-500">No sessions yet.</li>
                        )}
                        {expandedSessions.map((session) => (
                          <li key={session.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 p-3">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-gray-900">{session.title}</p>
                              <p className="text-xs text-gray-500">
                                {formatDateTime(session.scheduled_at)} · {session.duration_minutes} min
                                {session.session_kind === 'stream' ? ' · stream' : ' · meet'}
                              </p>
                              {(session.meet_link || session.watch_url) && (
                                <a
                                  href={session.watch_url ?? session.meet_link ?? '#'}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-teal-600 hover:underline"
                                >
                                  <Video className="h-3.5 w-3.5" />
                                  {session.session_kind === 'stream' ? 'Watch stream' : 'Join meet'}
                                </a>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={session.status} />
                              <button
                                type="button"
                                aria-label={`Delete session ${session.title}`}
                                onClick={() => deleteSession(batch.id, session)}
                                className="rounded p-1 text-red-500 hover:bg-red-100"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Stream key shown once after creating a stream session */}
                    {streamResult && (
                      <div className="mt-4 rounded-md border border-teal-200 bg-teal-50 p-4">
                        <p className="text-sm font-semibold text-teal-800">Stream session created</p>
                        <p className="mt-1 text-xs text-teal-700">Stream key shown once — copy it now:</p>
                        <code className="mt-2 block break-all rounded bg-white px-2 py-1 text-xs text-gray-800">
                          {streamResult.streamKey}
                        </code>
                        {streamResult.watchUrl && (
                          <a
                            href={streamResult.watchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-block text-xs font-medium text-teal-700 underline"
                          >
                            Watch URL
                          </a>
                        )}
                      </div>
                    )}

                    {/* Create session form */}
                    <form onSubmit={(e) => createSession(e)} className="mt-4 space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
                      <h5 className="text-sm font-semibold text-gray-900">Create session</h5>
                      <div>
                        <label htmlFor="session-title" className={labelClass}>
                          Title
                        </label>
                        <input
                          id="session-title"
                          type="text"
                          value={sessionForm.title}
                          onChange={(e) => setSessionForm((f) => ({ ...f, title: e.target.value }))}
                          className={inputClass}
                          required
                        />
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="scheduled-at" className={labelClass}>
                            Scheduled at
                          </label>
                          <input
                            id="scheduled-at"
                            type="datetime-local"
                            value={sessionForm.scheduled_at}
                            onChange={(e) => setSessionForm((f) => ({ ...f, scheduled_at: e.target.value }))}
                            className={inputClass}
                            required
                          />
                        </div>
                        <div>
                          <label htmlFor="duration" className={labelClass}>
                            Duration (minutes)
                          </label>
                          <input
                            id="duration"
                            type="number"
                            min="5"
                            value={sessionForm.duration_minutes}
                            onChange={(e) => setSessionForm((f) => ({ ...f, duration_minutes: e.target.value }))}
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <fieldset>
                        <legend className={labelClass}>Session kind</legend>
                        <div className="flex gap-4">
                          <label className="flex items-center gap-2 text-sm text-gray-700">
                            <input
                              type="radio"
                              name="session-kind"
                              value="meet"
                              checked={sessionForm.session_kind === 'meet'}
                              onChange={() => setSessionForm((f) => ({ ...f, session_kind: 'meet' }))}
                              className="h-4 w-4 accent-teal-600"
                            />
                            Google Meet
                          </label>
                          <label className="flex items-center gap-2 text-sm text-gray-700">
                            <input
                              type="radio"
                              name="session-kind"
                              value="stream"
                              checked={sessionForm.session_kind === 'stream'}
                              onChange={() => setSessionForm((f) => ({ ...f, session_kind: 'stream' }))}
                              className="h-4 w-4 accent-teal-600"
                            />
                            YouTube Stream
                          </label>
                        </div>
                      </fieldset>

                      <div className="flex flex-wrap justify-end gap-2">
                        <button type="submit" disabled={submittingSession} className={btnSecondary}>
                          <Plus className="h-4 w-4" />
                          Create {sessionForm.session_kind === 'stream' ? 'stream session' : 'meet session'}
                        </button>
                        {sessionForm.session_kind === 'stream' && (
                          <button
                            type="button"
                            disabled={submittingSession || !sessionForm.title.trim()}
                            onClick={(e) => createSession(e, 'stream')}
                            className={btnPrimary}
                          >
                            <Radio className="h-4 w-4" />
                            Create Stream
                          </button>
                        )}
                      </div>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Create batch form */}
        <form onSubmit={createBatch} className="h-fit rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-gray-900">Create batch</h3>
          <div className="space-y-3">
            <div>
              <label htmlFor="batch-title" className={labelClass}>
                Title
              </label>
              <input
                id="batch-title"
                type="text"
                value={batchForm.title}
                onChange={(e) => setBatchForm((f) => ({ ...f, title: e.target.value }))}
                className={inputClass}
                required
                placeholder="e.g. Weekend Batch 1"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="batch-start" className={labelClass}>
                  Start date
                </label>
                <input
                  id="batch-start"
                  type="date"
                  value={batchForm.start_date}
                  onChange={(e) => setBatchForm((f) => ({ ...f, start_date: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="batch-end" className={labelClass}>
                  End date
                </label>
                <input
                  id="batch-end"
                  type="date"
                  value={batchForm.end_date}
                  onChange={(e) => setBatchForm((f) => ({ ...f, end_date: e.target.value }))}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="batch-capacity" className={labelClass}>
                Capacity
              </label>
              <input
                id="batch-capacity"
                type="number"
                min="1"
                value={batchForm.capacity}
                onChange={(e) => setBatchForm((f) => ({ ...f, capacity: e.target.value }))}
                className={inputClass}
              />
            </div>
            <button type="submit" disabled={submittingBatch || !batchForm.title.trim()} className={`${btnPrimary} w-full`}>
              {submittingBatch ? 'Creating…' : 'Create Batch'}
            </button>
          </div>
        </form>
      </div>
    </TeacherLayout>
  );
}
