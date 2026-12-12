'use client';

import React from 'react';
import { ExternalLink, Video } from 'lucide-react';

interface MeetJoinButtonProps {
  href: string;
  onJoin?: () => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

/**
 * Real `<a href target="_blank">` join link (WCAG link semantics). The optional
 * onJoin callback fires on click without preventDefault so the link still
 * opens natively while attendance intent is recorded in parallel.
 */
const MeetJoinButton: React.FC<MeetJoinButtonProps> = ({
  href,
  onJoin,
  disabled = false,
  label = 'Join Session',
  className = '',
}) => {
  return (
    <a
      href={disabled ? undefined : href}
      target="_blank"
      rel="noopener noreferrer"
      aria-disabled={disabled || undefined}
      onClick={(e) => {
        if (disabled) {
          e.preventDefault();
          return;
        }
        onJoin?.();
      }}
      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${
        disabled
          ? 'cursor-not-allowed bg-gray-200 text-gray-400'
          : 'bg-teal-600 text-white hover:bg-teal-700 focus:ring-teal-500'
      } ${className}`}
    >
      <Video className="h-4 w-4" aria-hidden="true" />
      {label}
      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
};

export default MeetJoinButton;
