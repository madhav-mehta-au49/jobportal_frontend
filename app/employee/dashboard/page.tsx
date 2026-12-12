'use client';

import { redirect } from 'next/navigation';
import { useAnalytics } from '@/app/lib/analytics';
import { useEffect } from 'react';

export default function EmployeeDashboardPage() {
  const { trackEvent } = useAnalytics();
  
  useEffect(() => {
    // Track employee dashboard redirect
    trackEvent('employee_dashboard_action', {
      action: 'redirect_to_home',
      user_role: 'employee',
      from_page: 'employee_dashboard',
      to_page: 'home'
    });
  }, [trackEvent]);
  
  // Redirect to home page where role-based content is handled
  redirect('/');
}