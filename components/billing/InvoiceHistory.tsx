'use client';

import React, { useState } from 'react';
import { logger } from '@/app/lib/logger';
import { Invoice } from '@/app/user/types/billing';
import { useInvoices, billingService } from '@/services/billingService';
import { 
  FileText, 
  Download, 
  Mail, 
  Calendar,
  DollarSign,
  CreditCard,
  CheckCircle,
  Clock,
  XCircle,
  Receipt,
  IndianRupee
} from 'lucide-react';

const InvoiceHistory: React.FC = () => {
  const { invoices, loading, error, refetch } = useInvoices();
  const [sendingEmail, setSendingEmail] = useState<number | null>(null);
  const [downloadingInvoice, setDownloadingInvoice] = useState<number | null>(null);
  const [downloadingBill, setDownloadingBill] = useState<number | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const handleSendEmail = async (invoiceId: number) => {
    setSendingEmail(invoiceId);
    try {
      await billingService.resendInvoiceEmail(invoiceId);
      alert('Invoice sent to your email successfully!');
    } catch (error) {
      logger.error('Error sending email:', error);
      alert('Failed to send email. Please try again.');
    } finally {
      setSendingEmail(null);
    }
  };

  const handleDownloadInvoice = async (invoiceId: number) => {
    setDownloadingInvoice(invoiceId);
    try {
      await billingService.downloadInvoice(invoiceId);
    } catch (error) {
      logger.error('Error downloading invoice:', error);
      alert('Failed to download invoice. Please try again.');
    } finally {
      setDownloadingInvoice(null);
    }
  };

  const handleDownloadBill = async (invoiceId: number) => {
    setDownloadingBill(invoiceId);
    try {
      await billingService.downloadBill(invoiceId);
    } catch (error) {
      logger.error('Error downloading bill:', error);
      alert('Failed to download bill. Please try again.');
    } finally {
      setDownloadingBill(null);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <FileText className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-16 bg-gray-200 rounded"></div>
            <div className="h-16 bg-gray-200 rounded"></div>
            <div className="h-16 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="text-center py-8">
          <div className="text-red-500 mb-2">
            <FileText className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to Load Invoices</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={refetch}
            className="bg-teal-600 text-white px-4 py-2 rounded-md hover:bg-teal-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900 flex items-center">
          <Receipt className="h-5 w-5 mr-2 text-teal-600" />
          Invoice History
        </h2>
      </div>

      <div className="p-6">
        {invoices.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Invoices Yet</h3>
            <p className="text-gray-600">
              Your invoices will appear here after you make purchases.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {invoices.map((invoice) => (
              <div
                key={invoice.id}
                className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-gray-900 flex items-center">
                        {getStatusIcon(invoice.status)}
                        <span className="ml-2">Invoice #{invoice.invoice_number}</span>
                      </h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(invoice.status)}`}>
                        {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600 mb-3">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-2" />
                        {new Date(invoice.created_at).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                      
                      <div className="flex items-center">
                        <IndianRupee className="h-4 w-4 mr-2" />
                        <span className="font-medium">
                          {formatCurrency(invoice.total_amount)}
                        </span>
                      </div>

                      {invoice.payment_request_id && (
                        <div className="flex items-center">
                          <CreditCard className="h-4 w-4 mr-2" />
                          Payment Request #{invoice.payment_request_id}
                        </div>
                      )}
                    </div>

                    {/* Tax Breakdown */}
                    {(invoice.tax_amount > 0 || invoice.cgst_amount > 0 || invoice.sgst_amount > 0 || invoice.igst_amount > 0) && (
                      <div className="bg-gray-50 rounded p-3 mb-3">
                        <div className="text-xs text-gray-600 space-y-1">
                          <div className="flex justify-between">
                            <span>Subtotal:</span>
                            <span>{formatCurrency(invoice.subtotal_amount)}</span>
                          </div>
                          {invoice.cgst_amount > 0 && (
                            <div className="flex justify-between">
                              <span>CGST ({invoice.cgst_rate}%):</span>
                              <span>{formatCurrency(invoice.cgst_amount)}</span>
                            </div>
                          )}
                          {invoice.sgst_amount > 0 && (
                            <div className="flex justify-between">
                              <span>SGST ({invoice.sgst_rate}%):</span>
                              <span>{formatCurrency(invoice.sgst_amount)}</span>
                            </div>
                          )}
                          {invoice.igst_amount > 0 && (
                            <div className="flex justify-between">
                              <span>IGST ({invoice.igst_rate}%):</span>
                              <span>{formatCurrency(invoice.igst_amount)}</span>
                            </div>
                          )}
                          {invoice.tax_amount > 0 && invoice.cgst_amount === 0 && (
                            <div className="flex justify-between">
                              <span>Tax ({invoice.tax_rate}%):</span>
                              <span>{formatCurrency(invoice.tax_amount)}</span>
                            </div>
                          )}
                          <hr className="my-1" />
                          <div className="flex justify-between font-medium">
                            <span>Total:</span>
                            <span>{formatCurrency(invoice.total_amount)}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Billing Address */}
                    {invoice.billing_address && (
                      <div className="text-xs text-gray-600 mb-3">
                        <strong>Billed to:</strong> {invoice.billing_address.full_name}
                        {invoice.billing_address.company_name && (
                          <>, {invoice.billing_address.company_name}</>
                        )}
                        <br />
                        {invoice.billing_address.address_line_1}, {invoice.billing_address.city}, {invoice.billing_address.state} {invoice.billing_address.postal_code}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2 ml-4">
                    <button
                      onClick={() => setSelectedInvoice(invoice)}
                      className="p-2 text-gray-400 hover:text-teal-600 hover:bg-teal-50 rounded-full transition-colors"
                      title="View details"
                    >
                      <FileText className="h-4 w-4" />
                    </button>

                    <button
                      onClick={() => handleDownloadInvoice(invoice.id)}
                      disabled={downloadingInvoice === invoice.id}
                      className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-full transition-colors disabled:opacity-50"
                      title="Download Invoice PDF"
                    >
                      {downloadingInvoice === invoice.id ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-green-600 border-t-transparent"></div>
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                    </button>

                    <button
                      onClick={() => handleDownloadBill(invoice.id)}
                      disabled={downloadingBill === invoice.id}
                      className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-full transition-colors disabled:opacity-50"
                      title="Download Bill PDF"
                    >
                      {downloadingBill === invoice.id ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-purple-600 border-t-transparent"></div>
                      ) : (
                        <Receipt className="h-4 w-4" />
                      )}
                    </button>

                    <button
                      onClick={() => handleSendEmail(invoice.id)}
                      disabled={sendingEmail === invoice.id}
                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors disabled:opacity-50"
                      title="Send email"
                    >
                      {sendingEmail === invoice.id ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent"></div>
                      ) : (
                        <Mail className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Invoice Detail Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">
                  Invoice #{selectedInvoice.invoice_number}
                </h3>
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Invoice Details */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="font-medium text-gray-900">Date:</label>
                  <p className="text-gray-600">
                    {new Date(selectedInvoice.created_at).toLocaleDateString('en-IN')}
                  </p>
                </div>
                <div>
                  <label className="font-medium text-gray-900">Status:</label>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedInvoice.status)}`}>
                    {selectedInvoice.status.charAt(0).toUpperCase() + selectedInvoice.status.slice(1)}
                  </span>
                </div>
              </div>

              {/* Billing Address */}
              {selectedInvoice.billing_address && (
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Billing Address</h4>
                  <div className="bg-gray-50 rounded p-3 text-sm text-gray-600">
                    <p className="font-medium">{selectedInvoice.billing_address.full_name}</p>
                    {selectedInvoice.billing_address.company_name && (
                      <p>{selectedInvoice.billing_address.company_name}</p>
                    )}
                    <p>{selectedInvoice.billing_address.address_line_1}</p>
                    {selectedInvoice.billing_address.address_line_2 && (
                      <p>{selectedInvoice.billing_address.address_line_2}</p>
                    )}
                    <p>
                      {selectedInvoice.billing_address.city}, {selectedInvoice.billing_address.state} {selectedInvoice.billing_address.postal_code}
                    </p>
                    <p>{selectedInvoice.billing_address.country}</p>
                    <p>Email: {selectedInvoice.billing_address.email}</p>
                    <p>Phone: {selectedInvoice.billing_address.phone}</p>
                    {selectedInvoice.billing_address.gstin && (
                      <p>GSTIN: {selectedInvoice.billing_address.gstin}</p>
                    )}
                    {selectedInvoice.billing_address.pan && (
                      <p>PAN: {selectedInvoice.billing_address.pan}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Invoice Items */}
              {selectedInvoice.items && selectedInvoice.items.length > 0 && (
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Items</h4>
                  <div className="border border-gray-200 rounded">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left font-medium text-gray-900">Description</th>
                          <th className="px-4 py-2 text-center font-medium text-gray-900">Qty</th>
                          <th className="px-4 py-2 text-right font-medium text-gray-900">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedInvoice.items.map((item, index) => (
                          <tr key={index} className="border-t border-gray-200">
                            <td className="px-4 py-2">{item.description}</td>
                            <td className="px-4 py-2 text-center">{item.quantity}</td>
                            <td className="px-4 py-2 text-right">{formatCurrency(item.total_amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Amount Breakdown */}
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Amount Breakdown</h4>
                <div className="bg-gray-50 rounded p-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{formatCurrency(selectedInvoice.subtotal_amount)}</span>
                  </div>
                  {selectedInvoice.cgst_amount > 0 && (
                    <div className="flex justify-between">
                      <span>CGST ({selectedInvoice.cgst_rate}%):</span>
                      <span>{formatCurrency(selectedInvoice.cgst_amount)}</span>
                    </div>
                  )}
                  {selectedInvoice.sgst_amount > 0 && (
                    <div className="flex justify-between">
                      <span>SGST ({selectedInvoice.sgst_rate}%):</span>
                      <span>{formatCurrency(selectedInvoice.sgst_amount)}</span>
                    </div>
                  )}
                  {selectedInvoice.igst_amount > 0 && (
                    <div className="flex justify-between">
                      <span>IGST ({selectedInvoice.igst_rate}%):</span>
                      <span>{formatCurrency(selectedInvoice.igst_amount)}</span>
                    </div>
                  )}
                  {selectedInvoice.tax_amount > 0 && selectedInvoice.cgst_amount === 0 && (
                    <div className="flex justify-between">
                      <span>Tax ({selectedInvoice.tax_rate}%):</span>
                      <span>{formatCurrency(selectedInvoice.tax_amount)}</span>
                    </div>
                  )}
                  <hr />
                  <div className="flex justify-between font-medium text-base">
                    <span>Total:</span>
                    <span>{formatCurrency(selectedInvoice.total_amount)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200">
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => handleDownloadInvoice(selectedInvoice.id)}
                  disabled={downloadingInvoice === selectedInvoice.id}
                  className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 flex items-center disabled:opacity-50"
                >
                  {downloadingInvoice === selectedInvoice.id ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                  ) : (
                    <Download className="h-4 w-4 mr-2" />
                  )}
                  Download Invoice
                </button>
                
                <button
                  onClick={() => handleDownloadBill(selectedInvoice.id)}
                  disabled={downloadingBill === selectedInvoice.id}
                  className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 flex items-center disabled:opacity-50"
                >
                  {downloadingBill === selectedInvoice.id ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                  ) : (
                    <Receipt className="h-4 w-4 mr-2" />
                  )}
                  Download Bill
                </button>

                <button
                  onClick={() => handleSendEmail(selectedInvoice.id)}
                  disabled={sendingEmail === selectedInvoice.id}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 flex items-center disabled:opacity-50"
                >
                  {sendingEmail === selectedInvoice.id ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                  ) : (
                    <Mail className="h-4 w-4 mr-2" />
                  )}
                  Send Email
                </button>
                
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceHistory;
