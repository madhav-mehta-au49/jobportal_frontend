import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Star, 
  Gift, 
  Zap, 
  TrendingUp, 
  Users, 
  Crown,
  Sparkles,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import api from '@/app/services/api';

export interface PointPlan {
  id: number;
  title: string;
  points: number;
  price: string;
  currency: string;
  country_code: string;
  is_active: boolean;
  description: string;
  bonus_points: number;
  created_at: string;
  updated_at: string;
}

interface PointPlansProps {
  onSelectPlan: (plan: PointPlan) => void;
  className?: string;
}

const PointPlans: React.FC<PointPlansProps> = ({ onSelectPlan, className }) => {
  const [selectedPlan, setSelectedPlan] = useState<number | null>(null);
  const [pointPlans, setPointPlans] = useState<PointPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(false);

  // Fetch point plans from API
  useEffect(() => {
    const fetchPointPlans = async () => {
      setPlansLoading(true);
      try {
        const response = await api.get('/wallet/point-plans');
        if (response.data.success && response.data.data.plans) {
          setPointPlans(response.data.data.plans);
        }
      } catch (error) {
        logger.error('Error fetching point plans:', error);
        // Set empty array on error - let user know plans couldn't be loaded
        setPointPlans([]);
      } finally {
        setPlansLoading(false);
      }
    };

    fetchPointPlans();
  }, []);

  const handleSelectPlan = (plan: PointPlan) => {
    setSelectedPlan(plan.id);
    onSelectPlan(plan);
  };

  const getPlanIcon = (title: string) => {
    switch (title) {
      case 'Starter Pack':
        return <Zap className="h-6 w-6" />;
      case 'Popular Pack':
        return <Star className="h-6 w-6" />;
      case 'Premium Pack':
        return <Users className="h-6 w-6" />;
      case 'Professional Pack':
        return <Crown className="h-6 w-6" />;
      default:
        return <Sparkles className="h-6 w-6" />;
    }
  };

  const getPlanColor = (title: string) => {
    switch (title) {
      case 'Starter Pack':
        return 'from-gray-500 to-gray-600';
      case 'Popular Pack':
        return 'from-orange-500 to-red-500';
      case 'Premium Pack':
        return 'from-teal-500 to-blue-500';
      case 'Professional Pack':
        return 'from-purple-500 to-indigo-600';
      default:
        return 'from-blue-500 to-purple-600';
    }
  };

  return (
    <div className={cn("space-y-4 sm:space-y-6", className)}>
      <div className="text-center">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">Choose Your Plan</h2>
        <p className="text-gray-600 text-sm sm:text-base">Select the perfect point package for your job search needs</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
        {plansLoading ? (
          <div className="col-span-1 md:col-span-2 xl:col-span-4 flex justify-center py-8 sm:py-12">
            <Loader2 className="h-6 w-6 sm:h-8 sm:w-8 animate-spin text-teal-600" />
          </div>
        ) : (
          pointPlans.map((plan) => {
            const totalPoints = plan.points + plan.bonus_points;
            
            return (
              <Card 
                key={plan.id}
                className={cn(
                  "relative cursor-pointer transition-all duration-300 hover:shadow-xl border-2",
                  selectedPlan === plan.id 
                    ? "border-teal-500 shadow-lg transform -translate-y-1" 
                    : "border-gray-200 hover:border-teal-300",
                  plan.title === 'Popular Pack' && "ring-4 ring-orange-100"
                )}
                onClick={() => handleSelectPlan(plan)}
              >
                {plan.title === 'Popular Pack' && (
                  <div className="absolute -top-3 sm:-top-4 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-2 sm:px-4 py-1 text-xs sm:text-sm font-semibold">
                      <Sparkles className="h-3 w-3 mr-1" />
                      <span className="hidden sm:inline">Most Popular</span>
                      <span className="sm:hidden">Popular</span>
                    </Badge>
                  </div>
                )}

                <CardHeader className="text-center pb-4 p-4 sm:p-6">
                  <div className={`mx-auto w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-r ${getPlanColor(plan.title)} rounded-full flex items-center justify-center text-white mb-3`}>
                    {getPlanIcon(plan.title)}
                  </div>
                  <CardTitle className="text-base sm:text-lg font-bold text-gray-900 leading-tight">{plan.title}</CardTitle>
                  <p className="text-xs text-gray-600 mt-2 line-clamp-2">{plan.description}</p>
                </CardHeader>

                <CardContent className="space-y-4 p-4 sm:p-6 pt-0">
                {/* Pricing */}
                <div className="text-center">
                  <div className="text-xl sm:text-2xl font-bold text-gray-900">
                    ₹{parseFloat(plan.price).toLocaleString()}
                  </div>
                  {plan.bonus_points > 0 && (
                    <div className="text-xs text-green-600 font-medium mt-1">
                      +{plan.bonus_points} bonus points included
                    </div>
                  )}
                </div>

                {/* Points */}
                <div className="bg-gray-50 rounded-lg p-3 text-center">
                  <div className="text-lg sm:text-xl font-bold text-teal-600 mb-1">
                    {plan.points.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-600 mb-2">Base Points</div>
                  
                  {plan.bonus_points > 0 && (
                    <>
                      <div className="flex items-center justify-center text-green-600 text-xs font-medium mb-2">
                        <Gift className="h-3 w-3 mr-1" />
                        +{plan.bonus_points.toLocaleString()} Bonus
                      </div>
                      <div className="text-sm sm:text-base font-semibold text-gray-900">
                        Total: {totalPoints.toLocaleString()} points
                      </div>
                    </>
                  )}
                </div>

                {/* Features */}
                <div className="space-y-2">
                  <div className="flex items-center text-xs text-gray-600">
                    <CheckCircle2 className="h-3 w-3 text-green-500 mr-2 flex-shrink-0" />
                    <span>Job applications</span>
                  </div>
                  <div className="flex items-center text-xs text-gray-600">
                    <CheckCircle2 className="h-3 w-3 text-green-500 mr-2 flex-shrink-0" />
                    <span>Profile visibility boost</span>
                  </div>
                  <div className="flex items-center text-xs text-gray-600">
                    <CheckCircle2 className="h-3 w-3 text-green-500 mr-2 flex-shrink-0" />
                    <span>Premium features access</span>
                  </div>
                </div>

                {/* Action Button */}
                <Button
                  className={cn(
                    "w-full mt-4 transition-all duration-200 text-sm py-2",
                    plan.title === 'Popular Pack'
                      ? "bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white"
                      : "bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-700 hover:to-blue-700 text-white"
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectPlan(plan);
                  }}
                >
                  {selectedPlan === plan.id ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      <span>Selected</span>
                    </>
                  ) : (
                    <>
                      <TrendingUp className="h-4 w-4 mr-2" />
                      <span>Choose Plan</span>
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })
        )}
      </div>

      {/* Value Proposition */}
      <div className="bg-gradient-to-r from-teal-50 to-blue-50 rounded-lg p-4 sm:p-6 border border-teal-200">
        <div className="text-center">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">Why Choose Our Point System?</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-4 mt-6 sm:mt-4">
            <div className="text-center">
              <div className="bg-teal-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                <Zap className="h-6 w-6 text-teal-600" />
              </div>
              <h4 className="font-medium text-gray-900 text-sm sm:text-base mb-1">Instant Access</h4>
              <p className="text-xs sm:text-sm text-gray-600">Points are added immediately after purchase</p>
            </div>
            <div className="text-center">
              <div className="bg-blue-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                <Gift className="h-6 w-6 text-blue-600" />
              </div>
              <h4 className="font-medium text-gray-900 text-sm sm:text-base mb-1">Bonus Points</h4>
              <p className="text-xs sm:text-sm text-gray-600">Get extra points with larger packages</p>
            </div>
            <div className="text-center">
              <div className="bg-purple-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                <Star className="h-6 w-6 text-purple-600" />
              </div>
              <h4 className="font-medium text-gray-900 text-sm sm:text-base mb-1">Best Value</h4>
              <p className="text-xs sm:text-sm text-gray-600">Save more with higher-tier plans</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PointPlans;