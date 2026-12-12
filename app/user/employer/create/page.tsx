'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { usePageTracking } from '@/app/lib/analytics';

export default function EmployerCreateRedirect() {
  const router = useRouter();
  usePageTracking();

  useEffect(() => {
    // Redirect to company creation page for new employer accounts
    router.replace('/companies/create');
  }, [router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Setting up your employer account...</p>
      </div>
    </div>
  );
}