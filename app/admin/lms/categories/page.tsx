'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Folder, Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi } from '@/services/lms';
import type { AdminLmsCategory, ApiError } from '@/types/lms';

type FlatCategory = { node: AdminLmsCategory; depth: number };

function flattenTree(nodes: AdminLmsCategory[], depth = 0): FlatCategory[] {
  return nodes.flatMap((node) => [{ node, depth }, ...flattenTree(node.children ?? [], depth + 1)]);
}

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

interface FormState {
  id: number | null;
  name: string;
  slug: string;
  parent_id: string;
  icon: string;
  sort_order: string;
  is_active: boolean;
}

const emptyForm: FormState = {
  id: null,
  name: '',
  slug: '',
  parent_id: '',
  icon: '',
  sort_order: '0',
  is_active: true,
};

export default function AdminLmsCategoriesPage() {
  const { isAuthenticated } = useAdminAuth();
  const [categories, setCategories] = useState<AdminLmsCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setCategories(await adminLmsApi.adminCategories());
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  const openCreate = () => {
    setForm(emptyForm);
    setSlugTouched(false);
    setShowForm(true);
  };

  const openEdit = (node: AdminLmsCategory) => {
    setForm({
      id: node.id,
      name: node.name,
      slug: node.slug,
      parent_id: node.children ? '' : '', // parent id is not on the DTO; start flat
      icon: node.icon ?? '',
      sort_order: node.sort_order != null ? String(node.sort_order) : '0',
      is_active: node.is_active !== false,
    });
    setSlugTouched(true);
    setShowForm(true);
  };

  const onNameChange = (name: string) => {
    setForm((prev) => ({ ...prev, name, slug: slugTouched ? prev.slug : slugify(name) }));
  };

  // Options exclude self + descendants while editing (parent select).
  const editIds = new Set<number>();
  if (form.id != null) {
    const self = categories.find((c) => c.id === form.id);
    editIds.add(form.id);
    if (self) flattenTree(self.children ?? []).forEach((f) => editIds.add(f.node.id));
  }
  const parentOptions = flattenTree(categories).filter((f) => !editIds.has(f.node.id));

  const save = async () => {
    if (!form.name.trim()) {
      toast.error('Name is required');
      return;
    }
    const payload = {
      name: form.name.trim(),
      parent_id: form.parent_id ? Number(form.parent_id) : null,
      slug: form.slug.trim() || slugify(form.name),
      icon: form.icon.trim() || undefined,
      sort_order: Number(form.sort_order) || 0,
      is_active: form.is_active,
    };
    try {
      setSaving(true);
      if (form.id != null) {
        await adminLmsApi.adminUpdateCategory(form.id, payload);
        toast.success('Category updated');
      } else {
        await adminLmsApi.adminStoreCategory(payload);
        toast.success('Category created');
      }
      setShowForm(false);
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to save category');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (node: AdminLmsCategory) => {
    if (!window.confirm(`Delete "${node.name}"? Categories with courses or children cannot be deleted.`)) return;
    try {
      await adminLmsApi.adminDestroyCategory(node.id);
      toast.success('Category deleted');
      load();
    } catch (err) {
      // 422 lms_category_in_use → backend message is most useful here.
      toast.error((err as ApiError).message || 'Failed to delete category');
    }
  };

  const rows = flattenTree(categories);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">LMS Categories</h1>
          <p className="text-sm text-gray-600 mt-1">Organize the course catalog into a hierarchy.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          <Plus className="h-4 w-4 mr-2" /> Add Category
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center p-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
          </div>
        ) : rows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Folder className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-2 text-sm text-gray-500">No categories yet. Create your first one.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Slug</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Order</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Courses</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Active</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map(({ node, depth }) => (
                  <tr key={node.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center" style={{ paddingLeft: `${depth * 24}px` }}>
                        {node.icon ? (
                          <span className="mr-2 text-sm" aria-hidden="true">{node.icon}</span>
                        ) : (
                          <Folder className="mr-2 h-4 w-4 shrink-0 text-teal-500" />
                        )}
                        <span className="text-sm font-medium text-gray-900">{node.name}</span>
                        {(node.children?.length ?? 0) > 0 && (
                          <span className="ml-2 text-xs text-gray-400">({node.children!.length})</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{node.slug}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{node.sort_order ?? 0}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{node.courses_count ?? 0}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          node.is_active !== false ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {node.is_active !== false ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          aria-label={`Edit ${node.name}`}
                          title="Edit"
                          onClick={() => openEdit(node)}
                          className="inline-flex items-center rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                        >
                          <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${node.name}`}
                          title="Delete"
                          onClick={() => remove(node)}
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
      </div>

      {/* Create / edit modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={form.id ? 'Edit category' : 'Add category'}>
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">{form.id ? 'Edit category' : 'Add category'}</h3>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="cat-name" className="block text-sm font-medium text-gray-700">Name</label>
                <input
                  id="cat-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => onNameChange(e.target.value)}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label htmlFor="cat-slug" className="block text-sm font-medium text-gray-700">Slug</label>
                <input
                  id="cat-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setForm((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                  placeholder="auto-generated from name"
                />
              </div>
              <div>
                <label htmlFor="cat-parent" className="block text-sm font-medium text-gray-700">Parent</label>
                <select
                  id="cat-parent"
                  value={form.parent_id}
                  onChange={(e) => setForm((prev) => ({ ...prev, parent_id: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">— Top level —</option>
                  {parentOptions.map(({ node, depth }) => (
                    <option key={node.id} value={node.id}>
                      {'\u00A0'.repeat(depth * 2)}{node.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cat-icon" className="block text-sm font-medium text-gray-700">Icon (emoji)</label>
                  <input
                    id="cat-icon"
                    type="text"
                    value={form.icon}
                    onChange={(e) => setForm((prev) => ({ ...prev, icon: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                    placeholder="e.g. 🎓"
                  />
                </div>
                <div>
                  <label htmlFor="cat-order" className="block text-sm font-medium text-gray-700">Sort order</label>
                  <input
                    id="cat-order"
                    type="number"
                    value={form.sort_order}
                    onChange={(e) => setForm((prev) => ({ ...prev, sort_order: e.target.value }))}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                  className="h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                />
                Active (visible in catalog)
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
