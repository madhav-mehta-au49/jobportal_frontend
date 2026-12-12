'use client';

import { useState, useEffect } from 'react';
import { BillingAddress, Invoice, BillingSummary } from '@/app/user/types/billing';
import { api } from '@/app/services/api';

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'response' in error) {
    const err = error as { response?: { data?: { message?: string } } };
    if (err.response?.data?.message) {
      return err.response.data.message;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

class BillingService {
  // Billing Addresses
  async getBillingAddresses(): Promise<BillingAddress[]> {
    try {
      const res = await api.get('/billing/addresses');
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch billing addresses'));
    }
  }

  async createBillingAddress(address: Partial<BillingAddress>): Promise<BillingAddress> {
    try {
      const res = await api.post('/billing/addresses', address);
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to create billing address'));
    }
  }

  async updateBillingAddress(id: number, address: Partial<BillingAddress>): Promise<BillingAddress> {
    try {
      const res = await api.put(`/billing/addresses/${id}`, address);
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to update billing address'));
    }
  }

  async deleteBillingAddress(id: number): Promise<void> {
    try {
      await api.delete(`/billing/addresses/${id}`);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to delete billing address'));
    }
  }

  // Invoices
  async getInvoices(page = 1, perPage = 15): Promise<{ data: Invoice[], pagination: any }> {
    try {
      const res = await api.get('/billing/invoices', {
        params: { page, per_page: perPage },
      });
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch invoices'));
    }
  }

  async getInvoice(id: number): Promise<Invoice> {
    try {
      const res = await api.get(`/billing/invoices/${id}`);
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch invoice'));
    }
  }

  async resendInvoice(id: number): Promise<void> {
    try {
      await api.post(`/billing/invoices/${id}/resend`);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to resend invoice'));
    }
  }

  // Download invoice as PDF
  async downloadInvoice(id: number): Promise<void> {
    try {
      const res = await api.get<Blob>(`/wallet/invoices/${id}/download`, {
        responseType: 'blob',
      });

      // Create blob and download
      const blob = res.data;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice_${id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to download invoice'));
    }
  }

  // Download bill as PDF
  async downloadBill(id: number): Promise<void> {
    try {
      const res = await api.get<Blob>(`/wallet/bills/${id}/download`, {
        responseType: 'blob',
      });

      // Create blob and download
      const blob = res.data;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `bill_${id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to download bill'));
    }
  }

  // Resend invoice email
  async resendInvoiceEmail(id: number): Promise<void> {
    try {
      await api.post(`/wallet/invoices/${id}/resend`);
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to send invoice email'));
    }
  }

  // Billing Summary
  async getBillingSummary(): Promise<BillingSummary> {
    try {
      const res = await api.get('/billing/summary');
      return res.data.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Failed to fetch billing summary'));
    }
  }
}

export const billingService = new BillingService();

// Hooks
export const useBillingAddresses = () => {
  const [addresses, setAddresses] = useState<BillingAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await billingService.getBillingAddresses();
      setAddresses(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  return {
    addresses,
    loading,
    error,
    refetch: fetchAddresses,
  };
};

export const useInvoices = (page = 1, perPage = 15) => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [pagination, setPagination] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await billingService.getInvoices(page, perPage);
      setInvoices(data.data);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, [page, perPage]);

  return {
    invoices,
    pagination,
    loading,
    error,
    refetch: fetchInvoices,
  };
};

export const useBillingSummary = () => {
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSummary = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await billingService.getBillingSummary();
      setSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  return {
    summary,
    loading,
    error,
    refetch: fetchSummary,
  };
};
