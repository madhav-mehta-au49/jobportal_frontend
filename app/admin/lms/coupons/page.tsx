'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Tag, Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi } from '@/services/lms';
import type { ApiError, LmsCoupon, PaginationMeta } from '@/types/lms';
import Pagination from '@/components/lms/Pagination';

interface FormState {
  id: number | null;
  code: string;
  discount_percentage: string;
  max_uses: string;
  expires_at: string;
  is_active: boolean;
}

const emptyForm: FormState = {
  id: null,
  code: '',
  discount_percentage: '',
  max_uses: '0',
  expires_at: '',
  is_active: true,
};

const formatDate = (value: string | null | undefined): string => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const toDateInputValue = (value: string | null | undefined): string => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 10);
};

export default function AdminLmsCouponsPage() {
  const { isAuthenticated } = useAdminAuth();
  const [coupons, setCoupons] = useState<LmsCoupon[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminLmsApi.adminCoupons({ page });
      setCoupons(res.data);
      setMeta(res.meta);
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load coupons');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  const openCreate = () => {
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (coupon: LmsCoupon) => {
    setForm({
      id: coupon.id,
      code: coupon.code,
      discount_percentage: String(coupon.discount_percentage),
      max_uses: String(coupon.max_uses),
      expires_at: toDateInputValue(coupon.expires_at),
      is_active: coupon.is_active,
    });
    setShowForm(true);
  };

  const save = async () => {
    const code = form.code.trim();
    const discount = Number(form.discount_percentage);
    const maxUses = Number(form.max_uses);
    if (!code) {
      toast.error('Code is required');
      return;
    }
    if (!Number.isInteger(discount) || discount < 1 || discount > 100) {
      toast.error('Discount must be a whole number between 1 and 100');
      return;
    }
    if (!Number.isInteger(maxUses) || maxUses < 0) {
      toast.error('Max uses must be a whole number, 0 = unlimited');
      return;
    }
    const payload = {
      code,
      discount_percentage: discount,
      max_uses: maxUses,
      expires_at: form.expires_at ? `${form.expires_at}T23:59:59` : null,
      is_active: form.is_active,
    };
    try {
      setSaving(true);
      if (form.id != null) {
        await adminLmsApi.adminUpdateCoupon(form.id, payload);
        toast.success('Coupon updated');
      } else {
        await adminLmsApi.adminStoreCoupon(payload);
        toast.success('Coupon created');
      }
      setShowForm(false);
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to save coupon');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (coupon: LmsCoupon) => {
    if (!window.confirm(`Delete coupon "${coupon.code}"?`)) return;
    try {
      await adminLmsApi.adminDestroyCoupon(coupon.id);
      toast.success('Coupon deleted');
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to delete coupon');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Coupons</h1>
          <p className="text-sm text-gray-600 mt-1">Create and manage discount coupons for courses.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          <Plus className="h-4 w-4 mr-2" /> Add Coupon
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center p-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
          </div>
        ) : coupons.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Tag className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-2 text-sm text-gray-500">No coupons yet. Create your first one.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Code</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Discount %</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Max uses</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Used</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expires</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {coupons.map((coupon) => {
                  const expired = coupon.expires_at != null && new Date(coupon.expires_at).getTime() < Date.now();
                  return (
                    <tr key={coupon.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center rounded-md bg-teal-50 px-2 py-0.5 font-mono text-sm font-semibold text-teal-700">
                          {coupon.code}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{coupon.discount_percentage}%</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{coupon.max_uses === 0 ? 'Unlimited' : coupon.max_uses}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{coupon.used_count}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">{formatDate(coupon.expires_at)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            !coupon.is_active
                              ? 'bg-gray-100 text-gray-600'
                              : expired
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {!coupon.is_active ? 'Inactive' : expired ? 'Expired' : 'Active'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">{formatDate(coupon.created_at)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            aria-label={`Edit ${coupon.code}`}
                            title="Edit"
                            onClick={() => openEdit(coupon)}
                            className="inline-flex items-center rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                          >
                            <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${coupon.code}`}
                            title="Delete"
                            onClick={() => remove(coupon)}
                            className="inline-flex items-center rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                          </button>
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
          <div className="border-t border-gray-100 bg-gray-50 px-4 py-3">
            <div className="text-sm text-gray-500">
              Showing {coupons.length} of {meta.total.toLocaleString()} coupons.
            </div>
            <Pagination meta={meta} onPageChange={setPage} />
          </div>
        )}
      </div>

      {/* Create / edit modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={form.id ? 'Edit coupon' : 'Add coupon'}>
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">{form.id ? 'Edit coupon' : 'Add coupon'}</h3>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="coupon-code" className="block text-sm font-medium text-gray-700">Code</label>
                <input
                  id="coupon-code"
                  type="text"
                  value={form.code}
                  onChange={(e) => setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
                  placeholder="e.g. SAVE20"
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="coupon-discount" className="block text-sm font-medium text-gray-700">Discount % (1–100)</label>
                  <input
                    id="coupon-discount"
                    type="number"
                    min={1}
                    max={100}
                    value={form.discount_percentage}
                    onChange={(e) => setForm((prev) => ({ ...prev, discount_percentage: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label htmlFor="coupon-max-uses" className="block text-sm font-medium text-gray-700">Max uses (0 = unlimited)</label>
                  <input
                    id="coupon-max-uses"
                    type="number"
                    min={0}
                    value={form.max_uses}
                    onChange={(e) => setForm((prev) => ({ ...prev, max_uses: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="coupon-expires" className="block text-sm font-medium text-gray-700">Expires</label>
                <input
                  id="coupon-expires"
                  type="date"
                  value={form.expires_at}
                  onChange={(e) => setForm((prev) => ({ ...prev, expires_at: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                  className="h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                />
                Active (redeemable)
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={save}
                disabled={saving}
                className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}