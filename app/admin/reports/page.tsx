"use client";

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { FaFlag, FaEye, FaCheck, FaTimes, FaExclamationTriangle, FaFilter } from 'react-icons/fa';
import { adminReportService, type AdminReviewReport, type AdminReportsResponse, type AdminResolveReportData } from '../../../services/admin';

export default function AdminReportsPage() {
  const [reports, setReports] = useState<AdminReviewReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'resolved'>('all');
  const [selectedReport, setSelectedReport] = useState<AdminReviewReport | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [action, setAction] = useState<'dismiss' | 'remove_review' | 'warn_user'>('dismiss');
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 10,
  });

  const fetchReports = async (page = 1) => {
    try {
      setLoading(true);
      
      const params: {
        status?: 'pending' | 'resolved';
        page: number;
        per_page: number;
      } = {
        page,
        per_page: 10,
      };

      if (filter !== 'all') {
        params.status = filter;
      }

      const data = await adminReportService.getReports(params);
      
      if (data.status === 'success') {
        setReports(data.data.data);
        setPagination({
          current_page: data.data.current_page,
          last_page: data.data.last_page,
          total: data.data.total,
          per_page: data.data.per_page,
        });
      } else {
        throw new Error('Failed to fetch reports');
      }
    } catch (error) {
      logger.error('Error fetching reports:', error);
      alert('Failed to fetch reports. Please check your authentication.');
    } finally {
      setLoading(false);
    }
  };

  const handleResolveReport = async () => {
    if (!selectedReport || !resolutionNotes.trim()) {
      alert('Please provide resolution notes');
      return;
    }

    try {
      const resolveData: AdminResolveReportData = {
        resolution_notes: resolutionNotes,
        action: action,
      };

      const result = await adminReportService.resolveReport(selectedReport.id, resolveData);
      
      if (result.status === 'success') {
        alert('Report resolved successfully');
        setShowModal(false);
        setSelectedReport(null);
        setResolutionNotes('');
        setAction('dismiss');
        fetchReports(pagination.current_page);
      } else {
        throw new Error(result.message || 'Failed to resolve report');
      }
    } catch (error) {
      logger.error('Error resolving report:', error);
      alert('Failed to resolve report. Please try again.');
    }
  };

  const viewReportDetails = (report: ReviewReport) => {
    setSelectedReport(report);
    setShowModal(true);
    setResolutionNotes(report.resolution_notes || '');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = (resolved: boolean) => {
    return resolved ? (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
        <FaCheck className="w-3 h-3 mr-1" />
        Resolved
      </span>
    ) : (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
        <FaExclamationTriangle className="w-3 h-3 mr-1" />
        Pending
      </span>
    );
  };

  useEffect(() => {
    fetchReports();
  }, [filter]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-2">Review Reports Management</h1>
          <p className="text-lg text-gray-600">Monitor and resolve reported company reviews</p>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <FaFilter className="text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Filter by status:</span>
          </div>
          <div className="flex gap-2">
            {['all', 'pending', 'resolved'].map((filterOption) => (
              <button
                key={filterOption}
                onClick={() => setFilter(filterOption as typeof filter)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filter === filterOption
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
                }`}
              >
                {filterOption.charAt(0).toUpperCase() + filterOption.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Reports Table */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          {loading ? (
            <div className="p-8 text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="mt-2 text-gray-600">Loading reports...</p>
            </div>
          ) : reports.length === 0 ? (
            <div className="p-8 text-center">
              <FaFlag className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-gray-600">No reports found</p>
            </div>
          ) : (
            <>
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Report Details
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Review Info
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {reports.map((report) => (
                    <tr key={report.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            Reported by: {report.user.name}
                          </p>
                          <p className="text-sm text-gray-600 mt-1">
                            Reason: {report.reason}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {report.review.company.name}
                          </p>
                          <p className="text-sm text-gray-600">
                            Rating: {report.review.rating}/5
                          </p>
                          {report.review.title && (
                            <p className="text-sm text-gray-600 truncate max-w-xs">
                              &quot;{report.review.title}&quot;
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(report.resolved)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {formatDate(report.created_at)}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => viewReportDetails(report)}
                          className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-blue-600 bg-blue-100 hover:bg-blue-200 transition-colors"
                        >
                          <FaEye className="w-3 h-3 mr-1" />
                          {report.resolved ? 'View' : 'Resolve'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {pagination.last_page > 1 && (
                <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200">
                  <div className="flex-1 flex justify-between sm:hidden">
                    <button
                      onClick={() => fetchReports(pagination.current_page - 1)}
                      disabled={pagination.current_page === 1}
                      className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => fetchReports(pagination.current_page + 1)}
                      disabled={pagination.current_page === pagination.last_page}
                      className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                  <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm text-gray-700">
                        Showing{' '}
                        <span className="font-medium">
                          {(pagination.current_page - 1) * pagination.per_page + 1}
                        </span>{' '}
                        to{' '}
                        <span className="font-medium">
                          {Math.min(pagination.current_page * pagination.per_page, pagination.total)}
                        </span>{' '}
                        of <span className="font-medium">{pagination.total}</span> results
                      </p>
                    </div>
                    <div>
                      <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                        {Array.from({ length: pagination.last_page }, (_, i) => i + 1).map((page) => (
                          <button
                            key={page}
                            onClick={() => fetchReports(page)}
                            className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                              page === pagination.current_page
                                ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                                : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                            }`}
                          >
                            {page}
                          </button>
                        ))}
                      </nav>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && selectedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  {selectedReport.resolved ? 'Report Details' : 'Resolve Report'}
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <FaTimes className="w-5 h-5" />
                </button>
              </div>

              {/* Report Information */}
              <div className="mb-6 space-y-4">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Report Information</h4>
                  <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                    <p><strong>Reported by:</strong> {selectedReport.user.name}</p>
                    <p><strong>Reason:</strong> {selectedReport.reason}</p>
                    <p><strong>Date:</strong> {formatDate(selectedReport.created_at)}</p>
                    <p><strong>Status:</strong> {getStatusBadge(selectedReport.resolved)}</p>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Review Content</h4>
                  <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                    <p><strong>Company:</strong> {selectedReport.review.company.name}</p>
                    <p><strong>Rating:</strong> {selectedReport.review.rating}/5</p>
                    {selectedReport.review.title && (
                      <p><strong>Title:</strong> {selectedReport.review.title}</p>
                    )}
                    <p><strong>Content:</strong></p>
                    <div className="bg-white p-3 rounded border text-sm">
                      {selectedReport.review.content}
                    </div>
                  </div>
                </div>
              </div>

              {/* Resolution Section */}
              {!selectedReport.resolved ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Action to take
                    </label>
                    <select
                      value={action}
                      onChange={(e) => setAction(e.target.value as typeof action)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="dismiss">Dismiss report (no violation)</option>
                      <option value="remove_review">Remove review (policy violation)</option>
                      <option value="warn_user">Warn user (minor violation)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Resolution notes *
                    </label>
                    <textarea
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Explain your decision and any actions taken..."
                      required
                    />
                  </div>

                  <div className="flex justify-end space-x-3">
                    <button
                      onClick={() => setShowModal(false)}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleResolveReport}
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                    >
                      Resolve Report
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Resolution Details</h4>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-sm text-gray-600">{selectedReport.resolution_notes}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
