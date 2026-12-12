'use client';

import { useState, useEffect, Suspense } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CreditCard, QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/app/components/Toast';
import { getUserAuth } from '@/app/utils/auth';
import api from '@/app/services/api';
import QRPayment from '@/components/payment/QRPayment';
import CashfreePayment from '@/components/payment/CashfreePayment';
import PaymentThankYou from '@/components/payment/PaymentThankYou';
import { trackMetaAddPaymentInfo } from '@/app/lib/analytics';
import Header from '../web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';

function PaymentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addToast } = useToast();
  const planType = searchParams.get('type') ?? 'points';
  const isCareerPlan = planType === 'career';
  
  const [step, setStep] = useState<'payment' | 'thank-you'>('payment');
  const [plan, setPlan] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [billingAddress, setBillingAddress] = useState<any>(null);
  const [finalAmount, setFinalAmount] = useState<number>(0);
  const [gstAmount, setGstAmount] = useState<number>(0);
  const [baseAmount, setBaseAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'upi_qr' | 'cashfree'>('cashfree');

  useEffect(() => {
    // Load Cashfree SDK
    const loadCashfreeSDK = () => {
      if (!(window as any).Cashfree) {
        const script = document.createElement('script');
        script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
        script.async = true;
        document.head.appendChild(script);
      }
    };
    
    loadCashfreeSDK();

    const initializePage = async () => {
      // Get plan ID from URL params
      const planId = searchParams.get('planId');
      const planTitle = searchParams.get('title');
      const planPoints = searchParams.get('points');
      const planPrice = searchParams.get('price');
      const planBonus = searchParams.get('bonus');

      if (!planId || !planTitle || !planPoints || !planPrice) {
        addToast({
          type: 'error',
          title: 'Invalid Plan',
          message: 'Plan information is missing. Please select a plan again.',
        });
        router.push('/wallet');
        return;
      }

      // Set plan data
      const planData = {
        id: parseInt(planId),
        title: planTitle,
        points: parseInt(planPoints),
        price: parseFloat(planPrice),
        bonus_points: planBonus ? parseInt(planBonus) : 0
      };
      setPlan(planData);

      // Verify user is authenticated before showing payment form
      try {
        await api.get('/user');
      } catch {
        const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
        router.push(`/login?redirect=${returnUrl}`);
        return;
      }

      // Set return URL for career plan payments so thank-you fallback routes to appointments
      if (isCareerPlan) {
        localStorage.setItem('payment_return_url', '/career-plans/appointments');
      }

      // Fetch billing address to calculate GST
      try {
        const billingResponse = await api.get('/billing/addresses');
        if (billingResponse.data.success && billingResponse.data.data.length > 0) {
          const defaultAddress = billingResponse.data.data.find((addr: any) => addr.is_default) || billingResponse.data.data[0];
          setBillingAddress(defaultAddress);
          
          // Calculate GST and final amount
          const baseCost = parseFloat(planPrice);
          setBaseAmount(baseCost);
          
          // Apply GST only if user has GSTIN
          if (defaultAddress.gstin && defaultAddress.gstin.trim() !== '') {
            const gst = baseCost * 0.18; // 18% GST
            setGstAmount(gst);
            setFinalAmount(baseCost + gst);
          } else {
            setGstAmount(0);
            setFinalAmount(baseCost);
          }
        } else {
          // No billing address found
          const baseCost = parseFloat(planPrice);
          setBaseAmount(baseCost);
          setGstAmount(0);
          setFinalAmount(baseCost);
        }
      } catch (error) {
        logger.error('Error fetching billing address:', error);
        // Fallback: no GST calculation - use original price
        const baseCost = parseFloat(planPrice);
        setBaseAmount(baseCost);
        setGstAmount(0);
        setFinalAmount(baseCost);
      }

      setIsLoading(false);
    };

    initializePage();
  }, [searchParams, router, addToast]);

  const handlePaymentSubmit = async (data: { utrNumber: string; planId: number; amount: number }) => {
    try {
      const requestData: any = {
        plan_id: data.planId === 999 ? null : data.planId, // Send null for custom amounts
        utr_number: data.utrNumber,
        amount: finalAmount, // Use calculated final amount including GST
        payment_method: 'upi'
      };

      // For custom amounts (planId = 999), add custom plan details
      if (data.planId === 999) {
        requestData.points = plan.points;
        requestData.bonus_points = plan.bonus_points || 0;
        requestData.plan_title = plan.title;
      }

      const response = await api.post('/wallet/payment-request', requestData);

      if (response.data.success) {
        setPaymentData({
          utrNumber: data.utrNumber,
          planTitle: plan.title,
          amount: finalAmount // Store the final amount with GST
        });
        setStep('thank-you');
        
        addToast({
          type: 'success',
          title: 'Payment Submitted',
          message: 'Your payment request has been submitted for verification.',
        });
      } else {
        throw new Error(response.data.message || 'Failed to submit payment');
      }
    } catch (error: any) {
      logger.error('Payment submission error:', error);
      addToast({
        type: 'error',
        title: 'Submission Failed',
        message: error.response?.data?.message || 'Failed to submit payment request. Please try again.',
      });
      throw error;
    }
  };

  const handleCashfreePaymentSuccess = async (data: any) => {
    setPaymentData({
      orderId: data.orderId,
      planTitle: data.planTitle,
      amount: data.amount,
      paymentMethod: 'cashfree'
    });
    setStep('thank-you');
    
    if (isCareerPlan) {
      addToast({
        type: 'success',
        title: 'Payment Successful',
        message: 'Payment successful. Redirecting to your session booking...',
      });
    } else {
      addToast({
        type: 'success',
        title: 'Payment Successful',
        message: 'Your payment has been processed successfully. Points will be credited shortly.',
      });
    }
  };

  const handleGoHome = () => {
    // Check if we need to return to a specific page (e.g., candidate profile)
    const returnUrl = localStorage.getItem('payment_return_url');
    if (returnUrl) {
      logger.debug('🔄 Redirecting to return URL:', returnUrl);
      router.push(returnUrl);
    } else {
      router.push('/');
    }
  };

  const handleGoToWallet = () => {
    // Check if we need to return to a specific page (e.g., candidate profile)
    const returnUrl = localStorage.getItem('payment_return_url');
    if (returnUrl) {
      logger.debug('🔄 Redirecting to return URL:', returnUrl);
      router.push(returnUrl);
    } else {
      router.push('/wallet');
    }
  };

  const handleCancel = () => {
    if (isCareerPlan) {
      router.push('/career-plans');
    } else {
      router.push('/wallet');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading payment details...</p>
        </div>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Plan not found. Redirecting...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="mb-8">
            <Button
              variant="outline"
              onClick={step === 'payment' ? handleCancel : handleGoToWallet}
              className="mb-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              {step === 'payment' ? 'Back to Wallet' : 'Go to Wallet'}
            </Button>
            
            <div className="text-center">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {step === 'payment' ? 'Complete Payment' : 'Payment Submitted'}
              </h1>
              <p className="text-gray-600">
                {step === 'payment' 
                  ? 'Scan QR code or use UPI to complete your payment'
                  : 'Thank you for your payment submission'
                }
              </p>
            </div>
          </div>

          {/* Content */}
          <div className="flex justify-center">
            {step === 'payment' && (
              <div className="w-full max-w-lg">
                {/* Payment Method Selection */}
                {!isCareerPlan && (
                <div className="mb-6">
                  <div className="bg-white rounded-lg shadow-md p-4">
                    <h3 className="text-lg font-semibold mb-4 text-center">Choose Payment Method</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        onClick={() => { setPaymentMethod('cashfree'); trackMetaAddPaymentInfo({ value: finalAmount, currency: 'INR', content_type: 'subscription' }); }}
                        className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                          paymentMethod === 'cashfree'
                            ? 'border-blue-500 bg-blue-50 shadow-md'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center justify-center mb-2">
                          <CreditCard className={`h-6 w-6 ${paymentMethod === 'cashfree' ? 'text-blue-600' : 'text-gray-500'}`} />
                        </div>
                        <div className="text-center">
                          <p className={`font-medium ${paymentMethod === 'cashfree' ? 'text-blue-600' : 'text-gray-700'}`}>
                            Instant Payment
                          </p>
                          <p className="text-sm text-gray-500">Cards, UPI, Net Banking</p>
                        </div>
                      </button>
                      
                      <button
                        onClick={() => { setPaymentMethod('upi_qr'); trackMetaAddPaymentInfo({ value: finalAmount, currency: 'INR', content_type: 'subscription' }); }}
                        className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                          paymentMethod === 'upi_qr'
                            ? 'border-purple-500 bg-purple-50 shadow-md'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center justify-center mb-2">
                          <QrCode className={`h-6 w-6 ${paymentMethod === 'upi_qr' ? 'text-purple-600' : 'text-gray-500'}`} />
                        </div>
                        <div className="text-center">
                          <p className={`font-medium ${paymentMethod === 'upi_qr' ? 'text-purple-600' : 'text-gray-700'}`}>
                            UPI QR Code
                          </p>
                          <p className="text-sm text-gray-500">Manual verification</p>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
                )}

                {/* Payment Component */}
                {paymentMethod === 'cashfree' ? (
                  <CashfreePayment
                    plan={plan}
                    baseAmount={baseAmount}
                    gstAmount={gstAmount}
                    finalAmount={finalAmount}
                    billingAddress={billingAddress}
                    billingAddressId={billingAddress?.id ?? null}
                    onPaymentSuccess={handleCashfreePaymentSuccess}
                    onCancel={handleCancel}
                    orderType={isCareerPlan ? 'career' : 'points'}
                  />
                ) : (
                  <QRPayment
                    plan={plan}
                    baseAmount={baseAmount}
                    gstAmount={gstAmount}
                    finalAmount={finalAmount}
                    billingAddress={billingAddress}
                    onPaymentSubmit={handlePaymentSubmit}
                    onCancel={handleCancel}
                  />
                )}
              </div>
            )}
            
            {step === 'thank-you' && paymentData && (
              <PaymentThankYou
                utrNumber={paymentData.utrNumber || paymentData.orderId}
                planTitle={paymentData.planTitle}
                amount={paymentData.amount}
                onGoHome={handleGoHome}
                onGoToWallet={handleGoToWallet}
              />
            )}
          </div>
        </div>
      </div>
      
      <Footer />
    </>
  );
}

export default function PaymentPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    }>
      <PaymentContent />
    </Suspense>
  );
}
