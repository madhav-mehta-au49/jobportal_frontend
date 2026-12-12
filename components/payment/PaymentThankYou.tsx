'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, Clock, Home, Wallet } from 'lucide-react';

interface PaymentThankYouProps {
  utrNumber: string;
  planTitle: string;
  amount: number;
  onGoHome: () => void;
  onGoToWallet: () => void;
}

export default function PaymentThankYou({ 
  utrNumber, 
  planTitle, 
  amount, 
  onGoHome, 
  onGoToWallet 
}: PaymentThankYouProps) {
  return (
    <div className="max-w-lg mx-auto">
      <Card className="shadow-lg">
        <CardContent className="p-8 text-center">
          {/* Success Icon */}
          <div className="bg-green-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-12 w-12 text-green-600" />
          </div>

          {/* Thank You Message */}
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Payment Submitted Successfully!
          </h1>
          
          <p className="text-gray-600 mb-6 leading-relaxed">
            Thank you for your payment! We have received your payment details and will verify 
            the transaction shortly. Your points will be credited to your wallet once the 
            payment is confirmed.
          </p>

          {/* Payment Details */}
          <div className="bg-gray-50 p-4 rounded-lg mb-6 text-left">
            <h3 className="font-semibold text-gray-900 mb-3">Payment Details:</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Plan:</span>
                <span className="font-medium">{planTitle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Amount:</span>
                <span className="font-medium">₹{amount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">UTR Number:</span>
                <span className="font-mono font-medium">{utrNumber}</span>
              </div>
            </div>
          </div>

          {/* Status Info */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-center mb-2">
              <Clock className="h-5 w-5 text-blue-600 mr-2" />
              <span className="font-medium text-blue-800">Verification in Progress</span>
            </div>
            <p className="text-blue-700 text-sm">
              Our team will verify your payment within 2-4 hours during business hours. 
              You&apos;ll receive a notification once the points are credited.
            </p>
          </div>

          {/* Next Steps */}
          <div className="text-left mb-6">
            <h3 className="font-semibold text-gray-900 mb-2">What&apos;s Next?</h3>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Our team will verify your UTR with the bank</li>
              <li>• Points will be credited once verification is complete</li>
              <li>• You&apos;ll receive a notification about the credit</li>
              <li>• Check your wallet for updated balance</li>
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3">
            <Button
              variant="outline"
              onClick={onGoHome}
              className="flex-1"
            >
              <Home className="h-4 w-4 mr-2" />
              Go Home
            </Button>
            <Button
              onClick={onGoToWallet}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              <Wallet className="h-4 w-4 mr-2" />
              View Wallet
            </Button>
          </div>

          {/* Support Info */}
          <div className="mt-6 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500">
              Having issues? Contact our support team for assistance.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
