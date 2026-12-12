'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle, XCircle, Ban, RotateCcw, UserCheck, Plus, Pencil, Wallet } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi, formatPrice } from '@/services/lms';
import type { AdminLmsTeacher, ApiError, LmsPayout, PaginationMeta } from '@/types/lms';
import DefaultAvatar from '@/components/DefaultAvatar';
import { Avatar, AvatarImage } from '@/components/ui/avatar';

const TABS = ['all', 'pending', 'approved', 'rejected', 'suspended'] as const;
type StatusTab = (typeof TABS)[number];

const statusStyles: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  suspended: 'bg-gray-100 text-gray-600',
};

function fmtDate(value: string | null): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString();
  } catch {
    return '—';
  }
}

function periodLabel(payout: LmsPayout): string {
  if (!payout.period_start && !payout.period_end) return '—';
  return `${fmtDate(payout.period_start)} – ${fmtDate(payout.period_end)}`;
}

interface TeacherPayouts {
  payouts: LmsPayout[];
  totals?: { pending?: number; paid?: number };
}

interface EditFormState {
  bio: string;
  qualifications: string;
  revenue_percent: string;
  bank_account: string;
  bank_ifsc: string;
  upi: string;
}

const EMPTY_EDIT_FORM: EditFormState = {
  bio: '',
  qualifications: '',
  revenue_percent: '',
  bank_account: '',
  bank_ifsc: '',
  upi: '',
};

