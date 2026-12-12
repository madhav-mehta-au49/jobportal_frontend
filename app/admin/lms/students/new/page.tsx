'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { UserPlus, ArrowLeft } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi } from '@/services/lms';
import type { AdminStudentInput, ApiError } from '@/types/lms';
import { ErrorNote, LoadingBlock, btnPrimary, btnSecondary, inputClass, labelClass } from '@/app/teacher/_shared';

interface FormState {
  name: string;
  email: string;
  password: string;
  phone: string;
}

const emptyForm: FormState = {
  name: '',
  email: '',
  password: '',
  phone: '',
};

export default function AdminLmsNewStudentPage() {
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

    const input: AdminStudentInput = {
      name,
      email,
      password: form.password,
      phone: form.phone.trim() || undefined,
    };

    try {
      setSaving(true);
      await adminLmsApi.adminStoreStudent(input);
      toast.success('Student created');
      router.push('/admin/lms/students');
    } catch (err) {
      const apiError = err as ApiError;
      setError(apiError);
      toast.error(apiError?.message || 'Failed to create student');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Add Student</h1>
        <p className="mt-1 text-sm text-gray-600">Create a student account. They can log in with the password below.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold text-gray-900">Account</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="student-name" className={labelClass}>
                Name <span className="text-red-500">*</span>
              </label>
              <input
                id="student-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                className={inputClass}
                placeholder="e.g. John Doe"
              />
            </div>
            <div>
              <label htmlFor="student-email" className={labelClass}>
                Email <span className="text-red-500">*</span>
              </label>
              <input
                id="student-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                className={inputClass}
                placeholder="john@example.com"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="student-password" className={labelClass}>
                Password <span className="text-red-500">*</span>
              </label>
              <input
                id="student-password"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setField('password', e.target.value)}
                className={inputClass}
                placeholder="At least 6 characters"
              />
            </div>
            <div>
              <label htmlFor="student-phone" className={labelClass}>
                Phone
              </label>
              <input
                id="student-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setField('phone', e.target.value)}
                className={inputClass}
                placeholder="e.g. +91 98765 43210"
              />
            </div>
          </div>
        </fieldset>

        <ErrorNote error={error} />

        <div className="flex items-center justify-between">
          <Link href="/admin/lms/students" className={btnSecondary}>
            <ArrowLeft className="h-4 w-4" /> Back to students
          </Link>
          <button type="submit" disabled={saving} className={btnPrimary}>
            <UserPlus className="h-4 w-4" /> {saving ? 'Creating…' : 'Create Student'}
          </button>
        </div>
      </form>
    </div>
  );
}
