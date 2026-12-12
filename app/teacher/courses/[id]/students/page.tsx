'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, CheckCircle2, XCircle } from 'lucide-react';
import TeacherLayout from '@/components/lms/TeacherLayout';
import Breadcrumb from '@/components/Breadcrumb';
import { useTeacherCourse } from '@/hooks/useTeacherCourses';
import { teacherApi } from '@/services/lms';
import type { ApiError, LmsTeacherStudent } from '@/types/lms';
import { ErrorNote, StudentAvatar, LoadingBlock, formatDate } from '../../../_shared';

export default function CourseStudentsPage() {
  const params = useParams();
  const courseId = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const { course } = useTeacherCourse(courseId);
  const [students, setStudents] = useState<LmsTeacherStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    let active = true;
    teacherApi
      .getStudents(courseId)
      .then((res) => {
        if (active) setStudents(res);
      })
      .catch((err) => {
        if (active) setError(err as ApiError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [courseId]);

  const showBatches = course && (course.type === 'live' || course.type === 'stream');

  return (
    <TeacherLayout title="Students" subtitle="Your enrolled students">
      <Breadcrumb
        className="mb-6"
        items={[
          { name: 'Courses', href: '/teacher/courses' },
          { name: course?.title ?? `Course ${courseId}`, href: `/teacher/courses/${courseId}` },
          { name: 'Students', current: true },
        ]}
      />

      {showBatches && course.batches && course.batches.length > 0 && (
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-gray-900">Batches</h3>
          <div className="flex flex-wrap gap-2">
            {course.batches.map((batch) => (
              <Link
                key={batch.id}
                href={`/teacher/batches/${batch.id}/students`}
                className="rounded-md border border-teal-200 bg-teal-50 px-3 py-1.5 text-sm font-medium text-teal-700 hover:bg-teal-100"
              >
                {batch.title} · {batch.enrolled_count}/{batch.capacity}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="mb-4 flex items-center gap-2 rounded-md border border-gray-200 bg-gray-50 px-4 py-3">
        <ShieldCheck className="h-4 w-4 text-teal-600" />
        <p className="text-xs text-gray-600">
          Contact details hidden for privacy — you see only anonymized learning activity.
        </p>
      </div>

      {error && <ErrorNote error={error} />}
      {loading && !students.length && <LoadingBlock label="Loading students…" />}

      {!loading && students.length === 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center shadow-sm">
          <p className="text-sm text-gray-600">No students enrolled yet.</p>
        </div>
      )}

      {students.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Student</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Progress</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Last active</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Sessions attended</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {students.map((student) => (
                  <tr key={student.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <StudentAvatar name={student.name} avatar={student.avatar_url} size="sm" />
                        <span className="text-sm font-medium text-gray-900">{student.name || 'Student'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-gray-200">
                          <div className="h-full rounded-full bg-teal-500" style={{ width: `${student.progress_percent}%` }} />
                        </div>
                        <span className="text-sm text-gray-700">{student.progress_percent}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{formatDate(student.last_active_at)}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{student.attended_sessions}</td>
                    <td className="px-4 py-3">
                      {student.completed ? (
                        <CheckCircle2 className="h-5 w-5 text-green-600" />
                      ) : (
                        <XCircle className="h-5 w-5 text-gray-300" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </TeacherLayout>
  );
}