export default function AdminLmsTeachersPage() {
  const { isAuthenticated } = useAdminAuth();
  const [teachers, setTeachers] = useState<AdminLmsTeacher[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<StatusTab>('all');

  const [approveTarget, setApproveTarget] = useState<AdminLmsTeacher | null>(null);
  const [approvePercent, setApprovePercent] = useState('70');
  const [rejectTarget, setRejectTarget] = useState<AdminLmsTeacher | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [editTarget, setEditTarget] = useState<AdminLmsTeacher | null>(null);
  const [editForm, setEditForm] = useState<EditFormState>(EMPTY_EDIT_FORM);
  const [editLoading, setEditLoading] = useState(false);
  const [editSaving, setEditSaving] = useState(false);

  const [payoutTarget, setPayoutTarget] = useState<AdminLmsTeacher | null>(null);
  const [payoutData, setPayoutData] = useState<TeacherPayouts | null>(null);
  const [payoutLoading, setPayoutLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminLmsApi.adminTeachers(tab === 'all' ? undefined : tab);
      setTeachers(res.data);
      setMeta(res.meta);
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load teachers');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  const confirmApprove = async () => {
    if (!approveTarget) return;
    try {
      await adminLmsApi.adminApproveTeacher(approveTarget.id, {
        revenue_percent: Number(approvePercent) || undefined,
      });
      toast.success('Teacher approved');
      setApproveTarget(null);
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to approve teacher');
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      toast.error('A rejection reason is required');
      return;
    }
    try {
      await adminLmsApi.adminRejectTeacher(rejectTarget.id, { reason: rejectReason.trim() });
      toast.success('Teacher rejected');
      setRejectTarget(null);
      setRejectReason('');
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to reject teacher');
    }
  };

  const toggleSuspend = async (teacher: AdminLmsTeacher) => {
    const suspending = teacher.status === 'approved';
    if (
      suspending &&
      !window.confirm(`Suspend ${teacher.user?.name ?? 'this teacher'}? They can no longer sell courses until unsuspended.`)
    ) {
      return;
    }
    try {
      if (suspending) {
        await adminLmsApi.adminSuspendTeacher(teacher.id);
        toast.success('Teacher suspended');
      } else {
        await adminLmsApi.adminUnsuspendTeacher(teacher.id);
        toast.success('Teacher unsuspended');
      }
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to update teacher');
    }
  };

  const openEdit = async (teacher: AdminLmsTeacher) => {
    setEditTarget(teacher);
    setEditForm({
      ...EMPTY_EDIT_FORM,
      bio: teacher.bio ?? '',
      qualifications: teacher.qualifications ?? '',
      revenue_percent: teacher.revenue_percent != null ? String(teacher.revenue_percent) : '',
    });
    setEditLoading(true);
    try {
      const detail = await adminLmsApi.adminTeacherDetail(teacher.id);
      const pd = detail.payout_details ?? {};
      setEditForm({
        bio: detail.bio ?? '',
        qualifications: detail.qualifications ?? '',
        revenue_percent: detail.revenue_percent != null ? String(detail.revenue_percent) : '',
        bank_account: pd.bank_account ?? '',
        bank_ifsc: pd.bank_ifsc ?? '',
        upi: pd.upi ?? '',
      });
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load instructor details');
    } finally {
      setEditLoading(false);
    }
  };

  const saveEdit = async () => {
    if (!editTarget) return;
    setEditSaving(true);
    try {
      await adminLmsApi.adminUpdateTeacher(editTarget.id, {
        bio: editForm.bio.trim(),
        qualifications: editForm.qualifications.trim(),
        payout_details: {
          bank_account: editForm.bank_account.trim(),
          bank_ifsc: editForm.bank_ifsc.trim(),
          upi: editForm.upi.trim(),
        },
        revenue_percent: editForm.revenue_percent.trim() === '' ? null : Number(editForm.revenue_percent),
      });
      toast.success('Instructor updated');
      setEditTarget(null);
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to update instructor');
    } finally {
      setEditSaving(false);
    }
  };

  const openPayouts = async (teacher: AdminLmsTeacher) => {
    setPayoutTarget(teacher);
    setPayoutData(null);
    setPayoutLoading(true);
    try {
      const res = await adminLmsApi.adminTeacherPayouts(teacher.id);
      setPayoutData(res);
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load payouts');
    } finally {
      setPayoutLoading(false);
    }
  };

  const badge = (status: string) =>
    `inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusStyles[status] ?? statusStyles.pending}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Teacher Moderation</h1>
          <p className="text-sm text-gray-600 mt-1">Approve, reject or suspend teacher applications.</p>
        </div>
        <Link
          href="/admin/lms/teachers/new"
          className="inline-flex items-center rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          <Plus className="h-4 w-4 mr-2" /> Add Instructor
        </Link>
      </div>

      {/* Status tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter teachers by status">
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
        ) : teachers.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <UserCheck className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-2 text-sm text-gray-500">No {tab === 'all' ? '' : tab + ' '}teachers found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" style={{ minWidth: '1000px' }}>
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">#</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Photo</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Enrolled courses</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {teachers.map((teacher, index) => {
                  const canApprove = teacher.status === 'pending' || teacher.status === 'rejected';
                  const canReject = teacher.status === 'pending';
                  const name = teacher.user?.name ?? 'Unnamed teacher';
                  return (
                    <tr key={teacher.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-500">{index + 1}</td>
                      <td className="px-4 py-3">
                        {teacher.user?.avatar ? (
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={teacher.user.avatar} alt={name} />
                          </Avatar>
                        ) : (
                          <DefaultAvatar name={teacher.user?.name ?? undefined} size="md" />
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-gray-900">{name}</span>
                          <span className={badge(teacher.status)}>{teacher.status}</span>
                        </div>
                        {teacher.rejection_reason && (
                          <div className="mt-1 max-w-[16rem] truncate text-xs text-gray-400" title={teacher.rejection_reason}>
                            {teacher.rejection_reason}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {teacher.user?.email ? (
                          <a href={`mailto:${teacher.user.email}`} className="hover:text-teal-600">
                            {teacher.user.email}
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{teacher.user?.phone || '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {teacher.students_count != null ? (
                          teacher.students_count
                        ) : (
                          <>
                            {teacher.course_count} <span className="text-xs text-gray-400">courses</span>
                          </>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            aria-label={`Edit ${teacher.user?.name ?? 'teacher'}`}
                            title="Edit"
                            onClick={() => openEdit(teacher)}
                            className="inline-flex items-center rounded-md border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                          >
                            <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                          </button>
                          <button
                            type="button"
                            aria-label={`View payouts for ${teacher.user?.name ?? 'teacher'}`}
                            title="Payouts"
                            onClick={() => openPayouts(teacher)}
                            className="inline-flex items-center rounded-md border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                          >
                            <Wallet className="h-3.5 w-3.5 mr-1" /> Payouts
                          </button>
                          {canApprove && (
                            <button
                              type="button"
                              aria-label={`Approve ${teacher.user?.name ?? 'teacher'}`}
                              title="Approve"
                              onClick={() => {
                                setApprovePercent(teacher.revenue_percent != null ? String(teacher.revenue_percent) : '70');
                                setApproveTarget(teacher);
                              }}
                              className="inline-flex items-center rounded-md bg-green-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-green-700"
                            >
                              <CheckCircle className="h-3.5 w-3.5 mr-1" /> Approve
                            </button>
                          )}
                          {canReject && (
                            <button
                              type="button"
                              aria-label={`Reject ${teacher.user?.name ?? 'teacher'}`}
                              title="Reject"
                              onClick={() => setRejectTarget(teacher)}
                              className="inline-flex items-center rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                            >
                              <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                            </button>
                          )}
                          {(teacher.status === 'approved' || teacher.status === 'suspended') && (
                            <button
                              type="button"
                              aria-label={teacher.status === 'approved' ? `Suspend ${teacher.user?.name ?? 'teacher'}` : `Unsuspend ${teacher.user?.name ?? 'teacher'}`}
                              title={teacher.status === 'approved' ? 'Suspend' : 'Unsuspend'}
                              onClick={() => toggleSuspend(teacher)}
                              className={`inline-flex items-center rounded-md px-2.5 py-1.5 text-xs font-medium ${
                                teacher.status === 'approved'
                                  ? 'bg-gray-600 text-white hover:bg-gray-700'
                                  : 'bg-amber-500 text-white hover:bg-amber-600'
                              }`}
                            >
                              {teacher.status === 'approved' ? (
                                <Ban className="h-3.5 w-3.5 mr-1" />
                              ) : (
                                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                              )}
                              {teacher.status === 'approved' ? 'Suspend' : 'Unsuspend'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {meta && meta.last_page > 1 && (
          <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-500">
            Showing {teachers.length} of {meta.total.toLocaleString()} {tab === 'all' ? '' : tab + ' '}teachers.
          </div>
        )}
      </div>

      {/* Approve modal */}
      {approveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="Approve teacher">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Approve teacher</h3>
            <p className="mt-1 text-sm text-gray-600">
              Approve <span className="font-medium">{approveTarget.user?.name ?? 'teacher'}</span>? Set their default revenue share below.
            </p>
            <label htmlFor="revenue-percent" className="mt-4 block text-sm font-medium text-gray-700">
              Revenue share (%) — teacher&apos;s cut of each sale
            </label>
            <input
              id="revenue-percent"
              type="number"
              min={0}
              max={100}
              value={approvePercent}
              onChange={(e) => setApprovePercent(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
            />
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setApproveTarget(null)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmApprove}
                className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
              >
                Approve
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="Reject teacher">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Reject teacher</h3>
            <label htmlFor="reject-reason" className="mt-4 block text-sm font-medium text-gray-700">
              Reason (shown to the teacher)
            </label>
            <textarea
              id="reject-reason"
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
              placeholder="e.g. incomplete credentials"
            />
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmReject}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit instructor modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="Edit instructor">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Edit instructor</h3>
            <p className="mt-1 text-sm text-gray-600">
              Update <span className="font-medium">{editTarget.user?.name ?? 'this instructor'}</span>&apos;s profile, payout details and revenue share.
            </p>
            {editLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div>
                  <label htmlFor="edit-bio" className="block text-sm font-medium text-gray-700">Bio</label>
                  <textarea
                    id="edit-bio"
                    rows={3}
                    value={editForm.bio}
                    onChange={(e) => setEditForm((f) => ({ ...f, bio: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label htmlFor="edit-qualifications" className="block text-sm font-medium text-gray-700">Qualifications</label>
                  <textarea
                    id="edit-qualifications"
                    rows={2}
                    value={editForm.qualifications}
                    onChange={(e) => setEditForm((f) => ({ ...f, qualifications: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label htmlFor="edit-revenue" className="block text-sm font-medium text-gray-700">
                    Revenue share (%) — teacher&apos;s cut of each sale
                  </label>
                  <input
                    id="edit-revenue"
                    type="number"
                    min={0}
                    max={100}
                    value={editForm.revenue_percent}
                    onChange={(e) => setEditForm((f) => ({ ...f, revenue_percent: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div className="rounded-lg border border-gray-200 p-4">
                  <p className="text-sm font-medium text-gray-900">Payout details</p>
                  <div className="mt-3 space-y-3">
                    <div>
                      <label htmlFor="edit-bank-account" className="block text-sm font-medium text-gray-700">Bank account number</label>
                      <input
                        id="edit-bank-account"
                        type="text"
                        value={editForm.bank_account}
                        onChange={(e) => setEditForm((f) => ({ ...f, bank_account: e.target.value }))}
                        className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-bank-ifsc" className="block text-sm font-medium text-gray-700">Bank IFSC code</label>
                      <input
                        id="edit-bank-ifsc"
                        type="text"
                        value={editForm.bank_ifsc}
                        onChange={(e) => setEditForm((f) => ({ ...f, bank_ifsc: e.target.value }))}
                        className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="edit-upi" className="block text-sm font-medium text-gray-700">UPI ID</label>
                      <input
                        id="edit-upi"
                        type="text"
                        value={editForm.upi}
                        onChange={(e) => setEditForm((f) => ({ ...f, upi: e.target.value }))}
                        className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
            {!editLoading && (
              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveEdit}
                  disabled={editSaving}
                  className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
                >
                  {editSaving ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Payouts modal */}
      {payoutTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={`Payouts for ${payoutTarget.user?.name ?? 'teacher'}`}>
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Payouts</h3>
                <p className="mt-1 text-sm text-gray-600">
                  Payout history for <span className="font-medium">{payoutTarget.user?.name ?? 'this teacher'}</span>.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close payouts"
                onClick={() => setPayoutTarget(null)}
                className="rounded-md border border-gray-300 px-2 py-1 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Close
              </button>
            </div>

            {payoutLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
              </div>
            ) : payoutData ? (
              <>
                {payoutData.totals && (payoutData.totals.pending != null || payoutData.totals.paid != null) && (
                  <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2 text-sm text-teal-800">
                    {payoutData.totals.pending != null && (
                      <span>
                        Pending <span className="font-semibold">{formatPrice(payoutData.totals.pending)}</span>
                      </span>
                    )}
                    {payoutData.totals.pending != null && payoutData.totals.paid != null && <span>·</span>}
                    {payoutData.totals.paid != null && (
                      <span>
                        Paid <span className="font-semibold">{formatPrice(payoutData.totals.paid)}</span>
                      </span>
                    )}
                  </div>
                )}

                {payoutData.payouts.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <Wallet className="mx-auto h-8 w-8 text-gray-300" />
                    <p className="mt-2 text-sm text-gray-500">No payouts yet.</p>
                  </div>
                ) : (
                  <div className="mt-4 max-h-80 overflow-y-auto rounded-lg border border-gray-200">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Period</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Net</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {payoutData.payouts.map((payout) => (
                          <tr key={payout.id} className="hover:bg-gray-50">
                            <td className="px-4 py-2 text-sm text-gray-700">{periodLabel(payout)}</td>
                            <td className="px-4 py-2 text-sm font-medium text-teal-700">{formatPrice(payout.net_amount)}</td>
                            <td className="px-4 py-2">
                              <span className={badge(payout.status)}>{payout.status}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : (
              <div className="px-4 py-10 text-center">
                <p className="text-sm text-gray-500">Could not load payouts.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
