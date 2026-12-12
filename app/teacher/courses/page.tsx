'use client';

import React from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Plus, Pencil, ListOrdered, Send, Star, Users } from 'lucide-react';
import TeacherLayout from '@/components/lms/TeacherLayout';
import { useTeacherCourses } from '@/hooks/useTeacherCourses';
import { teacherApi, formatPrice } from '@/services/lms';
import type { ApiError, LmsTeacherCourse } from '@/types/lms';
import { ErrorNote, StatusBadge, LoadingBlock, btnPrimary, btnSecondary } from '../_shared';

export default function TeacherCoursesPage() {
  const { courses, loading, error, refetch } = useTeacherCourses();

  const submitForReview = async (course: LmsTeacherCourse) => {
    if (!window.confirm(`Submit "${course.title}" for review?`)) return;
    try {
      await teacherApi.updateCourse(course.id, { status: 'pending' });
      toast.success('Submitted for review');
      refetch();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to submit course');
    }
  };

  return (
    <TeacherLayout title="Courses" subtitle="Create and manage your courses">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">{courses.length} course(s)</p>
          <Link href="/teacher/courses/new" className={btnPrimary}>
            <Plus className="h-4 w-4" />
            New Course
          </Link>
        </div>

        {error && <ErrorNote error={error} />}
        {loading && !courses.length && <LoadingBlock label="Loading courses…" />}

        {!loading && !courses.length && (
          <div className="rounded-xl border border-gray-200 bg-white p-10 text-center shadow-sm">
            <p className="text-lg font-semibold text-gray-900">No courses yet</p>
            <p className="mt-1 text-sm text-gray-600">Create your first course to start teaching.</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <Link href="/teacher/courses/new" className={btnPrimary}>
                Create course
              </Link>
              <Link href="/teacher/application" className={btnSecondary}>
                Become an instructor
              </Link>
            </div>
          </div>
        )}

        {courses.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Course</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Type</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Price</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Enrollments</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Rating</th>
                    <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {courses.map((course) => (
                    <tr key={course.id} className="hover:bg-gray-50">
                      <td className="max-w-[240px] px-4 py-3">
                        <Link href={`/teacher/courses/${course.id}`} className="block text-sm font-medium text-gray-900 hover:text-teal-700">
                          {course.title}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-gray-500">{course.short_description || '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-sm capitalize text-gray-700">{course.type}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={course.status} />
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {course.is_free ? 'Free' : formatPrice(course.price)}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-gray-400" />
                          {course.enrollment_count}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {course.avg_rating ? (
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {course.avg_rating.toFixed(1)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/teacher/courses/${course.id}`}
                            className="rounded-md bg-blue-600 px-2 py-1 text-xs font-medium text-white hover:bg-blue-700"
                            title="Edit course"
                          >
                            <Pencil className="h-3 w-3" />
                          </Link>
                          <Link
                            href={`/teacher/courses/${course.id}/curriculum`}
                            className="rounded-md bg-teal-600 px-2 py-1 text-xs font-medium text-white hover:bg-teal-700"
                            title="Curriculum"
                          >
                            <ListOrdered className="h-3 w-3" />
                          </Link>
                          {(course.status === 'draft' || course.status === 'rejected') && (
                            <button
                              type="button"
                              onClick={() => submitForReview(course)}
                              className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2 py-1 text-xs font-medium text-white hover:bg-amber-600"
                              title="Submit for review"
                            >
                              <Send className="h-3 w-3" />
                              Review
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </TeacherLayout>
  );
}
