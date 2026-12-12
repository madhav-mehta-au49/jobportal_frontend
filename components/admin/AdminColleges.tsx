'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { toast } from 'react-hot-toast';

interface College {
  id: number;
  name: string;
  short_name: string | null;
  city: string | null;
  state: string | null;
  country: string;
  website: string | null;
  is_active: boolean;
  created_at: string;
}

interface CollegeFormData {
  name: string;
  short_name: string;
  city: string;
  state: string;
  country: string;
  website: string;
  is_active: boolean;
}

const ITEMS_PER_PAGE = 10;

export default function AdminColleges() {
  const { token } = useAdminAuth();
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalColleges, setTotalColleges] = useState(0);

  // Modal state
  const [showForm, setShowForm] = useState(false);
  const [editingCollege, setEditingCollege] = useState<College | null>(null);
  const [saving, setSaving] = useState(false);

  const emptyForm: CollegeFormData = {
    name: '',
    short_name: '',
    city: '',
    state: '',
    country: 'India',
    website: '',
    is_active: true,
  };

  const [form, setForm] = useState<CollegeFormData>(emptyForm);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof CollegeFormData, string>>>({});

  const fetchColleges = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage.toString(),
        per_page: ITEMS_PER_PAGE.toString(),
      });
      if (searchTerm.trim()) params.append('search', searchTerm.trim());

      const response = await fetch(`${baseUrl}/admin/campus/colleges?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        const list = data.data || data.colleges || [];
        setColleges(list);
        const pagination = data.meta || data.pagination;
        if (pagination) {
          setTotalPages(pagination.last_page || 1);
          setTotalColleges(pagination.total || list.length);
        } else {
          setTotalPages(1);
          setTotalColleges(list.length);
        }
      } else {
        toast.error('Failed to fetch colleges');
        setColleges([]);
      }
    } catch {
      toast.error('Network error while fetching colleges');
      setColleges([]);
    } finally {
      setLoading(false);
    }
  }, [token, baseUrl, currentPage, searchTerm]);

  useEffect(() => {
    if (token) fetchColleges();
  }, [token, fetchColleges]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const openCreateForm = () => {
    setEditingCollege(null);
    setForm(emptyForm);
    setFormErrors({});
    setShowForm(true);
  };

  const openEditForm = (college: College) => {
    setEditingCollege(college);
    setForm({
      name: college.name,
      short_name: college.short_name || '',
      city: college.city || '',
      state: college.state || '',
      country: college.country || 'India',
      website: college.website || '',
      is_active: college.is_active,
    });
    setFormErrors({});
    setShowForm(true);
  };

  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof CollegeFormData, string>> = {};
    if (!form.name.trim()) errors.name = 'College name is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (!token) return;

    try {
      setSaving(true);
      const isEdit = !!editingCollege;
      const url = isEdit
        ? `${baseUrl}/admin/campus/colleges/${editingCollege!.id}`
        : `${baseUrl}/admin/campus/colleges`;

      const response = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(form),
      });

      if (response.ok) {
        toast.success(isEdit ? 'College updated successfully' : 'College created successfully');
        setShowForm(false);
        setEditingCollege(null);
        fetchColleges();
      } else {
        const err = await response.json().catch(() => ({}));
        toast.error(err.message || 'Failed to save college');
      }
    } catch {
      toast.error('Network error while saving college');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (college: College) => {
    if (!token) return;
    try {
      const response = await fetch(
        `${baseUrl}/admin/campus/colleges/${college.id}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ is_active: !college.is_active }),
        }
      );

      if (response.ok) {
        toast.success(`College ${college.is_active ? 'deactivated' : 'activated'} successfully`);
        fetchColleges();
      } else {
        toast.error('Failed to update college status');
      }
    } catch {
      toast.error('Network error');
    }
  };

  const handleDelete = async (collegeId: number) => {
    if (!window.confirm('Are you sure you want to delete this college?')) return;
    if (!token) return;
    try {
      const response = await fetch(`${baseUrl}/admin/campus/colleges/${collegeId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
      if (response.ok) {
        toast.success('College deleted successfully');
        fetchColleges();
      } else {
        toast.error('Failed to delete college');
      }
    } catch {
      toast.error('Network error');
    }
  };

  return (
    <div className="bg-white rounded-[var(--radius)] border border-gray-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">
            {totalColleges > 0 ? `${totalColleges} total colleges` : 'Loading...'}
          </p>
        </div>
        <button
          onClick={openCreateForm}
          className="inline-flex items-center px-4 py-2 bg-teal-600 text-white rounded-[var(--radius-sm)] text-sm font-medium hover:bg-teal-700 transition-colors"
        >
          <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add College
        </button>
      </div>

      {/* Search */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="relative max-w-md">
          <svg
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search colleges..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 w-full border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500"
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center p-12">
          <svg className="animate-spin h-8 w-8 text-teal-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      ) : colleges.length === 0 ? (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 14l9-5-9-5-9 5 9 5z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No colleges found</h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchTerm
              ? 'No colleges match your search.'
              : 'Add your first college to get started.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[25%]">
                    Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">
                    City
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">
                    State
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[10%]">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-[15%]">
                    Created
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider w-[20%]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {colleges.map((college) => (
                  <tr key={college.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-gray-900">{college.name}</div>
                      {college.short_name && (
                        <div className="text-xs text-gray-500">{college.short_name}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {college.city || '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {college.state || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleToggleActive(college)}
                        className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-[var(--radius-sm)] border transition-colors ${
                          college.is_active
                            ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                            : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                            college.is_active ? 'bg-green-500' : 'bg-gray-400'
                          }`}
                        />
                        {college.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(college.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEditForm(college)}
                          className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-[var(--radius-sm)] hover:bg-blue-100 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(college.id)}
                          className="px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-[var(--radius-sm)] hover:bg-red-100 transition-colors"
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
            {colleges.map((college) => (
              <div
                key={college.id}
                className="bg-white border border-gray-200 rounded-[var(--radius)] p-4"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="text-sm font-medium text-gray-900">{college.name}</div>
                    <div className="text-xs text-gray-500">
                      {[college.city, college.state].filter(Boolean).join(', ') || 'Location N/A'}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-xs font-medium rounded-[var(--radius-sm)] ${
                      college.is_active
                        ? 'bg-green-50 text-green-700'
                        : 'bg-gray-50 text-gray-500'
                    }`}
                  >
                    {college.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <button
                    onClick={() => openEditForm(college)}
                    className="flex-1 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-[var(--radius-sm)] hover:bg-blue-100 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(college.id)}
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

      {/* Pagination */}
      <div className="px-6 py-3 border-t border-gray-200 bg-gray-50 rounded-b-[var(--radius)]">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-500">
            {totalColleges > 0 && (
              <>Showing page {currentPage} of {totalPages} ({totalColleges} total colleges)</>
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

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[var(--radius)] p-6 w-full max-w-lg shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">
                {editingCollege ? 'Edit College' : 'Add College'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingCollege(null);
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  College Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={`w-full px-3 py-2 border rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500 ${
                    formErrors.name ? 'border-red-300' : 'border-gray-200'
                  }`}
                  placeholder="e.g. Indian Institute of Technology Delhi"
                />
                {formErrors.name && (
                  <p className="text-xs text-red-500 mt-1">{formErrors.name}</p>
                )}
              </div>

              {/* Short Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Short Name</label>
                <input
                  type="text"
                  value={form.short_name}
                  onChange={(e) => setForm({ ...form, short_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500"
                  placeholder="e.g. IIT Delhi"
                />
              </div>

              {/* City & State */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500"
                    placeholder="e.g. New Delhi"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500"
                    placeholder="e.g. Delhi"
                  />
                </div>
              </div>

              {/* Country */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
                <input
                  type="text"
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500"
                />
              </div>

              {/* Website */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
                <input
                  type="url"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm focus:outline-none focus:ring-1 focus:ring-teal-500/20 focus:border-teal-500"
                  placeholder="https://..."
                />
              </div>

              {/* Active Toggle */}
              <div className="flex items-center gap-3">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-1 peer-focus:ring-teal-500/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-600" />
                </label>
                <span className="text-sm text-gray-700">Active</span>
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingCollege(null);
                  }}
                  disabled={saving}
                  className="px-4 py-2 border border-gray-200 rounded-[var(--radius-sm)] text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-teal-600 text-white rounded-[var(--radius-sm)] text-sm font-medium hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2"
                >
                  {saving && (
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  )}
                  {editingCollege ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
