'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { XCircle, ArrowLeft, RefreshCw, Loader2 } from 'lucide-react';
import { useToast } from '@/app/components/Toast';

function PaymentFailedContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addToast } = useToast();

  useEffect(() => {
    // Show error toast on mount
    const reason = searchParams.get('reason') || 'Payment was not completed';
    addToast({
      type: 'error',
      title: 'Payment Failed',
      message: reason
    });
  }, []);

  const handleBackToWallet = () => {
    router.push('/wallet');
  };

  const handleTryAgain = () => {
    router.push('/wallet');
  };

  const handleBackToHome = () => {
    router.push('/dashboard');
  };

  const getFailureReason = () => {
    const reason = searchParams.get('reason');
    const errorCode = searchParams.get('error_code');
    
    if (reason) return reason;
    if (errorCode) return `Error Code: ${errorCode}`;
    return 'Payment was cancelled or failed to process';
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center text-red-600">Payment Failed</CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <div className="mb-6">
            <XCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Payment Not Completed</h2>
            <p className="text-gray-600 mb-4">{getFailureReason()}</p>
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
              <p>Don't worry! No charges have been made to your account.</p>
            </div>
          </div>

          <div className="space-y-2">
            <Button onClick={handleTryAgain} className="w-full">
              <RefreshCw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
            <Button variant="outline" onClick={handleBackToWallet} className="w-full">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Wallet
            </Button>
            <Button variant="ghost" onClick={handleBackToHome} className="w-full">
              Go to Dashboard
            </Button>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500">
              If you continue to experience issues, please contact our support team.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PaymentFailedPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-red-500 mb-4" />
            <h2 className="text-xl font-semibold mb-2">Loading...</h2>
            <p className="text-gray-600">Please wait...</p>
          </CardContent>
        </Card>
      </div>
    }>
      <PaymentFailedContent />
    </Suspense>
  );
}
