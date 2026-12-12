'use client';

import React from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Users,
  Banknote,
  Star,
  PlusCircle,
  ArrowRight,
} from 'lucide-react';
import TeacherLayout from '@/components/lms/TeacherLayout';
import StatCard from '@/components/lms/StatCard';
import { useTeacherDashboard } from '@/hooks/useTeacherCourses';
import { formatPrice } from '@/services/lms';
import { ErrorNote, StudentAvatar, LoadingBlock } from './_shared';

export default function TeacherDashboardPage() {
  const { dashboard, loading, error } = useTeacherDashboard();

  return (
    <TeacherLayout title="Dashboard" subtitle="Overview of your teaching on JobLumin">
      <div className="space-y-8">
        {error && <ErrorNote error={error} />}

        {loading && !dashboard && <LoadingBlock label="Loading dashboard…" />}

        {dashboard && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Total courses" value={dashboard.total_courses} icon={BookOpen} />
              <StatCard label="Published" value={dashboard.published} icon={CheckCircle2} />
              <StatCard label="Pending review" value={dashboard.pending} icon={Clock} />
              <StatCard label="Students" value={dashboard.students} icon={Users} />
              <StatCard label="Revenue (total)" value={formatPrice(dashboard.revenue_total)} icon={Banknote} />
              <StatCard label="Revenue (pending)" value={formatPrice(dashboard.revenue_pending)} icon={Banknote} />
              <StatCard
                label="Average rating"
                value={dashboard.avg_rating ? dashboard.avg_rating.toFixed(1) : '—'}
                icon={Star}
              />
            </div>

            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Recent enrollments</h3>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/teacher/application"
                  className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Become an instructor
                </Link>
                <Link
                  href="/teacher/courses/new"
                  className="inline-flex items-center gap-1.5 rounded-md bg-teal-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-700"
                >
                  <PlusCircle className="h-4 w-4" />
                  Create course
                </Link>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Student</th>
                      <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Course</th>
                      <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Progress</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {dashboard.recent_enrollments.length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-4 py-8 text-center text-sm text-gray-500">
                          No enrollments yet — share your course to get your first students.
                        </td>
                      </tr>
                    )}
                    {dashboard.recent_enrollments.map((student) => (
                      <tr key={student.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <StudentAvatar name={student.name} avatar={student.avatar} size="sm" />
                            <span className="text-sm font-medium text-gray-900">{student.name || 'Student'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-700">{student.course_title || '—'}</td>
                        <td className="px-4 py-3 text-right text-sm font-medium text-gray-900">
                          {student.progress_percent}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-gray-200 bg-gray-50 px-4 py-3">
                <Link
                  href="/teacher/courses"
                  className="inline-flex items-center gap-1 text-sm font-medium text-teal-600 hover:text-teal-700"
                >
                  Manage courses <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </TeacherLayout>
  );
}
