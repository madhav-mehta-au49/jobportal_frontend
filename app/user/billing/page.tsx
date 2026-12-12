'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import BillingAddressManager from '@/components/billing/BillingAddressManager';
import InvoiceHistory from '@/components/billing/InvoiceHistory';
import BillingAddressForm from '@/components/billing/BillingAddressForm';
import BillingAddressSelector from '@/components/billing/BillingAddressSelector';
import Footer from '@/components/footer';
import SubHeader from '@/components/subheader';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import { useBillingAddresses } from '@/services/billingService';
import { CreditCard, Receipt, MapPin, TrendingUp, ChevronRight, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';
import { useAuth } from '@/app/contexts/AuthContext';

const BillingDashboard: React.FC = () => {
  usePageTracking();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { addresses, loading, error, refetch } = useBillingAddresses();
  const [activeTab, setActiveTab] = useState<'addresses' | 'invoices' | 'payments'>('addresses');

  const source = searchParams.get('source');
  const next = searchParams.get('next');
  const canNavigate = !!next && next.startsWith('/') && !next.startsWith('//');

  const handleProceed = () => {
    if (canNavigate) {
      router.push(next!);
    }
  };

  if (source === 'career') {
    if (!authLoading && !isAuthenticated) {
      const current = window.location.pathname + window.location.search;
      router.replace('/login?redirect=' + encodeURIComponent(current));
      return null;
    }

    if (loading) {
      return (
        <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
          <Header />
          <EmployeeHeader />
          <SubHeader />

          <main className="flex-1 flex items-center justify-center py-6">
            <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
          </main>

          <Footer />
        </div>
      );
    }

    if (error) {
      return (
        <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
          <Header />
          <EmployeeHeader />
          <SubHeader />

          <main className="flex-1 flex items-center justify-center py-6">
            <div className="text-center max-w-md px-4">
              <p className="text-red-600 mb-4">{error}</p>
              <Button
                onClick={() => router.push('/career-plans')}
                className="bg-teal-600 hover:bg-teal-700 text-white"
              >
                Back to Career Plans
              </Button>
            </div>
          </main>

          <Footer />
        </div>
      );
    }

    if (addresses.length === 0) {
      return (
        <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
          <Header />
          <EmployeeHeader />
          <SubHeader />

          <main className="flex-1 py-6">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <Dialog open onOpenChange={() => {}}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Billing Address</DialogTitle>
                    <DialogDescription>
                      Please add a billing address to continue with your purchase.
                    </DialogDescription>
                  </DialogHeader>
                  <BillingAddressForm
                    onSave={() => {
                      refetch();
                      handleProceed();
                    }}
                    onCancel={() => {}}
                  />
                </DialogContent>
              </Dialog>
            </div>
          </main>

          <Footer />
        </div>
      );
    }

    return (
      <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
        <Header />
        <EmployeeHeader />
        <SubHeader />

        <main className="flex-1 py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
                <MapPin className="h-8 w-8 mr-3 text-teal-600" />
                Confirm Billing Address
              </h1>
              <p className="mt-2 text-gray-600 dark:text-gray-400">
                Select a billing address to continue with your purchase
              </p>
            </div>
            <BillingAddressSelector onAddressSelect={() => handleProceed()} />
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <main className="flex-1 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center">
              <CreditCard className="h-8 w-8 mr-3 text-teal-600" />
              Billing & Invoices
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Manage your billing addresses and view invoice history
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div 
              onClick={() => setActiveTab('addresses')}
              className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 cursor-pointer transition-all duration-200 hover:shadow-md hover:border-teal-300 ${
                activeTab === 'addresses' ? 'ring-2 ring-teal-500 border-teal-300' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <MapPin className="h-8 w-8 text-teal-600" />
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">Addresses</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Manage billing addresses</p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-gray-400" />
              </div>
            </div>

            <div 
              onClick={() => setActiveTab('invoices')}
              className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 cursor-pointer transition-all duration-200 hover:shadow-md hover:border-blue-300 ${
                activeTab === 'invoices' ? 'ring-2 ring-blue-500 border-blue-300' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Receipt className="h-8 w-8 text-blue-600" />
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">Invoices</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">View invoice history</p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-gray-400" />
              </div>
            </div>

            <div 
              onClick={() => setActiveTab('payments')}
              className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 cursor-pointer transition-all duration-200 hover:shadow-md hover:border-green-300 ${
                activeTab === 'payments' ? 'ring-2 ring-green-500 border-green-300' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <TrendingUp className="h-8 w-8 text-green-600" />
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">Payments</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Track payment status</p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-gray-400" />
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="space-y-8">
            {/* Tab Navigation */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
              <div className="border-b border-gray-200 dark:border-gray-700">
                <nav className="-mb-px flex">
                  <button
                    onClick={() => setActiveTab('addresses')}
                    className={`py-4 px-6 text-sm font-medium border-b-2 ${
                      activeTab === 'addresses'
                        ? 'border-teal-500 text-teal-600 dark:text-teal-400'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                    }`}
                  >
                    <MapPin className="h-4 w-4 mr-2 inline" />
                    Billing Addresses
                  </button>
                  <button
                    onClick={() => setActiveTab('invoices')}
                    className={`py-4 px-6 text-sm font-medium border-b-2 ${
                      activeTab === 'invoices'
                        ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                    }`}
                  >
                    <Receipt className="h-4 w-4 mr-2 inline" />
                    Invoice History
                  </button>
                  <button
                    onClick={() => setActiveTab('payments')}
                    className={`py-4 px-6 text-sm font-medium border-b-2 ${
                      activeTab === 'payments'
                        ? 'border-green-500 text-green-600 dark:text-green-400'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                    }`}
                  >
                    <TrendingUp className="h-4 w-4 mr-2 inline" />
                    Payment Status
                  </button>
                </nav>
              </div>

              <div className="p-6">
                {/* Billing Addresses Section */}
                {activeTab === 'addresses' && (
                  <div>
                    <div className="mb-6">
                      <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                        Manage Billing Addresses
                      </h2>
                      <p className="text-gray-600 dark:text-gray-400">
                        Add and manage your billing addresses for invoice generation
                      </p>
                    </div>
                    <BillingAddressManager />
                  </div>
                )}

                {/* Invoice History Section */}
                {activeTab === 'invoices' && (
                  <div>
                    <div className="mb-6">
                      <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                        Invoice History
                      </h2>
                      <p className="text-gray-600 dark:text-gray-400">
                        View all your invoices, download PDFs, and resend emails
                      </p>
                    </div>
                    <InvoiceHistory />
                  </div>
                )}

                {/* Payment Status Section */}
                {activeTab === 'payments' && (
                  <div>
                    <div className="mb-6">
                      <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                        Payment Status
                      </h2>
                      <p className="text-gray-600 dark:text-gray-400">
                        Track the status of your payments and transactions
                      </p>
                    </div>
                    
                    {/* Payment Status Content */}
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-8 text-center">
                      <CreditCard className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                        Payment Tracking
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400 mb-4">
                        This section will show detailed payment status and transaction history.
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Feature coming soon...
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Help Section */}
          <div className="mt-12 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Need Help?</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-600 dark:text-gray-400">
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-2">Billing Addresses</h4>
                <ul className="space-y-1">
                  <li>• Add multiple billing addresses for different needs</li>
                  <li>• Set a default address for automatic invoice generation</li>
                  <li>• Include GST and PAN details for Indian tax compliance</li>
                  <li>• Edit or delete addresses anytime (except default)</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 dark:text-white mb-2">Invoices</h4>
                <ul className="space-y-1">
                  <li>• Invoices are automatically generated for all purchases</li>
                  <li>• View detailed tax breakdown including GST</li>
                  <li>• Resend invoices to your email anytime</li>
                  <li>• Track payment status and history</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default function BillingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
      </div>
    }>
      <BillingDashboard />
    </Suspense>
  );
}
