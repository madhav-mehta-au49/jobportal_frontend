'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Search, CreditCard, Mail } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi, formatPrice } from '@/services/lms';
import type { AdminLmsPayment, ApiError, PaginationMeta } from '@/types/lms';
import Pagination from '@/components/lms/Pagination';

const statusStyles: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700',
  completed: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
  refunded: 'bg-gray-100 text-gray-600',
};

export default function AdminLmsPaymentsPage() {
  const { isAuthenticated } = useAdminAuth();
  const [payments, setPayments] = useState<AdminLmsPayment[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);

  const [courseId, setCourseId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminLmsApi.adminPayments({
        course_id: courseId ? Number(courseId) : undefined,
        teacher_id: teacherId ? Number(teacherId) : undefined,
        status: status || undefined,
        page,
      });
      setPayments(res.data);
      setMeta(res.meta);
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, [courseId, teacherId, status, page]);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  // Reset to page 1 when filters change.
  useEffect(() => {
    setPage(1);
  }, [courseId, teacherId, status]);

  const badge = (s: string) =>
    `inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusStyles[s] ?? 'bg-gray-100 text-gray-600'}`;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Payment Ledger</h1>
        <p className="text-sm text-gray-600 mt-1">Every LMS purchase and its revenue split.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div>
          <label htmlFor="pay-course" className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Course ID</label>
          <input
            id="pay-course"
            type="number"
            min={1}
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            placeholder="e.g. 12"
            className="mt-1 w-32 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <div>
          <label htmlFor="pay-teacher" className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Teacher ID</label>
          <input
            id="pay-teacher"
            type="number"
            min={1}
            value={teacherId}
            onChange={(e) => setTeacherId(e.target.value)}
            placeholder="e.g. 3"
            className="mt-1 w-32 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <div>
          <label htmlFor="pay-status" className="block text-xs font-medium text-gray-500 uppercase tracking-wider">Status</label>
          <select
            id="pay-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="mt-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => {
            setCourseId('');
            setTeacherId('');
            setStatus('');
          }}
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
        ) : payments.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <CreditCard className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-2 text-sm text-gray-500">No payments found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" style={{ minWidth: '1100px' }}>
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Gross</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Net</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Teacher Rev.</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className="text-sm font-medium text-gray-900">{payment.order?.order_id ?? `#${payment.id}`}</span>
                      <div className="text-xs text-gray-400">{payment.teacher_share_percent}% teacher share</div>
                    </td>
                    <td className="px-4 py-3">
                      {payment.user?.email ? (
                        <div className="flex items-center gap-1 text-sm text-gray-700">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                          <span className="truncate">{payment.user.email}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="max-w-[14rem] truncate text-sm text-gray-700">{payment.course?.title ?? '—'}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{formatPrice(payment.gross_amount)}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{formatPrice(payment.net_amount)}</td>
                    <td className="px-4 py-3 text-sm font-medium text-teal-700">{formatPrice(payment.teacher_revenue)}</td>
                    <td className="px-4 py-3">
                      <span className={badge(payment.status)}>{payment.status}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {payment.created_at ? new Date(payment.created_at).toLocaleDateString() : '—'}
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
