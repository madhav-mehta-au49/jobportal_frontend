'use client';

import React from 'react';
import { logger } from '@/app/lib/logger';
import Link from 'next/link';
import { RefreshCw, AlertCircle, ArrowLeft, Search } from 'lucide-react';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function CandidateProfileError({ error, reset }: ErrorProps) {
  React.useEffect(() => {
    logger.error('Candidate profile error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
        <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-amber-100 rounded-full">
          <AlertCircle className="w-8 h-8 text-amber-600" />
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-2">Profile Unavailable</h1>
        <p className="text-gray-600 mb-6">
          We couldn&apos;t load this candidate profile right now. Please try again or search for other candidates.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={reset}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors font-medium"
          >
            <RefreshCw className="w-4 h-4" />
            Try again
          </button>
          <Link
            href="/companies/candidates"
            className="flex items-center justify-center gap-2 px-5 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
          >
            <Search className="w-4 h-4" />
            Search candidates
          </Link>
          <Link
            href="/"
            className="flex items-center justify-center gap-2 px-5 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
