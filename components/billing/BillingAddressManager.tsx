'use client';

import React, { useState } from 'react';
import { logger } from '@/app/lib/logger';
import { BillingAddress } from '@/app/user/types/billing';
import { useBillingAddresses, billingService } from '@/services/billingService';
import BillingAddressForm from './BillingAddressForm';
import { 
  MapPin, 
  Plus, 
  Edit3, 
  Trash2, 
  Star, 
  Building2, 
  Mail, 
  Phone,
  CheckCircle 
} from 'lucide-react';

const BillingAddressManager: React.FC = () => {
  const { addresses, loading, error, refetch } = useBillingAddresses();
  const [showForm, setShowForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState<BillingAddress | undefined>();
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleEdit = (address: BillingAddress) => {
    setEditingAddress(address);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this billing address?')) {
      return;
    }

    setDeletingId(id);
    try {
      await billingService.deleteBillingAddress(id);
      refetch();
    } catch (error) {
      logger.error('Error deleting address:', error);
      alert('Failed to delete address. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleSave = (savedAddress: BillingAddress) => {
    setShowForm(false);
    setEditingAddress(undefined);
    refetch();
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingAddress(undefined);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-20 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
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
            <MapPin className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to Load Addresses</h3>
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
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center">
            <MapPin className="h-5 w-5 mr-2 text-teal-600" />
            Billing Addresses
          </h2>
          <button
            onClick={() => setShowForm(true)}
            className="bg-teal-600 text-white px-4 py-2 rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 flex items-center"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Address
          </button>
        </div>
      </div>

      <div className="p-6">
        {addresses.length === 0 ? (
          <div className="text-center py-12">
            <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Billing Addresses</h3>
            <p className="text-gray-600 mb-4">
              Add a billing address to receive invoices and make purchases.
            </p>
            <button
              onClick={() => setShowForm(true)}
              className="bg-teal-600 text-white px-6 py-2 rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
            >
              Add Your First Address
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {addresses.map((address) => (
              <div
                key={address.id}
                className={`border rounded-lg p-4 ${
                  address.is_default 
                    ? 'border-teal-200 bg-teal-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 pr-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center">
                        <h3 className="font-semibold text-gray-900 flex items-center">
                          <Building2 className="h-4 w-4 mr-2 text-gray-600" />
                          {address.full_name}
                          {address.company_name && (
                            <span className="text-gray-600 ml-2">
                              ({address.company_name})
                            </span>
                          )}
                        </h3>
                        
                        {address.is_default && (
                          <div className="bg-teal-600 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center ml-3">
                            <Star className="h-3 w-3 mr-1" />
                            Default
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1 text-sm text-gray-600">
                      <div className="flex items-center">
                        <Mail className="h-3 w-3 mr-2" />
                        {address.email}
                      </div>
                      <div className="flex items-center">
                        <Phone className="h-3 w-3 mr-2" />
                        {address.phone}
                      </div>
                      <div className="flex items-start">
                        <MapPin className="h-3 w-3 mr-2 mt-0.5 flex-shrink-0" />
                        <div>
                          {address.address_line_1}
                          {address.address_line_2 && (
                            <>, {address.address_line_2}</>
                          )}
                          <br />
                          {address.city}, {address.state} {address.postal_code}
                          <br />
                          {address.country}
                        </div>
                      </div>
                    </div>

                    {(address.gstin || address.pan) && (
                      <div className="mt-3 p-2 bg-gray-50 rounded text-xs">
                        {address.gstin && (
                          <div><strong>GSTIN:</strong> {address.gstin}</div>
                        )}
                        {address.pan && (
                          <div><strong>PAN:</strong> {address.pan}</div>
                        )}
                      </div>
                    )}

                    {address.is_default && (
                      <div className="flex items-center text-xs text-teal-600 mt-3">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        This address will be used for all new invoices
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 flex-shrink-0">
                    <button
                      onClick={() => handleEdit(address)}
                      className="p-2 text-gray-400 hover:text-teal-600 hover:bg-teal-50 rounded-md transition-colors border border-transparent hover:border-teal-200"
                      title="Edit address"
                    >
                      <Edit3 className="h-5 w-5" />
                    </button>
                    
                    {addresses.length > 1 && (
                      <button
                        onClick={() => handleDelete(address.id)}
                        disabled={deletingId === address.id}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors border border-transparent hover:border-red-200 disabled:opacity-50"
                        title="Delete address"
                      >
                        {deletingId === address.id ? (
                          <div className="animate-spin rounded-full h-5 w-5 border-2 border-red-600 border-t-transparent"></div>
                        ) : (
                          <Trash2 className="h-5 w-5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <BillingAddressForm
          address={editingAddress}
          onSave={handleSave}
          onCancel={handleCancel}
          isDefault={addresses.length === 0}
        />
      )}
    </div>
  );
};

export default BillingAddressManager;
