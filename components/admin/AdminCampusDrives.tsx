'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { toast } from 'react-hot-toast';
import { CampusDrive } from '@/types/campus';
import CampusDriveForm, { CampusDriveFormData } from '@/components/admin/CampusDriveForm';

const ITEMS_PER_PAGE = 10;

export default function AdminCampusDrives() {
  const { token } = useAdminAuth();
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

  const [drives, setDrives] = useState<CampusDrive[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalDrives, setTotalDrives] = useState(0);
  const [colleges, setColleges] = useState<{ id: number; name: string }[]>([]);

  // Modal state
  const [showForm, setShowForm] = useState(false);
  const [editingDrive, setEditingDrive] = useState<CampusDrive | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchDrives = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage.toString(),
        per_page: ITEMS_PER_PAGE.toString(),
      });
      if (searchTerm.trim()) params.append('search', searchTerm.trim());
      if (filterStatus !== 'all') params.append('status', filterStatus);

      const response = await fetch(`${baseUrl}/admin/campus/drives?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        const drivesData = data.data || data.drives || [];
        setDrives(drivesData);
        const pagination = data.meta || data.pagination;
        if (pagination) {
          setTotalPages(pagination.last_page || 1);
          setTotalDrives(pagination.total || drivesData.length);
        } else {
          setTotalPages(1);
          setTotalDrives(drivesData.length);
        }
      } else {
        toast.error('Failed to fetch campus drives');
        setDrives([]);
      }
    } catch {
      toast.error('Network error while fetching drives');
      setDrives([]);
    } finally {
      setLoading(false);
    }
  }, [token, baseUrl, currentPage, searchTerm, filterStatus]);

  const fetchColleges = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${baseUrl}/admin/campus/colleges?per_page=200`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
      if (response.ok) {
        const data = await response.json();
        const list = data.data || data.colleges || [];
        setColleges(list.map((c: any) => ({ id: c.id, name: c.name })));
      }
    } catch {
      // Non-critical
    }
  }, [token, baseUrl]);

  useEffect(() => {
    if (token) fetchDrives();
  }, [token, fetchDrives]);

  useEffect(() => {
    if (token) fetchColleges();
  }, [token, fetchColleges]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterStatus]);

  const handleSave = async (data: CampusDriveFormData) => {
    if (!token) return;
    try {
      setSaving(true);
      const isEdit = !!editingDrive;
      const url = isEdit
        ? `${baseUrl}/admin/campus/drives/${editingDrive!.id}`
        : `${baseUrl}/admin/campus/drives`;

      const response = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        toast.success(isEdit ? 'Drive updated successfully' : 'Drive created successfully');
        setShowForm(false);
        setEditingDrive(null);
        fetchDrives();
      } else {
        const err = await response.json().catch(() => ({}));
        toast.error(err.message || 'Failed to save drive');
      }
    } catch {
      toast.error('Network error while saving drive');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (driveId: number) => {
    if (!window.confirm('Are you sure you want to delete this campus drive?')) return;
    if (!token) return;
    try {
      const response = await fetch(`${baseUrl}/admin/campus/drives/${driveId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
      if (response.ok) {
        toast.success('Drive deleted successfully');
        fetchDrives();
      } else {
        toast.error('Failed to delete drive');
      }
    } catch {
      toast.error('Network error while deleting drive');
    }
  };

  const handleVerify = async (driveId: number) => {
    if (!token) return;
    try {
      const response = await fetch(`${baseUrl}/admin/campus/drives/${driveId}/verify`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
      if (response.ok) {
        toast.success('Drive verified successfully');
        fetchDrives();
      } else {
        toast.error('Failed to verify drive');
      }
    } catch {
      toast.error('Network error while verifying drive');
    }
  };

  const openEditForm = (drive: CampusDrive) => {
    setEditingDrive(drive);
    setShowForm(true);
  };

  const openCreateForm = () => {
    setEditingDrive(null);
    setShowForm(true);
  };

  const statusColors: Record<string, string> = {
    upcoming: 'bg-green-100 text-green-800',
    ongoing: 'bg-blue-100 text-blue-800',
    completed: 'bg-gray-100 text-gray-600',
  };

  const safeDateFormat = (dateStr: string | null | undefined): string => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="bg-white rounded-[var(--radius)] border border-gray-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">
            {totalDrives > 0 ? `${totalDrives} total drives` : 'Loading...'}
          </p>
        </div>
        <button
          onClick={openCreateForm}
          className="inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-[var(--radius-sm)] text-sm font-medium hover:bg-teal-700 transition-colors"
        >
          <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Drive
        </button>
      </div>

      {/* Filters */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <svg
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search by college or company..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500 bg-white"
          >
            <option value="all">All Status</option>
            <option value="upcoming">Upcoming</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <svg
              className="animate-spin h-8 w-8 text-teal-600"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        ) : drives.length === 0 ? (
          <div className="text-center py-12">
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">No campus drives</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm
                ? 'No drives match your search criteria.'
                : 'Get started by creating a new campus drive or triggering research.'}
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
                      ID
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[20%]">
                      College
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[18%]">
                      Company
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[12%]">
                      Drive Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[12%]">
                      Created
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-[20%]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {drives.map((drive) => (
                    <tr key={drive.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-sm text-gray-500 font-mono">#{drive.id}</td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-gray-900 truncate max-w-[180px]">
                          {drive.college?.name || `College #${drive.college_id}`}
                        </div>
                        {drive.college?.city && (
                          <div className="text-xs text-gray-500">{drive.college.city}</div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-gray-900">{drive.company_name}</div>
                        {drive.package_details && (
                          <div className="text-xs text-gray-500">{drive.package_details}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {safeDateFormat(drive.drive_date)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-[var(--radius-sm)] ${
                            statusColors[drive.status] || 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {drive.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {safeDateFormat(drive.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {drive.status !== 'completed' && (
                            <button
                              onClick={() => handleVerify(drive.id)}
                              className="px-2.5 py-1 text-xs font-medium text-green-700 bg-green-50 border border-green-200 rounded-[var(--radius-sm)] hover:bg-green-100 transition-colors"
                              title="Verify drive"
                            >
                              Verify
                            </button>
                          )}
                          <button
                            onClick={() => openEditForm(drive)}
                            className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-[var(--radius-sm)] hover:bg-blue-100 transition-colors"
                            title="Edit drive"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(drive.id)}
                            className="px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-[var(--radius-sm)] hover:bg-red-100 transition-colors"
                            title="Delete drive"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Layout */}
            <div className="block md:hidden space-y-3 p-4">
              {drives.map((drive) => (
                <div
                  key={drive.id}
                  className="bg-white border border-gray-200 rounded-[var(--radius)] p-4"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{drive.company_name}</div>
                      <div className="text-xs text-gray-500">
                        {drive.college?.name || `College #${drive.college_id}`}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 text-xs font-medium rounded-[var(--radius-sm)] ${
                        statusColors[drive.status] || 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {drive.status}
                    </span>
                  </div>
                  <div className="space-y-1 text-xs text-gray-500 mb-3">
                    <div>Date: {safeDateFormat(drive.drive_date)}</div>
                    {drive.package_details && <div>Package: {drive.package_details}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditForm(drive)}
                      className="flex-1 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-[var(--radius-sm)] hover:bg-blue-100 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(drive.id)}
                      className="flex-1 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-[var(--radius-sm)] hover:bg-red-100 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Pagination */}
      <div className="px-6 py-3 border-t border-gray-200 bg-gray-50 rounded-b-[var(--radius)]">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-500">
            {totalDrives > 0 && (
              <>Showing page {currentPage} of {totalPages} ({totalDrives} total drives)</>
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

      {/* Modal Form */}
      {showForm && (
        <CampusDriveForm
          drive={editingDrive || undefined}
          onSave={handleSave}
          onCancel={() => {
            setShowForm(false);
            setEditingDrive(null);
          }}
          colleges={colleges}
          saving={saving}
        />
      )}
    </div>
  );
}
