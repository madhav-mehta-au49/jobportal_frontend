'use client';

import { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  CheckCircle,
  Clock,
  Eye,
  Filter,
  RefreshCw
} from 'lucide-react';
import { useToast } from '@/app/components/Toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

interface CareerPlanPurchase {
  id: number;
  user_id: number;
  career_plan_id: number;
  amount: number;
  currency: string;
  status: 'active' | 'used';
  purchased_at: string;
  created_at: string;
  user: {
    id: number;
    name: string;
    email: string;
  };
  career_plan: {
    id: number;
    title: string;
    price: string;
    session_minutes: number;
    features: string[];
  } | null;
}

export default function AdminCareerPlanPurchasesPage() {
  const [purchases, setPurchases] = useState<CareerPlanPurchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'used'>('all');
  const [selectedPurchase, setSelectedPurchase] = useState<CareerPlanPurchase | null>(null);
  const [showModal, setShowModal] = useState(false);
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
      fetchPurchases(1);
    }
  }, [filter, token]);

  const fetchPurchases = async (targetPage = 1) => {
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
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const url = `${API_URL}/admin/career-plan-purchases?${params.toString()}`;

      logger.debug('🔍 Fetching career plan purchases:', {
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

      const data: any = await response.json();
      logger.debug('📦 Response data:', data);

      if (response.ok && data.success) {
        setPurchases(data.data.data || []);
        setPagination({
          current_page: data.data.current_page,
          last_page: data.data.last_page,
          total: data.data.total,
          per_page: data.data.per_page,
        });
        setPage(data.data.current_page || targetPage);
        logger.debug('✅ Fetched', (data.data.data || []).length, 'career plan purchases');
      } else {
        const errorMessage = data.message || `HTTP ${response.status}: ${response.statusText}`;
        logger.error('❌ API Error:', errorMessage);
        throw new Error(errorMessage);
      }
    } catch (error: any) {
      logger.error('💥 Error fetching career plan purchases:', error);
      addToast({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to fetch career plan purchases',
      });
    } finally {
      setLoading(false);
    }
  };

  const openModal = (purchase: CareerPlanPurchase) => {
    setSelectedPurchase(purchase);
    setShowModal(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Active</Badge>;
      case 'used':
        return <Badge className="bg-gray-100 text-gray-600"><Clock className="h-3 w-3 mr-1" />Used</Badge>;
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Career Plan Purchases</h1>
          <p className="text-gray-600">View all career plan purchases made by users</p>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow mb-6">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <Label className="text-sm font-medium">Filter by status:</Label>
            </div>
            <div className="flex space-x-2">
              {['all', 'active', 'used'].map((status) => (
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
              onClick={() => fetchPurchases(page)}
              className="ml-auto"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Purchases Table */}
        <Card>
          <CardHeader>
            <CardTitle>Career Plan Purchases ({pagination.total})</CardTitle>
          </CardHeader>
          <CardContent>
            {purchases.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500">No career plan purchases found</p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full table-auto">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2">User</th>
                        <th className="text-left p-2">Plan</th>
                        <th className="text-left p-2">Amount</th>
                        <th className="text-left p-2">Status</th>
                        <th className="text-left p-2">Purchased At</th>
                        <th className="text-left p-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {purchases.map((purchase) => (
                        <tr key={purchase.id} className="border-b hover:bg-gray-50">
                          <td className="p-2">
                            <div>
                              <p className="font-medium">{purchase.user.name}</p>
                              <p className="text-sm text-gray-500">{purchase.user.email}</p>
                            </div>
                          </td>
                          <td className="p-2">
                            <div>
                              <p className="font-medium">{purchase.career_plan?.title || `Plan #${purchase.career_plan_id}`}</p>
                              {purchase.career_plan && (
                                <p className="text-sm text-gray-500">{purchase.career_plan.session_minutes} min session</p>
                              )}
                            </div>
                          </td>
                          <td className="p-2">
                            <span className="font-medium">₹{purchase.amount}</span>
                          </td>
                          <td className="p-2">
                            {getStatusBadge(purchase.status)}
                          </td>
                          <td className="p-2">
                            <span className="text-sm">{formatDate(purchase.purchased_at || purchase.created_at)}</span>
                          </td>
                          <td className="p-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openModal(purchase)}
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
                        onClick={() => fetchPurchases(pagination.current_page - 1)}
                        disabled={pagination.current_page === 1}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fetchPurchases(pagination.current_page + 1)}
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
                              onClick={() => fetchPurchases(pageNum)}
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

        {/* Modal for viewing purchase details */}
        {showModal && selectedPurchase && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto">
              <h3 className="text-xl font-bold mb-4">Purchase Details</h3>

              <div className="space-y-4 mb-6">
                <div>
                  <Label className="text-sm font-medium text-gray-600">User</Label>
                  <p className="font-medium">{selectedPurchase.user.name}</p>
                  <p className="text-sm text-gray-500">{selectedPurchase.user.email}</p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-600">Plan</Label>
                  <p className="font-medium">{selectedPurchase.career_plan?.title || `Plan #${selectedPurchase.career_plan_id}`}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Amount</Label>
                    <p className="font-medium">₹{selectedPurchase.amount}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Session Length</Label>
                    <p className="font-medium">{selectedPurchase.career_plan?.session_minutes || '-'} minutes</p>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-600">Payment Status</Label>
                  <div className="mt-1">{getStatusBadge(selectedPurchase.status)}</div>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-600">Purchased At</Label>
                  <p>{formatDate(selectedPurchase.purchased_at || selectedPurchase.created_at)}</p>
                </div>

                {selectedPurchase.career_plan?.features && selectedPurchase.career_plan.features.length > 0 && (
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Plan Features</Label>
                    <ul className="mt-1 space-y-1">
                      {selectedPurchase.career_plan.features.map((feature, index) => (
                        <li key={index} className="flex items-start text-sm">
                          <CheckCircle className="h-4 w-4 text-green-500 mr-2 mt-0.5 shrink-0" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={() => setShowModal(false)}
                  className="flex-1"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
