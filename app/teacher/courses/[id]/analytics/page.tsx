'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Eye, Users, Banknote, Gauge, Star, PlayCircle } from 'lucide-react';
import TeacherLayout from '@/components/lms/TeacherLayout';
import Breadcrumb from '@/components/Breadcrumb';
import StatCard from '@/components/lms/StatCard';
import { teacherApi, formatPrice } from '@/services/lms';
import type { ApiError, LmsAnalytics } from '@/types/lms';
import { ErrorNote, durationLabel, LoadingBlock } from '../../../_shared';

type DayPoint = { date: string; value: number };

function BarChart({ points, valueFormatter }: { points: DayPoint[]; valueFormatter: (n: number) => string }) {
  const max = Math.max(1, ...points.map((p) => p.value));
  if (points.length === 0) {
    return <p className="py-6 text-center text-sm text-gray-500">No data yet.</p>;
  }
  return (
    <div aria-label="Daily trend bar chart" className="flex h-40 items-end gap-1">
      {points.map((p) => (
        <div key={p.date} className="flex flex-1 flex-col items-center gap-1" title={`${p.date}: ${valueFormatter(p.value)}`}>
          <div
            className="w-full rounded-t bg-gradient-to-t from-teal-500 to-teal-400 transition-all"
            style={{ height: `${(p.value / max) * 100}%`, minHeight: p.value > 0 ? '4px' : '2px' }}
          />
        </div>
      ))}
    </div>
  );
}

export default function CourseAnalyticsPage() {
  const params = useParams();
  const courseId = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const [analytics, setAnalytics] = useState<LmsAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    let active = true;
    teacherApi
      .getAnalytics(courseId)
      .then((res) => {
        if (active) setAnalytics(res);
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

  return (
    <TeacherLayout title="Analytics" subtitle="Course performance at a glance">
      <Breadcrumb
        className="mb-6"
        items={[
          { name: 'Courses', href: '/teacher/courses' },
          { name: `Course ${courseId}`, href: `/teacher/courses/${courseId}` },
          { name: 'Analytics', current: true },
        ]}
      />

      {error && <ErrorNote error={error} />}
      {loading && !analytics && <LoadingBlock label="Loading analytics…" />}

      {analytics && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="Views" value={analytics.views.total} icon={Eye} />
            <StatCard label="Enrollments" value={analytics.enrollments.total} icon={Users} />
            <StatCard label="Revenue" value={formatPrice(analytics.revenue.total)} icon={Banknote} />
            <StatCard label="Completion rate" value={`${analytics.completion_rate ?? 0}%`} icon={Gauge} />
            <StatCard
              label="Avg rating"
              value={analytics.avg_rating ? analytics.avg_rating.toFixed(1) : '—'}
              icon={Star}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <ChartCard
              title="Views by day"
              points={analytics.views.by_day.map((d) => ({ date: d.date, value: d.views }))}
              total={analytics.views.total}
            />
            <ChartCard
              title="Enrollments by day"
              points={analytics.enrollments.by_day.map((d) => ({ date: d.date, value: d.enrollments }))}
              total={analytics.enrollments.total}
            />
            <ChartCard
              title="Revenue by day (₹)"
              points={analytics.revenue.by_day.map((d) => ({ date: d.date, value: Math.round(d.revenue / 100) }))}
              total={Math.round(analytics.revenue.total / 100)}
            />
          </div>

          <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-200 px-5 py-4">
              <h3 className="text-lg font-semibold text-gray-900">Top lessons</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Lesson</th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Duration</th>
                    <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Views</th>
                    <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-500">Watch time (h)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {analytics.top_lessons.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-500">
                        No lesson activity yet.
                      </td>
                    </tr>
                  )}
                  {analytics.top_lessons.map((lesson) => (
                    <tr key={lesson.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-2 text-sm font-medium text-gray-900">
                          <PlayCircle className="h-4 w-4 text-gray-400" />
                          {lesson.title}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">{durationLabel(lesson.duration_seconds)}</td>
                      <td className="px-4 py-3 text-right text-sm text-gray-900">{lesson.views}</td>
                      <td className="px-4 py-3 text-right text-sm text-gray-700">
                        {(lesson.total_watch_seconds / 3600).toFixed(1)}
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

function ChartCard({ title, points, total }: { title: string; points: DayPoint[]; total: number }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        <span className="text-sm font-bold text-teal-600">{total}</span>
      </div>
      <BarChart points={points} valueFormatter={(n) => `${n}`} />
      <div className="mt-2 flex justify-between text-[10px] text-gray-400">
        <span>{points[0]?.date}</span>
        <span>{points[points.length - 1]?.date}</span>
      </div>
    </div>
  );
}
