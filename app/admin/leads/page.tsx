'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { logger } from '@/app/lib/logger';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Download,
  Eye,
  Filter,
  MessageCircle,
  RefreshCw,
  Search
} from 'lucide-react';
import { useToast } from '@/app/components/Toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { handle401Error } from '@/app/lib/authErrorHandler';

interface Lead {
  id: number;
  name: string;
  email: string;
  phone?: string;
  source?: string;
  status: string;
  meta?: { lead_score?: number | null };
  notes?: string;
  conversations?: { id: number }[];
  created_at: string;
}

const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'client_demo', 'converted', 'lost', 'disqualified', 'fake'];

export default function AdminLeadsPage() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 20,
  });
  const { addToast } = useToast();
  const { token, isLoading: authLoading, isAuthenticated } = useAdminAuth();

  useEffect(() => {
    if (token) {
      setPage(1);
      fetchLeads(1);
    }
  }, [filter, searchTerm, token]);

  const fetchLeads = async (targetPage = 1) => {
    if (!token) {
      logger.debug('❌ No token available');
      return;
    }

    try {
      setLoading(true);

      const params = new URLSearchParams({ page: String(targetPage), per_page: '20' });
      if (filter !== 'all') {
        params.set('status', filter);
      }
      if (searchTerm.trim()) {
        params.set('search', searchTerm.trim());
      }
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const url = `${API_URL}/admin/leads?${params.toString()}`;

      logger.debug('🔍 Fetching leads:', {
        url,
        hasToken: !!token,
        tokenLength: token?.length,
        tokenPreview: token?.substring(0, 20) + '...'
      });

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      });

      logger.debug('📡 Response status:', response.status, response.statusText);

      if (response.status === 401) {
        handle401Error('admin/leads');
        return;
      }

      const data = (await response.json()) as { success?: boolean; message?: string; data?: { data?: Lead[]; current_page?: number; last_page?: number; total?: number; per_page?: number } };
      logger.debug('📦 Response data:', data);

      if (response.ok && data.success && data.data) {
        setLeads(data.data.data || []);
        setPagination({
          current_page: data.data.current_page,
          last_page: data.data.last_page,
          total: data.data.total,
          per_page: data.data.per_page,
        });
        setPage(data.data.current_page || targetPage);
        logger.debug('✅ Fetched', (data.data.data || []).length, 'leads');
      } else {
        const errorMessage = data.message || `HTTP ${response.status}: ${response.statusText}`;
        logger.error('❌ API Error:', errorMessage);
        throw new Error(errorMessage);
      }
    } catch (error: any) {
      logger.error('💥 Error fetching leads:', error);
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to fetch leads',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedLead || !token) {
      return;
    }

    try {
      setSaving(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const response = await fetch(`${API_URL}/admin/leads/${selectedLead.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ notes }),
      });

      if (response.status === 401) {
        handle401Error('admin/leads');
        return;
      }

      const data = await response.json();

      if (response.ok && data.success) {
        addToast({
          type: 'success',
          title: 'Saved',
          message: 'Lead notes updated',
        });
        setShowModal(false);
        setNotes('');
        fetchLeads(page);
      } else {
        throw new Error(data.message || 'Failed to save lead notes');
      }
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to save lead notes',
      });
    } finally {
      setSaving(false);
    }
  };

  const openModal = (lead: Lead) => {
    setSelectedLead(lead);
    setNotes(lead.notes || '');
    setShowModal(true);
  };

  const handleExport = () => {
    if (!Array.isArray(leads) || leads.length === 0) {
      addToast({
        type: 'error',
        title: 'No Data',
        message: 'No leads to export',
      });
      return;
    }

    const csvContent = [
      ['ID', 'Name', 'Email', 'Phone', 'Source', 'Status', 'Score', 'Created At'],
      ...leads.map(lead => [
        lead.id,
        lead.name || '',
        lead.email || '',
        lead.phone || '',
        lead.source || '',
        lead.status || '',
        lead.meta?.lead_score ?? '',
        new Date(lead.created_at).toLocaleDateString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leads_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'new':
        return <Badge className="bg-blue-100 text-blue-800">New</Badge>;
      case 'contacted':
        return <Badge className="bg-yellow-100 text-yellow-800">Contacted</Badge>;
      case 'qualified':
        return <Badge className="bg-indigo-100 text-indigo-800">Qualified</Badge>;
      case 'client_demo':
        return <Badge className="bg-cyan-100 text-cyan-800">Client Demo</Badge>;
      case 'converted':
        return <Badge className="bg-green-100 text-green-800">Converted</Badge>;
      case 'lost':
        return <Badge className="bg-gray-100 text-gray-600">Lost</Badge>;
      case 'disqualified':
        return <Badge className="bg-red-100 text-red-800">Disqualified</Badge>;
      case 'fake':
        return <Badge className="bg-orange-100 text-orange-800">Fake</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const formatStatus = (status: string) => {
    return status === 'client_demo' ? 'Client Demo' : status.charAt(0).toUpperCase() + status.slice(1);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Leads</h1>
          <p className="text-gray-600">View and manage all leads</p>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow mb-6 space-y-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 shrink-0">
              <Filter className="h-4 w-4 text-gray-500" />
              <Label className="text-sm font-medium">Filter by status:</Label>
            </div>
            <div className="flex flex-wrap gap-2">
              {['all', ...LEAD_STATUSES].map((status) => (
                <Button
                  key={status}
                  variant={filter === status ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilter(status)}
                  className="capitalize"
                >
                  {formatStatus(status)}
                </Button>
              ))}
            </div>
            <div className="ml-auto flex items-center space-x-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
              >
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchLeads(page)}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search leads..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 max-w-md"
            />
          </div>
        </div>

        {/* Leads Table */}
        <Card>
          <CardHeader>
            <CardTitle>Leads ({pagination.total})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : leads.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500">No leads found</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full table-auto">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">Lead</th>
                        <th className="text-left p-2">Source</th>
                        <th className="text-left p-2">Status</th>
                        <th className="text-left p-2">Score</th>
                        <th className="text-left p-2">Created</th>
                        <th className="text-left p-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leads.map((lead) => (
                        <tr key={lead.id} className="border-b hover:bg-gray-50">
                          <td className="p-2">
                            <div>
                              <p className="font-medium">{lead.name}</p>
                              <p className="text-sm text-gray-500">{lead.email}</p>
                              {lead.phone && (
                                <p className="text-xs text-gray-400">{lead.phone}</p>
                              )}
                            </div>
                          </td>
                          <td className="p-2">
                            <span className="text-sm capitalize">{lead.source || '-'}</span>
                          </td>
                          <td className="p-2">
                            {getStatusBadge(lead.status)}
                          </td>
                          <td className="p-2">
                            <span className="font-medium">{lead.meta?.lead_score ?? '-'}</span>
                          </td>
                          <td className="p-2">
                            <span className="text-sm">{formatDate(lead.created_at)}</span>
                          </td>
                          <td className="p-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openModal(lead)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {pagination.last_page > 1 && (
                  <div className="mt-4 px-4 py-3 flex items-center justify-between border-t border-gray-200">
                    <div className="flex-1 flex justify-between sm:hidden">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fetchLeads(pagination.current_page - 1)}
                        disabled={pagination.current_page === 1}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fetchLeads(pagination.current_page + 1)}
                        disabled={pagination.current_page === pagination.last_page}
                      >
                        Next
                      </Button>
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
                          {Array.from({ length: pagination.last_page }, (_, i) => i + 1).map((pageNum) => (
                            <button
                              key={pageNum}
                              onClick={() => fetchLeads(pageNum)}
                              className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                pageNum === pagination.current_page
                                  ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                                  : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                              }`}
                            >
                              {pageNum}
                            </button>
                          ))}
                        </nav>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Modal for viewing lead details */}
        {showModal && selectedLead && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
              <h3 className="text-xl font-bold mb-4">Lead Details</h3>

              <div className="space-y-4 mb-6">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Lead</Label>
                  <p className="font-medium">{selectedLead.name}</p>
                  <p className="text-sm text-gray-500">{selectedLead.email}</p>
                  {selectedLead.phone && (
                    <p className="text-sm text-gray-500">{selectedLead.phone}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Source</Label>
                    <p className="font-medium capitalize">{selectedLead.source || '-'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Lead Score</Label>
                    <p className="font-medium">{selectedLead.meta?.lead_score ?? '-'}</p>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-600">Status</Label>
                  <div className="mt-1">{getStatusBadge(selectedLead.status)}</div>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-600">Created At</Label>
                  <p>{formatDate(selectedLead.created_at)}</p>
                </div>

                <div>
                  <Label htmlFor="notes" className="text-sm font-medium">
                    Notes
                  </Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add notes about this lead..."
                    className="mt-1"
                    rows={3}
                  />
                </div>
              </div>

              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={() => setShowModal(false)}
                  className="flex-1"
                >
                  Close
                </Button>
                <Button
                  onClick={handleSaveNotes}
                  disabled={saving}
                  className="flex-1"
                >
                  Save
                </Button>
              </div>

              {selectedLead.conversations?.[0]?.id && (
                <div className="mt-4">
                  <Button
                    variant="outline"
                    className="w-full border-blue-300 text-blue-600 hover:bg-blue-50"
                    onClick={() => router.push(`/admin/conversations/${selectedLead.conversations?.[0]?.id}`)}
                  >
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Open Conversation
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
