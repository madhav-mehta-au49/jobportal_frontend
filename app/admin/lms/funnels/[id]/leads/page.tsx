'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Search, Download, Users } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi } from '@/services/lms';
import type { ApiError, LmsFunnelLead, PaginationMeta } from '@/types/lms';
import Pagination from '@/components/lms/Pagination';

const STATUSES = ['new', 'contacted', 'converted', 'closed'] as const;

const statusStyles: Record<string, string> = {
  new: 'bg-blue-100 text-blue-700',
  contacted: 'bg-amber-100 text-amber-700',
  converted: 'bg-green-100 text-green-700',
  closed: 'bg-gray-100 text-gray-600',
};

function csvEscape(value: string | null | undefined): string {
  const raw = value ?? '';
  return `"${raw.replace(/"/g, '""')}"`;
}

export default function AdminLmsFunnelLeadsPage() {
  const params = useParams<{ id: string }>();
  const funnelId = Number(params?.id);
  const { isAuthenticated } = useAdminAuth();

  const [leads, setLeads] = useState<LmsFunnelLead[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    if (!funnelId) return;
    try {
      setLoading(true);
      const res = await adminLmsApi.adminFunnelLeads(funnelId, {
        status: status || undefined,
        q: q.trim() || undefined,
        page,
      });
      setLeads(res.data);
      setMeta(res.meta);
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load leads');
    } finally {
      setLoading(false);
    }
  }, [funnelId, status, q, page]);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  // Reset to page 1 when filters change.
  useEffect(() => {
    setPage(1);
  }, [q, status]);

  const updateStatus = async (lead: LmsFunnelLead, next: LmsFunnelLead['status']) => {
    if (lead.status === next) return;
    try {
      await adminLmsApi.adminUpdateLead(lead.id, { status: next });
      toast.success(`Lead marked as ${next}`);
      load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to update lead');
    }
  };

  const exportCsv = () => {
    if (leads.length === 0) {
      toast.error('No leads to export');
      return;
    }
    const header = ['first_name', 'last_name', 'phone', 'email', 'status', 'utm_source', 'utm_medium', 'utm_campaign', 'created_at'];
    const rows = leads.map((lead) =>
      [
        csvEscape(lead.first_name),
        csvEscape(lead.last_name),
        csvEscape(lead.phone),
        csvEscape(lead.email),
        lead.status,
        csvEscape(lead.utm_source),
        csvEscape(lead.utm_medium),
        csvEscape(lead.utm_campaign),
        csvEscape(lead.created_at),
      ].join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `funnel-${funnelId}-leads-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const utm = (lead: LmsFunnelLead) =>
    [lead.utm_source, lead.utm_medium, lead.utm_campaign].filter(Boolean).join(' / ') || '—';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Funnel Leads</h1>
          <p className="text-sm text-gray-600 mt-1">Capture, contact and convert funnel submissions.</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <Download className="h-4 w-4 mr-2" /> Export CSV
        </button>
      </div>

      {/* Search + status filter */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            placeholder="Search by name, phone or email…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-md border border-gray-300 py-2 pl-10 pr-3 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center p-16">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
          </div>
        ) : leads.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Users className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-2 text-sm text-gray-500">No leads found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" style={{ minWidth: '950px' }}>
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">UTM</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-gray-900">
                        {[lead.first_name, lead.last_name].filter(Boolean).join(' ') || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{lead.phone ?? '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{lead.email ?? '—'}</td>
                    <td className="px-4 py-3">
                      <label htmlFor={`lead-status-${lead.id}`} className="sr-only">Update lead status</label>
                      <select
                        id={`lead-status-${lead.id}`}
                        value={lead.status}
                        onChange={(e) => updateStatus(lead, e.target.value as LmsFunnelLead['status'])}
                        className={`rounded-md border-0 px-2.5 py-1 text-xs font-medium capitalize focus:ring-2 focus:ring-teal-500 ${statusStyles[lead.status] ?? 'bg-gray-100 text-gray-600'}`}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td className="max-w-[12rem] truncate px-4 py-3 text-xs text-gray-500" title={utm(lead)}>
                      {utm(lead)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {lead.created_at ? new Date(lead.created_at).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta && meta.last_page > 1 && (
          <div className="border-t border-gray-100 bg-gray-50 px-4 py-3">
            <Pagination meta={meta} onPageChange={setPage} />
          </div>
        )}
      </div>
    </div>
  );
}
