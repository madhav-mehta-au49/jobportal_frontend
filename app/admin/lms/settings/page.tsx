'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Save, Settings as SettingsIcon } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi } from '@/services/lms';
import type { AdminLmsSettings, ApiError } from '@/types/lms';

type SettingValue = string | number | boolean;

const FIELD_META: Record<string, { label: string; type: 'number' | 'boolean' | 'text'; hint?: string }> = {
  teacher_share_default: { label: 'Default teacher share (%)', type: 'number', hint: 'Teacher share of every sale when no tier applies.' },
  auto_approve_enabled: { label: 'Auto-approve published courses', type: 'boolean', hint: 'Skip moderation for new course submissions.' },
  meet_reminder_minutes: { label: 'Live session reminder (minutes before)', type: 'number' },
  min_payout_amount: { label: 'Minimum payout amount (paise)', type: 'number', hint: 'Teachers below this balance cannot be paid out.' },
  point_to_rupee: { label: 'Wallet points per ₹1', type: 'number' },
  silver_threshold: { label: 'Silver tier threshold (paise)', type: 'number' },
  gold_threshold: { label: 'Gold tier threshold (paise)', type: 'number' },
  platinum_threshold: { label: 'Platinum tier threshold (paise)', type: 'number' },
  silver_share: { label: 'Silver tier teacher share (%)', type: 'number' },
  gold_share: { label: 'Gold tier teacher share (%)', type: 'number' },
  platinum_share: { label: 'Platinum tier teacher share (%)', type: 'number' },
  courses_banner_url: { label: 'Courses page banner image', type: 'text', hint: 'Shown at the top of the public Courses page. Upload or paste an image URL.' },
};

export default function AdminLmsSettingsPage() {
  const { isAuthenticated } = useAdminAuth();
  const [settings, setSettings] = useState<AdminLmsSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const handleBannerUpload = async (file: File) => {
    try {
      setUploadingBanner(true);
      const url = await adminLmsApi.uploadImage(file);
      update('lms.courses_banner_url', url);
      toast.success('Banner uploaded — click Save to apply');
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to upload banner');
    } finally {
      setUploadingBanner(false);
    }
  };

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setSettings(await adminLmsApi.adminSettings());
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  const update = (key: string, value: SettingValue) => {
    setSettings((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const save = async () => {
    if (!settings) return;
    try {
      setSaving(true);
      await adminLmsApi.adminUpdateSettings(settings);
      toast.success('Settings saved');
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-16">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
        No LMS settings returned by the API.
      </div>
    );
  }

  const keys = Object.keys(settings);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">LMS Settings</h1>
          <p className="text-sm text-gray-600 mt-1">Revenue splits, tiers, payout and reminder configuration.</p>
        </div>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="inline-flex items-center rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
        >
          <Save className="h-4 w-4 mr-2" /> {saving ? 'Saving…' : 'Save'}
        </button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <SettingsIcon className="h-4 w-4 text-teal-600" /> lms.* settings
          </h2>
        </div>
        <div className="divide-y divide-gray-100">
          {keys.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-gray-500">No settings defined.</p>
          )}
          {keys.map((key) => {
            const shortKey = key.replace(/^lms\./, '');
            const meta = FIELD_META[shortKey];
            const value = settings[key];
            if (meta?.type === 'boolean') {
              return (
                <div key={key} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{meta.label}</p>
                    {meta.hint && <p className="mt-0.5 text-xs text-gray-500">{meta.hint}</p>}
                    <p className="mt-0.5 text-xs text-gray-400">Key: <code>{key}</code></p>
                  </div>
                  <input
                    type="checkbox"
                    aria-label={meta.label}
                    checked={value === true}
                    onChange={(e) => update(key, e.target.checked)}
                    className="h-5 w-5 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                  />
                </div>
              );
            }
            if (shortKey === 'courses_banner_url') {
              return (
                <div key={key} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                  <div>
                    <label htmlFor={`setting-${key}`} className="text-sm font-medium text-gray-900">
                      {meta?.label ?? key}
                    </label>
                    {meta?.hint && <p className="mt-0.5 text-xs text-gray-500">{meta.hint}</p>}
                    <p className="mt-0.5 text-xs text-gray-400">Key: <code>{key}</code></p>
                  </div>
                  <div className="w-full max-w-[18rem] space-y-3">
                    {String(value ?? '') !== '' && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={String(value)} alt="Banner preview" className="h-24 w-full rounded-md border border-gray-200 object-cover" />
                    )}
                    <input
                      id={`setting-${key}`}
                      type="text"
                      value={String(value ?? '')}
                      onChange={(e) => update(key, e.target.value)}
                      placeholder="https://… or upload below"
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                    />
                    <div className="flex items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
                        {uploadingBanner ? 'Uploading…' : 'Upload image'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={uploadingBanner}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleBannerUpload(f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {String(value ?? '') !== '' && (
                        <button type="button" onClick={() => update(key, '')} className="text-xs font-medium text-red-600 hover:underline">
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-gray-400">Recommended: 1600 × 480 px (wide), max 5 MB.</p>
                  </div>
                </div>
              );
            }
            return (
              <div key={key} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                <div>
                  <label htmlFor={`setting-${key}`} className="text-sm font-medium text-gray-900">
                    {meta?.label ?? key}
                  </label>
                  {meta?.hint && <p className="mt-0.5 text-xs text-gray-500">{meta.hint}</p>}
                  <p className="mt-0.5 text-xs text-gray-400">Key: <code>{key}</code></p>
                </div>
                <input
                  id={`setting-${key}`}
                  type={meta?.type === 'number' ? 'number' : 'text'}
                  value={String(value ?? '')}
                  onChange={(e) =>
                    update(key, meta?.type === 'number' ? Number(e.target.value) : e.target.value)
                  }
                  className="w-full max-w-[16rem] rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500"
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
