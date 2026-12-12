'use client';
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getSavedResumes } from '@/app/services/resume-builder/resumeBuilderApi';
import Link from 'next/link';

interface LandingProps {
  onSelectMode: (mode: 'scratch' | 'upload') => void;
  hasDraft?: boolean;
  onContinue?: () => void;
}

export function ResumeBuilderLanding({ onSelectMode, hasDraft, onContinue }: LandingProps) {
  const { data: savedResumes, isLoading: resumesLoading } = useQuery({
    queryKey: ['saved-resumes'],
    queryFn: getSavedResumes,
    staleTime: 30000,
    retry: 1,
    refetchOnMount: 'always',
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="text-center mb-12">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">Build Your Professional Resume</h1>
        <p className="text-lg text-gray-600">Create a standout resume in minutes — no account needed to start</p>
      </div>

      {resumesLoading && (
        <div className="mb-6 rounded-[var(--radius)] border border-gray-200 bg-white shadow-sm p-4">
          <p className="text-sm text-gray-500 animate-pulse">Loading your saved resumes…</p>
        </div>
      )}

      {savedResumes && savedResumes.length > 0 && (
        <div className="mb-8 rounded-[var(--radius)] border border-indigo-200 bg-white shadow-sm overflow-hidden">
          <div className="px-5 py-3 bg-indigo-50 border-b border-indigo-100 flex items-center justify-between">
            <h2 className="font-semibold text-indigo-900">My Saved Resumes</h2>
            <span className="text-xs text-indigo-600 font-medium">{savedResumes.length} saved</span>
          </div>
          <div className="divide-y divide-gray-100">
            {savedResumes.map((resume: { id: number; title: string; template_id: string; is_primary: boolean; export_count: number; updated_at: string }) => (
              <Link key={resume.id} href={`/resume-builder?saved=${resume.id}`}
                className="flex items-center justify-between px-5 py-3 hover:bg-indigo-50/50 transition-colors group">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xl" aria-hidden="true">📄</span>
                  <div className="min-w-0">
                    <h3 className="font-medium text-gray-900 truncate group-hover:text-indigo-700">{resume.title || 'Untitled Resume'}</h3>
                    <p className="text-sm text-gray-500">Template: {resume.template_id} · {resume.export_count} exports</p>
                  </div>
                </div>
                <span className="text-sm font-medium text-indigo-600 whitespace-nowrap">Open →</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {hasDraft && onContinue && (
        <div className="mb-8 rounded-[var(--radius)] border border-teal-200 bg-teal-50 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-teal-900">You have an unfinished resume</h3>
            <p className="text-sm text-teal-700">Pick up right where you left off.</p>
          </div>
          <button
            onClick={onContinue}
            className="px-5 py-2 text-sm font-medium text-white bg-teal-600 rounded-[var(--radius)] hover:bg-teal-700 transition-colors"
          >
            Continue building →
          </button>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6 mb-12">
        <button onClick={() => onSelectMode('scratch')}
          className="group text-left p-6 bg-white border-2 border-gray-200 rounded-[var(--radius)] hover:border-teal-500 hover:shadow-lg transition-all">
          <div className="text-3xl mb-3" aria-hidden="true">📝</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Start from Scratch</h2>
          <p className="text-gray-500 text-sm mb-3">Answer guided questions and build a polished resume step by step.</p>
          <span className="text-xs text-teal-600 font-medium">Takes ~15 minutes</span>
        </button>

        <button onClick={() => onSelectMode('upload')}
          className="group text-left p-6 bg-white border-2 border-gray-200 rounded-[var(--radius)] hover:border-teal-500 hover:shadow-lg transition-all">
          <div className="text-3xl mb-3" aria-hidden="true">⭐</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Upload & Rate</h2>
          <p className="text-gray-500 text-sm mb-3">Upload your existing resume for AI-powered analysis and suggestions.</p>
          <span className="text-xs text-teal-600 font-medium">Takes ~2 minutes</span>
        </button>
      </div>
    </div>
  );
}
