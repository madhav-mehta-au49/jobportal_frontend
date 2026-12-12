'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { toast } from 'react-hot-toast';
import { FaSpinner, FaEnvelope, FaEnvelopeOpen, FaMousePointer, FaExclamationTriangle, FaBan, FaSearch, FaSync } from 'react-icons/fa';
import {
  adminEmailAnalyticsService,
  EmailDashboardData,
  EmailLogEntry,
  BounceEntry,
  ComplaintEntry,
} from '@/services/admin';

type TabKey = 'dashboard' | 'logs' | 'bounces' | 'complaints';

export default function EmailAnalyticsPage() {
  const { token } = useAdminAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<EmailDashboardData | null>(null);
  const [days, setDays] = useState(30);

  // Logs state
  const [logs, setLogs] = useState<EmailLogEntry[]>([]);
  const [logsPage, setLogsPage] = useState(1);
  const [logsMeta, setLogsMeta] = useState<any>(null);
  const [logsSearch, setLogsSearch] = useState('');
  const [logsStatus, setLogsStatus] = useState('');

  // Bounces state
  const [bounces, setBounces] = useState<BounceEntry[]>([]);
  const [bouncesPage, setBouncesPage] = useState(1);
  const [bouncesMeta, setBouncesMeta] = useState<any>(null);

  // Complaints state
  const [complaints, setComplaints] = useState<ComplaintEntry[]>([]);
  const [complaintsPage, setComplaintsPage] = useState(1);
  const [complaintsMeta, setComplaintsMeta] = useState<any>(null);

  const fetchDashboard = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const data = await adminEmailAnalyticsService.getDashboard(days);
      setDashboardData(data);
    } catch {
      toast.error('Failed to load email analytics');
    } finally {
      setLoading(false);
    }
  }, [token, days]);

  const fetchLogs = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const data = await adminEmailAnalyticsService.getLogs({
        page: logsPage,
        per_page: 20,
        search: logsSearch || undefined,
        status: logsStatus || undefined,
      });
      setLogs(data.data || []);
      setLogsMeta(data);
    } catch {
      toast.error('Failed to load email logs');
    } finally {
      setLoading(false);
    }
  }, [token, logsPage, logsSearch, logsStatus]);

  const fetchBounces = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const data = await adminEmailAnalyticsService.getBounces({ page: bouncesPage });
      setBounces(data.data || []);
      setBouncesMeta(data);
    } catch {
      toast.error('Failed to load bounces');
    } finally {
      setLoading(false);
    }
  }, [token, bouncesPage]);

  const fetchComplaints = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const data = await adminEmailAnalyticsService.getComplaints({ page: complaintsPage });
      setComplaints(data.data || []);
      setComplaintsMeta(data);
    } catch {
      toast.error('Failed to load complaints');
    } finally {
      setLoading(false);
    }
  }, [token, complaintsPage]);

  useEffect(() => {
    if (activeTab === 'dashboard') fetchDashboard();
    if (activeTab === 'logs') fetchLogs();
    if (activeTab === 'bounces') fetchBounces();
    if (activeTab === 'complaints') fetchComplaints();
  }, [activeTab, fetchDashboard, fetchLogs, fetchBounces, fetchComplaints]);

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: 'dashboard', label: 'Overview', icon: <FaEnvelope /> },
    { key: 'logs', label: 'Email Logs', icon: <FaEnvelopeOpen /> },
    { key: 'bounces', label: 'Bounces', icon: <FaExclamationTriangle /> },
    { key: 'complaints', label: 'Complaints', icon: <FaBan /> },
  ];

  if (loading && !dashboardData && !logs.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <FaSpinner className="animate-spin text-4xl text-teal-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading email analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white/70 backdrop-blur-xl rounded-3xl shadow-xl border border-white/20 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Email Analytics</h1>
            <p className="text-gray-500 text-sm mt-1">Track email delivery, opens, clicks, bounces &amp; complaints</p>
          </div>
          <button
            onClick={() => {
              if (activeTab === 'dashboard') fetchDashboard();
              if (activeTab === 'logs') fetchLogs();
              if (activeTab === 'bounces') fetchBounces();
              if (activeTab === 'complaints') fetchComplaints();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition-colors text-sm"
          >
            <FaSync className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow border border-gray-100 p-1 flex gap-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === tab.key
                ? 'bg-teal-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'dashboard' && dashboardData && (
        <div className="space-y-6">
          {/* Period Selector */}
          <div className="flex gap-2">
            {[7, 14, 30, 90].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  days === d ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            {[
              { label: 'Sent', value: dashboardData.summary.total_sent, color: 'bg-blue-500', icon: <FaEnvelope /> },
              { label: 'Opened', value: dashboardData.summary.total_opened, color: 'bg-green-500', icon: <FaEnvelopeOpen /> },
              { label: 'Clicked', value: dashboardData.summary.total_clicked, color: 'bg-purple-500', icon: <FaMousePointer /> },
              { label: 'Bounced', value: dashboardData.summary.total_bounced, color: 'bg-red-500', icon: <FaExclamationTriangle /> },
              { label: 'Complaints', value: dashboardData.summary.total_complaints, color: 'bg-orange-500', icon: <FaBan /> },
              { label: 'Open Rate', value: `${dashboardData.summary.open_rate}%`, color: 'bg-teal-500', icon: <FaEnvelopeOpen /> },
              { label: 'Click Rate', value: `${dashboardData.summary.click_rate}%`, color: 'bg-indigo-500', icon: <FaMousePointer /> },
            ].map((stat) => (
              <div key={stat.label} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
                <div className={`w-10 h-10 ${stat.color} rounded-xl flex items-center justify-center text-white mb-3`}>
                  {stat.icon}
                </div>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>

          {/* Mail Class Breakdown */}
          {dashboardData.top_mail_classes.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Email Type Breakdown</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="text-left py-3 px-4 text-gray-500 font-medium">Mail Type</th>
                      <th className="text-right py-3 px-4 text-gray-500 font-medium">Sent</th>
                      <th className="text-right py-3 px-4 text-gray-500 font-medium">Opened</th>
                      <th className="text-right py-3 px-4 text-gray-500 font-medium">Clicked</th>
                      <th className="text-right py-3 px-4 text-gray-500 font-medium">Open Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboardData.top_mail_classes.map((mc) => (
                      <tr key={mc.mail_class} className="border-b border-gray-50 hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium text-gray-900">{mc.mail_class}</td>
                        <td className="py-3 px-4 text-right text-gray-700">{mc.total}</td>
                        <td className="py-3 px-4 text-right text-green-600">{mc.opened}</td>
                        <td className="py-3 px-4 text-right text-purple-600">{mc.clicked}</td>
                        <td className="py-3 px-4 text-right">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${mc.open_rate >= 30 ? 'bg-green-100 text-green-700' : mc.open_rate >= 15 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                            {mc.open_rate}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Daily Trend */}
          {dashboardData.daily_trend.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Daily Trend</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="text-left py-3 px-4 text-gray-500 font-medium">Date</th>
                      <th className="text-right py-3 px-4 text-gray-500 font-medium">Sent</th>
                      <th className="text-right py-3 px-4 text-gray-500 font-medium">Opened</th>
                      <th className="text-right py-3 px-4 text-gray-500 font-medium">Clicked</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboardData.daily_trend.map((row) => (
                      <tr key={row.date} className="border-b border-gray-50 hover:bg-gray-50">
                        <td className="py-3 px-4 text-gray-900">{row.date}</td>
                        <td className="py-3 px-4 text-right text-blue-600">{row.sent}</td>
                        <td className="py-3 px-4 text-right text-green-600">{row.opened}</td>
                        <td className="py-3 px-4 text-right text-purple-600">{row.clicked}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Logs Tab */}
      {activeTab === 'logs' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <FaSearch className="absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search by email or subject..."
                value={logsSearch}
                onChange={(e) => { setLogsSearch(e.target.value); setLogsPage(1); }}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <select
              value={logsStatus}
              onChange={(e) => { setLogsStatus(e.target.value); setLogsPage(1); }}
              className="px-4 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-teal-500"
            >
              <option value="">All Statuses</option>
              <option value="sent">Sent</option>
              <option value="delivered">Delivered</option>
              <option value="opened">Opened</option>
              <option value="bounced">Bounced</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="text-left py-3 px-4 text-gray-500 font-medium">Recipient</th>
                    <th className="text-left py-3 px-4 text-gray-500 font-medium">Subject</th>
                    <th className="text-left py-3 px-4 text-gray-500 font-medium">Type</th>
                    <th className="text-center py-3 px-4 text-gray-500 font-medium">Status</th>
                    <th className="text-center py-3  px-4 text-gray-500 font-medium">Opens</th>
                    <th className="text-center py-3 px-4 text-gray-500 font-medium">Clicks</th>
                    <th className="text-left py-3 px-4 text-gray-500 font-medium">Sent At</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.length === 0 ? (
                    <tr><td colSpan={7} className="py-8 text-center text-gray-400">No email logs found</td></tr>
                  ) : logs.map((log) => (
                    <tr key={log.id} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-3 px-4 text-gray-900 max-w-[200px] truncate">{log.recipient_email}</td>
                      <td className="py-3 px-4 text-gray-700 max-w-[250px] truncate">{log.subject}</td>
                      <td className="py-3 px-4 text-gray-600 text-xs">{log.mail_class}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          log.status === 'opened' ? 'bg-green-100 text-green-700' :
                          log.status === 'sent' ? 'bg-blue-100 text-blue-700' :
                          log.status === 'delivered' ? 'bg-teal-100 text-teal-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {log.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center text-green-600 font-medium">{log.open_count}</td>
                      <td className="py-3 px-4 text-center text-purple-600 font-medium">{log.click_count}</td>
                      <td className="py-3 px-4 text-gray-500 text-xs whitespace-nowrap">
                        {log.sent_at ? new Date(log.sent_at).toLocaleString() : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {logsMeta && logsMeta.last_page > 1 && (
              <div className="flex items-center justify-between p-4 border-t border-gray-100">
                <p className="text-sm text-gray-500">
                  Showing {logsMeta.from}-{logsMeta.to} of {logsMeta.total}
                </p>
                <div className="flex gap-2">
                  <button
                    disabled={logsPage <= 1}
                    onClick={() => setLogsPage(p => p - 1)}
                    className="px-3 py-1.5 border rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50"
                  >
                    Previous
                  </button>
                  <button
                    disabled={logsPage >= logsMeta.last_page}
                    onClick={() => setLogsPage(p => p + 1)}
                    className="px-3 py-1.5 border rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bounces Tab */}
      {activeTab === 'bounces' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left py-3 px-4 text-gray-500 font-medium">Email</th>
                  <th className="text-left py-3 px-4 text-gray-500 font-medium">Type</th>
                  <th className="text-left py-3 px-4 text-gray-500 font-medium">Sub Type</th>
                  <th className="text-left py-3 px-4 text-gray-500 font-medium">Diagnostic</th>
                  <th className="text-left py-3 px-4 text-gray-500 font-medium">Occurred At</th>
                </tr>
              </thead>
              <tbody>
                {bounces.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-gray-400">No bounces recorded</td></tr>
                ) : bounces.map((b) => (
                  <tr key={b.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-900">{b.email}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        b.bounce_type === 'Permanent' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {b.bounce_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600 text-xs">{b.bounce_sub_type || '-'}</td>
                    <td className="py-3 px-4 text-gray-500 text-xs max-w-[300px] truncate">{b.diagnostic_code || '-'}</td>
                    <td className="py-3 px-4 text-gray-500 text-xs whitespace-nowrap">
                      {new Date(b.occurred_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {bouncesMeta && bouncesMeta.last_page > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-gray-100">
              <p className="text-sm text-gray-500">Page {bouncesPage} of {bouncesMeta.last_page}</p>
              <div className="flex gap-2">
                <button disabled={bouncesPage <= 1} onClick={() => setBouncesPage(p => p - 1)} className="px-3 py-1.5 border rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50">Previous</button>
                <button disabled={bouncesPage >= bouncesMeta.last_page} onClick={() => setBouncesPage(p => p + 1)} className="px-3 py-1.5 border rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50">Next</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Complaints Tab */}
      {activeTab === 'complaints' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left py-3 px-4 text-gray-500 font-medium">Email</th>
                  <th className="text-left py-3 px-4 text-gray-500 font-medium">Feedback Type</th>
                  <th className="text-left py-3 px-4 text-gray-500 font-medium">Occurred At</th>
                </tr>
              </thead>
              <tbody>
                {complaints.length === 0 ? (
                  <tr><td colSpan={3} className="py-8 text-center text-gray-400">No complaints recorded</td></tr>
                ) : complaints.map((c) => (
                  <tr key={c.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-900">{c.email}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
                        {c.feedback_type || 'abuse'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-500 text-xs whitespace-nowrap">
                      {new Date(c.occurred_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {complaintsMeta && complaintsMeta.last_page > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-gray-100">
              <p className="text-sm text-gray-500">Page {complaintsPage} of {complaintsMeta.last_page}</p>
              <div className="flex gap-2">
                <button disabled={complaintsPage <= 1} onClick={() => setComplaintsPage(p => p - 1)} className="px-3 py-1.5 border rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50">Previous</button>
                <button disabled={complaintsPage >= complaintsMeta.last_page} onClick={() => setComplaintsPage(p => p + 1)} className="px-3 py-1.5 border rounded-lg text-sm disabled:opacity-50 hover:bg-gray-50">Next</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
