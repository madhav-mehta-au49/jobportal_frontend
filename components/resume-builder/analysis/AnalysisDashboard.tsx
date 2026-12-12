'use client';
import React, { useState } from 'react';
import { ScoreCard } from '@/components/resume-builder/analysis/ScoreCard';
import type { ResumeAnalysis, Recommendation } from '@/types/resume-builder';
import { cn } from '@/lib/utils';

interface AnalysisDashboardProps {
  analysis: ResumeAnalysis;
  onPopulateEditor: () => void;
  isPopulating?: boolean;
}

function getPriorityColor(priority: string): string {
  switch (priority) {
    case 'high': return 'border-l-red-500 bg-red-50';
    case 'medium': return 'border-l-amber-500 bg-amber-50';
    case 'low': return 'border-l-gray-400 bg-gray-50';
    default: return 'border-l-gray-300 bg-gray-50';
  }
}

function getPriorityBadge(priority: string): string {
  switch (priority) {
    case 'high': return 'bg-red-100 text-red-700';
    case 'medium': return 'bg-amber-100 text-amber-700';
    case 'low': return 'bg-gray-100 text-gray-600';
    default: return 'bg-gray-100 text-gray-600';
  }
}

export function AnalysisDashboard({ analysis, onPopulateEditor, isPopulating }: AnalysisDashboardProps) {
  const [expandedRecs, setExpandedRecs] = useState(false);

  const recommendations: Recommendation[] = analysis.recommendations || [];
  const highPriority = recommendations.filter((r) => r.priority === 'high');
  const mediumPriority = recommendations.filter((r) => r.priority === 'medium');
  const lowPriority = recommendations.filter((r) => r.priority === 'low');

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">Resume Analysis</h2>

      {/* Error Message */}
      {analysis.error_message && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-[var(--radius)] text-sm text-red-700" role="alert">
          {analysis.error_message}
        </div>
      )}

      {/* Score Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <ScoreCard label="Content" score={analysis.content_score || 0} icon={<span>📝</span>} />
        <ScoreCard label="Format" score={analysis.format_score || 0} icon={<span>🎨</span>} />
        <ScoreCard label="ATS" score={analysis.ats_score || 0} icon={<span>🤖</span>} />
        <ScoreCard label="Overall" score={analysis.overall_score || 0} icon={<span>⭐</span>} />
      </div>

      {/* Strengths & Weaknesses */}
      <div className="grid sm:grid-cols-2 gap-4">
        {analysis.strengths && analysis.strengths.length > 0 && (
          <div className="p-4 bg-teal-50 border border-teal-200 rounded-[var(--radius)]">
            <h3 className="font-medium text-teal-800 mb-2">✅ Strengths</h3>
            <ul className="space-y-1">
              {analysis.strengths.map((s: string, i: number) => (
                <li key={i} className="text-sm text-teal-700 flex gap-2">
                  <span className="mt-0.5">•</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {analysis.weaknesses && analysis.weaknesses.length > 0 && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-[var(--radius)]">
            <h3 className="font-medium text-amber-800 mb-2">⚠️ Areas to Improve</h3>
            <ul className="space-y-1">
              {analysis.weaknesses.map((w: string, i: number) => (
                <li key={i} className="text-sm text-amber-700 flex gap-2">
                  <span className="mt-0.5">•</span>
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-[var(--radius)]">
          <button
            onClick={() => setExpandedRecs(!expandedRecs)}
            aria-expanded={expandedRecs}
            aria-controls="recommendations-panel"
            className="w-full flex items-center justify-between px-4 py-3 text-left font-medium text-gray-900 hover:bg-gray-50 rounded-[var(--radius)]"
          >
            <span>Recommendations ({recommendations.length})</span>
            <svg
              className={cn('w-4 h-4 transition-transform', expandedRecs && 'rotate-180')}
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {expandedRecs && (
            <div id="recommendations-panel" role="region" aria-label="Recommendations list" className="px-4 pb-4 space-y-2">
              {highPriority.map((r, i) => (
                <div key={i} className={cn('p-3 border-l-4 rounded-r-[var(--radius-sm)] text-sm', getPriorityColor('high'))}>
                  <span className={cn('text-xs font-medium px-1.5 py-0.5 rounded mr-2', getPriorityBadge('high'))}>HIGH</span>
                  <span className="text-gray-600">{r.message}</span>
                </div>
              ))}
              {mediumPriority.map((r, i) => (
                <div key={i} className={cn('p-3 border-l-4 rounded-r-[var(--radius-sm)] text-sm', getPriorityColor('medium'))}>
                  <span className={cn('text-xs font-medium px-1.5 py-0.5 rounded mr-2', getPriorityBadge('medium'))}>MEDIUM</span>
                  <span className="text-gray-600">{r.message}</span>
                </div>
              ))}
              {lowPriority.map((r, i) => (
                <div key={i} className={cn('p-3 border-l-4 rounded-r-[var(--radius-sm)] text-sm', getPriorityColor('low'))}>
                  <span className={cn('text-xs font-medium px-1.5 py-0.5 rounded mr-2', getPriorityBadge('low'))}>LOW</span>
                  <span className="text-gray-600">{r.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Populate Editor Button */}
      <div className="text-center pt-4 border-t border-gray-200">
        <button
          onClick={onPopulateEditor}
          disabled={isPopulating}
          className="px-6 py-2.5 text-sm font-medium text-white bg-teal-600 rounded-[var(--radius)] hover:bg-teal-700 disabled:opacity-50"
        >
          {isPopulating ? 'Populating...' : 'Populate Editor with Recommendations'}
        </button>
        <p className="text-xs text-gray-500 mt-2">
          This will fill your resume with the extracted data for further editing.
        </p>
      </div>
    </div>
  );
}
