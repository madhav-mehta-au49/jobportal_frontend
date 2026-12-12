'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Download, Plus, Users, Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi } from '@/services/lms';
import type { AdminLmsEnrollment, ApiError, PaginationMeta } from '@/types/lms';
import Pagination from '@/components/lms/Pagination';

const sourceStyles: Record<string, string> = {
  admin: 'bg-teal-100 text-teal-700',
  purchase: 'bg-blue-100 text-blue-700',
  free: 'bg-gray-100 text-gray-600',
  gift: 'bg-purple-100 text-purple-700',
};

const statusStyles: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  completed: 'bg-blue-100 text-blue-700',
  expired: 'bg-amber-100 text-amber-700',
  cancelled: 'bg-red-100 text-red-700',
  revoked: 'bg-red-100 text-red-700',
};

function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Trigger a browser download for an in-memory blob. */
function downloadBlob(blob: Blob, filename: string): void {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

export default function AdminLmsEnrollmentsPage() {
  const { isAuthenticated } = useAdminAuth();
  const [enrollments, setEnrollments] = useState<AdminLmsEnrollment[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminLmsApi.adminEnrollments({
        from: from || undefined,
        to: to || undefined,
        q: q.trim() || undefined,
        page,
      });
      setEnrollments(res.data);
      setMeta(res.meta);
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load enrollments');
    } finally {
      setLoading(false);
    }
  }, [from, to, q, page]);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  // Reset to page 1 when filters change.
  useEffect(() => {
    setPage(1);
  }, [from, to, q]);

  const remove = async (enrollment: AdminLmsEnrollment) => {
    const label = enrollment.user?.name || enrollment.user?.email || `#${enrollment.id}`;
    if (!window.confirm(`Delete the enrollment for ${label}? This cannot be undone.`)) return;
    try {
      await adminLmsApi.adminDestroyEnrollment(enrollment.id);
      toast.success('Enrollment deleted');
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to delete enrollment');
    }
  };

  const exportCsv = async () => {
    if (enrollments.length === 0) {
      toast.error('No enrollments to export');
      return;
    }
    try {
      setExporting(true);
      const blob = await adminLmsApi.adminExportEnrollments(enrollments.map((e) => e.id));
      downloadBlob(blob, 'enrollments.csv');
      toast.success('Export ready');
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to export enrollments');
    } finally {
      setExporting(false);
    }
  };

  const reset = () => {
    setFrom('');
    setTo('');
    setQ('');
  };

  const badge = (styles: Record<string, string>, value: string) =>
    `inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${styles[value] ?? 'bg-gray-100 text-gray-600'}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Enrollment History</h1>
          <p className="text-sm text-gray-600 mt-1">Every course enrollment across admin, purchase, free and gift sources.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={exporting || loading || enrollments.length === 0}
            className="inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4 mr-2" /> {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
          <Link
            href="/admin/lms/enrollments/new"
            className="inline-flex items-center rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4 mr-2" /> New Enrollment
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div>
          <label htmlFor="enroll-from" className="block text-xs font-medium text-gray-500 uppercase tracking-wider">From</label>
          <input
            id="enroll-from"
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
            className="mt-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <div>
          <label htmlFor="enroll-to" className="block text-xs font-medium text-gray-500 uppercase tracking-wider">To</label>
          <input
            id="enroll-to"
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
            className="mt-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <div className="min-w-[16rem] flex-1">
          <label htmlFor="enroll-search" className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Search</label>
          <div className="relative mt-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              id="enroll-search"
              type="search"
              placeholder="Search by student name, email or course…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full rounded-md border border-gray-300 py-2 pl-10 pr-3 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <Search className="h-4 w-4 mr-2" /> Reset
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center p-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
          </div>
        ) : enrollments.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Users className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-2 text-sm text-gray-500">No enrollments found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" style={{ minWidth: '1100px' }}>
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Batch</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Source</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expires</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Enrolled</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {enrollments.map((enrollment) => (
                  <tr key={enrollment.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="max-w-[14rem] truncate text-sm font-medium text-gray-900">
                        {enrollment.user?.name ?? '—'}
                      </div>
                      <div className="max-w-[14rem] truncate text-xs text-gray-500">
                        {enrollment.user?.email ?? '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="max-w-[16rem] truncate text-sm text-gray-700">{enrollment.course?.title ?? '—'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="max-w-[12rem] truncate text-sm text-gray-700">{enrollment.batch?.title ?? '—'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={badge(sourceStyles, enrollment.source)}>{enrollment.source}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={badge(statusStyles, enrollment.status)}>{enrollment.status}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{formatDate(enrollment.expires_at)}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{formatDate(enrollment.created_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          aria-label={`Delete enrollment for ${enrollment.user?.name ?? enrollment.user?.email ?? enrollment.id}`}
                          title="Delete"
                          onClick={() => remove(enrollment)}
                          className="inline-flex items-center rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta && meta.last_page > 1 && (
          <div className="border-t border-gray-100 bg-gray-50 px-4 py-3">
            <Pagination meta={meta} onPageChange={setPage} />
          </div>
        )}
      </div>
    </div>
  );
}
