'use client';
import React from 'react';
import { useSavedResumes, useDeleteSavedResume, useSetPrimaryResume } from '@/hooks/resume-builder';
import { useRouter } from 'next/navigation';
import type { SavedResume } from '@/types/resume-builder';

export function MySavedResumes() {
  const { data: resumes = [], isLoading, error } = useSavedResumes();
  const deleteMutation = useDeleteSavedResume();
  const primaryMutation = useSetPrimaryResume();
  const router = useRouter();

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  if (error) {
    return <div className="text-center py-8 text-red-500">Failed to load saved resumes.</div>;
  }

  if (resumes.length === 0) return null;

  return (
    <div className="mt-8 border-t border-gray-200 pt-8">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">My Saved Resumes ({resumes.length})</h2>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="text-left py-3 px-4 font-medium text-gray-600">Title</th>
              <th className="text-left py-3 px-4 font-medium text-gray-600">Template</th>
              <th className="text-left py-3 px-4 font-medium text-gray-600">Exports</th>
              <th className="text-left py-3 px-4 font-medium text-gray-600">Last Updated</th>
              <th className="text-right py-3 px-4 font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(resumes as SavedResume[]).map((r: SavedResume) => (
              <tr key={r.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900">{r.title || 'Untitled'}</span>
                    {r.is_primary && <span className="text-xs bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full">Primary</span>}
                  </div>
                </td>
                <td className="py-3 px-4 text-gray-500 capitalize">{r.template_id}</td>
                <td className="py-3 px-4 text-gray-500">{r.export_count}</td>
                <td className="py-3 px-4 text-gray-500">
                  {r.updated_at ? new Date(r.updated_at).toLocaleDateString() : '-'}
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => router.push(`/resume-builder?saved=${r.id}`)}
                      className="text-sm text-teal-600 hover:text-teal-800 font-medium"
                    >
                      View
                    </button>
                    {!r.is_primary && (
                      <button
                        onClick={() => primaryMutation.mutate(r.id)}
                        className="text-sm text-gray-500 hover:text-gray-700"
                      >
                        Set Primary
                      </button>
                    )}
                    <button
                      onClick={() => { if (confirm('Delete this resume?')) deleteMutation.mutate(r.id); }}
                      className="text-sm text-red-500 hover:text-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {(resumes as SavedResume[]).map((r: SavedResume) => (
          <div key={r.id} className="p-4 bg-white border border-gray-200 rounded-[var(--radius)]">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="font-medium text-gray-900">{r.title || 'Untitled'}</h3>
                <p className="text-xs text-gray-500">
                  Template: {r.template_id} · {r.export_count} exports
                </p>
              </div>
              {r.is_primary && (
                <span className="text-xs bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full">Primary</span>
              )}
            </div>
            <div className="flex gap-3 mt-3 pt-3 border-t border-gray-100">
              <button
                onClick={() => router.push(`/resume-builder?saved=${r.id}`)}
                className="text-sm text-teal-600 hover:text-teal-800 font-medium"
              >
                View
              </button>
              {!r.is_primary && (
                <button
                  onClick={() => primaryMutation.mutate(r.id)}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  Set Primary
                </button>
              )}
              <button
                onClick={() => { if (confirm('Delete?')) deleteMutation.mutate(r.id); }}
                className="text-sm text-red-500 hover:text-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
