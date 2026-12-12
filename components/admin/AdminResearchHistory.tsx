'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { toast } from 'react-hot-toast';

interface ResearchJob {
  id: number;
  research_type: string;
  params: Record<string, any>;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  callback_url: string | null;
  callback_sent_at: string | null;
  error_message: string | null;
  result_summary: {
    total_results?: number;
    results_count?: number;
    drives_created?: number;
    drives_updated?: number;
  } | null;
  created_at: string;
  updated_at: string;
}

const ITEMS_PER_PAGE = 10;

export default function AdminResearchHistory() {
  const { token } = useAdminAuth();
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

  const [jobs, setJobs] = useState<ResearchJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalJobs, setTotalJobs] = useState(0);

  // JSON viewer modal
  const [viewingJob, setViewingJob] = useState<ResearchJob | null>(null);

  const fetchJobs = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage.toString(),
        per_page: ITEMS_PER_PAGE.toString(),
      });

      const response = await fetch(
        `${baseUrl}/admin/campus/research/jobs?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        const list = data.data || data.jobs || [];
        setJobs(list);
        const pagination = data.meta || data.pagination;
        if (pagination) {
          setTotalPages(pagination.last_page || 1);
          setTotalJobs(pagination.total || list.length);
        } else {
          setTotalPages(1);
          setTotalJobs(list.length);
        }
      } else {
        toast.error('Failed to fetch research history');
        setJobs([]);
      }
    } catch {
      toast.error('Network error while fetching research history');
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, [token, baseUrl, currentPage]);

  useEffect(() => {
    if (token) fetchJobs();
  }, [token, fetchJobs]);

  const handleRetry = async (jobId: number) => {
    if (!token) return;
    try {
      const response = await fetch(
        `${baseUrl}/admin/campus/research/jobs/${jobId}/retry`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        }
      );
      if (response.ok) {
        toast.success('Research job retriggered');
        fetchJobs();
      } else {
        toast.error('Failed to retry job');
      }
    } catch {
      toast.error('Network error');
    }
  };

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      processing: 'bg-blue-100 text-blue-800 border-blue-200',
      completed: 'bg-green-100 text-green-800 border-green-200',
      failed: 'bg-red-100 text-red-800 border-red-200',
    };
    return (
      <span
        className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-[var(--radius-sm)] border ${
          styles[status] || 'bg-gray-100 text-gray-600 border-gray-200'
        }`}
      >
        {status}
      </span>
    );
  };

  const safeDate = (dateStr: string | null): string => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="bg-white rounded-[var(--radius)] border border-gray-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <p className="text-sm text-gray-500">
          {totalJobs > 0 ? `${totalJobs} total research jobs` : 'Loading...'}
        </p>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center p-12">
          <svg className="animate-spin h-8 w-8 text-teal-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No research jobs</h3>
          <p className="mt-1 text-sm text-gray-500">
            Trigger research to see job history here.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[8%]">
                    Job ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[14%]">
                    Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[12%]">
                    Results
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[16%]">
                    Triggered At
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[16%]">
                    Completed At
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-[24%]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm text-gray-500 font-mono">#{job.id}</td>
                    <td className="px-4 py-3 text-sm text-gray-900 capitalize">
                      {job.research_type.replace(/_/g, ' ')}
                    </td>
                    <td className="px-4 py-3">{statusBadge(job.status)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {job.result_summary?.total_results ?? job.result_summary?.results_count ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {safeDate(job.created_at)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {safeDate(job.updated_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setViewingJob(job)}
                          className="px-2.5 py-1 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-[var(--radius-sm)] hover:bg-gray-100 transition-colors"
                          title="View details"
                        >
                          View
                        </button>
                        {job.status === 'failed' && (
                          <button
                            onClick={() => handleRetry(job.id)}
                            className="px-2.5 py-1 text-xs font-medium text-orange-700 bg-orange-50 border border-orange-200 rounded-[var(--radius-sm)] hover:bg-orange-100 transition-colors"
                            title="Retry failed job"
                          >
                            Retry
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Layout */}
          <div className="block md:hidden space-y-3 p-4">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="bg-white border border-gray-200 rounded-[var(--radius)] p-4"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="text-sm font-medium text-gray-900 font-mono">
                      Job #{job.id}
                    </div>
                    <div className="text-xs text-gray-500 capitalize mt-0.5">
                      {job.research_type.replace(/_/g, ' ')}
                    </div>
                  </div>
                  {statusBadge(job.status)}
                </div>
                <div className="text-xs text-gray-500 space-y-1 mb-3">
                  <div>Results: {job.result_summary?.total_results ?? '-'}</div>
                  <div>Triggered: {safeDate(job.created_at)}</div>
                  {job.error_message && (
                    <div className="text-red-500 truncate" title={job.error_message}>
                      Error: {job.error_message}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setViewingJob(job)}
                    className="flex-1 px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-[var(--radius-sm)] hover:bg-gray-100 transition-colors"
                  >
                    View Details
                  </button>
                  {job.status === 'failed' && (
                    <button
                      onClick={() => handleRetry(job.id)}
                      className="flex-1 px-3 py-1.5 text-xs font-medium text-orange-700 bg-orange-50 border border-orange-200 rounded-[var(--radius-sm)] hover:bg-orange-100 transition-colors"
                    >
                      Retry
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Pagination */}
      <div className="px-6 py-3 border-t border-gray-200 bg-gray-50 rounded-b-[var(--radius)]">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-500">
            {totalJobs > 0 && (
              <>Showing page {currentPage} of {totalPages} ({totalJobs} total jobs)</>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-[var(--radius-sm)] hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              First
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-[var(--radius-sm)] hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            <span className="px-3 py-1 text-xs font-medium text-teal-700 bg-teal-50 border border-teal-200 rounded-[var(--radius-sm)]">
              {currentPage}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-[var(--radius-sm)] hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-[var(--radius-sm)] hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Last
            </button>
          </div>
        </div>
      </div>

      {/* JSON Viewer Modal */}
      {viewingJob && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[var(--radius)] p-6 w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Research Job #{viewingJob.id}
              </h2>
              <button
                onClick={() => setViewingJob(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Type:</span>{' '}
                  <span className="text-gray-900 capitalize">
                    {viewingJob.research_type.replace(/_/g, ' ')}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Status:</span>{' '}
                  {statusBadge(viewingJob.status)}
                </div>
                <div>
                  <span className="text-gray-500">Triggered:</span>{' '}
                  <span className="text-gray-900">{safeDate(viewingJob.created_at)}</span>
                </div>
                <div>
                  <span className="text-gray-500">Updated:</span>{' '}
                  <span className="text-gray-900">{safeDate(viewingJob.updated_at)}</span>
                </div>
              </div>

              {/* Error message */}
              {viewingJob.error_message && (
                <div className="bg-red-50 border border-red-200 rounded-[var(--radius-sm)] p-3">
                  <p className="text-xs font-medium text-red-700 mb-1">Error Message</p>
                  <p className="text-sm text-red-600">{viewingJob.error_message}</p>
                </div>
              )}

              {/* Callback info */}
              {viewingJob.callback_url && (
                <div className="bg-gray-50 border border-gray-200 rounded-[var(--radius-sm)] p-3">
                  <p className="text-xs font-medium text-gray-700 mb-1">Callback URL</p>
                  <p className="text-sm text-gray-600 break-all">{viewingJob.callback_url}</p>
                  {viewingJob.callback_sent_at && (
                    <p className="text-xs text-gray-500 mt-1">
                      Sent at: {safeDate(viewingJob.callback_sent_at)}
                    </p>
                  )}
                </div>
              )}

              {/* Params */}
              <div>
                <p className="text-xs font-medium text-gray-700 mb-1">Parameters</p>
                <pre className="bg-gray-50 border border-gray-200 rounded-[var(--radius-sm)] p-3 text-xs text-gray-700 overflow-x-auto max-h-48">
                  {JSON.stringify(viewingJob.params, null, 2)}
                </pre>
              </div>

              {/* Result Summary */}
              {viewingJob.result_summary && (
                <div>
                  <p className="text-xs font-medium text-gray-700 mb-1">Result Summary</p>
                  <pre className="bg-green-50 border border-green-200 rounded-[var(--radius-sm)] p-3 text-xs text-gray-700 overflow-x-auto max-h-48">
                    {JSON.stringify(viewingJob.result_summary, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setViewingJob(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-[var(--radius-sm)] text-sm font-medium hover:bg-gray-200 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
