'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';
import { 
  FaPlus, 
  FaEdit, 
  FaTrash, 
  FaEye, 
  FaSearch, 
  FaDownload,
  FaEnvelope,
  FaReply,
  FaCheckCircle,
  FaClock
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

interface Contact {
  id: number;
  name: string;
  email: string;
  subject: string;
  category: string;
  message: string;
  status: 'pending' | 'in_progress' | 'resolved' | 'closed';
  created_at: string;
  updated_at: string;
  response?: string;
  responded_at?: string;
  responded_by?: {
    id: number;
    name: string;
    email: string;
  };
}

export default function AdminContactsPage() {
  const router = useRouter();
  const { token } = useAdminAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalContacts, setTotalContacts] = useState(0);

  // Track page view
  usePageTracking();

  const statusOptions = ['pending', 'in_progress', 'resolved', 'closed'];
  const categories = ['general', 'support', 'billing', 'technical', 'feedback'];

  const fetchContacts = async () => {
    if (!token) return;
    
    try {
      setLoading(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      const queryParams = new URLSearchParams({
        page: currentPage.toString(),
        per_page: '10'
      });

      if (searchTerm.trim()) {
        queryParams.append('search', searchTerm.trim());
      }

      if (filterStatus !== 'all') {
        queryParams.append('status', filterStatus);
      }

      if (filterCategory !== 'all') {
        queryParams.append('category', filterCategory);
      }

      const endpoint = `${API_URL}/admin/contacts?${queryParams.toString()}`;

      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const data: any = await response.json();
        
        const contactsData = data.contacts || data.data || [];
        setContacts(contactsData);
        
        const paginationData = data.pagination;
        if (paginationData) {
          setTotalPages(paginationData.last_page || 1);
          setTotalContacts(paginationData.total || 0);
        } else {
          setTotalPages(1);
          setTotalContacts(contactsData.length);
        }
      } else {
        toast.error('Failed to fetch contacts');
        setContacts([]);
      }
    } catch (error: any) {
      logger.error('Error fetching contacts:', error);
      toast.error('Failed to load contacts');
      setContacts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchContacts();
    }
  }, [token, currentPage, searchTerm, filterStatus, filterCategory]);

  useEffect(() => {
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [searchTerm, filterStatus, filterCategory]);

  const handleUpdateStatus = async (contactId: number, newStatus: string) => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/admin/contacts/${contactId}/status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        toast.success(`Contact status updated to ${newStatus}`);
        fetchContacts();
      } else {
        toast.error('Failed to update contact status');
      }
    } catch (error) {
      logger.error('Error updating contact status:', error);
      toast.error('Failed to update contact status');
    }
  };

  const handleDelete = async (contactId: number) => {
    if (!window.confirm('Are you sure you want to delete this contact message?')) {
      return;
    }

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/admin/contacts/${contactId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        toast.success('Contact deleted successfully');
        fetchContacts();
      } else {
        toast.error('Failed to delete contact');
      }
    } catch (error) {
      logger.error('Error deleting contact:', error);
      toast.error('Failed to delete contact');
    }
  };

  const handleExport = () => {
    if (!Array.isArray(contacts) || contacts.length === 0) {
      toast.error('No contacts to export');
      return;
    }
    
    const csvContent = [
      ['ID', 'Name', 'Email', 'Subject', 'Category', 'Status', 'Created At'],
      ...contacts.map(contact => [
        contact.id,
        contact.name || '',
        contact.email || '',
        contact.subject || '',
        contact.category || '',
        contact.status || '',
        new Date(contact.created_at).toLocaleDateString()
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `contacts_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'resolved':
        return <FaCheckCircle className="w-3 h-3" />;
      case 'in_progress':
        return <FaClock className="w-3 h-3" />;
      case 'pending':
      default:
        return <FaEnvelope className="w-3 h-3" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved':
        return 'bg-green-100 text-green-800';
      case 'in_progress':
        return 'bg-blue-100 text-blue-800';
      case 'closed':
        return 'bg-gray-100 text-gray-800';
      case 'pending':
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const safeDateFormat = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString();
    } catch (error) {
      return 'Invalid Date';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header with actions */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Contact Messages</h1>
            <p className="text-sm text-gray-600 mt-1">{totalContacts} total messages</p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleExport}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              <FaDownload className="w-4 h-4 mr-2" />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search contacts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Categories</option>
            {categories.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Status</option>
            {statusOptions.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Responsive Table Layout */}
      <div className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : !Array.isArray(contacts) || contacts.length === 0 ? (
          <div className="text-center py-8">
            <FaEnvelope className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No contact messages</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm ? 'No messages match your search.' : 'No contact messages available.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full" style={{ minWidth: '1200px' }}>
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '20%' }}>
                        Contact
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '25%' }}>
                        Subject
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '15%' }}>
                        Category
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '10%' }}>
                        Status
                      </th>
                      <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '10%' }}>
                        Date
                      </th>
                      <th className="px-3 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: '20%', minWidth: '150px' }}>
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {Array.isArray(contacts) && contacts.map((contact) => (
                      <tr key={contact.id} className="hover:bg-gray-50">
                        <td className="px-3 py-3" style={{ width: '20%' }}>
                          <div>
                            <div className="text-sm font-medium text-gray-900 truncate">{contact.name || 'N/A'}</div>
                            <div className="text-xs text-gray-500 truncate">{contact.email || 'N/A'}</div>
                          </div>
                        </td>
                        <td className="px-3 py-3" style={{ width: '25%' }}>
                          <div className="text-sm text-gray-900 truncate" title={contact.subject}>
                            {contact.subject || 'N/A'}
                          </div>
                        </td>
                        <td className="px-3 py-3" style={{ width: '15%' }}>
                          <div className="text-sm text-gray-900 truncate capitalize">{contact.category || 'N/A'}</div>
                        </td>
                        <td className="px-3 py-3" style={{ width: '10%' }}>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(contact.status)}`}>
                            {getStatusIcon(contact.status)}
                            <span className="ml-1 capitalize">{contact.status}</span>
                          </span>
                        </td>
                        <td className="px-3 py-3 text-sm text-gray-500" style={{ width: '10%' }}>
                          <div className="truncate">
                            {safeDateFormat(contact.created_at)}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right" style={{ width: '20%', minWidth: '150px' }}>
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => router.push(`/admin/contacts/${contact.id}`)}
                              className="px-2 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700"
                              title="View"
                            >
                              <FaEye className="h-3 w-3" />
                            </button>
                            {contact.status === 'pending' && (
                              <button
                                onClick={() => handleUpdateStatus(contact.id, 'in_progress')}
                                className="px-2 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                                title="Mark In Progress"
                              >
                                <FaClock className="h-3 w-3" />
                              </button>
                            )}
                            {(contact.status === 'pending' || contact.status === 'in_progress') && (
                              <button
                                onClick={() => handleUpdateStatus(contact.id, 'resolved')}
                                className="px-2 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700"
                                title="Mark Resolved"
                              >
                                <FaCheckCircle className="h-3 w-3" />
                              </button>
                            )}
                            <button
                              onClick={() => router.push(`/admin/contacts/${contact.id}/reply`)}
                              className="px-2 py-1 text-xs font-medium text-white bg-purple-600 rounded hover:bg-purple-700"
                              title="Reply"
                            >
                              <FaReply className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => handleDelete(contact.id)}
                              className="px-2 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700"
                              title="Delete"
                            >
                              <FaTrash className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Card Layout */}
            <div className="block md:hidden space-y-4">
              {Array.isArray(contacts) && contacts.map((contact) => (
                <div key={contact.id} className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{contact.name || 'N/A'}</div>
                      <div className="text-xs text-gray-500">{contact.email || 'N/A'}</div>
                    </div>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(contact.status)}`}>
                      {getStatusIcon(contact.status)}
                      <span className="ml-1 capitalize">{contact.status}</span>
                    </span>
                  </div>
                  <div className="space-y-2 mb-3">
                    <div className="text-sm text-gray-900 font-medium truncate">{contact.subject || 'N/A'}</div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Category:</span>
                      <span className="text-gray-900 capitalize">{contact.category || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Date:</span>
                      <span className="text-gray-900">{safeDateFormat(contact.created_at)}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-end space-x-1">
                    <button
                      onClick={() => router.push(`/admin/contacts/${contact.id}`)}
                      className="px-3 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700"
                    >
                      View
                    </button>
                    {contact.status === 'pending' && (
                      <button
                        onClick={() => handleUpdateStatus(contact.id, 'resolved')}
                        className="px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                      >
                        Resolve
                      </button>
                    )}
                    <button
                      onClick={() => router.push(`/admin/contacts/${contact.id}/reply`)}
                      className="px-3 py-1 text-xs font-medium text-white bg-purple-600 rounded hover:bg-purple-700"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Pagination */}
      <div className="px-6 py-3 border-t border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-500">
            Showing page {currentPage} of {totalPages} ({totalContacts} total messages)
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              First
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="px-3 py-1 text-xs font-medium text-gray-900 bg-blue-50 border border-blue-200 rounded">
              {currentPage}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Last
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}