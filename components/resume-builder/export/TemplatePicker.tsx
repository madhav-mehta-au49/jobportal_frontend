'use client';
import React from 'react';
import { cn } from '@/lib/utils';
import type { ResumeTemplate } from '@/types/resume-builder';

interface TemplatePickerProps {
  templates: ResumeTemplate[];
  selectedId: string;
  onSelect: (slug: string) => void;
  isLoading?: boolean;
}

/** Mini visual mock of each template's document style. */
function TemplateThumb({ slug }: { slug: string }) {
  if (slug === 'classic') {
    return (
      <div className="flex h-full flex-col items-center gap-1.5 bg-white p-3">
        <div className="h-2.5 w-2/3 rounded-sm bg-zinc-900" />
        <div className="h-1 w-1/2 rounded-sm bg-zinc-400" />
        <div className="mt-1 h-px w-full bg-zinc-800" />
        <div className="mt-1 space-y-1 w-full">
          <div className="h-1 w-1/3 bg-zinc-900" />
          <div className="h-1 w-full bg-zinc-200" />
          <div className="h-1 w-5/6 bg-zinc-200" />
        </div>
      </div>
    );
  }
  if (slug === 'minimal') {
    return (
      <div className="flex h-full flex-col gap-1.5 bg-white p-3">
        <div className="h-2.5 w-3/5 bg-black" />
        <div className="h-1 w-2/5 bg-slate-300" />
        <div className="mt-1 border-b border-dotted border-slate-300" />
        <div className="mt-1 grid grid-cols-3 gap-1.5">
          <div className="h-1 bg-slate-300" />
          <div className="col-span-2 h-1 w-3/4 bg-slate-200" />
          <div className="h-1 bg-slate-300" />
          <div className="col-span-2 h-1 w-2/3 bg-slate-200" />
        </div>
      </div>
    );
  }
  // modern
  return (
    <div className="flex h-full flex-col gap-1.5 bg-white p-3">
      <div className="h-2.5 w-3/5 rounded-sm bg-slate-900" />
      <div className="h-1 w-2/5 rounded-sm bg-indigo-600" />
      <div className="mt-1 flex items-center gap-1">
        <div className="h-1.5 w-6 rounded-full bg-indigo-100" />
        <div className="h-1.5 w-6 rounded-full bg-indigo-100" />
        <div className="h-1.5 w-6 rounded-full bg-indigo-100" />
      </div>
      <div className="mt-1 space-y-1 w-full">
        <div className="h-1 w-1/3 bg-slate-800" />
        <div className="h-1 w-full bg-slate-200" />
        <div className="h-1 w-5/6 bg-slate-200" />
      </div>
    </div>
  );
}

export function TemplatePicker({ templates, selectedId, onSelect, isLoading }: TemplatePickerProps) {
  if (isLoading) {
    return (
      <div className="grid sm:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-48 bg-gray-100 animate-pulse rounded-[var(--radius)]" />
        ))}
      </div>
    );
  }

  if (templates.length === 0) {
    return (
      <div className="text-center py-8 text-sm text-gray-500">
        No templates available. Using default format.
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-xl font-semibold text-gray-900 mb-1">Choose a Template</h2>
      <p className="text-sm text-gray-500 mb-6">
        Each template conveys a distinct engineering persona — switch anytime on the preview.
      </p>
      <div className="grid sm:grid-cols-3 gap-4">
        {templates.map((t) => {
          const active = selectedId === t.slug;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelect(t.slug)}
              aria-pressed={active}
              className={cn(
                'group overflow-hidden rounded-[var(--radius)] border-2 bg-white text-left transition-all',
                active
                  ? 'border-indigo-600 shadow-sm'
                  : 'border-gray-200 hover:border-indigo-300 hover:shadow-md'
              )}
            >
              <div className="h-40 border-b border-gray-100 bg-gray-50">
                <TemplateThumb slug={t.slug} />
              </div>
              <div className="p-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-gray-900">{t.name}</h3>
                  {active && (
                    <span className="text-xs font-semibold text-indigo-600">Selected</span>
                  )}
                </div>
                {t.description && (
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">{t.description}</p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
