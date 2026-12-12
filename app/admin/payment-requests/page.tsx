'use client';

import { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  Filter,
  Search,
  RefreshCw
} from 'lucide-react';
import { useToast } from '@/app/components/Toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import api from '@/app/services/api';

interface PaymentRequest {
  id: number;
  user: {
    id: number;
    name: string;
    email: string;
  };
  plan: {
    id: number;
    title: string;
    points: number;
    price: string;
  } | null; // Can be null for custom amounts
  custom_plan_name?: string;
  custom_points?: number;
  custom_bonus_points?: number;
  utr_number: string;
  amount: number;
  expected_points: number;
  bonus_points: number;
  payment_method: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_notes?: string;
  verified_by?: number;
  verified_at?: string;
  submitted_at: string;
  created_at: string;
}

export default function AdminPaymentRequestsPage() {
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [selectedRequest, setSelectedRequest] = useState<PaymentRequest | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [processing, setProcessing] = useState(false);
  const { addToast } = useToast();
  const { token, isLoading: authLoading, isAuthenticated } = useAdminAuth();

  useEffect(() => {
    if (token) {
      fetchPaymentRequests();
    }
  }, [filter, token]);

  const fetchPaymentRequests = async () => {
    if (!token) {
      logger.debug('❌ No token available');
      return;
    }

    try {
      setLoading(true);

      const params = filter !== 'all' ? `?status=${filter}` : '';
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const url = `${API_URL}/admin/payment-requests${params}`;

      logger.debug('🔍 Fetching payment requests:', {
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

      const data = await response.json();
      logger.debug('📦 Response data:', data);

      if (response.ok && data.success) {
        setRequests(data.data.data || []);
        logger.debug('✅ Fetched', (data.data.data || []).length, 'payment requests');
      } else {
        const errorMessage = data.message || `HTTP ${response.status}: ${response.statusText}`;
        logger.error('❌ API Error:', errorMessage);
        throw new Error(errorMessage);
      }
    } catch (error: any) {
      logger.error('💥 Error fetching payment requests:', error);
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to fetch payment requests',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (request: PaymentRequest) => {
    if (!adminNotes.trim()) {
      addToast({
        type: 'error',
        title: 'Notes Required',
        message: 'Please add verification notes before approving',
      });
      return;
    }

    if (!token) {
      addToast({
        type: 'error',
        title: 'Authentication Required',
        message: 'Please log in to access admin panel',
      });
      return;
    }

    try {
      setProcessing(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const response = await fetch(`${API_URL}/admin/payment-requests/${request.id}/approve`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          notes: adminNotes
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        addToast({
          type: 'success',
          title: 'Approved',
          message: 'Payment request approved and points credited',
        });
        setShowModal(false);
        setAdminNotes('');
        fetchPaymentRequests();
      } else {
        throw new Error(data.message || 'Failed to approve payment request');
      }
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to approve payment request',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (request: PaymentRequest) => {
    if (!adminNotes.trim()) {
      addToast({
        type: 'error',
        title: 'Notes Required',
        message: 'Please add rejection reason before rejecting',
      });
      return;
    }

    if (!token) {
      addToast({
        type: 'error',
        title: 'Authentication Required',
        message: 'Please log in to access admin panel',
      });
      return;
    }

    try {
      setProcessing(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const response = await fetch(`${API_URL}/admin/payment-requests/${request.id}/reject`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          notes: adminNotes
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        addToast({
          type: 'success',
          title: 'Rejected',
          message: 'Payment request rejected',
        });
        setShowModal(false);
        setAdminNotes('');
        fetchPaymentRequests();
      } else {
        throw new Error(data.message || 'Failed to reject payment request');
      }
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to reject payment request',
      });
    } finally {
      setProcessing(false);
    }
  };

  const openModal = (request: PaymentRequest) => {
    setSelectedRequest(request);
    setAdminNotes(request.admin_notes || '');
    setShowModal(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
      case 'approved':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge className="bg-red-100 text-red-800"><XCircle className="h-3 w-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (authLoading || loading) {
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Payment Requests</h1>
          <p className="text-gray-600">Manage and verify user payment requests</p>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow mb-6">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <Label className="text-sm font-medium">Filter by status:</Label>
            </div>
            <div className="flex space-x-2">
              {['all', 'pending', 'approved', 'rejected'].map((status) => (
                <Button
                  key={status}
                  variant={filter === status ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilter(status as any)}
                  className="capitalize"
                >
                  {status}
                </Button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchPaymentRequests}
              className="ml-auto"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Payment Requests Table */}
        <Card>
          <CardHeader>
            <CardTitle>Payment Requests ({requests.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {requests.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500">No payment requests found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full table-auto">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">User</th>
                      <th className="text-left p-2">Plan</th>
                      <th className="text-left p-2">UTR Number</th>
                      <th className="text-left p-2">Amount</th>
                      <th className="text-left p-2">Points</th>
                      <th className="text-left p-2">Status</th>
                      <th className="text-left p-2">Submitted</th>
                      <th className="text-left p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((request) => (
                      <tr key={request.id} className="border-b hover:bg-gray-50">
                        <td className="p-2">
                          <div>
                            <p className="font-medium">{request.user.name}</p>
                            <p className="text-sm text-gray-500">{request.user.email}</p>
                          </div>
                        </td>
                        <td className="p-2">
                          <div>
                            {request.plan ? (
                              <>
                                <p className="font-medium">{request.plan.title}</p>
                                <p className="text-sm text-gray-500">{request.plan.points} points</p>
                              </>
                            ) : (
                              <>
                                <p className="font-medium">{request.custom_plan_name || `Custom ${request.expected_points} Points`}</p>
                                <p className="text-sm text-gray-500">{request.expected_points} points</p>
                                {request.bonus_points > 0 && (
                                  <p className="text-xs text-green-600">+{request.bonus_points} bonus</p>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                        <td className="p-2">
                          <code className="bg-gray-100 px-2 py-1 rounded text-sm">
                            {request.utr_number}
                          </code>
                        </td>
                        <td className="p-2">
                          <span className="font-medium">₹{request.amount}</span>
                        </td>
                        <td className="p-2">
                          <div>
                            <p>{request.expected_points}</p>
                            {request.bonus_points > 0 && (
                              <p className="text-green-600 text-sm">+{request.bonus_points} bonus</p>
                            )}
                          </div>
                        </td>
                        <td className="p-2">
                          {getStatusBadge(request.status)}
                        </td>
                        <td className="p-2">
                          <span className="text-sm">{formatDate(request.submitted_at)}</span>
                        </td>
                        <td className="p-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openModal(request)}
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
            )}
          </CardContent>
        </Card>

        {/* Modal for viewing and processing requests */}
        {showModal && selectedRequest && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
              <h3 className="text-xl font-bold mb-4">Payment Request Details</h3>

              <div className="space-y-4 mb-6">
                <div>
                  <Label className="text-sm font-medium text-gray-600">User</Label>
                  <p className="font-medium">{selectedRequest.user.name}</p>
                  <p className="text-sm text-gray-500">{selectedRequest.user.email}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-600">Plan</Label>
                  {selectedRequest.plan ? (
                    <p className="font-medium">{selectedRequest.plan.title}</p>
                  ) : (
                    <p className="font-medium">{selectedRequest.custom_plan_name || `Custom ${selectedRequest.expected_points} Points`}</p>
                  )}
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-600">UTR Number</Label>
                  <p className="font-mono bg-gray-100 px-2 py-1 rounded">{selectedRequest.utr_number}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Amount</Label>
                    <p className="font-medium">₹{selectedRequest.amount}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Expected Points</Label>
                    <p className="font-medium">{selectedRequest.expected_points + selectedRequest.bonus_points}</p>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-600">Status</Label>
                  <div className="mt-1">{getStatusBadge(selectedRequest.status)}</div>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-600">Submitted At</Label>
                  <p>{formatDate(selectedRequest.submitted_at)}</p>
                </div>
              </div>

              <div className="mb-6">
                <Label htmlFor="notes" className="text-sm font-medium">
                  Admin Notes {selectedRequest.status === 'pending' && <span className="text-red-500">*</span>}
                </Label>
                <Textarea
                  id="notes"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder={selectedRequest.status === 'pending'
                    ? "Add verification notes or rejection reason..."
                    : "View admin notes..."
                  }
                  className="mt-1"
                  rows={3}
                  disabled={selectedRequest.status !== 'pending'}
                />
              </div>

              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={() => setShowModal(false)}
                  className="flex-1"
                >
                  Close
                </Button>

                {selectedRequest.status === 'pending' && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => handleReject(selectedRequest)}
                      disabled={processing}
                      className="flex-1 border-red-300 text-red-600 hover:bg-red-50"
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Reject
                    </Button>
                    <Button
                      onClick={() => handleApprove(selectedRequest)}
                      disabled={processing}
                      className="flex-1 bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Approve
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
