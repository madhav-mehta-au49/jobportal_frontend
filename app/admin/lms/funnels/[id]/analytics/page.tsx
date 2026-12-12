'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Eye, Users, MousePointerClick, TrendingUp, BarChart3 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi } from '@/services/lms';
import type { ApiError } from '@/types/lms';
import StatCard from '@/components/lms/StatCard';

interface FunnelAnalytics {
  totals: { views: number; leads: number; conversions: number };
  conversion_rate: number;
  by_date: Array<{ date: string; views: number; leads: number; conversions: number }>;
  lead_status: Record<string, number>;
}

const statusColors: Record<string, string> = {
  new: 'bg-blue-100 text-blue-700',
  contacted: 'bg-amber-100 text-amber-700',
  converted: 'bg-green-100 text-green-700',
  closed: 'bg-gray-100 text-gray-600',
};

export default function AdminLmsFunnelAnalyticsPage() {
  const params = useParams<{ id: string }>();
  const funnelId = Number(params?.id);
  const { isAuthenticated } = useAdminAuth();

  const [analytics, setAnalytics] = useState<FunnelAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated || !funnelId) return;
    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        const data = await adminLmsApi.adminFunnelAnalytics(funnelId);
        if (!cancelled) setAnalytics(data);
      } catch (err) {
        if (!cancelled) toast.error((err as ApiError).message || 'Failed to load funnel analytics');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, funnelId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
        No analytics available.
      </div>
    );
  }

  const { totals, conversion_rate, by_date, lead_status } = analytics;
  const maxMetric = Math.max(1, ...by_date.flatMap((d) => [d.views, d.leads, d.conversions]));
  const leadEntries = Object.entries(lead_status);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Funnel Analytics</h1>
        <p className="text-sm text-gray-600 mt-1">Views, leads and conversions over time.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Views" value={totals.views.toLocaleString()} icon={Eye} sub="Impressions tracked" />
        <StatCard label="Leads" value={totals.leads.toLocaleString()} icon={Users} sub="Form submissions" />
        <StatCard label="Conversions" value={totals.conversions.toLocaleString()} icon={MousePointerClick} sub="Purchases attributed" />
        <StatCard label="Conversion Rate" value={`${conversion_rate.toFixed(1)}%`} icon={TrendingUp} sub="Leads → purchase" />
      </div>

      {/* Lead status breakdown */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-900">Lead status</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {leadEntries.length === 0 && <p className="text-sm text-gray-500">No leads yet.</p>}
          {leadEntries.map(([status, count]) => (
            <span
              key={status}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium capitalize ${statusColors[status] ?? 'bg-gray-100 text-gray-600'}`}
            >
              {status}
              <span className="font-bold">{count}</span>
            </span>
          ))}
        </div>
      </div>

      {/* By-date bars */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <BarChart3 className="h-4 w-4 text-teal-600" /> Daily performance
        </h2>
        {by_date.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">No tracked events yet.</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {by_date.map((day) => (
              <li key={day.date} className="flex items-center gap-3">
                <span className="w-24 shrink-0 text-xs font-medium text-gray-600">
                  {new Date(day.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </span>
                <div className="flex h-5 flex-1 overflow-hidden rounded bg-gray-100">
                  <div
                    className="bg-teal-500"
                    style={{ width: `${(day.views / maxMetric) * 100}%` }}
                    title={`${day.views} views`}
                  />
                  <div
                    className="bg-blue-500"
                    style={{ width: `${(day.leads / maxMetric) * 100}%` }}
                    title={`${day.leads} leads`}
                  />
                  <div
                    className="bg-purple-500"
                    style={{ width: `${(day.conversions / maxMetric) * 100}%` }}
                    title={`${day.conversions} conversions`}
                  />
                </div>
                <span className="w-28 shrink-0 text-right text-xs text-gray-500">
                  {day.views} / {day.leads} / {day.conversions}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 flex items-center gap-4 text-xs text-gray-500">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-teal-500" /> Views</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-blue-500" /> Leads</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-purple-500" /> Conversions</span>
        </div>
      </div>
    </div>
  );
}
