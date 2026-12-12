'use client';

import React, { useEffect, useState } from 'react';
import { adminLmsApi } from '@/services/lms';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { toast } from 'react-hot-toast';

interface SettingRow {
  key: string;
  label: string;
  hint: string;
  type: 'number' | 'text' | 'textarea' | 'boolean';
}

const ROWS: SettingRow[] = [
  { key: 'allow_instructor', label: 'Allow instructor signups', hint: 'Enable users to apply as instructors.', type: 'boolean' },
  { key: 'teacher_share_default', label: 'Default teacher share (%)', hint: 'Default revenue share instructors receive.', type: 'number' },
  { key: 'auto_approve_enabled', label: 'Auto-approve published courses', hint: 'Automatically approve courses from approved instructors.', type: 'boolean' },
  { key: 'instructor_application_note', label: 'Application note', hint: 'Note shown to users applying to be instructors.', type: 'textarea' },
  { key: 'silver_threshold', label: 'Silver tier threshold (₹)', hint: 'Course price (₹) to reach silver tier.', type: 'number' },
  { key: 'gold_threshold', label: 'Gold tier threshold (₹)', hint: 'Course price (₹) to reach gold tier.', type: 'number' },
  { key: 'platinum_threshold', label: 'Platinum tier threshold (₹)', hint: 'Course price (₹) to reach platinum tier.', type: 'number' },
  { key: 'silver_share', label: 'Silver tier teacher share (%)', hint: 'Revenue share for silver-tier instructors.', type: 'number' },
  { key: 'gold_share', label: 'Gold tier teacher share (%)', hint: 'Revenue share for gold-tier instructors.', type: 'number' },
  { key: 'platinum_share', label: 'Platinum tier teacher share (%)', hint: 'Revenue share for platinum-tier instructors.', type: 'number' },
];

export default function InstructorSettingsPage() {
  useAdminAuth();
  const [values, setValues] = useState<Record<string, string | number | boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminLmsApi
      .adminSettings()
      .then((s) => {
        const next: Record<string, string | number | boolean> = {};
        for (const row of ROWS) {
          const v = (s as Record<string, unknown>)[row.key];
          if (v !== undefined && v !== null) next[row.key] = v as string | number | boolean;
        }
        setValues(next);
      })
      .catch(() => toast.error('Failed to load instructor settings'))
      .finally(() => setLoading(false));
  }, []);

  const set = (key: string, v: string | number | boolean) => setValues((p) => ({ ...p, [key]: v }));

  const save = async () => {
    setSaving(true);
    try {
      await adminLmsApi.adminUpdateSettings(values);
      toast.success('Instructor settings saved');
    } catch {
      toast.error('Failed to save instructor settings');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-teal-500 focus:outline-none';

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Instructor settings</h1>
        <p className="text-sm text-gray-500">
          Configure the instructor program — signups, revenue shares and tiers.
        </p>
      </div>

      {loading ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
          Loading settings…
        </div>
      ) : (
        <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          {ROWS.map((row) => (
            <div key={row.key} className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-gray-800">{row.label}</label>
              <p className="text-xs text-gray-500">{row.hint}</p>
              {row.type === 'boolean' ? (
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={!!values[row.key]}
                    onChange={(e) => set(row.key, e.target.checked)}
                    className="h-4 w-4 accent-teal-600"
                  />
                  <span className="text-sm text-gray-700">Enabled</span>
                </label>
              ) : row.type === 'textarea' ? (
                <textarea
                  rows={3}
                  value={String(values[row.key] ?? '')}
                  onChange={(e) => set(row.key, e.target.value)}
                  className={inputClass}
                />
              ) : (
                <input
                  type="number"
                  value={String(values[row.key] ?? '')}
                  onChange={(e) => set(row.key, e.target.value)}
                  className={inputClass}
                />
              )}
            </div>
          ))}
          <div className="pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={save}
              className="rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}