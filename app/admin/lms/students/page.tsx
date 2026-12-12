'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Users, Plus, Pencil, Trash2, Search } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi } from '@/services/lms';
import type { AdminLmsStudent, ApiError, PaginationMeta } from '@/types/lms';
import Pagination from '@/components/lms/Pagination';

interface EditFormState {
  name: string;
  email: string;
  phone: string;
  password: string;
}

const EMPTY_EDIT_FORM: EditFormState = {
  name: '',
  email: '',
  phone: '',
  password: '',
};

function fmtDate(value: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function AdminLmsStudentsPage() {
  const { isAuthenticated } = useAdminAuth();
  const [students, setStudents] = useState<AdminLmsStudent[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');

  const [editTarget, setEditTarget] = useState<AdminLmsStudent | null>(null);
  const [editForm, setEditForm] = useState<EditFormState>(EMPTY_EDIT_FORM);
  const [editSaving, setEditSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminLmsStudent | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminLmsApi.adminStudents({ q: search || undefined, page });
      setStudents(res.data);
      setMeta(res.meta);
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(query.trim());
  };

  const openEdit = (student: AdminLmsStudent) => {
    setEditTarget(student);
    setEditForm({
      name: student.name ?? '',
      email: student.email ?? '',
      phone: student.phone ?? '',
      password: '',
    });
  };

  const saveEdit = async () => {
    if (!editTarget) return;
    const name = editForm.name.trim();
    const email = editForm.email.trim();
    if (!name) {
      toast.error('Name is required');
      return;
    }
    if (!email) {
      toast.error('Email is required');
      return;
    }
    if (editForm.password && editForm.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setEditSaving(true);
    try {
      await adminLmsApi.adminUpdateStudent(editTarget.id, {
        name,
        email,
        phone: editForm.phone.trim(),
        ...(editForm.password ? { password: editForm.password } : {}),
      });
      toast.success('Student updated');
      setEditTarget(null);
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to update student');
    } finally {
      setEditSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminLmsApi.adminDestroyStudent(deleteTarget.id);
      toast.success('Student deleted');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to delete student');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Students</h1>
          <p className="mt-1 text-sm text-gray-600">Manage student accounts and their enrollments.</p>
        </div>
        <Link
          href="/admin/lms/students/new"
          className="inline-flex items-center rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          <Plus className="h-4 w-4 mr-2" /> Add Student
        </Link>
      </div>

      <form onSubmit={submitSearch} className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or email…"
            aria-label="Search students"
            className="w-full rounded-md border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <button
          type="submit"
          className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          Search
        </button>
      </form>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center p-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
          </div>
        ) : students.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Users className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-2 text-sm text-gray-500">
              {search ? `No students matching “${search}”.` : 'No students yet. Add your first one.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" style={{ minWidth: '900px' }}>
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Enrolled courses</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Joined</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {students.map((student) => (
                  <tr key={student.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-gray-900">{student.name || 'Unnamed student'}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{student.email || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{student.phone || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{student.enrolled_courses_count}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{fmtDate(student.created_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          aria-label={`Edit ${student.name || 'student'}`}
                          title="Edit"
                          onClick={() => openEdit(student)}
                          className="inline-flex items-center rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                        >
                          <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${student.name || 'student'}`}
                          title="Delete"
                          onClick={() => setDeleteTarget(student)}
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
            <div className="text-sm text-gray-500">
              Showing {students.length} of {meta.total.toLocaleString()} students.
            </div>
            <Pagination meta={meta} onPageChange={setPage} />
          </div>
        )}
      </div>

      {/* Edit modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit student"
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Edit student</h3>
            <p className="mt-1 text-sm text-gray-600">
              Update <span className="font-medium">{editTarget.name || 'this student'}</span>&apos;s account details.
            </p>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="edit-student-name" className="block text-sm font-medium text-gray-700">Name</label>
                <input
                  id="edit-student-name"
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label htmlFor="edit-student-email" className="block text-sm font-medium text-gray-700">Email</label>
                <input
                  id="edit-student-email"
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label htmlFor="edit-student-phone" className="block text-sm font-medium text-gray-700">Phone</label>
                <input
                  id="edit-student-phone"
                  type="tel"
                  value={editForm.phone}
                  onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label htmlFor="edit-student-password" className="block text-sm font-medium text-gray-700">
                  Password <span className="text-gray-400">(leave blank to keep unchanged)</span>
                </label>
                <input
                  id="edit-student-password"
                  type="password"
                  value={editForm.password}
                  onChange={(e) => setEditForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="At least 6 characters"
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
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
          </div>
        </div>
      )}

      {/* Delete confirm modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Delete student"
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Delete student</h3>
            <p className="mt-1 text-sm text-gray-600">
              Delete <span className="font-medium">{deleteTarget.name || 'this student'}</span>? This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
