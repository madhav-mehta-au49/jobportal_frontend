'use client';

import React, { useState } from 'react';
import { BillingAddress } from '@/app/user/types/billing';
import { useBillingAddresses } from '@/services/billingService';
import BillingAddressForm from '@/components/billing/BillingAddressForm';
import { 
  MapPin, 
  Plus, 
  Building2, 
  Mail, 
  Phone,
  CheckCircle,
  Star
} from 'lucide-react';

interface BillingAddressSelectorProps {
  selectedAddressId?: number;
  onAddressSelect: (address: BillingAddress) => void;
  onAddressCreate?: (address: BillingAddress) => void;
}

const BillingAddressSelector: React.FC<BillingAddressSelectorProps> = ({
  selectedAddressId,
  onAddressSelect,
  onAddressCreate
}) => {
  const { addresses, loading, error, refetch } = useBillingAddresses();
  const [showForm, setShowForm] = useState(false);

  const handleAddressCreate = (address: BillingAddress) => {
    setShowForm(false);
    refetch();
    onAddressCreate?.(address);
    onAddressSelect(address);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg border p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-16 bg-gray-200 rounded"></div>
            <div className="h-16 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg border p-6">
        <div className="text-center py-8">
          <div className="text-red-500 mb-2">
            <MapPin className="h-8 w-8 mx-auto" />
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
    <div className="bg-white rounded-lg border">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <MapPin className="h-5 w-5 mr-2 text-teal-600" />
            Select Billing Address
          </h3>
          <button
            onClick={() => setShowForm(true)}
            className="text-teal-600 hover:text-teal-700 text-sm font-medium flex items-center"
          >
            <Plus className="h-4 w-4 mr-1" />
            Add New Address
          </button>
        </div>
      </div>

      <div className="p-6">
        {addresses.length === 0 ? (
          <div className="text-center py-8">
            <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-gray-900 mb-2">No Billing Addresses</h4>
            <p className="text-gray-600 mb-4">
              You need to add a billing address to proceed with the purchase.
            </p>
            <button
              onClick={() => setShowForm(true)}
              className="bg-teal-600 text-white px-6 py-2 rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
            >
              Add Billing Address
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {addresses.map((address) => (
              <div
                key={address.id}
                className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                  selectedAddressId === address.id
                    ? 'border-teal-500 bg-teal-50 ring-2 ring-teal-200'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => onAddressSelect(address)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center mb-2">
                      <input
                        type="radio"
                        checked={selectedAddressId === address.id}
                        onChange={() => onAddressSelect(address)}
                        className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300"
                      />
                      <div className="ml-3">
                        <h4 className="font-semibold text-gray-900 flex items-center">
                          <Building2 className="h-4 w-4 mr-2 text-gray-600" />
                          {address.full_name}
                          {address.company_name && (
                            <span className="text-gray-600 ml-2">
                              ({address.company_name})
                            </span>
                          )}
                          {address.is_default && (
                            <Star className="h-4 w-4 ml-2 text-yellow-500 fill-current" />
                          )}
                        </h4>
                      </div>
                    </div>

                    <div className="ml-7 space-y-1 text-sm text-gray-600">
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
                      <div className="ml-7 mt-2 p-2 bg-gray-50 rounded text-xs">
                        {address.gstin && (
                          <div><strong>GSTIN:</strong> {address.gstin}</div>
                        )}
                        {address.pan && (
                          <div><strong>PAN:</strong> {address.pan}</div>
                        )}
                      </div>
                    )}
                  </div>

                  {selectedAddressId === address.id && (
                    <CheckCircle className="h-5 w-5 text-teal-600 flex-shrink-0 ml-4" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <BillingAddressForm
          onSave={handleAddressCreate}
          onCancel={() => setShowForm(false)}
          isDefault={addresses.length === 0}
        />
      )}
    </div>
  );
};

export default BillingAddressSelector;
