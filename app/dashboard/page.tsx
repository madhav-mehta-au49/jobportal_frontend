'use client';

import { redirect } from 'next/navigation';
import { useAnalytics } from '@/app/lib/analytics';
import { useEffect } from 'react';

export default function DashboardPage() {
  const { trackEvent } = useAnalytics();
  
  useEffect(() => {
    // Track dashboard redirect
    trackEvent('dashboard_action_taken', {
      action: 'redirect_to_home',
      from_page: 'dashboard',
      to_page: 'home'
    });
  }, [trackEvent]);
  
  // Redirect to home page as main dashboard is there
  redirect('/');
}