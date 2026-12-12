'use client';

import React from 'react';
import type { ApiError, LmsCategory } from '@/types/lms';
import DefaultAvatar from '@/components/DefaultAvatar';

export const inputClass =
  'block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500';

export const labelClass = 'mb-1 block text-sm font-medium text-gray-700';

export const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

export const btnSecondary =
  'inline-flex items-center justify-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:opacity-50';

export const btnDanger =
  'inline-flex items-center justify-center gap-2 rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50';

const statusStyles: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700',
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-700',
  archived: 'bg-gray-200 text-gray-600',
  published: 'bg-green-100 text-green-800',
  suspended: 'bg-orange-100 text-orange-800',
  processing: 'bg-amber-100 text-amber-800',
  ready: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-700',
  scheduled: 'bg-blue-100 text-blue-700',
  live: 'bg-red-100 text-red-700',
  ended: 'bg-gray-100 text-gray-700',
  cancelled: 'bg-gray-100 text-gray-600',
  paid: 'bg-green-100 text-green-800',
  payable: 'bg-blue-100 text-blue-700',
  created: 'bg-gray-100 text-gray-700',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
        statusStyles[status] ?? 'bg-gray-100 text-gray-700'
      }`}
    >
      {status}
    </span>
  );
}

export function ErrorNote({ error }: { error: ApiError | null }) {
  if (!error) return null;
  return (
    <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-4">
      <p className="text-sm font-medium text-red-700">{error.message || 'Something went wrong'}</p>
      {error.errors && (
        <ul className="mt-2 list-disc pl-5 text-sm text-red-600">
          {Object.entries(error.errors).map(([field, msgs]) => (
            <li key={field}>
              {field}: {msgs.join(', ')}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function StudentAvatar({
  name,
  avatar,
  size = 'md',
}: {
  name?: string | null;
  avatar?: string | null;
  size?: 'sm' | 'md';
}) {
  const cls = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  if (avatar) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatar}
        alt={name ?? 'Student'}
        className={`${cls} shrink-0 rounded-full object-cover`}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    );
  }
  return <DefaultAvatar name={name ?? undefined} size={size} type="candidate" />;
}

export function durationLabel(seconds?: number | null): string {
  if (!seconds) return '—';
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

/** Flatten recursive category tree into `parent / child` option labels. */
export function flattenCategories(cats: LmsCategory[]): Array<{ id: number; name: string }> {
  const out: Array<{ id: number; name: string }> = [];
  const walk = (list: LmsCategory[], prefix: string) => {
    list.forEach((c) => {
      out.push({ id: c.id, name: `${prefix}${c.name}` });
      if (c.children && c.children.length > 0) walk(c.children, `${prefix}${c.name} / `);
    });
  };
  walk(cats, '');
  return out;
}

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('en-IN');
  } catch {
    return '—';
  }
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return '—';
  }
}

export function LoadingBlock({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex min-h-[240px] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </div>
  );
}
