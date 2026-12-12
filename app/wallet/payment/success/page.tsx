'use client';

import { useEffect, useRef, useState, Suspense } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, Loader2, ArrowLeft, CreditCard } from 'lucide-react';
import { useToast } from '@/app/components/Toast';
import api from '@/app/services/api';
import { trackMetaPurchase } from '@/app/lib/analytics';

function PaymentSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addToast } = useToast();
  
  const [isVerifying, setIsVerifying] = useState(true);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCareer, setIsCareer] = useState(false);
  const redirectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    verifyPayment();
    return () => {
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current);
        redirectTimeoutRef.current = null;
      }
    };
  }, []);

  const verifyPayment = async () => {
    try {
      const orderId = searchParams.get('order_id');
      const paymentId = searchParams.get('payment_id');
      
      if (!orderId) {
        setError('Missing order information');
        setIsVerifying(false);
        return;
      }

            // Check payment status with Cashfree
      const statusResponse = await api.get(`/wallet/cashfree/status/${orderId}`);
      
      logger.debug('Payment status response:', statusResponse.data);
      
      if (statusResponse.data.success) {
        const orderData = statusResponse.data.data;
        const isCareer = searchParams.get('type') === 'career' || statusResponse?.data?.data?.order_type === 'career_plan';
        setIsCareer(isCareer);
        
        // Map API response to expected format
        const mappedPaymentData = {
          ...orderData,
          order_amount: parseFloat(orderData.amount || '0') * 100, // Convert to paise for display
          order_status: orderData.status,
          order_currency: orderData.currency || 'INR',
          order_note: `${orderData.points} points${orderData.bonus_points ? ` + ${orderData.bonus_points} bonus` : ''}`,
          order_type: orderData.order_type || 'points',
          career_plan: orderData.career_plan || null,
          purchase: orderData.purchase || null
        };
        
        setPaymentData(mappedPaymentData);
        
        if (orderData.status === 'PAID') {
          addToast({
            type: 'success',
            title: 'Payment Successful!',
            message: isCareer ? 'Your career plan has been activated.' : 'Points have been credited to your wallet.'
          });

          trackMetaPurchase({
            content_ids: [orderData.career_plan?.id ? String(orderData.career_plan.id) : orderData.order_id],
            content_type: isCareer ? 'career_plan' : 'wallet_topup',
            value: parseFloat(orderData.amount || '0'),
            currency: orderData.currency || 'INR',
            num_items: 1,
            order_id: orderData.order_id
          });

          if (isCareer && redirectTimeoutRef.current === null) {
            redirectTimeoutRef.current = setTimeout(() => {
              router.replace('/career-plans/appointments');
            }, 1500);
          }
          
          // Get updated wallet balance
          try {
            const walletResponse = await api.get('/wallet/');
            if (walletResponse.data.success) {
              // Wallet balance updated - we can show it in the UI if needed
            }
          } catch (walletError) {
            logger.error('Failed to fetch updated wallet balance:', walletError);
          }
        } else if (orderData.status === 'CREATED') {
          setError('Payment verification pending. Please check your wallet in a few minutes.');
        } else if (orderData.status === 'FAILED' || orderData.status === 'CANCELLED' || orderData.status === 'DROPPED') {
          setError('Payment failed. Please try again.');
        } else {
          setError('Payment verification failed. Please contact support if points are not credited.');
        }
      } else {
        setError('Failed to verify payment status');
      }
      
    } catch (error: any) {
      logger.error('Payment verification error:', error);
      setError('Error verifying payment. Please contact support if points are not credited.');
    } finally {
      setIsVerifying(false);
    }
  };

  const clearRedirectTimeout = () => {
    if (redirectTimeoutRef.current) {
      clearTimeout(redirectTimeoutRef.current);
      redirectTimeoutRef.current = null;
    }
  };

  const handleBackToWallet = () => {
    clearRedirectTimeout();
    router.push('/wallet');
  };

  const handleGoToAppointments = () => {
    clearRedirectTimeout();
    router.push('/career-plans/appointments');
  };

  const handleBackToHome = () => {
    clearRedirectTimeout();
    router.push('/dashboard');
  };

  if (isVerifying) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <Loader2 className="h-16 w-16 text-blue-600 animate-spin mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">Verifying Payment</h2>
              <p className="text-gray-600">Please wait while we confirm your payment...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-center text-red-600">Payment Verification</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <div className="mb-4">
              <CreditCard className="h-16 w-16 text-red-500 mx-auto mb-4" />
              <p className="text-gray-700 mb-4">{error}</p>
            </div>
            <div className="space-y-2">
              <Button onClick={handleBackToWallet} className="w-full">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Wallet
              </Button>
              <Button variant="outline" onClick={handleBackToHome} className="w-full">
                Go to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center text-green-600">Payment Successful!</CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <div className="mb-6">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Thank You!</h2>
            <p className="text-gray-600">{isCareer ? 'Your career plan is now active.' : 'Your payment has been processed successfully.'}</p>
          </div>

          {paymentData && (
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <h3 className="font-semibold mb-3">Payment Details</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Order ID:</span>
                  <span className="font-mono">{paymentData.order_id}</span>
                </div>
                <div className="flex justify-between">
                  <span>Amount:</span>
                  <span>₹{(paymentData.order_amount / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Status:</span>
                  <span className="text-green-600 font-semibold">{paymentData.order_status}</span>
                </div>
                {paymentData.order_type === 'career_plan' && (
                  <div className="flex justify-between">
                    <span>Plan:</span>
                    <span className="font-semibold">{paymentData.career_plan?.title || paymentData.order_note || 'Career Plan'}</span>
                  </div>
                )}
                {paymentData.order_note && paymentData.order_type !== 'career_plan' && (
                  <div className="flex justify-between">
                    <span>Description:</span>
                    <span>{paymentData.order_note}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="space-y-2">
            {isCareer && (
              <Button onClick={handleGoToAppointments} className="w-full bg-green-600 hover:bg-green-700 text-white">
                Book your counseling session
              </Button>
            )}
            <Button onClick={isCareer ? handleGoToAppointments : handleBackToWallet} className="w-full">
              <ArrowLeft className="h-4 w-4 mr-2" />
              {isCareer ? 'Go to Appointments' : 'Back to Wallet'}
            </Button>
            <Button variant="outline" onClick={handleBackToHome} className="w-full">
              Go to Dashboard
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-blue-500 mb-4" />
            <h2 className="text-xl font-semibold mb-2">Loading...</h2>
            <p className="text-gray-600">Please wait...</p>
          </CardContent>
        </Card>
      </div>
    }>
      <PaymentSuccessContent />
    </Suspense>
  );
}
