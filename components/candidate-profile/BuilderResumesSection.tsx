'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { FaFileAlt, FaEye, FaMagic } from 'react-icons/fa';
import { getSavedResumes, viewSavedResumePdf } from '@/app/services/resume-builder/resumeBuilderApi';
import type { SavedResume } from '@/types/resume-builder';

/**
 * Shows resumes created with the Resume Builder for the profile owner.
 * Rendered below the uploaded-resume section on the candidate profile.
 */
export default function BuilderResumesSection({ candidateSlug }: { candidateSlug?: string }) {
  const [resumes, setResumes] = useState<SavedResume[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [openingId, setOpeningId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await getSavedResumes();
        if (!cancelled) setResumes(list);
      } catch {
        if (!cancelled) setResumes([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="mb-6 sm:mb-8 border-t border-gray-200 pt-6 sm:pt-8">
        <div className="h-16 bg-gray-100 animate-pulse rounded-lg" />
      </div>
    );
  }

  return (
    <div className="mb-6 sm:mb-8 border-t border-gray-200 dark:border-gray-700 pt-6 sm:pt-8">
      <div className="flex items-center mb-4 sm:mb-6">
        <div className="bg-indigo-100 dark:bg-indigo-900 p-2 sm:p-3 rounded-lg mr-3 sm:mr-4">
          <FaMagic className="text-indigo-600 dark:text-indigo-400 text-lg sm:text-xl" />
        </div>
        <div className="flex-1">
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">Resume Builder</h3>
          <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">
            Resumes you created with the AI Resume Builder
          </p>
        </div>
        <Link
          href="/resume-builder"
          className="hidden sm:inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
        >
          Build a resume
        </Link>
      </div>

      {resumes && resumes.length > 0 ? (
        <div className="space-y-3">
          {resumes.map((r) => (
            <div key={r.id} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="bg-indigo-100 dark:bg-indigo-900 p-2 rounded-lg flex-shrink-0">
                  <FaFileAlt className="text-indigo-600 dark:text-indigo-400" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-white truncate">{r.title || 'Untitled Resume'}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {r.template_id ? `${r.template_id} template` : 'Resume'} · {r.export_count || 0} exports
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={openingId === r.id}
                  onClick={async () => {
                    setOpeningId(r.id);
                    try {
                      await viewSavedResumePdf(r.id);
                    } catch {
                      alert('Unable to open the resume PDF. Please re-save the resume to generate it.');
                    } finally {
                      setOpeningId(null);
                    }
                  }}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-60"
                >
                  <FaEye className="mr-2 h-3.5 w-3.5" />
                  {openingId === r.id ? 'Opening...' : 'Open'}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <p className="text-gray-500 dark:text-gray-400 mb-3">No builder resumes yet.</p>
          <Link
            href="/resume-builder"
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
          >
            Create one with the Resume Builder
          </Link>
        </div>
      )}
    </div>
  );
}
