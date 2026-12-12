'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle, Send, XCircle, Wallet, Plus } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi, formatPrice } from '@/services/lms';
import type { AdminLmsPayoutsResponse, ApiError, LmsPayout } from '@/types/lms';

const TABS = ['all', 'pending', 'approved', 'processing', 'paid', 'failed'] as const;
type StatusTab = (typeof TABS)[number];

const statusStyles: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700',
  approved: 'bg-blue-100 text-blue-700',
  processing: 'bg-indigo-100 text-indigo-700',
  paid: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
};

function fmtDate(value: string | null): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString();
  } catch {
    return '—';
  }
}

function periodLabel(p: LmsPayout): string {
  if (!p.period_start && !p.period_end) return '—';
  return `${fmtDate(p.period_start)} – ${fmtDate(p.period_end)}`;
}

export default function AdminLmsPayoutsPage() {
  const { isAuthenticated } = useAdminAuth();
  const [data, setData] = useState<AdminLmsPayoutsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<StatusTab>('pending');

  const [processTarget, setProcessTarget] = useState<LmsPayout | null>(null);
  const [reference, setReference] = useState('');
  const [failTarget, setFailTarget] = useState<LmsPayout | null>(null);
  const [notes, setNotes] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [teachers, setTeachers] = useState<Array<{ id: number; name: string }>>([]);
  const [createTeacherId, setCreateTeacherId] = useState('');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');

  useEffect(() => {
    let active = true;
    adminLmsApi
      .adminTeachers({ status: 'approved' })
      .then((res) => {
        if (!active) return;
        setTeachers((res.data ?? []).map((t) => ({ id: t.id, name: t.user?.name ?? `Teacher #${t.id}` })));
      })
      .catch(() => {
        /* teacher list is optional in the create form */
      });
    return () => {
      active = false;
    };
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminLmsApi.adminPayouts(tab === 'all' ? undefined : tab);
      setData(res);
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load payouts');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  const approve = async (payout: LmsPayout) => {
    try {
      await adminLmsApi.adminApprovePayout(payout.id);
      toast.success('Payout approved');
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to approve payout');
    }
  };

  const confirmProcess = async () => {
    if (!processTarget) return;
    if (!reference.trim()) {
      toast.error('A payment reference is required');
      return;
    }
    try {
      await adminLmsApi.adminProcessPayout(processTarget.id, { reference: reference.trim() });
      toast.success('Payout marked as processed');
      setProcessTarget(null);
      setReference('');
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to process payout');
    }
  };

  const confirmFail = async () => {
    if (!failTarget) return;
    try {
      await adminLmsApi.adminFailPayout(failTarget.id, { notes: notes.trim() || undefined });
      toast.success('Payout marked as failed');
      setFailTarget(null);
      setNotes('');
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to fail payout');
    }
  };

  const confirmCreate = async () => {
    if (!createTeacherId.trim() || !periodStart || !periodEnd) {
      toast.error('Teacher ID, start and end dates are required');
      return;
    }
    try {
      await adminLmsApi.adminCreatePayouts({
        teacher_id: Number(createTeacherId),
        period_start: periodStart,
        period_end: periodEnd,
      });
      toast.success('Payout batch created');
      setShowCreate(false);
      setCreateTeacherId('');
      setPeriodStart('');
      setPeriodEnd('');
      setTab('pending');
      load();
    } catch (err) {
      const apiErr = err as ApiError;
      const msg =
        apiErr.message === 'lms_payout_period_exists'
          ? 'A payout for this teacher and period already exists.'
          : apiErr.message === 'lms_payout_empty'
            ? 'No eligible purchases found for this teacher in the selected period.'
            : apiErr.message === 'lms_payout_below_minimum'
              ? 'Teacher revenue for this period is below the minimum payout amount.'
              : apiErr.message;
      toast.error(msg || 'Failed to create payouts');
    }
  };

  const badge = (status: string) =>
    `inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusStyles[status] ?? 'bg-gray-100 text-gray-600'}`;

  const payouts = data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Payout Queue</h1>
          <p className="text-sm text-gray-600 mt-1">Approve and process teacher payouts for completed periods.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          <Plus className="h-4 w-4 mr-2" /> Create Payouts
        </button>
      </div>

      {data && data.totals.count > 0 && (
        <div className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2 text-sm text-teal-800">
          <Wallet className="h-4 w-4" />
          <span className="font-medium">{data.totals.count}</span> payout(s) totaling{' '}
          <span className="font-semibold">{formatPrice(data.totals.amount)}</span>
        </div>
      )}

      {/* Status tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter payouts by status">
        {TABS.map((status) => (
          <button
            key={status}
            type="button"
            role="tab"
            aria-selected={tab === status}
            onClick={() => setTab(status)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize transition-colors ${
              tab === status
                ? 'bg-teal-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center p-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
          </div>
        ) : payouts.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Wallet className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-2 text-sm text-gray-500">No {tab === 'all' ? '' : tab + ' '}payouts found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" style={{ minWidth: '1050px' }}>
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Teacher</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Period</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Gross</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Net</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Reference</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Processed</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payouts.map((payout) => (
                  <tr key={payout.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-gray-900">{payout.teacher?.name ?? 'Unnamed teacher'}</div>
                      {payout.teacher?.email && <div className="text-xs text-gray-500">{payout.teacher.email}</div>}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{periodLabel(payout)}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{formatPrice(payout.gross_amount)}</td>
                    <td className="px-4 py-3 text-sm font-medium text-teal-700">{formatPrice(payout.net_amount)}</td>
                    <td className="px-4 py-3">
                      <span className={badge(payout.status)}>{payout.status}</span>
                      {payout.notes && (
                        <div className="mt-1 max-w-[16rem] truncate text-xs text-gray-400" title={payout.notes}>
                          {payout.notes}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{payout.reference ?? '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{fmtDate(payout.processed_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {payout.status === 'pending' && (
                          <button
                            type="button"
                            aria-label={`Approve payout ${payout.id}`}
                            title="Approve"
                            onClick={() => approve(payout)}
                            className="inline-flex items-center rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                          >
                            <CheckCircle className="h-3.5 w-3.5 mr-1" /> Approve
                          </button>
                        )}
                        {payout.status === 'approved' && (
                          <>
                            <button
                              type="button"
                              aria-label={`Process payout ${payout.id}`}
                              title="Process"
                              onClick={() => setProcessTarget(payout)}
                              className="inline-flex items-center rounded-md bg-green-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-green-700"
                            >
                              <Send className="h-3.5 w-3.5 mr-1" /> Process
                            </button>
                            <button
                              type="button"
                              aria-label={`Fail payout ${payout.id}`}
                              title="Fail"
                              onClick={() => setFailTarget(payout)}
                              className="inline-flex items-center rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                            >
                              <XCircle className="h-3.5 w-3.5 mr-1" /> Fail
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Process modal */}
      {processTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="Process payout">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Process payout</h3>
            <p className="mt-1 text-sm text-gray-600">
              Record the bank transfer reference for <span className="font-medium">{formatPrice(processTarget.net_amount)}</span> to{' '}
              <span className="font-medium">{processTarget.teacher?.name ?? 'teacher'}</span>.
            </p>
            <label htmlFor="payout-reference" className="mt-4 block text-sm font-medium text-gray-700">
              Payment reference / UTR
            </label>
            <input
              id="payout-reference"
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
              placeholder="e.g. NEFT/UTI123456"
            />
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProcessTarget(null)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmProcess}
                className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
              >
                Mark processed
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fail modal */}
      {failTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="Fail payout">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Fail payout</h3>
            <label htmlFor="payout-notes" className="mt-4 block text-sm font-medium text-gray-700">
              Notes (optional)
            </label>
            <textarea
              id="payout-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
              placeholder="e.g. wrong bank details"
            />
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFailTarget(null)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmFail}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Mark failed
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create payouts modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="Create payouts">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Create payout batch</h3>
            <p className="mt-1 text-sm text-gray-600">
              Generates payouts for the selected teacher&apos;s revenue earned between the two dates.
            </p>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="create-teacher" className="block text-sm font-medium text-gray-700">Teacher</label>
                <select
                  id="create-teacher"
                  value={createTeacherId}
                  onChange={(e) => setCreateTeacherId(e.target.value)}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">Select a teacher…</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.name} (ID {t.id})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="period-start" className="block text-sm font-medium text-gray-700">Period start</label>
                  <input
                    id="period-start"
                    type="date"
                    value={periodStart}
                    onChange={(e) => setPeriodStart(e.target.value)}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label htmlFor="period-end" className="block text-sm font-medium text-gray-700">Period end</label>
                  <input
                    id="period-end"
                    type="date"
                    value={periodEnd}
                    onChange={(e) => setPeriodEnd(e.target.value)}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmCreate}
                className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
              >
                Create payouts
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
