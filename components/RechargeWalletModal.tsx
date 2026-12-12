import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { FiX, FiCreditCard, FiZap } from 'react-icons/fi';
import { useWallet } from '@/hooks/useWallet';
import { toast } from 'react-hot-toast';

interface RechargeWalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRechargeComplete?: () => void;
  minimumPoints?: number;
  title?: string;
  description?: string;
}

interface PointPlan {
  id: number;
  points: number;
  price: number;
  currency: string;
  discount_percentage?: number;
  is_popular?: boolean;
  description?: string;
}

export default function RechargeWalletModal({
  isOpen,
  onClose,
  onRechargeComplete,
  minimumPoints = 0,
  title = "Recharge Your Wallet",
  description = "Choose a plan to add points to your wallet"
}: RechargeWalletModalProps) {
  const [selectedPlan, setSelectedPlan] = useState<PointPlan | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pointPlans, setPointPlans] = useState<PointPlan[]>([]);
  const [customPoints, setCustomPoints] = useState<string>('');
  const [showCustomInput, setShowCustomInput] = useState(false);

  const { data: walletData, purchasePoints, isPurchasing, refetch } = useWallet();

  // Default point plans (fallback if API doesn't provide them)
  const defaultPlans: PointPlan[] = [
    { id: 1, points: 100, price: 10, currency: 'USD', description: 'Starter Pack' },
    { id: 2, points: 500, price: 45, currency: 'USD', discount_percentage: 10, description: 'Popular Choice', is_popular: true },
    { id: 3, points: 1000, price: 85, currency: 'USD', discount_percentage: 15, description: 'Best Value' },
    { id: 4, points: 2500, price: 200, currency: 'USD', discount_percentage: 20, description: 'Premium Pack' },
  ];

  useEffect(() => {
    if (isOpen) {
      // For now, use default plans. In a real implementation, you'd fetch from API
      setPointPlans(defaultPlans);
      
      // If we have a minimum points requirement, suggest a plan
      if (minimumPoints > 0) {
        const suggestedPlan = defaultPlans.find(plan => plan.points >= minimumPoints) || defaultPlans[0];
        setSelectedPlan(suggestedPlan);
      }
    }
  }, [isOpen, minimumPoints]);

  const handlePlanSelect = (plan: PointPlan) => {
    setSelectedPlan(plan);
    setShowCustomInput(false);
    setCustomPoints('');
  };

  const handleCustomPointsSelect = () => {
    setShowCustomInput(true);
    setSelectedPlan(null);
  };

  const getCustomPlan = (): PointPlan | null => {
    const points = parseInt(customPoints);
    if (isNaN(points) || points <= 0) return null;
    
    // Simple pricing: $0.10 per point for custom amounts
    const price = Math.ceil(points * 0.10);
    
    return {
      id: -1,
      points,
      price,
      currency: 'USD',
      description: 'Custom Amount'
    };
  };

  const handleRecharge = async () => {
    let planToUse = selectedPlan;
    
    if (showCustomInput) {
      planToUse = getCustomPlan();
      if (!planToUse) {
        toast.error('Please enter a valid number of points');
        return;
      }
    }

    if (!planToUse) {
      toast.error('Please select a plan');
      return;
    }

    setIsProcessing(true);

    try {
      // In a real implementation, this would integrate with a payment processor
      // For demo purposes, we'll simulate a successful purchase
      await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate API call

      // Call the purchase API (this would normally handle payment processing)
      await purchasePoints({
        points: planToUse.points,
        payment_method: 'demo', // In real app: 'stripe', 'paypal', etc.
        payment_data: {
          plan_id: planToUse.id,
          amount: planToUse.price,
          currency: planToUse.currency
        }
      });

      toast.success(`Successfully added ${planToUse.points} points to your wallet!`, {
        duration: 4000,
        icon: '⚡'
      });

      // Refresh wallet data
      await refetch();

      // Call completion callback
      if (onRechargeComplete) {
        onRechargeComplete();
      }

      // Close modal
      onClose();
    } catch (error: any) {
      logger.error('Recharge failed:', error);
      toast.error(error.message || 'Failed to recharge wallet. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  const activePlan = showCustomInput ? getCustomPlan() : selectedPlan;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={onClose}></div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full sm:p-6">
          <div className="absolute top-0 right-0 pt-4 pr-4">
            <button
              type="button"
              className="bg-white rounded-md text-gray-400 hover:text-gray-600 focus:outline-none"
              onClick={onClose}
            >
              <span className="sr-only">Close</span>
              <FiX className="h-6 w-6" />
            </button>
          </div>

          <div className="sm:flex sm:items-start">
            <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 sm:mx-0 sm:h-10 sm:w-10">
              <FiZap className="h-6 w-6 text-blue-600" />
            </div>
            <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
              <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                ⚡ {title}
              </h3>
              <div className="mt-2">
                <p className="text-sm text-gray-500 mb-4">
                  {description}
                </p>

                {/* Current Balance */}
                <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Current Balance:</span>
                    <span className="text-lg font-bold text-blue-600">
                      {walletData?.balance || 0} points
                    </span>
                  </div>
                  {minimumPoints > 0 && (
                    <div className="mt-2 text-sm text-orange-600">
                      You need at least {minimumPoints} points for this action
                    </div>
                  )}
                </div>

                {/* Point Plans */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  {pointPlans.map((plan) => (
                    <button
                      key={plan.id}
                      onClick={() => handlePlanSelect(plan)}
                      className={`relative p-4 rounded-lg border-2 transition-all ${
                        selectedPlan?.id === plan.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {plan.is_popular && (
                        <div className="absolute -top-2 left-1/2 transform -translate-x-1/2">
                          <span className="bg-orange-500 text-white text-xs px-2 py-1 rounded-full">
                            Popular
                          </span>
                        </div>
                      )}
                      <div className="text-center">
                        <div className="text-lg font-bold text-gray-900">
                          {plan.points} points
                        </div>
                        <div className="text-sm text-gray-500 mb-2">
                          {plan.description}
                        </div>
                        <div className="text-xl font-bold text-blue-600">
                          ${plan.price}
                        </div>
                        {plan.discount_percentage && (
                          <div className="text-xs text-green-600">
                            Save {plan.discount_percentage}%
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Custom Amount Option */}
                <button
                  onClick={handleCustomPointsSelect}
                  className={`w-full p-3 rounded-lg border-2 transition-all mb-4 ${
                    showCustomInput
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-center">
                    <div className="text-sm font-medium text-gray-700">
                      Custom Amount
                    </div>
                    <div className="text-xs text-gray-500">
                      Enter your own point amount
                    </div>
                  </div>
                </button>

                {showCustomInput && (
                  <div className="mb-4">
                    <input
                      type="number"
                      value={customPoints}
                      onChange={(e) => setCustomPoints(e.target.value)}
                      placeholder="Enter points amount"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      min="1"
                    />
                    {customPoints && getCustomPlan() && (
                      <div className="mt-2 text-sm text-gray-600 text-center">
                        Total: ${getCustomPlan()?.price}
                      </div>
                    )}
                  </div>
                )}

                {/* Payment Summary */}
                {activePlan && (
                  <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">
                        You'll receive:
                      </span>
                      <span className="text-lg font-bold text-blue-600">
                        {activePlan.points} points
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-sm font-medium text-gray-700">
                        Total cost:
                      </span>
                      <span className="text-lg font-bold text-green-600">
                        ${activePlan.price}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
            <button
              type="button"
              onClick={handleRecharge}
              disabled={!activePlan || isProcessing || isPurchasing}
              className={`w-full inline-flex justify-center items-center rounded-md border border-transparent shadow-sm px-4 py-2 text-base font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm ${
                activePlan && !isProcessing && !isPurchasing
                  ? 'bg-blue-600 hover:bg-blue-700'
                  : 'bg-gray-400 cursor-not-allowed'
              }`}
            >
              {isProcessing || isPurchasing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Processing...
                </>
              ) : (
                <>
                  <FiCreditCard className="mr-2" />
                  Recharge Wallet
                </>
              )}
            </button>
            <button
              type="button"
              className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:w-auto sm:text-sm"
              onClick={onClose}
              disabled={isProcessing || isPurchasing}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
