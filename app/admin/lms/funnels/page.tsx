'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Filter, Plus, Pencil, Trash2, Users, BarChart3 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi } from '@/services/lms';
import type { AdminLmsFunnel, AdminLmsCourse, ApiError, PaginationMeta } from '@/types/lms';

type EnabledFilter = '' | 'true' | 'false';

interface FunnelForm {
  id: number | null;
  slug: string;
  name: string;
  type: string;
  course_id: string;
  is_enabled: boolean;
  config: string;
  meta_title: string;
  meta_description: string;
}

const emptyForm: FunnelForm = {
  id: null,
  slug: '',
  name: '',
  type: 'course',
  course_id: '',
  is_enabled: true,
  config: '{}',
  meta_title: '',
  meta_description: '',
};

export default function AdminLmsFunnelsPage() {
  const { isAuthenticated } = useAdminAuth();
  const [funnels, setFunnels] = useState<AdminLmsFunnel[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [enabled, setEnabled] = useState<EnabledFilter>('');

  const [courses, setCourses] = useState<AdminLmsCourse[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FunnelForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminLmsApi.adminFunnels(enabled === '' ? undefined : enabled === 'true');
      setFunnels(res.data);
      setMeta(res.meta);
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load funnels');
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  // Approved courses for the course_id select. ponytail: first page only — no page param in service.
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    adminLmsApi
      .adminCourses('approved')
      .then((res) => {
        if (!cancelled) setCourses(res.data);
      })
      .catch(() => {
        /* course select is non-critical; list still works */
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const openCreate = () => {
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (funnel: AdminLmsFunnel) => {
    setForm({
      id: funnel.id,
      slug: funnel.slug,
      name: funnel.name,
      type: funnel.type,
      course_id: funnel.course && 'id' in funnel.course ? String(funnel.course.id) : '',
      is_enabled: funnel.is_enabled,
      config: JSON.stringify(funnel.config ?? {}, null, 2),
      meta_title: funnel.meta_title ?? '',
      meta_description: funnel.meta_description ?? '',
    });
    setShowForm(true);
  };

  const save = async () => {
    if (!form.name.trim() || !form.slug.trim()) {
      toast.error('Name and slug are required');
      return;
    }
    let config: Record<string, unknown>;
    try {
      config = form.config.trim() ? (JSON.parse(form.config) as Record<string, unknown>) : {};
    } catch {
      toast.error('Config must be valid JSON');
      return;
    }
    const payload = {
      slug: form.slug.trim(),
      name: form.name.trim(),
      type: form.type.trim() || undefined,
      course_id: form.course_id ? Number(form.course_id) : null,
      config,
      is_enabled: form.is_enabled,
      meta_title: form.meta_title.trim() || undefined,
      meta_description: form.meta_description.trim() || undefined,
    };
    try {
      setSaving(true);
      if (form.id != null) {
        await adminLmsApi.adminUpdateFunnel(form.id, payload);
        toast.success('Funnel updated');
      } else {
        await adminLmsApi.adminStoreFunnel(payload);
        toast.success('Funnel created');
      }
      setShowForm(false);
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to save funnel');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (funnel: AdminLmsFunnel) => {
    if (!window.confirm(`Delete funnel "${funnel.name}"? This is a soft delete.`)) return;
    try {
      await adminLmsApi.adminDestroyFunnel(funnel.id);
      toast.success('Funnel deleted');
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to delete funnel');
    }
  };

  const courseTitle = (funnel: AdminLmsFunnel) =>
    funnel.course && 'title' in funnel.course ? funnel.course.title : '—';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Funnel Builder</h1>
          <p className="text-sm text-gray-600 mt-1">Landing funnels that collect leads and drive course sales.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          <Plus className="h-4 w-4 mr-2" /> New Funnel
        </button>
      </div>

      {/* Enabled filter */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter funnels by enabled state">
        {(
          [
            { value: '', label: 'All' },
            { value: 'true', label: 'Enabled' },
            { value: 'false', label: 'Disabled' },
          ] as const
        ).map((opt) => (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={enabled === opt.value}
            onClick={() => setEnabled(opt.value)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize transition-colors ${
              enabled === opt.value
                ? 'bg-teal-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center p-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
          </div>
        ) : funnels.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Filter className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-2 text-sm text-gray-500">No funnels found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" style={{ minWidth: '1000px' }}>
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Funnel</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Leads</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Events</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {funnels.map((funnel) => (
                  <tr key={funnel.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-gray-900">{funnel.name}</div>
                      <div className="text-xs text-gray-500">/{funnel.slug} · {funnel.type}</div>
                      <span
                        className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                          funnel.is_enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {funnel.is_enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{courseTitle(funnel)}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{funnel.leads_count.toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{funnel.events_count.toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {funnel.created_at ? new Date(funnel.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/lms/funnels/${funnel.id}/leads`}
                          className="inline-flex items-center rounded-md bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                          title="Leads"
                        >
                          <Users className="h-3.5 w-3.5 mr-1" /> Leads
                        </Link>
                        <Link
                          href={`/admin/lms/funnels/${funnel.id}/analytics`}
                          className="inline-flex items-center rounded-md bg-purple-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-purple-700"
                          title="Analytics"
                        >
                          <BarChart3 className="h-3.5 w-3.5 mr-1" /> Analytics
                        </Link>
                        <button
                          type="button"
                          aria-label={`Edit ${funnel.name}`}
                          title="Edit"
                          onClick={() => openEdit(funnel)}
                          className="inline-flex items-center rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                        >
                          <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${funnel.name}`}
                          title="Delete"
                          onClick={() => remove(funnel)}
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
          <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-500">
            Showing {funnels.length} of {meta.total.toLocaleString()} funnels.
          </div>
        )}
      </div>

      {/* Create / edit modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={form.id ? 'Edit funnel' : 'New funnel'}>
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900">{form.id ? 'Edit funnel' : 'New funnel'}</h3>
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="funnel-name" className="block text-sm font-medium text-gray-700">Name</label>
                  <input
                    id="funnel-name"
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label htmlFor="funnel-slug" className="block text-sm font-medium text-gray-700">Slug</label>
                  <input
                    id="funnel-slug"
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((prev) => ({ ...prev, slug: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                    placeholder="e.g. web-dev-launch"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="funnel-type" className="block text-sm font-medium text-gray-700">Type</label>
                  <input
                    id="funnel-type"
                    type="text"
                    value={form.type}
                    onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                    placeholder="course"
                  />
                </div>
                <div>
                  <label htmlFor="funnel-course" className="block text-sm font-medium text-gray-700">Course</label>
                  <select
                    id="funnel-course"
                    value={form.course_id}
                    onChange={(e) => setForm((prev) => ({ ...prev, course_id: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="">— None —</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>{course.title}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="funnel-config" className="block text-sm font-medium text-gray-700">Config (JSON)</label>
                <textarea
                  id="funnel-config"
                  rows={6}
                  value={form.config}
                  onChange={(e) => setForm((prev) => ({ ...prev, config: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 font-mono text-xs focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label htmlFor="funnel-meta-title" className="block text-sm font-medium text-gray-700">Meta title</label>
                <input
                  id="funnel-meta-title"
                  type="text"
                  value={form.meta_title}
                  onChange={(e) => setForm((prev) => ({ ...prev, meta_title: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label htmlFor="funnel-meta-desc" className="block text-sm font-medium text-gray-700">Meta description</label>
                <textarea
                  id="funnel-meta-desc"
                  rows={2}
                  value={form.meta_description}
                  onChange={(e) => setForm((prev) => ({ ...prev, meta_description: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <input
                  type="checkbox"
                  checked={form.is_enabled}
                  onChange={(e) => setForm((prev) => ({ ...prev, is_enabled: e.target.checked }))}
                  className="h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                />
                Enabled (publicly visible)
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
