'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle, XCircle, Archive, Star, BookOpen, Plus, Copy } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi, formatPrice } from '@/services/lms';
import type { AdminLmsCategory, AdminLmsCourse, ApiError, PaginationMeta } from '@/types/lms';
import Pagination from '@/components/lms/Pagination';

const TABS = ['all', 'draft', 'pending', 'approved', 'rejected', 'archived'] as const;
type StatusTab = (typeof TABS)[number];

const statusStyles: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-600',
  pending: 'bg-amber-100 text-amber-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  archived: 'bg-blue-100 text-blue-700',
};

function flattenCategories(nodes: AdminLmsCategory[]): AdminLmsCategory[] {
  return nodes.flatMap((node) => [node, ...flattenCategories(node.children ?? [])]);
}

export default function AdminLmsCoursesPage() {
  const { isAuthenticated } = useAdminAuth();
  const [courses, setCourses] = useState<AdminLmsCourse[]>([]);
  const [categories, setCategories] = useState<AdminLmsCategory[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<StatusTab>('pending');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const [rejectTarget, setRejectTarget] = useState<AdminLmsCourse | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [approveTarget, setApproveTarget] = useState<AdminLmsCourse | null>(null);
  const [approveRevenuePercent, setApproveRevenuePercent] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminLmsApi.adminCourses({
        status: tab === 'all' ? undefined : tab,
        category_id: categoryId ? Number(categoryId) : undefined,
        price: price === '' ? undefined : (price as 'free' | 'paid'),
        q: q.trim() || undefined,
        page,
      });
      setCourses(res.data);
      setMeta(res.meta);
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  }, [tab, categoryId, price, q, page]);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  // Categories for the filter select.
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    adminLmsApi
      .adminCategories()
      .then((cats) => {
        if (!cancelled) setCategories(cats);
      })
      .catch(() => {
        /* category filter is non-critical; list still works */
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  // Debounce the search box into `q`.
  useEffect(() => {
    const timer = setTimeout(() => setQ(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Reset to page 1 when filters change.
  useEffect(() => {
    setPage(1);
  }, [tab, categoryId, price, q]);

  const openApprove = (course: AdminLmsCourse) => {
    setApproveRevenuePercent('');
    setApproveTarget(course);
  };

  const confirmApprove = async () => {
    if (!approveTarget) return;
    try {
      const revenuePercent =
        approveRevenuePercent.trim() === '' ? undefined : Number(approveRevenuePercent);
      await adminLmsApi.adminApproveCourse(approveTarget.id, { revenue_percent: revenuePercent });
      toast.success('Course approved');
      setApproveTarget(null);
      setApproveRevenuePercent('');
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to approve course');
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      toast.error('A rejection reason is required');
      return;
    }
    try {
      await adminLmsApi.adminRejectCourse(rejectTarget.id, { reason: rejectReason.trim() });
      toast.success('Course rejected');
      setRejectTarget(null);
      setRejectReason('');
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to reject course');
    }
  };

  const archive = async (course: AdminLmsCourse) => {
    if (!window.confirm(`Archive "${course.title}"? It will be hidden from the catalog.`)) return;
    try {
      await adminLmsApi.adminArchiveCourse(course.id);
      toast.success('Course archived');
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to archive course');
    }
  };

  const toggleFeature = async (course: AdminLmsCourse) => {
    try {
      await adminLmsApi.adminFeatureCourse(course.id, { is_featured: !course.is_featured });
      toast.success(course.is_featured ? 'Removed from featured' : 'Featured');
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to update featured status');
    }
  };

  const duplicate = async (course: AdminLmsCourse) => {
    if (!window.confirm(`Duplicate "${course.title}"? A copy will be created as a draft.`)) return;
    try {
      await adminLmsApi.adminDuplicateCourse(course.id);
      toast.success('Course duplicated');
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to duplicate course');
    }
  };

  const badge = (status: string) =>
    `inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusStyles[status] ?? statusStyles.draft}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Course Moderation</h1>
          <p className="text-sm text-gray-600 mt-1">Review, approve or reject course submissions.</p>
        </div>
        <Link
          href="/admin/lms/courses/new"
          className="inline-flex items-center rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          <Plus className="h-4 w-4 mr-2" /> Add Course
        </Link>
      </div>

      {/* Status tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter courses by status">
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

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div>
          <label htmlFor="course-category" className="block text-xs font-medium text-gray-500 uppercase tracking-wider">
            Category
          </label>
          <select
            id="course-category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="mt-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
          >
            <option value="">All categories</option>
            {flattenCategories(categories).map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="course-price" className="block text-xs font-medium text-gray-500 uppercase tracking-wider">
            Price
          </label>
          <select
            id="course-price"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="mt-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
          >
            <option value="">All prices</option>
            <option value="free">Free</option>
            <option value="paid">Paid</option>
          </select>
        </div>
        <div className="min-w-[220px] flex-1">
          <label htmlFor="course-search" className="block text-xs font-medium text-gray-500 uppercase tracking-wider">
            Search
          </label>
          <input
            id="course-search"
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title, teacher or category…"
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center p-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
          </div>
        ) : courses.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-2 text-sm text-gray-500">No {tab === 'all' ? '' : tab + ' '}courses found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" style={{ minWidth: '1050px' }}>
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Enrollments</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {courses.map((course) => {
                  const canApprove = course.status === 'pending' || course.status === 'rejected';
                  const canReject = course.status === 'pending';
                  const canArchive = course.status === 'approved' || course.status === 'rejected';
                  return (
                    <tr key={course.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center">
                          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md bg-gradient-to-br from-teal-500 to-blue-600">
                            {course.thumbnail_url && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={course.thumbnail_url}
                                alt=""
                                className="absolute inset-0 h-full w-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            )}
                          </div>
                          <div className="ml-3 min-w-0">
                            <div className="max-w-[16rem] truncate">
                              <Link
                                href={`/admin/lms/courses/${course.id}/edit`}
                                title={`Edit ${course.title}`}
                                className="block truncate text-sm font-medium text-gray-900 hover:text-teal-700"
                              >
                                {course.title}
                              </Link>
                            </div>
                            <div className="text-xs text-gray-500 truncate">{course.teacher?.name ?? '—'}</div>
                            <div className="flex items-center gap-1 text-xs text-gray-400">
                              {course.is_featured && <Star className="h-3 w-3 fill-amber-400 text-amber-400" />}
                              {course.category?.name}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700 capitalize">{course.type}</td>
                      <td className="px-4 py-3">
                        <span className={badge(course.status)}>{course.status}</span>
                        {course.rejection_reason && (
                          <div className="mt-1 max-w-[16rem] truncate text-xs text-gray-400" title={course.rejection_reason}>
                            {course.rejection_reason}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {course.is_free ? 'Free' : formatPrice(course.effective_price)}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{course.enrollment_count.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {canApprove && (
                            <button
                              type="button"
                              aria-label={`Approve ${course.title}`}
                              title="Approve"
                              onClick={() => openApprove(course)}
                              className="inline-flex items-center rounded-md bg-green-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-green-700"
                            >
                              <CheckCircle className="h-3.5 w-3.5 mr-1" /> Approve
                            </button>
                          )}
                          {canReject && (
                            <button
                              type="button"
                              aria-label={`Reject ${course.title}`}
                              title="Reject"
                              onClick={() => setRejectTarget(course)}
                              className="inline-flex items-center rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                            >
                              <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                            </button>
                          )}
                          {course.status === 'approved' && (
                            <button
                              type="button"
                              aria-label={course.is_featured ? `Unfeature ${course.title}` : `Feature ${course.title}`}
                              title={course.is_featured ? 'Unfeature' : 'Feature'}
                              onClick={() => toggleFeature(course)}
                              className={`inline-flex items-center rounded-md px-2.5 py-1.5 text-xs font-medium ${
                                course.is_featured
                                  ? 'bg-amber-500 text-white hover:bg-amber-600'
                                  : 'bg-gray-600 text-white hover:bg-gray-700'
                              }`}
                            >
                              <Star className="h-3.5 w-3.5 mr-1" />
                              {course.is_featured ? 'Featured' : 'Feature'}
                            </button>
                          )}
                          {canArchive && (
                            <button
                              type="button"
                              aria-label={`Archive ${course.title}`}
                              title="Archive"
                              onClick={() => archive(course)}
                              className="inline-flex items-center rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                            >
                              <Archive className="h-3.5 w-3.5 mr-1" /> Archive
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Duplicate ${course.title}`}
                            title="Duplicate"
                            onClick={() => duplicate(course)}
                            className="inline-flex items-center rounded-md border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                          >
                            <Copy className="h-3.5 w-3.5 mr-1" /> Duplicate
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
              Showing {courses.length} of {meta.total.toLocaleString()} {tab === 'all' ? '' : tab + ' '}courses.
            </div>
            <Pagination meta={meta} onPageChange={setPage} />
          </div>
        )}
      </div>

      {/* Approve modal */}
      {approveTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Approve course"
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Approve course</h3>
            <p className="mt-1 text-sm text-gray-600">
              Approve <span className="font-medium">{approveTarget.title}</span>?
            </p>
            <label htmlFor="course-approve-revenue" className="mt-4 block text-sm font-medium text-gray-700">
              Revenue % (final) <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input
              id="course-approve-revenue"
              type="number"
              min="0"
              max="100"
              step="1"
              value={approveRevenuePercent}
              onChange={(e) => setApproveRevenuePercent(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
              placeholder="e.g. 50"
            />
            <p className="mt-1 text-xs text-gray-500">
              Sets the final admin-approved revenue share for the course&apos;s instructor(s).
            </p>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label="Reject course">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Reject course</h3>
            <p className="mt-1 text-sm text-gray-600">
              Reject <span className="font-medium">{rejectTarget.title}</span>? The reason is shown to the teacher.
            </p>
            <label htmlFor="course-reject-reason" className="mt-4 block text-sm font-medium text-gray-700">
              Reason
            </label>
            <textarea
              id="course-reject-reason"
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
              placeholder="e.g. missing curriculum"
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
    </div>
  );
}