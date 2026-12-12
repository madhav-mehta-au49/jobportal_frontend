'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { UserPlus, ArrowLeft } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi } from '@/services/lms';
import type { AdminTeacherInput, ApiError } from '@/types/lms';
import { ErrorNote, LoadingBlock, btnPrimary, btnSecondary, inputClass, labelClass } from '@/app/teacher/_shared';

interface FormState {
  name: string;
  email: string;
  password: string;
  phone: string;
  address: string;
  facebook_link: string;
  twitter_link: string;
  linkedin_link: string;
  bio: string;
  expertise: string;
  qualifications: string;
  revenue_percent: string;
  upi: string;
  bank_account: string;
  ifsc: string;
}

const emptyForm: FormState = {
  name: '',
  email: '',
  password: '',
  phone: '',
  address: '',
  facebook_link: '',
  twitter_link: '',
  linkedin_link: '',
  bio: '',
  expertise: '',
  qualifications: '',
  revenue_percent: '',
  upi: '',
  bank_account: '',
  ifsc: '',
};

export default function AdminLmsNewTeacherPage() {
  const router = useRouter();
  const { isAuthenticated } = useAdminAuth();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<ApiError | null>(null);
  const [saving, setSaving] = useState(false);

  if (!isAuthenticated) {
    return <LoadingBlock label="Checking authentication…" />;
  }

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const name = form.name.trim();
    const email = form.email.trim();
    if (!name) {
      toast.error('Name is required');
      return;
    }
    if (!email) {
      toast.error('Email is required');
      return;
    }
    if (!form.password) {
      toast.error('Password is required');
      return;
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (form.revenue_percent.trim()) {
      const percent = Number(form.revenue_percent);
      if (Number.isNaN(percent) || percent < 0 || percent > 100) {
        toast.error('Revenue percent must be between 0 and 100');
        return;
      }
    }

    const expertise = form.expertise
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payoutDetails: Record<string, string> = {};
    if (form.upi.trim()) payoutDetails.upi = form.upi.trim();
    if (form.bank_account.trim()) payoutDetails.bank_account = form.bank_account.trim();
    if (form.ifsc.trim()) payoutDetails.ifsc = form.ifsc.trim();

    const input: AdminTeacherInput = {
      name,
      email,
      password: form.password,
      phone: form.phone.trim() || undefined,
      address: form.address.trim() || undefined,
      facebook_link: form.facebook_link.trim() || undefined,
      twitter_link: form.twitter_link.trim() || undefined,
      linkedin_link: form.linkedin_link.trim() || undefined,
      bio: form.bio.trim() || undefined,
      expertise: expertise.length > 0 ? expertise : undefined,
      qualifications: form.qualifications.trim() || undefined,
      revenue_percent: form.revenue_percent.trim() ? Number(form.revenue_percent) : null,
      payout_details: Object.keys(payoutDetails).length > 0 ? payoutDetails : null,
    };

    try {
      setSaving(true);
      await adminLmsApi.adminStoreTeacher(input);
      toast.success('Instructor created');
      router.push('/admin/lms/teachers');
    } catch (err) {
      const apiError = err as ApiError;
      setError(apiError);
      toast.error(apiError?.message || 'Failed to create instructor');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Add Instructor</h1>
        <p className="mt-1 text-sm text-gray-600">Create a teacher account and configure their revenue share.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold text-gray-900">Account</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="teacher-name" className={labelClass}>
                Name <span className="text-red-500">*</span>
              </label>
              <input
                id="teacher-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                className={inputClass}
                placeholder="e.g. Jane Doe"
              />
            </div>
            <div>
              <label htmlFor="teacher-email" className={labelClass}>
                Email <span className="text-red-500">*</span>
              </label>
              <input
                id="teacher-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                className={inputClass}
                placeholder="jane@example.com"
              />
            </div>
            <div>
              <label htmlFor="teacher-phone" className={labelClass}>
                Phone
              </label>
              <input
                id="teacher-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setField('phone', e.target.value)}
                className={inputClass}
                placeholder="e.g. +91 98765 43210"
              />
            </div>
          </div>
          <div>
            <label htmlFor="teacher-password" className={labelClass}>
              Password <span className="text-red-500">*</span>
            </label>
            <input
              id="teacher-password"
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setField('password', e.target.value)}
              className={inputClass}
              placeholder="At least 6 characters"
            />
            <p className="mt-1 text-xs text-gray-500">The instructor will log in with this password.</p>
          </div>
        </fieldset>

        <fieldset className="space-y-4 rounded-lg border border-gray-200 p-4">
          <legend className="px-1 text-sm font-semibold text-gray-900">Profile</legend>
          <div>
            <label htmlFor="teacher-bio" className={labelClass}>
              Bio
            </label>
            <textarea
              id="teacher-bio"
              value={form.bio}
              onChange={(e) => setField('bio', e.target.value)}
              rows={4}
              className={inputClass}
              placeholder="Tell students about your teaching experience and background…"
            />
          </div>
          <div>
            <label htmlFor="teacher-expertise" className={labelClass}>
              Expertise
            </label>
            <input
              id="teacher-expertise"
              type="text"
              value={form.expertise}
              onChange={(e) => setField('expertise', e.target.value)}
              className={inputClass}
              placeholder="e.g. React, Node.js, System Design"
            />
            <p className="mt-1 text-xs text-gray-500">Comma-separated list of skills the instructor teaches.</p>
          </div>
          <div>
            <label htmlFor="teacher-qualifications" className={labelClass}>
              Qualifications
            </label>
            <textarea
              id="teacher-qualifications"
              value={form.qualifications}
              onChange={(e) => setField('qualifications', e.target.value)}
              rows={3}
              className={inputClass}
              placeholder="Degrees, certifications, notable experience…"
            />
          </div>
          <div>
            <label htmlFor="teacher-address" className={labelClass}>
              Address
            </label>
            <textarea
              id="teacher-address"
              value={form.address}
              onChange={(e) => setField('address', e.target.value)}
              rows={2}
              className={inputClass}
              placeholder="Street, city, state, country"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="teacher-facebook" className={labelClass}>
                Facebook
              </label>
              <input
                id="teacher-facebook"
                type="url"
                value={form.facebook_link}
                onChange={(e) => setField('facebook_link', e.target.value)}
                className={inputClass}
                placeholder="https://facebook.com/…"
              />
            </div>
            <div>
              <label htmlFor="teacher-twitter" className={labelClass}>
                Twitter
              </label>
              <input
                id="teacher-twitter"
                type="url"
                value={form.twitter_link}
                onChange={(e) => setField('twitter_link', e.target.value)}
                className={inputClass}
                placeholder="https://twitter.com/…"
              />
            </div>
            <div>
              <label htmlFor="teacher-linkedin" className={labelClass}>
                LinkedIn
              </label>
              <input
                id="teacher-linkedin"
                type="url"
                value={form.linkedin_link}
                onChange={(e) => setField('linkedin_link', e.target.value)}
                className={inputClass}
                placeholder="https://linkedin.com/in/…"
              />
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-4 rounded-lg border border-gray-200 p-4">
          <legend className="px-1 text-sm font-semibold text-gray-900">Payout</legend>
          <div>
            <label htmlFor="teacher-revenue-percent" className={labelClass}>
              Revenue share (%)
            </label>
            <input
              id="teacher-revenue-percent"
              type="number"
              min={0}
              max={100}
              value={form.revenue_percent}
              onChange={(e) => setField('revenue_percent', e.target.value)}
              className={inputClass}
              placeholder="e.g. 70"
            />
            <p className="mt-1 text-xs text-gray-500">Instructor&apos;s cut of each sale, between 0 and 100.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="teacher-upi" className={labelClass}>
                UPI ID
              </label>
              <input
                id="teacher-upi"
                type="text"
                value={form.upi}
                onChange={(e) => setField('upi', e.target.value)}
                className={inputClass}
                placeholder="name@upi"
              />
            </div>
            <div>
              <label htmlFor="teacher-ifsc" className={labelClass}>
                IFSC
              </label>
              <input
                id="teacher-ifsc"
                type="text"
                value={form.ifsc}
                onChange={(e) => setField('ifsc', e.target.value)}
                className={inputClass}
                placeholder="e.g. HDFC0001234"
              />
            </div>
          </div>
          <div>
            <label htmlFor="teacher-bank-account" className={labelClass}>
              Bank Account
            </label>
            <input
              id="teacher-bank-account"
              type="text"
              value={form.bank_account}
              onChange={(e) => setField('bank_account', e.target.value)}
              className={inputClass}
              placeholder="Account number (optional if UPI provided)"
            />
          </div>
        </fieldset>

        <ErrorNote error={error} />

        <div className="flex items-center justify-between">
          <Link href="/admin/lms/teachers" className={btnSecondary}>
            <ArrowLeft className="h-4 w-4" /> Back to teachers
          </Link>
          <button type="submit" disabled={saving} className={btnPrimary}>
            <UserPlus className="h-4 w-4" /> {saving ? 'Creating…' : 'Create Instructor'}
          </button>
        </div>
      </form>
    </div>
  );
}