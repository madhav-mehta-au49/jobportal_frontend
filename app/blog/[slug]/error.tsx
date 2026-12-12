'use client';

import React from 'react';
import { logger } from '@/app/lib/logger';
import Link from 'next/link';
import { ArrowLeft, RefreshCw, AlertCircle } from 'lucide-react';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  React.useEffect(() => {
    logger.error('Blog post error:', error);
  }, [error]);

  const is404 = error.message.includes('404') || error.message.includes('not found');
  const isNetworkError = error.message.includes('fetch') || error.message.includes('network');

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-blue-100 to-gray-100 flex items-center justify-center">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center bg-red-100 rounded-full">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>

          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {is404 ? 'Blog Post Not Found' : 'Something went wrong'}
          </h1>
          
          <p className="text-gray-600 mb-6">
            {is404 
              ? 'The blog post you\'re looking for doesn\'t exist or has been moved.'
              : isNetworkError
                ? 'Unable to load the blog post. Please check your connection.'
                : 'An unexpected error occurred while loading this blog post.'
            }
          </p>

          {/* Error Details (Development) */}
          {process.env.NODE_ENV === 'development' && (
            <details className="text-left mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <summary className="font-semibold text-red-800 cursor-pointer">
                Error Details (Development)
              </summary>
              <div className="mt-2 text-sm text-red-700">
                <p><strong>Message:</strong> {error.message}</p>
                {error.digest && <p><strong>Digest:</strong> {error.digest}</p>}
                {error.stack && (
                  <pre className="mt-2 text-xs overflow-auto max-h-32">
                    {error.stack}
                  </pre>
                )}
              </div>
            </details>
          )}

          <div className="space-y-3">
            {!is404 && (
              <button
                onClick={reset}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Try Again
              </button>
            )}

            <Link
              href="/blog"
              className="w-full flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-3 rounded-xl font-semibold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Blog
            </Link>
          </div>

          {/* Additional Help */}
          <div className="mt-6 pt-6 border-t border-gray-200 text-sm text-gray-500">
            <p>If this problem persists, please contact support.</p>
          </div>
        </div>
      </div>
    </div>
  );
}