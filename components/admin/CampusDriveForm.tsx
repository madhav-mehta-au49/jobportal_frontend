'use client';

import React, { useState } from 'react';

export interface CampusDriveFormData {
  college_id: number;
  company_name: string;
  drive_date: string;
  drive_end_date: string;
  roles_hiring: string;
  eligibility_criteria: string;
  package_details: string;
  registration_link: string;
  status: 'upcoming' | 'ongoing' | 'completed';
}

interface CampusDriveFormProps {
  drive?: {
    id: number;
    college_id: number;
    company_name: string;
    drive_date: string | null;
    drive_end_date: string | null;
    roles_hiring: string[] | string | null;
    eligibility_criteria: string | null;
    package_details: string | null;
    registration_link: string | null;
    status: string;
  };
  onSave: (data: CampusDriveFormData) => void;
  onCancel: () => void;
  colleges: { id: number; name: string }[];
  saving?: boolean;
}

export default function CampusDriveForm({
  drive,
  onSave,
  onCancel,
  colleges,
  saving = false,
}: CampusDriveFormProps) {
  const parseRoles = (roles: string[] | string | null | undefined): string => {
    if (!roles) return '';
    if (Array.isArray(roles)) return roles.join(', ');
    return roles;
  };

  const [form, setForm] = useState<CampusDriveFormData>({
    college_id: drive?.college_id || 0,
    company_name: drive?.company_name || '',
    drive_date: drive?.drive_date || '',
    drive_end_date: drive?.drive_end_date || '',
    roles_hiring: parseRoles(drive?.roles_hiring),
    eligibility_criteria: drive?.eligibility_criteria || '',
    package_details: drive?.package_details || '',
    registration_link: drive?.registration_link || '',
    status: (drive?.status as CampusDriveFormData['status']) || 'upcoming',
  });

  const [errors, setErrors] = useState<Partial<Record<keyof CampusDriveFormData, string>>>({});

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof CampusDriveFormData, string>> = {};
    if (!form.college_id) newErrors.college_id = 'Please select a college';
    if (!form.company_name.trim()) newErrors.company_name = 'Company name is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSave({
      ...form,
      roles_hiring: form.roles_hiring,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-[var(--radius)] p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">
            {drive ? 'Edit Campus Drive' : 'Add Campus Drive'}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* College select */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              College <span className="text-red-500">*</span>
            </label>
            <select
              value={form.college_id}
              onChange={(e) => setForm({ ...form, college_id: Number(e.target.value) })}
              className={`w-full px-3 py-2 border rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500 ${
                errors.college_id ? 'border-red-300' : 'border-gray-200'
              }`}
            >
              <option value="">Select College</option>
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors.college_id && (
              <p className="text-xs text-red-500 mt-1">{errors.college_id}</p>
            )}
          </div>

          {/* Company Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Company Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.company_name}
              onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              className={`w-full px-3 py-2 border rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500 ${
                errors.company_name ? 'border-red-300' : 'border-gray-200'
              }`}
              placeholder="e.g. Google, Microsoft"
            />
            {errors.company_name && (
              <p className="text-xs text-red-500 mt-1">{errors.company_name}</p>
            )}
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Drive Date</label>
              <input
                type="date"
                value={form.drive_date}
                onChange={(e) => setForm({ ...form, drive_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
              <input
                type="date"
                value={form.drive_end_date}
                onChange={(e) => setForm({ ...form, drive_end_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>
          </div>

          {/* Roles */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Roles (comma-separated)
            </label>
            <input
              type="text"
              value={form.roles_hiring}
              onChange={(e) => setForm({ ...form, roles_hiring: e.target.value })}
              placeholder="e.g. Software Engineer, Data Analyst"
              className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500"
            />
          </div>

          {/* Eligibility */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Eligibility Criteria</label>
            <textarea
              value={form.eligibility_criteria}
              onChange={(e) => setForm({ ...form, eligibility_criteria: e.target.value })}
              rows={2}
              placeholder="e.g. B.Tech CSE/IT, 7.0 CGPA"
              className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500 resize-none"
            />
          </div>

          {/* Package & Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Package Details</label>
              <input
                type="text"
                value={form.package_details}
                onChange={(e) => setForm({ ...form, package_details: e.target.value })}
                placeholder="e.g. ₹20-30 LPA"
                className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as CampusDriveFormData['status'] })
                }
                className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500"
              >
                <option value="upcoming">Upcoming</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          {/* Registration Link */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Registration Link</label>
            <input
              type="url"
              value={form.registration_link}
              onChange={(e) => setForm({ ...form, registration_link: e.target.value })}
              placeholder="https://..."
              className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500"
            />
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="px-4 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-teal-600 text-white rounded-[var(--radius-sm)] text-sm font-medium hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2"
            >
              {saving && (
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              )}
              {drive ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
