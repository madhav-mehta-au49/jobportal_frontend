'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, Users, BookOpen } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi } from '@/services/lms';
import { api } from '@/app/services/api';
import type { AdminLmsCourse, ApiError } from '@/types/lms';

interface StudentOption {
  user_id: number;
  name: string;
  email: string;
}

interface EnrollResult {
  created?: number;
  skipped?: number;
}

/** Extract the candidates array defensively across possible response envelopes. */
function extractCandidates(payload: unknown): StudentOption[] {
  if (!payload || typeof payload !== 'object') return [];
  const anyPayload = payload as { data?: unknown; status?: string };
  const nested = anyPayload.data ?? anyPayload;
  if (Array.isArray(nested)) return nested as StudentOption[];
  if (nested && typeof nested === 'object' && Array.isArray((nested as { data?: unknown }).data)) {
    return (nested as { data: StudentOption[] }).data;
  }
  return [];
}

export default function AdminLmsNewEnrollmentPage() {
  const router = useRouter();
  const { isAuthenticated } = useAdminAuth();
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [courses, setCourses] = useState<AdminLmsCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
  const [selectedCourseIds, setSelectedCourseIds] = useState<number[]>([]);

  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const [candidatesRes, coursesRes] = await Promise.all([
        api.get('/candidates?per_page=100'),
        adminLmsApi.adminCourses({ status: 'approved', per_page: 100 }),
      ]);
const candidates = extractCandidates(candidatesRes.data).filter((c) => c.user_id && c.name);
// Dedupe by user_id — a user may have multiple candidate rows.
setStudents(
  Array.from(new Map(candidates.map((c) => [c.user_id, c])).values())
);
setCourses(coursesRes.data);
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load students and courses');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) => s.name.toLowerCase().includes(q) || (s.email || '').toLowerCase().includes(q)
    );
  }, [students, studentSearch]);

  const toggleStudent = (id: number) =>
    setSelectedStudentIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleCourse = (id: number) =>
    setSelectedCourseIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleAllStudents = () =>
    setSelectedStudentIds((prev) =>
      filteredStudents.length > 0 && filteredStudents.every((s) => prev.includes(s.user_id))
        ? []
        : filteredStudents.map((s) => s.user_id)
    );

  const toggleAllCourses = () =>
    setSelectedCourseIds((prev) =>
      courses.length > 0 && courses.every((c) => prev.includes(c.id)) ? [] : courses.map((c) => c.id)
    );

  const submit = async () => {
    if (selectedStudentIds.length === 0) {
      toast.error('Select at least one student');
      return;
    }
    if (selectedCourseIds.length === 0) {
      toast.error('Select at least one course');
      return;
    }
    try {
      setSaving(true);
      const result = (await adminLmsApi.adminStoreEnrollment({
        user_ids: selectedStudentIds,
        course_ids: selectedCourseIds,
      })) as unknown as EnrollResult;
      const created = result?.created ?? 0;
      const skipped = result?.skipped ?? 0;
      toast.success(`${created} enrolled, ${skipped} skipped`);
      router.push('/admin/lms/enrollments');
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to enroll students');
    } finally {
      setSaving(false);
    }
  };

  const selectionBox = 'max-h-72 overflow-y-auto rounded-md border border-gray-300';

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Enroll Students</h1>
        <p className="mt-1 text-sm text-gray-600">
          Manually enroll one or more students into one or more courses.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-gray-200 bg-white p-16 shadow-sm">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Students */}
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-teal-600" />
                <h2 className="text-sm font-semibold text-gray-900">Students</h2>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>{selectedStudentIds.length} selected</span>
                <button
                  type="button"
                  onClick={toggleAllStudents}
                  className="rounded-md border border-gray-300 px-2 py-1 font-medium text-gray-700 hover:bg-gray-50"
                >
                  Select all
                </button>
              </div>
            </div>
            <input
              type="text"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Search students by name or emailâ€¦"
              className="mt-3 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
            />
            {students.length === 0 ? (
              <p className="mt-4 text-sm text-gray-500">No candidates found to enroll.</p>
            ) : (
              <div className={`mt-3 divide-y divide-gray-100 ${selectionBox}`}>
                {filteredStudents.length === 0 ? (
                  <p className="p-4 text-sm text-gray-500">No students match your search.</p>
                ) : (
                  filteredStudents.map((student) => {
                    const checked = selectedStudentIds.includes(student.user_id);
                    return (
                      <label
                        key={`${student.user_id}-${student.id ?? ''}`}
                        className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-gray-50"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStudent(student.user_id)}
                          className="mt-0.5 h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-gray-900">{student.name}</span>
                          <span className="block truncate text-xs text-gray-500">{student.email}</span>
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Courses */}
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-teal-600" />
                <h2 className="text-sm font-semibold text-gray-900">Courses</h2>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>{selectedCourseIds.length} selected</span>
                <button
                  type="button"
                  onClick={toggleAllCourses}
                  className="rounded-md border border-gray-300 px-2 py-1 font-medium text-gray-700 hover:bg-gray-50"
                >
                  Select all
                </button>
              </div>
            </div>
            {courses.length === 0 ? (
              <p className="mt-4 text-sm text-gray-500">No approved courses yet.</p>
            ) : (
              <div className={`mt-3 divide-y divide-gray-100 ${selectionBox}`}>
                {courses.map((course) => {
                  const checked = selectedCourseIds.includes(course.id);
                  return (
                    <label
                      key={course.id}
                      className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-gray-50"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCourse(course.id)}
                        className="mt-0.5 h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-gray-900">{course.title}</span>
                        <span className="block text-xs text-gray-500">{course.category?.name ?? 'Uncategorized'}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="text-sm text-gray-600">
          <span className="font-medium">{selectedStudentIds.length}</span> student(s) ×{' '}
          <span className="font-medium">{selectedCourseIds.length}</span> course(s) selected
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={saving || loading}
          className="inline-flex items-center rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
        >
          <UserPlus className="h-4 w-4 mr-2" /> {saving ? 'Enrollingâ€¦' : 'Enroll Students'}
        </button>
      </div>
    </div>
  );
}