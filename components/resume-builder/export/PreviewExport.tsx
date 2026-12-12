'use client';
import React, { useState } from 'react';
import { useExportDownload } from '@/hooks/resume-builder';
import { useAuth } from '@/app/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

interface TemplateOption {
  slug: string;
  name: string;
}

interface PreviewExportProps {
  sessionId: string;
  templateId: string;
  templates?: TemplateOption[];
  onTemplateChange?: (slug: string) => void;
  previewHtml?: string | null;
  isPreviewLoading?: boolean;
  onSave?: () => void;
}

export function PreviewExport({
  sessionId,
  templateId,
  templates = [],
  onTemplateChange,
  previewHtml,
  isPreviewLoading,
  onSave,
}: PreviewExportProps) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const exportMutation = useExportDownload();
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'word' | null>(null);

  const options = templates.length > 0
    ? templates
    : [
        { slug: 'modern', name: 'Modern' },
        { slug: 'classic', name: 'Classic' },
        { slug: 'minimal', name: 'Minimal' },
      ];

  const handleExport = async (format: 'pdf' | 'word') => {
    setExportError(null);
    setExportingFormat(format);
    if (!isAuthenticated) {
      localStorage.setItem('resume_builder_return_data', JSON.stringify({
        sessionId, action: 'download', format, templateId,
      }));
      router.push(`/login?returnUrl=${encodeURIComponent('/resume-builder?restore=true')}`);
      setExportingFormat(null);
      return;
    }
    try {
      await exportMutation.mutateAsync({ format, sessionId, templateId });
    } catch (err: any) {
      setExportError(err.message || 'Export failed. Please try again.');
    } finally {
      setExportingFormat(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Soft Auth Gate Banner */}
      {!isAuthenticated && (
        <div className="p-3 bg-teal-50 border border-teal-200 rounded-[var(--radius)] text-sm text-teal-800">
          💼 Create a free account to save, download, and access your resume anytime.
        </div>
      )}

      {/* Template Switcher Bar */}
      <div className="flex flex-col items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
          Template
        </span>
        <div
          role="tablist"
          aria-label="Resume template"
          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-100 p-1"
        >
          {options.map((t) => {
            const active = t.slug === templateId;
            return (
              <button
                key={t.slug}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTemplateChange?.(t.slug)}
                className={cn(
                  'px-4 py-1.5 text-sm font-medium rounded-md transition-all',
                  active
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-800'
                )}
              >
                {t.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Paper-accurate preview */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Live Preview</h2>
          {isPreviewLoading ? (
            <div className="aspect-[1/1.414] bg-gray-100 animate-pulse rounded-lg border border-gray-200" />
          ) : previewHtml ? (
            <div className="rounded-lg bg-gray-100 p-3 sm:p-5">
              <div
                className="mx-auto bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04),0_20px_25px_-5px_rgba(15,23,42,0.12)]"
                style={{ width: '100%', maxWidth: 520, aspectRatio: '1 / 1.414' }}
              >
                <iframe
                  srcDoc={previewHtml}
                  className="w-full h-full rounded-sm"
                  title="Resume Preview"
                  sandbox="allow-same-origin"
                />
              </div>
            </div>
          ) : (
            <div className="aspect-[1/1.414] flex items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
              <p className="text-sm text-gray-500">Preview will appear here</p>
            </div>
          )}
        </div>

        {/* Export Options */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Export</h2>
          <div className="space-y-3">
            <button
              onClick={() => handleExport('pdf')}
              disabled={exportingFormat !== null}
              className="w-full flex items-center justify-between px-4 py-3 bg-slate-900 text-white rounded-[var(--radius)] hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              <div className="flex items-center gap-3">
                <span className="text-xl" aria-hidden="true">📕</span>
                <div className="text-left">
                  <div className="font-medium">Download PDF</div>
                  <div className="text-xs text-slate-300">Print-ready PDF format</div>
                </div>
              </div>
              {exportingFormat === 'pdf' ? (
                <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
              ) : (
                <svg className="w-5 h-5 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              )}
            </button>

            <button
              onClick={() => handleExport('word')}
              disabled={exportingFormat !== null}
              className="w-full flex items-center justify-between px-4 py-3 bg-white border border-gray-200 rounded-[var(--radius)] hover:border-indigo-300 hover:bg-indigo-50 transition-colors disabled:opacity-50"
            >
              <div className="flex items-center gap-3">
                <span className="text-xl" aria-hidden="true">📝</span>
                <div className="text-left">
                  <div className="font-medium text-gray-900">Download Word</div>
                  <div className="text-xs text-gray-500">Editable DOCX format</div>
                </div>
              </div>
              {exportingFormat === 'word' ? (
                <div className="animate-spin w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full" />
              ) : (
                <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              )}
            </button>

            {onSave && (
              <button
                onClick={onSave}
                className="w-full flex items-center justify-between px-4 py-3 bg-white border border-gray-200 rounded-[var(--radius)] hover:border-indigo-300 hover:bg-indigo-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl" aria-hidden="true">💾</span>
                  <div className="text-left">
                    <div className="font-medium text-gray-900">Save to Profile</div>
                    <div className="text-xs text-gray-500">Access and edit later</div>
                  </div>
                </div>
              </button>
            )}

            {exportError && (
              <p className="text-sm text-red-600 mt-2" role="alert">{exportError}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
