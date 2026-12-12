'use client';

import React from 'react';
import { Calendar, Clock, MonitorPlay } from 'lucide-react';
import type { LmsSession } from '@/types/lms';
import MeetJoinButton from '@/components/lms/MeetJoinButton';

const sessionStatusStyles: Record<string, string> = {
  scheduled: 'bg-blue-100 text-blue-700',
  live: 'bg-green-100 text-green-700',
  ended: 'bg-gray-100 text-gray-600',
  cancelled: 'bg-red-100 text-red-600',
};

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

interface SessionListProps {
  sessions: LmsSession[];
  onJoin?: (session: LmsSession) => void;
  attendedIds?: Set<number>;
  emptyMessage?: string;
}

/** S6 session list — status badges + real join / watch-recording links. */
const SessionList: React.FC<SessionListProps> = ({
  sessions,
  onJoin,
  attendedIds,
  emptyMessage = 'No sessions scheduled yet.',
}) => {
  if (sessions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 bg-white py-10 text-center">
        <p className="text-sm text-gray-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      {sessions.map((session) => {
        const status = session.status;
        const canJoin =
          (status === 'scheduled' || status === 'live') &&
          Boolean(session.meet_link || session.watch_url);
        const showRecording = status === 'ended' && Boolean(session.recording_url);
        const attended = attendedIds?.has(session.id);
        const href = session.meet_link || session.watch_url || '';

        return (
          <li
            key={session.id}
            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                    sessionStatusStyles[status] ?? 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {status}
                </span>
                {session.session_kind === 'stream' && (
                  <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700">
                    Stream
                  </span>
                )}
                {attended && (
                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                    Attended
                  </span>
                )}
              </div>
              <h4 className="mt-1.5 truncate text-sm font-semibold text-gray-900">{session.title}</h4>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatDate(session.scheduled_at)}
                </span>
                {session.duration_minutes > 0 && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {session.duration_minutes} min
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {showRecording && session.recording_url ? (
                <a
                  href={session.recording_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
                >
                  <MonitorPlay className="h-4 w-4" aria-hidden="true" />
                  Watch Recording
                </a>
              ) : canJoin ? (
                <MeetJoinButton
                  href={href}
                  label={session.session_kind === 'stream' ? 'Watch Live' : 'Join Session'}
                  onJoin={onJoin ? () => onJoin(session) : undefined}
                />
              ) : status === 'cancelled' ? (
                <span className="text-xs font-medium text-gray-400">Cancelled</span>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
};

export default SessionList;
