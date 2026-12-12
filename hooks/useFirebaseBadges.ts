import { useEffect, useState } from 'react';

export interface BadgeCounts {
  unread_notifications: number;
  pending_connections: number;
  unread_messages: number;
}

const defaultCounts: BadgeCounts = {
  unread_notifications: 0,
  pending_connections: 0,
  unread_messages: 0,
};

// Badge counts are now provided by the centralized polling service
// (connections/summary + notifications). The Firebase Realtime DB listener
// was removed because it raised permission_denied errors on every page and
// kept a broken persistent socket open after login.
export function useFirebaseBadges(userId: number | null | undefined): BadgeCounts {
  const [badges] = useState<BadgeCounts>(defaultCounts);

  useEffect(() => {
    // Intentionally a no-op — real-time badges come from polling.
    // Kept as a hook so existing call sites (EmployeeHeader/NotificationBell)
    // keep working unchanged with zero values.
  }, []);

  return badges;
}
