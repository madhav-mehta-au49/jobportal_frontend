import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/app/user/contexts/UserContext';

interface RequestToFeatureButtonProps {
  jobId: number;
  jobSlug: string;
  disabled?: boolean;
  initialRequested?: boolean;
}

const RequestToFeatureButton: React.FC<RequestToFeatureButtonProps> = ({ jobId, jobSlug, disabled, initialRequested }) => {
  const [loading, setLoading] = useState(false);
  const [requested, setRequested] = useState(initialRequested || false);
  const [error, setError] = useState<string | null>(null);
  const { isAuthenticated, userRole } = useUser();
  const router = useRouter();

  const handleRequest = async () => {
    if (!isAuthenticated) {
      router.push(`/login?redirect=/jobs/${jobId}/${jobSlug}`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      };
      const res = await fetch(`${API_BASE}/employer/jobs/${jobId}/request-feature`, {
        method: 'POST',
        headers,
        credentials: 'include', // Include httpOnly cookies
      });
      if (res.status === 401) {
        router.push(`/login?redirect=/jobs/${jobId}/${jobSlug}`);
        return;
      }
      if (!res.ok) throw new Error('Failed to request feature');
      setRequested(true);
    } catch (e: any) {
      setError(e.message || 'Error');
    } finally {
      setLoading(false);
    }
  };

  if (requested) {
    return <button className="bg-yellow-200 text-yellow-800 px-4 py-2 rounded font-semibold cursor-not-allowed" disabled>Feature Requested</button>;
  }

  return (
    <button
      className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded font-semibold disabled:opacity-60"
      onClick={handleRequest}
      disabled={loading || disabled}
    >
      {loading ? 'Requesting...' : 'Request to Feature'}
    </button>
  );
};

export default RequestToFeatureButton;
