'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { logger } from '@/app/lib/logger';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CreditCard, Loader2, Shield, ArrowLeft } from 'lucide-react';
import { useToast } from '@/app/components/Toast';
import api from '@/app/services/api';
import { trackMetaAddPaymentInfo } from '@/app/lib/analytics';

interface CashfreePaymentProps {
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
  onPaymentSuccess: (data: any) => void;
  onCancel: () => void;
  orderType?: 'points' | 'career';
  billingAddressId?: number | null;
}

export default function CashfreePayment({ 
  plan, 
  baseAmount, 
  gstAmount, 
  finalAmount, 
  billingAddress, 
  onPaymentSuccess, 
  onCancel,
  orderType = 'points',
  billingAddressId
}: CashfreePaymentProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const { addToast } = useToast();
  const router = useRouter();

  const handlePayWithCashfree = async () => {
    if (isProcessing) return;

    setIsProcessing(true);
    
    try {
      // Create Cashfree order
      const orderResponse = orderType === 'career'
        ? await api.post('/career-plans/checkout', {
            career_plan_id: plan.id,
            amount: finalAmount,
            ...(billingAddressId != null ? { billing_address_id: billingAddressId } : {}),
          })
        : await api.post('/wallet/cashfree/create-order', {
            plan_id: plan.id !== 999 ? plan.id : null, // null for custom amounts
            points: plan.points,
            amount: finalAmount,
            description: `${plan.title} - ${plan.points} points${plan.bonus_points ? ` + ${plan.bonus_points} bonus` : ''}`,
          });

      if (!orderResponse.data.success) {
        throw new Error(orderResponse.data.message || 'Failed to create payment order');
      }

      const orderData = orderResponse.data.data;

      try {
        trackMetaAddPaymentInfo({
          content_ids: [plan.id.toString()],
          content_type: 'subscription',
          value: finalAmount,
          currency: 'INR',
        });
      } catch {
        void 0;
      }
      
      // Debug: Check if Cashfree SDK is loaded
      logger.debug('Cashfree SDK available:', !!(window as any).Cashfree);
      
            // Initialize Cashfree checkout
      const cashfree = (window as any).Cashfree({
        mode: 'production', // Production mode for live deployment
      });

      const checkoutOptions = {
        paymentSessionId: orderData.payment_session_id,
        returnUrl: `${window.location.origin}/wallet/payment/success?order_id=${orderData.order_id}${orderType === 'career' ? '&type=career' : ''}`,
      };

      // Debug: Log the checkout options
      logger.debug('Cashfree Checkout Options:', checkoutOptions);
      logger.debug('Payment Session ID:', orderData.payment_session_id);
      logger.debug('Payment Session ID length:', orderData.payment_session_id?.length);
      logger.debug('Cashfree instance:', cashfree);

      // Open Cashfree checkout
      cashfree.checkout(checkoutOptions).then(function(result: any) {
        if (result.error) {
          logger.error('Payment failed:', result.error);
          addToast({
            type: 'error',
            title: 'Payment Failed',
            message: result.error.message || 'Payment could not be processed',
          });
          setIsProcessing(false);
        } else if (result.redirect) {
          // Payment successful, user will be redirected
          logger.debug('Payment successful, redirecting...');
          onPaymentSuccess({
            orderId: orderData.order_id,
            paymentSessionId: orderData.payment_session_id,
            amount: finalAmount,
            planTitle: plan.title,
          });
        }
      });

    } catch (error: any) {
      logger.error('Cashfree payment error:', error);
      if (error.response?.status === 401) {
        const returnUrl = encodeURIComponent(window.location.pathname + window.location.search);
        router.push(`/login?redirect=${returnUrl}`);
        return;
      }
      addToast({
        type: 'error',
        title: 'Payment Error',
        message: error.response?.data?.message || error.message || 'Failed to initiate payment',
      });
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <Card className="shadow-lg">
        <CardHeader className="text-center bg-gradient-to-r from-green-600 to-blue-600 text-white rounded-t-lg">
          <CreditCard className="h-8 w-8 mx-auto mb-2" />
          <CardTitle className="text-xl">Secure Payment</CardTitle>
          <p className="text-green-100 text-sm">{plan.title}</p>
        </CardHeader>
        
        <CardContent className="p-6 space-y-6">
          {/* Plan Details */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="flex justify-between items-center mb-2">
              <span className="font-medium">{plan.points === 0 ? 'Plan:' : 'Points:'}</span>
              <span className="text-blue-600 font-bold">{plan.points === 0 ? plan.title : plan.points.toLocaleString()}</span>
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

          {/* Payment Methods */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-medium text-gray-800 mb-3">Available Payment Methods:</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex items-center space-x-2">
                <CreditCard className="h-4 w-4 text-blue-600" />
                <span>Credit Card</span>
              </div>
              <div className="flex items-center space-x-2">
                <CreditCard className="h-4 w-4 text-green-600" />
                <span>Debit Card</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-4 h-4 bg-orange-500 rounded text-white text-xs flex items-center justify-center font-bold">₹</span>
                <span>Net Banking</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-4 h-4 bg-purple-500 rounded text-white text-xs flex items-center justify-center font-bold">U</span>
                <span>UPI</span>
              </div>
            </div>
          </div>

          {/* Security Info */}
          <div className="flex items-center space-x-2 text-sm text-gray-600 bg-green-50 p-3 rounded-lg">
            <Shield className="h-4 w-4 text-green-600" />
            <span>Secured by Cashfree • SSL Encrypted</span>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col space-y-3">
            <Button 
              onClick={handlePayWithCashfree}
              disabled={isProcessing}
              className="w-full bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white py-3 text-lg font-semibold"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="h-5 w-5 mr-2" />
                  Pay ₹{finalAmount.toFixed(2)}
                </>
              )}
            </Button>
            
            <Button 
              variant="outline" 
              onClick={onCancel}
              disabled={isProcessing}
              className="w-full"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Cancel
            </Button>
          </div>

          {/* Important Note */}
          <div className="text-xs text-gray-500 text-center">
            <p>You will be redirected to Cashfree's secure payment page to complete your transaction.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
