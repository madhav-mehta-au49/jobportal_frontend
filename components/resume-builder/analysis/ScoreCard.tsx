'use client';
import React from 'react';
import { cn } from '@/lib/utils';

interface ScoreCardProps {
  label: string;
  score: number;
  maxScore?: number;
  icon?: React.ReactNode;
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-teal-700 bg-teal-50 border-teal-200';
  if (score >= 60) return 'text-amber-600 bg-amber-50 border-amber-200';
  return 'text-red-600 bg-red-50 border-red-200';
}

function getScoreBarColor(score: number): string {
  if (score >= 80) return 'bg-teal-500';
  if (score >= 60) return 'bg-amber-500';
  return 'bg-red-500';
}

function getScoreLabel(score: number): string {
  if (score >= 80) return 'Excellent';
  if (score >= 60) return 'Good';
  if (score >= 40) return 'Needs Work';
  return 'Critical';
}

export function ScoreCard({ label, score, maxScore = 100, icon }: ScoreCardProps) {
  const percentage = Math.min(100, Math.max(0, (score / maxScore) * 100));
  const colorClasses = getScoreColor(score);
  const barColor = getScoreBarColor(score);
  const gradeLabel = getScoreLabel(score);

  return (
    <div className={cn('p-4 rounded-[var(--radius)] border', colorClasses)}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {icon && <span className="text-lg" aria-hidden="true">{icon}</span>}
          <span className="text-sm font-medium">{label}</span>
        </div>
        <span className="text-xs font-medium opacity-75">{gradeLabel}</span>
      </div>
      <div className="text-3xl font-bold mb-2">
        {score}<span className="text-sm font-normal opacity-60">/{maxScore}</span>
      </div>
      <div className="w-full h-2 bg-white/50 rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-500', barColor)}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
