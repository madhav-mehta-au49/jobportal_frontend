'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Wallet, GraduationCap, BookOpen, Users, CreditCard, BarChart3, Tags, Settings, Filter, Star, TrendingUp } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi, formatPrice } from '@/services/lms';
import type { AdminLmsAnalytics } from '@/types/lms';
import StatCard from '@/components/lms/StatCard';

const quickLinks = [
  { name: 'Courses', href: '/admin/lms/courses', icon: BookOpen },
  { name: 'Teachers', href: '/admin/lms/teachers', icon: Users },
  { name: 'Payments', href: '/admin/lms/payments', icon: CreditCard },
  { name: 'Payouts', href: '/admin/lms/payouts', icon: Wallet },
  { name: 'Categories', href: '/admin/lms/categories', icon: Tags },
  { name: 'Settings', href: '/admin/lms/settings', icon: Settings },
  { name: 'Funnels', href: '/admin/lms/funnels', icon: Filter },
];

export default function AdminLmsDashboard() {
  const router = useRouter();
  const { isAuthenticated } = useAdminAuth();
  const [analytics, setAnalytics] = useState<AdminLmsAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        const data = await adminLmsApi.adminAnalytics();
        if (!cancelled) setAnalytics(data);
      } catch (err) {
        if (!cancelled) {
          toast.error((err as { message?: string }).message || 'Failed to load LMS analytics');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  const total = analytics?.total_revenue ?? 0;
  const enrollments = analytics?.enrollments ?? 0;
  const topCourses = analytics?.top_courses ?? [];
  const leaderboard = analytics?.teacher_leaderboard ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">LMS Overview</h1>
        <p className="mt-1 text-sm text-gray-600">Revenue, enrollments and top performers across the learning marketplace.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Revenue" value={formatPrice(total)} icon={Wallet} sub="All-time gross" />
        <StatCard label="Enrollments" value={enrollments.toLocaleString()} icon={GraduationCap} sub="Total course enrollments" />
        <StatCard label="Top Courses" value={topCourses.length} icon={BookOpen} sub="Best sellers by enrollment" />
        <StatCard label="Top Teachers" value={leaderboard.length} icon={Users} sub="By generated revenue" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top courses */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <TrendingUp className="h-4 w-4 text-teal-600" /> Top Courses
            </h2>
            <Link href="/admin/lms/courses" className="text-xs font-medium text-teal-600 hover:text-teal-700">
              View all →
            </Link>
          </div>
          <ul className="divide-y divide-gray-100">
            {topCourses.length === 0 && (
              <li className="px-5 py-8 text-center text-sm text-gray-500">No course data yet.</li>
            )}
            {topCourses.map((course) => (
              <li key={course.id} className="flex items-center justify-between gap-4 px-5 py-3">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => router.push(`/admin/lms/courses`)}
                    className="block max-w-full truncate text-sm font-medium text-gray-900 hover:text-teal-700"
                  >
                    {course.title}
                  </button>
                  <p className="text-xs text-gray-500">{course.enrollment_count.toLocaleString()} enrollments</p>
                </div>
                <div className="flex shrink-0 items-center gap-1 text-xs text-gray-600">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {course.avg_rating > 0 ? course.avg_rating.toFixed(1) : '—'}
                  <span className="text-gray-400">({course.rating_count})</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Teacher leaderboard */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <BarChart3 className="h-4 w-4 text-teal-600" /> Teacher Leaderboard
            </h2>
            <Link href="/admin/lms/teachers" className="text-xs font-medium text-teal-600 hover:text-teal-700">
              View all →
            </Link>
          </div>
          <ul className="divide-y divide-gray-100">
            {leaderboard.length === 0 && (
              <li className="px-5 py-8 text-center text-sm text-gray-500">No teacher revenue yet.</li>
            )}
            {leaderboard.map((teacher) => (
              <li key={teacher.teacher_id} className="flex items-center justify-between gap-4 px-5 py-3">
                <span className="min-w-0 truncate text-sm font-medium text-gray-900">{teacher.teacher_name || 'Unnamed teacher'}</span>
                <span className="shrink-0 text-sm font-semibold text-teal-700">{formatPrice(teacher.total_revenue)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Quick links */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-900">Manage</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {quickLinks.map(({ name, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 rounded-lg border border-gray-200 px-4 py-3 text-sm font-medium text-gray-700 transition-colors hover:border-teal-500 hover:bg-teal-50 hover:text-teal-700"
            >
              <Icon className="h-4 w-4 text-teal-600" />
              {name}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
