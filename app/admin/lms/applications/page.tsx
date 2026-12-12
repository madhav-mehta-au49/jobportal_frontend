'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { adminLmsApi } from '@/services/lms';
import type { AdminLmsTeacher, ApiError, PaginationMeta } from '@/types/lms';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import DefaultAvatar from '@/components/DefaultAvatar';

export default function InstructorApplicationsPage() {
  useAdminAuth();
  const [items, setItems] = useState<AdminLmsTeacher[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async (p = page) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminLmsApi.adminTeachers({ status: 'pending', page: p, per_page: 20 });
      setItems(res.data);
      setMeta(res.meta);
      setPage(p);
    } catch (err) {
      setError((err as ApiError)?.message || 'Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const act = async (fn: () => Promise<unknown>, id: number) => {
    setBusyId(id);
    try {
      await fn();
      await load(page);
    } catch (err) {
      setError((err as ApiError)?.message || 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Instructor Applications</h1>
          <p className="text-sm text-gray-500">
            Pending instructor applications — review and approve or reject them.
          </p>
        </div>
        <Link
          href="/admin/lms/teachers"
          className="inline-flex items-center rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          Manage instructors
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
          Loading applications…
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
          <p className="text-base font-semibold text-gray-900">No pending applications</p>
          <p className="mt-1 text-sm text-gray-500">New instructor applications will appear here.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">#</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Email</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Phone</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Bio</th>
                <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((t, i) => (
                <tr key={t.id}>
                  <td className="px-4 py-3 text-sm text-gray-500">{i + 1}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {t.user?.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={t.user.avatar}
                          alt={t.user?.name || 'Instructor'}
                          className="h-9 w-9 rounded-full object-cover"
                        />
                      ) : (
                        <DefaultAvatar name={t.user?.name || '?'} className="h-9 w-9" />
                      )}
                      <span className="font-medium text-gray-900">{t.user?.name || '—'}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{t.user?.email || '—'}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{t.user?.phone || '—'}</td>
                  <td className="max-w-xs truncate px-4 py-3 text-sm text-gray-600">{t.bio || '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={busyId === t.id}
                        onClick={() => act(() => adminLmsApi.adminApproveTeacher(t.id), t.id)}
                        className="rounded-md bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === t.id}
                        onClick={() =>
                          act(() => adminLmsApi.adminRejectTeacher(t.id, { reason: 'Application not accepted' }), t.id)
                        }
                        className="rounded-md border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}