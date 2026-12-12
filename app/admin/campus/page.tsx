'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { toast } from 'react-hot-toast';
import AdminCampusDrives from '@/components/admin/AdminCampusDrives';
import AdminColleges from '@/components/admin/AdminColleges';
import AdminResearchHistory from '@/components/admin/AdminResearchHistory';

type Tab = 'drives' | 'colleges' | 'history';

interface AdminStats {
  total_drives: number;
  active_drives: number;
  total_subscribers: number;
  total_colleges: number;
}

export default function AdminCampusPage() {
  const { token } = useAdminAuth();
  const [activeTab, setActiveTab] = useState<Tab>('drives');
  const [stats, setStats] = useState<AdminStats>({
    total_drives: 0,
    active_drives: 0,
    total_subscribers: 0,
    total_colleges: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [researchLoading, setResearchLoading] = useState(false);

  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

  const fetchStats = useCallback(async () => {
    if (!token) return;
    try {
      setStatsLoading(true);
      const response = await fetch(`${baseUrl}/admin/campus/stats`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      });
      if (response.ok) {
        const data = await response.json();
        setStats(data.data || data);
      }
    } catch {
      // Stats failure is non-critical, show zeros
    } finally {
      setStatsLoading(false);
    }
  }, [token, baseUrl]);

  useEffect(() => {
    if (token) {
      fetchStats();
    }
  }, [token, fetchStats]);

  const handleTriggerResearch = async () => {
    if (!token) return;
    try {
      setResearchLoading(true);
      const response = await fetch(`${baseUrl}/admin/campus/research/trigger`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });
      if (response.ok) {
        toast.success('Research job triggered successfully');
      } else {
        const err = await response.json().catch(() => ({}));
        toast.error(err.message || 'Failed to trigger research');
      }
    } catch {
      toast.error('Network error while triggering research');
    } finally {
      setResearchLoading(false);
    }
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: 'drives', label: 'Campus Drives' },
    { key: 'colleges', label: 'Colleges' },
    { key: 'history', label: 'Research History' },
  ];

  const statCards = [
    { label: 'Total Drives', value: stats.total_drives, color: 'text-blue-600' },
    { label: 'Active Drives', value: stats.active_drives, color: 'text-green-600' },
    { label: 'Subscribers', value: stats.total_subscribers, color: 'text-purple-600' },
    { label: 'Colleges', value: stats.total_colleges, color: 'text-orange-600' },
  ];

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Campus Recruitment Management</h1>
          <p className="text-gray-500 text-sm mt-1">
            Manage campus drives, colleges, and research automation
          </p>
        </div>
        <button
          onClick={handleTriggerResearch}
          disabled={researchLoading}
          className="inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-[var(--radius-sm)] hover:bg-teal-700 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {researchLoading ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Triggering...
            </>
          ) : (
            'Trigger Research'
          )}
        </button>
      </div>

      {/* Stats Cards */}
      {statsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-[var(--radius)] p-4 animate-pulse">
              <div className="h-4 w-20 bg-gray-200 rounded-[var(--radius-sm)] mb-2" />
              <div className="h-8 w-16 bg-gray-200 rounded-[var(--radius-sm)]" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {statCards.map((stat) => (
            <div
              key={stat.label}
              className="bg-white border border-gray-200 rounded-[var(--radius)] p-4"
            >
              <p className="text-sm text-gray-500">{stat.label}</p>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 mb-6">
        <div className="flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.key
                  ? 'text-teal-600 border-teal-600'
                  : 'text-gray-500 border-transparent hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'drives' && <AdminCampusDrives />}
      {activeTab === 'colleges' && <AdminColleges />}
      {activeTab === 'history' && <AdminResearchHistory />}
    </div>
  );
}
