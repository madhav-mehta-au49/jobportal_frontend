'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertCircle, QrCode, Copy, CheckCircle, Clock } from 'lucide-react';
import { useToast } from '@/app/components/Toast';

interface QRPaymentProps {
  plan: {
    id: number;
    title: string;
    points: number;
    price: number;
    bonus_points?: number;
  };
  baseAmount: number;
  gstAmount: number;
  finalAmount: number;
  billingAddress: any;
  onPaymentSubmit: (data: { utrNumber: string; planId: number; amount: number }) => void;
  onCancel: () => void;
}

export default function QRPayment({ plan, baseAmount, gstAmount, finalAmount, billingAddress, onPaymentSubmit, onCancel }: QRPaymentProps) {
  const [utrNumber, setUtrNumber] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addToast } = useToast();

  const upiId = '7041978181@ibl';
  const amount = finalAmount; // Use final amount including GST
  
  // Generate UPI payment URL for QR code
  const upiUrl = `upi://pay?pa=${upiId}&pn=Joblumin&am=${amount}&cu=INR&tn=Points Purchase - ${plan.title}`;
  
  // Generate QR code URL using Google Charts API
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl)}`;

  const handleCopyUpiId = () => {
    navigator.clipboard.writeText(upiId);
    addToast({
      type: 'success',
      title: 'Copied!',
      message: 'UPI ID copied to clipboard',
      duration: 2000
    });
  };

  const handleCopyAmount = () => {
    navigator.clipboard.writeText(amount.toString());
    addToast({
      type: 'success',
      title: 'Copied!',
      message: 'Amount copied to clipboard',
      duration: 2000
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!utrNumber.trim()) {
      addToast({
        type: 'error',
        title: 'UTR Required',
        message: 'Please enter your UTR number',
      });
      return;
    }

    if (utrNumber.length < 8) {
      addToast({
        type: 'error',
        title: 'Invalid UTR',
        message: 'UTR number should be at least 8 characters long',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await onPaymentSubmit({
        utrNumber: utrNumber.trim(),
        planId: plan.id,
        amount: amount
      });
    } catch (error) {
      addToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to submit payment details',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <Card className="shadow-lg">
        <CardHeader className="text-center bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-t-lg">
          <QrCode className="h-8 w-8 mx-auto mb-2" />
          <CardTitle className="text-xl">Complete Payment</CardTitle>
          <p className="text-blue-100 text-sm">{plan.title}</p>
        </CardHeader>
        
        <CardContent className="p-6 space-y-6">
          {/* Plan Details */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex justify-between items-center mb-2">
              <span className="font-medium">Points:</span>
              <span className="text-blue-600 font-bold">{plan.points.toLocaleString()}</span>
            </div>
            {plan.bonus_points && plan.bonus_points > 0 && (
              <div className="flex justify-between items-center mb-2">
                <span className="font-medium">Bonus Points:</span>
                <span className="text-green-600 font-bold">+{plan.bonus_points.toLocaleString()}</span>
              </div>
            )}
            <hr className="my-2" />
            <div className="flex justify-between items-center mb-1">
              <span className="font-medium">Base Amount:</span>
              <span>₹{baseAmount.toFixed(2)}</span>
            </div>
            {gstAmount > 0 ? (
              <>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium">GST (18%):</span>
                  <span>₹{gstAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-lg font-bold border-t pt-2">
                  <span>Total Amount:</span>
                  <span className="text-red-600">₹{finalAmount.toFixed(2)}</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between items-center mb-2 text-sm text-gray-600">
                  <span>GST:</span>
                  <span>Not applicable</span>
                </div>
                <div className="flex justify-between items-center text-lg font-bold border-t pt-2">
                  <span>Total Amount:</span>
                  <span className="text-red-600">₹{finalAmount.toFixed(2)}</span>
                </div>
              </>
            )}
          </div>

          {/* QR Code */}
          <div className="text-center">
            <div className="bg-white p-4 rounded-lg border-2 border-dashed border-gray-300 inline-block">
              <img 
                src={qrCodeUrl} 
                alt="UPI QR Code" 
                className="w-48 h-48 mx-auto"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  target.nextElementSibling?.classList.remove('hidden');
                }}
              />
              <div className="hidden text-center p-8 text-gray-500">
                <QrCode className="h-16 w-16 mx-auto mb-2" />
                <p>QR Code couldn&apos;t load</p>
              </div>
            </div>
            <p className="text-sm text-gray-600 mt-2">
              Scan with any UPI app to pay
            </p>
          </div>

          {/* Payment Details */}
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
              <div>
                <Label className="text-sm font-medium text-blue-800">UPI ID</Label>
                <p className="text-blue-900 font-mono">{upiId}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyUpiId}
                className="border-blue-300 text-blue-600 hover:bg-blue-100"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div>
                <Label className="text-sm font-medium text-green-800">Amount</Label>
                <p className="text-green-900 font-bold text-lg">₹{amount}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyAmount}
                className="border-green-300 text-green-600 hover:bg-green-100"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Instructions */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex items-start">
              <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 mr-2 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-amber-800 mb-1">Payment Instructions:</p>
                <ol className="list-decimal list-inside text-amber-700 space-y-1">
                  <li>Scan the QR code with any UPI app</li>
                  <li>Or manually enter UPI ID: {upiId}</li>
                  <li>Pay exactly ₹{amount}</li>
                  <li>Copy the UTR number from payment confirmation</li>
                  <li>Enter UTR below and submit</li>
                </ol>
              </div>
            </div>
          </div>

          {/* UTR Input Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="utr" className="text-sm font-medium">
                UTR Number <span className="text-red-500">*</span>
              </Label>
              <Input
                id="utr"
                type="text"
                placeholder="Enter 12-digit UTR number"
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value.toUpperCase())}
                className="mt-1"
                maxLength={20}
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                UTR (Unique Transaction Reference) number from your payment confirmation
              </p>
            </div>

            <div className="flex space-x-3">
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                className="flex-1"
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-blue-600 hover:bg-blue-700"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Clock className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Submit Payment
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
