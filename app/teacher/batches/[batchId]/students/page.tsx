'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { ShieldCheck, CheckCircle2, XCircle } from 'lucide-react';
import TeacherLayout from '@/components/lms/TeacherLayout';
import Breadcrumb from '@/components/Breadcrumb';
import { teacherApi } from '@/services/lms';
import type { ApiError, LmsSession, LmsTeacherStudent } from '@/types/lms';
import { ErrorNote, StatusBadge, StudentAvatar, LoadingBlock, formatDate, formatDateTime } from '../../../_shared';

export default function BatchStudentsPage() {
  const params = useParams();
  const batchId = Number(Array.isArray(params.batchId) ? params.batchId[0] : params.batchId);

  const [students, setStudents] = useState<LmsTeacherStudent[]>([]);
  const [sessions, setSessions] = useState<LmsSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [studentRes, sessionRes] = await Promise.all([
        teacherApi.getBatchStudents(batchId),
        teacherApi.getTeacherSessions(batchId),
      ]);
      setStudents(studentRes);
      setSessions(sessionRes);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <TeacherLayout title="Batch Students" subtitle="Anonymized roster and session attendance">
      <Breadcrumb
        className="mb-6"
        items={[
          { name: 'Courses', href: '/teacher/courses' },
          { name: `Batch ${batchId}`, href: '#', current: true },
          { name: 'Students', current: true },
        ]}
      />

      <div className="mb-4 flex items-center gap-2 rounded-md border border-gray-200 bg-gray-50 px-4 py-3">
        <ShieldCheck className="h-4 w-4 text-teal-600" />
        <p className="text-xs text-gray-600">
          Contact details hidden for privacy — you see only anonymized learning activity.
        </p>
      </div>

      {error && <ErrorNote error={error} />}
      {loading && <LoadingBlock label="Loading students…" />}

      {!loading && (
        <div className="space-y-8">
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-200 px-5 py-4">
              <h3 className="text-lg font-semibold text-gray-900">Students ({students.length})</h3>
            </div>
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
                  {students.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-sm text-gray-500">
                        No students in this batch yet.
                      </td>
                    </tr>
                  )}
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
                            <div
                              className="h-full rounded-full bg-teal-500"
                              style={{ width: `${student.progress_percent}%` }}
                            />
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

          {/* ponytail: per-student attendance (present/joined_at/present_seconds) is not exposed by the
              frozen getBatchStudents() DTO — only the session schedule is. Add the attendance table
              rows when the backend T13 DTO ships them; the session scaffold below is ready for it. */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-200 px-5 py-4">
              <h3 className="text-lg font-semibold text-gray-900">Session attendance</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Session</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Scheduled</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {sessions.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-sm text-gray-500">
                        No sessions scheduled for this batch.
                      </td>
                    </tr>
                  )}
                  {sessions.map((session) => (
                    <tr key={session.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{session.title}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">{formatDateTime(session.scheduled_at)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={session.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </TeacherLayout>
  );
}
