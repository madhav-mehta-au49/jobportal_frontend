import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  CreditCard, 
  Zap, 
  Star, 
  Gift, 
  Loader2, 
  AlertCircle,
  CheckCircle2,
  TrendingUp
} from 'lucide-react';
import { cn } from '@/lib/utils';
import api from '@/app/services/api';

interface PointPlan {
  id: number;
  title: string;
  points: number;
  price: string;
  currency: string;
  country_code: string;
  description: string;
  bonus_points: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface RechargeModalProps {
  isOpen: boolean;
  onClose: () => void;
  getPreviewForPoints?: (amount: number) => Promise<{ cost: number; bonus?: number }>;
  selectedPlan?: PointPlan | null;
  onPaymentRedirect?: (plan: { id: number; title: string; points: number; price: number; bonus_points: number }) => void;
}

const QUICK_AMOUNTS = [100, 500, 1000, 2500, 5000];

const RechargeModal: React.FC<RechargeModalProps> = ({ 
  isOpen, 
  onClose, 
  getPreviewForPoints,
  selectedPlan,
  onPaymentRedirect
}) => {
  const [amount, setAmount] = useState<number>(100);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [preview, setPreview] = useState<{ cost: number; bonus?: number } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [error, setError] = useState<string>('');
  const [pointPlans, setPointPlans] = useState<PointPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(false);

  // Fetch point plans from API
  useEffect(() => {
    const fetchPointPlans = async () => {
      if (!isOpen) return;
      
      setPlansLoading(true);
      try {
        const response = await api.get('/wallet/point-plans');
        if (response.data.success && response.data.data.plans) {
          setPointPlans(response.data.data.plans);
        }
      } catch (error) {
        // Silently handle error - user will see loading state
        setPointPlans([]);
      } finally {
        setPlansLoading(false);
      }
    };

    fetchPointPlans();
  }, [isOpen]);

  // Auto-select the plan that was passed as a prop
  useEffect(() => {
    if (selectedPlan && isOpen) {
      setSelectedPlanId(selectedPlan.id);
      setAmount(selectedPlan.points);
    }
  }, [selectedPlan, isOpen]);

  // Calculate cost based on point plans or rate
  const calculateCostAndBonus = useCallback((points: number) => {
    // Check if points match any plan
    const matchingPlan = pointPlans.find(plan => plan.points === points);
    
    if (matchingPlan) {
      // Special handling for the 1 rupee test plan
      const isTestPlan = matchingPlan.title && matchingPlan.title.toLowerCase().includes('test');
      const priceIs1 = parseFloat(matchingPlan.price) === 1;
      
      if (isTestPlan && priceIs1) {
        return {
          cost: 1, // Force ₹1 for test plan
          bonus: matchingPlan.bonus_points
        };
      }
      
      const baseCost = typeof matchingPlan.price === 'string' ? parseFloat(matchingPlan.price) : matchingPlan.price;
      
      // Note: GST will be calculated at payment page based on user's billing address
      return {
        cost: baseCost, // Base cost without GST - GST added at payment page
        bonus: matchingPlan.bonus_points
      };
    }
    
    // For custom amounts, calculate based on tiered pricing matching our plans
    let baseRate = 1; // Default rate (₹1/point)
    let bonus = 0;
    
    // Tiered pricing strategy (matching exact plan pricing)
    if (points >= 5000) {
      baseRate = 0.8; // Match Enterprise Pack rate (₹4000/5000)
      bonus = Math.floor(points * 0.20); // 20% bonus (match Enterprise Pack)
    } else if (points >= 2500) {
      baseRate = 0.85; // Match Professional Pack rate (₹2125/2500)
      bonus = Math.floor(points * 0.20); // 20% bonus (match Professional Pack)
    } else if (points >= 1000) {
      baseRate = 0.9; // Match Premium Pack rate (₹900/1000)
      bonus = Math.floor(points * 0.15); // 15% bonus (match Premium Pack)
    } else if (points >= 500) {
      baseRate = 0.95; // Match Popular Pack rate (₹475/500)
      bonus = Math.floor(points * 0.1); // 10% bonus (match Popular Pack)
    } else if (points >= 100) {
      baseRate = 0.95; // Match Starter Pack rate (₹95/100)
      bonus = Math.floor(points * 0.05); // 5% bonus (match Starter Pack)
    } else {
      // For amounts less than 100, use standard ₹1/point rate with no bonus
      baseRate = 1;
      bonus = 0;
    }
    
    const calculatedCost = points * baseRate;
    
    // Note: GST will be calculated at payment page based on user's billing address
    return {
      cost: calculatedCost, // Base cost without GST - GST added at payment page
      bonus
    };
  }, [pointPlans]);

  // Get preview for selected amount
  useEffect(() => {
    const fetchPreview = async () => {
      if (amount > 0) {
        setPreviewLoading(true);
        setError('');
        try {
          // Always use our local calculation first for better performance and consistency
          const result = calculateCostAndBonus(amount);
          setPreview(result);
          
          // Only use API call as backup if local calculation fails
          if (!result || result.cost === undefined) {
            if (getPreviewForPoints) {
              const apiResult = await getPreviewForPoints(amount);
              setPreview(apiResult);
            }
          }
        } catch (err) {
          // Silently handle calculation errors, fallback to API
          try {
            // Fallback to API if local calculation fails
            if (getPreviewForPoints) {
              const result = await getPreviewForPoints(amount);
              setPreview(result);
            } else {
              setError('Unable to get pricing preview');
            }
          } catch (apiErr) {
            // Silently handle API errors in production
            setError('Unable to get pricing preview');
          }
        } finally {
          setPreviewLoading(false);
        }
      }
    };

    const debounceTimer = setTimeout(fetchPreview, 300);
    return () => clearTimeout(debounceTimer);
  }, [amount, getPreviewForPoints, calculateCostAndBonus]);

  const handleAmountChange = (newAmount: number, planId?: number) => {
    setAmount(newAmount);
    setCustomAmount('');
    
    // If no planId provided, try to find matching plan by points
    if (!planId) {
      const matchingPlan = pointPlans.find(plan => plan.points === newAmount);
      setSelectedPlanId(matchingPlan?.id || null);
    } else {
      setSelectedPlanId(planId);
    }
    
    setError('');
  };

  const handleCustomAmountChange = (value: string) => {
    setCustomAmount(value);
    const numValue = parseInt(value);
    if (!isNaN(numValue) && numValue > 0) {
      setAmount(numValue);
      setSelectedPlanId(null);
    }
    setError('');
  };

  const handleRecharge = async () => {
    if (amount <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    // Always redirect to payment page for proper billing integration
    if (!onPaymentRedirect) {
      setError('Payment system not available');
      return;
    }

    // Check if we have a matching plan first
    const planToUse = selectedPlan || pointPlans.find(p => p.id === selectedPlanId);
    
    if (planToUse) {
      // Use the actual plan data
      const planData = {
        id: planToUse.id,
        title: planToUse.title,
        points: amount,
        price: cost,
        bonus_points: preview?.bonus || 0
      };
      onPaymentRedirect(planData);
      onClose();
      return;
    } else {
      // For custom amounts, create a virtual plan data structure
      const customPlanData = {
        id: 999, // Virtual ID for custom amounts
        title: `Custom ${amount.toLocaleString()} Points`,
        points: amount,
        price: cost,
        bonus_points: preview?.bonus || 0
      };
      onPaymentRedirect(customPlanData);
      onClose();
      return;
    }
  };

  const totalPoints = preview ? amount + (preview.bonus || 0) : amount;
  const cost = preview?.cost || calculateCostAndBonus(amount).cost;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] w-[95vw] sm:w-full overflow-y-auto bg-white border border-gray-200 shadow-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2 text-lg sm:text-xl">
            <div className="bg-gradient-to-r from-teal-500 to-blue-500 p-2 rounded-lg">
              <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
            </div>
            <span>Recharge Your Wallet</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 sm:space-y-6 py-2 sm:py-4">
          {/* Quick Amount Selection */}
          <div>
            <Label className="text-sm font-medium text-gray-700 mb-3 block">
              Quick Select
            </Label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {QUICK_AMOUNTS.map((quickAmount) => (
                <Button
                  key={quickAmount}
                  variant={amount === quickAmount && !selectedPlanId ? "default" : "outline"}
                  className={cn(
                    "h-10 sm:h-12 text-xs sm:text-sm",
                    amount === quickAmount && !selectedPlanId 
                      ? "bg-teal-600 hover:bg-teal-700 text-white" 
                      : "hover:bg-teal-50 hover:border-teal-300"
                  )}
                  onClick={() => handleAmountChange(quickAmount)}
                >
                  {quickAmount.toLocaleString()}
                </Button>
              ))}
            </div>
          </div>

          {/* Point Plans */}
          <div>
            <Label className="text-sm font-medium text-gray-700 mb-3 block">
              Recommended Plans
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {plansLoading ? (
                <div className="col-span-1 sm:col-span-2 flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
                </div>
              ) : (
                pointPlans.map((plan) => (
                <Card 
                  key={plan.id}
                  className={cn(
                    "cursor-pointer transition-all duration-200 hover:shadow-md border-2",
                    selectedPlanId === plan.id 
                      ? "border-teal-500 bg-teal-50" 
                      : "border-gray-200 hover:border-teal-300"
                  )}
                  onClick={() => handleAmountChange(plan.points, plan.id)}
                >
                  <CardContent className="p-3 sm:p-4 relative">
                    {plan.title === 'Popular Pack' && (
                      <Badge className="absolute -top-2 left-3 sm:left-4 bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs">
                        <Star className="h-3 w-3 mr-1" />
                        <span className="hidden sm:inline">Most Popular</span>
                        <span className="sm:hidden">Popular</span>
                      </Badge>
                    )}
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start mb-2 space-y-2 sm:space-y-0">
                      <div className="flex-1">
                        <h3 className="font-semibold text-base sm:text-lg text-gray-900">
                          {plan.points.toLocaleString()} Points
                        </h3>
                        <p className="text-xs sm:text-sm text-gray-600 line-clamp-2">{plan.description}</p>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="font-bold text-base sm:text-lg text-teal-600">
                          ₹{parseFloat(plan.price).toLocaleString()}
                        </p>
                        {plan.bonus_points > 0 && (
                          <div className="flex items-center text-xs text-green-600">
                            <Gift className="h-3 w-3 mr-1" />
                            +{plan.bonus_points} bonus
                          </div>
                        )}
                      </div>
                    </div>
                    {plan.bonus_points > 0 && (
                      <div className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full inline-block">
                        Total: {(plan.points + plan.bonus_points).toLocaleString()} points
                      </div>
                    )}
                  </CardContent>
                </Card>
                ))
              )}
            </div>
          </div>

          {/* Custom Amount */}
          <div>
            <Label htmlFor="custom-amount" className="text-sm font-medium text-gray-700 mb-2 block">
              Custom Amount
            </Label>
            <Input
              id="custom-amount"
              type="number"
              placeholder="Enter custom amount"
              value={customAmount}
              onChange={(e) => handleCustomAmountChange(e.target.value)}
              min="1"
              className="w-full"
            />
          </div>

          {/* Preview */}
          {amount > 0 && (
            <Card className="bg-gradient-to-r from-teal-50 to-blue-50 border-teal-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-900 flex items-center">
                    <TrendingUp className="h-4 w-4 mr-2 text-teal-600" />
                    Purchase Summary
                  </h3>
                  {previewLoading && (
                    <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                  )}
                </div>
                
                {selectedPlan && (
                  <div className="mb-3 p-2 bg-teal-100 rounded-md">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-teal-800">Selected Plan:</span>
                      <span className="text-sm font-semibold text-teal-900">{selectedPlan.title}</span>
                    </div>
                  </div>
                )}
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Base Points:</span>
                    <span className="font-medium">{amount.toLocaleString()} points</span>
                  </div>
                  {preview?.bonus && preview.bonus > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Bonus Points:</span>
                      <span className="font-medium">+{preview.bonus.toLocaleString()} points</span>
                    </div>
                  )}
                  <hr className="border-gray-200" />
                  <div className="flex justify-between font-semibold text-lg">
                    <span>Total Points:</span>
                    <span className="text-teal-600">{totalPoints.toLocaleString()} points</span>
                  </div>
                  <div className="flex justify-between font-semibold text-lg">
                    <span>Total Cost:</span>
                    <span className="text-gray-900">₹{cost.toFixed(2)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Error Display */}
          {error && (
            <div className="flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded-lg">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3 pt-4">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1 order-2 sm:order-1"
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleRecharge}
              disabled={isLoading || amount <= 0}
              className="flex-1 bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-700 hover:to-blue-700 text-white order-1 sm:order-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">Proceed to Payment</span>
                  <span className="sm:hidden">Pay Now</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RechargeModal;