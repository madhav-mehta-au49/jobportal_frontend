'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SavedJobsRedirect() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to user's saved jobs page
    router.replace('/user/candidate/saved-jobs');
  }, [router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Redirecting to saved jobs...</p>
      </div>
    </div>
  );
}