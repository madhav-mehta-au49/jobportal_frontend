'use client';

export default function ResumeBuilderError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center">
      <div className="text-5xl mb-4" role="img" aria-label="Warning">⚠️</div>
      <h1 className="text-xl font-semibold text-gray-900 mb-2">Something went wrong</h1>
      <p className="text-sm text-gray-500 mb-6">
        {error.message || 'An unexpected error occurred while loading the Resume Builder.'}
      </p>
      <button
        onClick={reset}
        className="px-6 py-2 text-sm font-medium text-white bg-teal-600 rounded-[var(--radius)] hover:bg-teal-700 transition-colors"
      >
        Try Again
      </button>
    </div>
  );
}
