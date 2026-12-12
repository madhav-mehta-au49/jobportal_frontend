'use client';

import { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAnalytics, usePageTracking, trackFBInitiateCheckout, trackFBAddToWishlist } from '@/app/lib/analytics';
import { 
  Wallet, 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  CreditCard,
  History,
  Award,
  Eye,
  UserPlus,
  AlertCircle,
  LogIn,
  ShoppingBag,
  RefreshCw,
  Loader2,
  Briefcase,
  Zap,
  Star,
  Crown,
  MapPin
} from 'lucide-react';
import { useWallet } from '@/hooks/useWallet';
import { useEmployerWallet } from '@/hooks/useEmployerWallet';
import { useToast } from '@/app/components/Toast';
import { useAuth } from '@/app/contexts/AuthContext';
import WalletBalance from '@/components/wallet/WalletBalance';
import WalletHistory from '@/components/wallet/WalletHistory';
import RechargeModal from '@/components/wallet/RechargeModal';
import PointPlans from '@/components/wallet/PointPlans';
import api from '@/app/services/api';
import Header from '../web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';

export default function WalletPage() {
  const router = useRouter();
  const { addToast } = useToast();
  const { trackEvent } = useAnalytics();
  const { user: authUser, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  
  const [showRechargeModal, setShowRechargeModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<any | null>(null);
  const [pointPlans, setPointPlans] = useState<any[]>([]);
  
  const { data: walletData, isLoading: walletLoading, error: walletError, refetch } = useWallet();
  const { 
    isEmployer, 
    getEmployerSpendingOptions, 
    spendPoints: employerSpendPoints,
    canAfford: employerCanAfford 
  } = useEmployerWallet();

  // Check authentication status using AuthContext
  useEffect(() => {
    // Wait for auth to load
    if (isAuthLoading) return;

    logger.debug('Auth check:', { 
      isAuthenticated, 
      authUserRole: authUser?.role 
    });
    
    if (!isAuthenticated || !authUser) {
      addToast({
        type: 'warning',
        title: 'Authentication Required',
        message: 'Please log in to access your wallet.',
        duration: 5000
      });
    }
  }, [isAuthenticated, isAuthLoading, authUser, addToast]);

  // Page tracking 
  usePageTracking();

  // Fetch point plans
  useEffect(() => {
    const fetchPointPlans = async () => {
      try {
        logger.debug('=== WALLET PAGE FETCHING POINT PLANS ===');
        logger.debug('isAuthenticated:', isAuthenticated);
        logger.debug('API URL:', process.env.NEXT_PUBLIC_API_URL);
        
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/wallet/point-plans`, {
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
          },
        });
        
        logger.debug('Wallet page API response status:', response.status);
        const data: any = await response.json();
        logger.debug('Wallet page API response data:', data);
        
        if (data.success && data.data.plans) {
          logger.debug('Setting point plans in wallet page:', data.data.plans);
          setPointPlans(data.data.plans);
        } else {
          logger.debug('Failed to get plans or no plans in response');
        }
      } catch (error) {
        logger.error('Error fetching point plans in wallet page:', error);
      }
    };

    logger.debug('=== WALLET PAGE useEffect TRIGGERED ===');
    logger.debug('isAuthenticated:', isAuthenticated);
    logger.debug('isAuthLoading:', isAuthLoading);
    
    // Only fetch if authenticated and not checking auth
    if (isAuthenticated && !isAuthLoading) {
      fetchPointPlans();
    } else {
      logger.debug('Skipping point plans fetch:', { isAuthenticated, isAuthLoading });
    }
  }, [isAuthenticated, isAuthLoading]);

  // Handle wallet errors and track wallet balance viewing
  useEffect(() => {
    if (walletError) {
      logger.error('Wallet error:', walletError);
      addToast({
        type: 'error',
        title: 'Wallet Error',
        message: walletError.message || 'Failed to load wallet data',
        duration: 7000
      });
    } else if (walletData && !walletLoading) {
      // Track wallet balance viewed when data loads successfully
      trackEvent('wallet_balance_viewed', {
        balance: walletData.balance,
        transaction_count: walletData.transactions?.length || 0,
        user_role: authUser?.role
      });
    }
  }, [walletError, walletData, walletLoading, addToast, trackEvent, authUser?.role]);

  // Get earning opportunities based on user role
  const getEarningOpportunities = () => {
    if (authUser?.role === 'employer') {
      // No earning opportunities for employers at this time
      return [];
    }

    // Candidate earning opportunities
    return [
      {
        id: 'profile_completion',
        title: 'Complete Your Profile',
        description: 'Fill out all sections of your profile to earn bonus points',
        points: 50,
        icon: Award,
        actionText: 'Complete Profile',
        color: 'bg-gradient-to-r from-teal-500 to-teal-600'
      },
      {
        id: 'referral',
        title: 'Refer a Friend',
        description: 'Invite friends to join and earn points when they sign up',
        points: 100,
        icon: UserPlus,
        actionText: 'Send Invitation',
        color: 'bg-gradient-to-r from-blue-500 to-blue-600'
      },
      {
        id: 'job_application',
        title: 'Apply to Jobs',
        description: 'Earn points for each job application you submit',
        points: 25,
        icon: TrendingUp,
        actionText: 'Browse Jobs',
        color: 'bg-gradient-to-r from-green-500 to-green-600'
      }
    ];
  };

  const earningOpportunities = getEarningOpportunities();

  // Get spending opportunities based on user role
  const getSpendingOpportunities = () => {
    if (authUser?.role === 'employer') {
      return getEmployerSpendingOptions().map(option => ({
        id: option.id,
        title: option.title,
        description: option.description,
        points: option.points,
        icon: option.icon,
        actionText: option.actionText,
        color: option.color,
        event: option.event,
        context: option.context
      }));
    }

    // Candidate spending opportunities (free access as per requirements)
    return [
      {
        id: 'job_application',
        title: 'Apply to Premium Jobs',
        description: 'Apply to exclusive job opportunities - Now FREE for all candidates!',
        points: 0,
        icon: Briefcase,
        actionText: 'Apply Now',
        color: 'bg-gradient-to-r from-green-500 to-green-600',
        event: 'job_application'
      },
      {
        id: 'profile_boost',
        title: 'Boost Your Profile',
        description: 'Increase your profile visibility - Now FREE for all candidates!',
        points: 0,
        icon: Eye,
        actionText: 'Boost Profile',
        color: 'bg-gradient-to-r from-purple-500 to-purple-600',
        event: 'profile_boost'
      },
      {
        id: 'resume_review',
        title: 'Professional Resume Review',
        description: 'Get expert feedback - Now FREE for all candidates!',
        points: 0,
        icon: Award,
        actionText: 'Get Review',
        color: 'bg-gradient-to-r from-orange-500 to-orange-600',
        event: 'resume_review'
      },
      {
        id: 'interview_prep',
        title: 'Interview Preparation',
        description: 'Access premium interview questions - Now FREE for all candidates!',
        points: 0,
        icon: UserPlus,
        actionText: 'Start Prep',
        color: 'bg-gradient-to-r from-indigo-500 to-indigo-600',
        event: 'interview_prep'
      },
      {
        id: 'job_alerts',
        title: 'Premium Job Alerts',
        description: 'Get instant notifications - Now FREE for all candidates!',
        points: 0,
        icon: AlertCircle,
        actionText: 'Subscribe',
        color: 'bg-gradient-to-r from-pink-500 to-pink-600',
        event: 'job_alerts'
      },
      {
        id: 'priority_support',
        title: 'Priority Support',
        description: 'Get priority customer support - Now FREE for all candidates!',
        points: 0,
        icon: CreditCard,
        actionText: 'Activate',
        color: 'bg-gradient-to-r from-cyan-500 to-cyan-600',
        event: 'priority_support'
      }
    ];
  };

  const spendingOpportunities = getSpendingOpportunities();

  const handleEarnPoints = async (opportunityId: string) => {
    switch (opportunityId) {
      case 'profile_completion':
        try {
          // Check user's profile status using AuthContext
          if (!isAuthenticated || !authUser) {
            addToast({
              type: 'error',
              title: 'Authentication Required',
              message: 'Please log in to complete your profile.',
            });
            return;
          }

          // First check if user has a candidate profile
          const profileResponse = await api.get('/candidates/me');
          
          if (profileResponse.data.candidate === null) {
            // No profile exists - redirect to create page
            addToast({
              type: 'info',
              title: 'Create Profile',
              message: 'Creating your profile to earn 50 points!',
            });
            router.push('/user/candidate/create');
            return;
          }

          // Profile exists, check completion status
          const candidate = profileResponse.data.candidate;
          const candidateId = candidate.id;
          const candidateSlug = candidate.slug || candidate.name?.toLowerCase().replace(/\s+/g, '-') || `candidate-${candidateId}`;
          
          const completionResponse = await api.get(`/candidates/${candidateId}/profile-completion`);
          
          if (completionResponse.data.status === 'success') {
            const completionData = completionResponse.data.data;
            const percentage = completionData.percentage;
            
            if (percentage < 100) {
              // Profile exists but not complete - redirect to edit page with slug format
              addToast({
                type: 'info',
                title: 'Complete Profile',
                message: `Your profile is ${percentage}% complete. Finish it to earn 50 points!`,
              });
              router.push(`/user/candidate/${candidateSlug}/edit`);
            } else {
              // Profile is already 100% complete
              addToast({
                type: 'info',
                title: 'Profile Complete',
                message: 'Your profile is already 100% complete! Points have been awarded.',
              });
            }
          } else {
            throw new Error('Failed to get completion status');
          }
        } catch (error) {
          logger.error('Error checking profile status:', error);
          // Fallback on error - redirect to create page
          addToast({
            type: 'info',
            title: 'Complete Profile',
            message: 'Complete your profile to earn 50 points!',
          });
          router.push('/user/candidate/create');
        }
        break;
        
      case 'referral':
        addToast({
          type: 'info',
          title: 'Coming Soon',
          message: 'Referral system will be available soon!',
        });
        break;
        
      case 'job_application':
        router.push('/jobs');
        break;
        
      default:
        addToast({
          type: 'info',
          title: 'Feature Coming Soon',
          message: 'This feature is under development.',
        });
    }
  };

  const handleSpendPoints = async (opportunityId: string, pointCost: number) => {
    const currentBalance = walletData?.balance || 0;
    
    // For candidates, all features are free
    if (authUser?.role === 'candidate' || pointCost === 0) {
      addToast({
        type: 'success',
        title: 'Feature Accessed',
        message: 'This feature is now available for free to all candidates!',
      });
      return;
    }
    
    // For employers, check balance and process payment
    if (authUser?.role === 'employer') {
      if (currentBalance < pointCost) {
        addToast({
          type: 'error',
          title: 'Insufficient Points',
          message: `You need ${pointCost} points but only have ${currentBalance} points. Please recharge your wallet.`,
        });
        return;
      }

      const opportunity = spendingOpportunities.find(opp => opp.id === opportunityId);
      if (!opportunity) {
        addToast({
          type: 'error',
          title: 'Error',
          message: 'Invalid action selected.',
        });
        return;
      }

      // For employer actions that require additional context, show modal or redirect
      if (['download_resume', 'premium_job_view'].includes(opportunityId)) {
        addToast({
          type: 'info',
          title: 'Action Required',
          message: 'This action is performed when you interact with candidates or view their profiles directly.',
        });
        return;
      }

      // Process the spending
      try {
        const employerOption = getEmployerSpendingOptions().find(opt => opt.id === opportunityId);
        if (employerOption) {
          const result = await employerSpendPoints(employerOption);
          
          if (result.success) {
            addToast({
              type: 'success',
              title: 'Points Spent Successfully',
              message: result.message,
            });
          } else {
            addToast({
              type: 'error',
              title: 'Failed to Spend Points',
              message: result.message,
            });
          }
        }
      } catch (error) {
        addToast({
          type: 'error',
          title: 'Error',
          message: 'Failed to process the transaction. Please try again.',
        });
      }
      
      return;
    }

    // Default handling for other roles
    addToast({
      type: 'info',
      title: 'Feature Access',
      message: 'This feature is under development for your role.',
    });

    // Refresh wallet data to show updated balance
    refetch();
  };

  const handlePaymentRedirect = (plan: { id: number; title: string; points: number; price: number; bonus_points: number }) => {
    // Redirect to payment page with plan details
    const params = new URLSearchParams({
      planId: plan.id.toString(),
      title: plan.title,
      points: plan.points.toString(),
      price: plan.price.toString(),
      bonus: plan.bonus_points.toString()
    });
    
    router.push(`/payment?${params.toString()}`);
  };

  const getPreviewForPoints = async (amount: number) => {
    try {
      // Simulate API call for pricing preview
      await new Promise(resolve => setTimeout(resolve, 500));
      
      logger.debug('=== getPreviewForPoints DEBUG ===');
      logger.debug('Getting preview for amount:', amount);
      logger.debug('Available plans:', pointPlans);
      logger.debug('Point plans length:', pointPlans.length);
      
      // Use fetched point plans data instead of hardcoded values
      if (pointPlans.length > 0) {
        // Check if amount matches any plan - ensure both are numbers
        const matchingPlan = pointPlans.find((plan: any) => {
          const planPoints = typeof plan.points === 'string' ? parseInt(plan.points) : plan.points;
          logger.debug('Comparing plan:', { 
            title: plan.title, 
            planPoints, 
            amount, 
            price: plan.price,
            matches: planPoints === amount 
          });
          return planPoints === amount;
        });
        
        if (matchingPlan) {
          logger.debug('Found matching plan:', matchingPlan);
          // Special handling for the 1 rupee test plan
          const isTestPlan = matchingPlan.title && matchingPlan.title.toLowerCase().includes('test');
          const priceIs1 = parseFloat(matchingPlan.price) === 1;
          logger.debug('Test plan check:', { isTestPlan, priceIs1, title: matchingPlan.title, price: matchingPlan.price });
          
          if (isTestPlan && priceIs1) {
            logger.debug('Using special test plan pricing - returning ₹1');
            return {
              cost: 1, // Force ₹1 for test plan
              bonus: matchingPlan.bonus_points || 0
            };
          }
          logger.debug('Using regular plan pricing:', parseFloat(matchingPlan.price));
          return {
            cost: parseFloat(matchingPlan.price),
            bonus: matchingPlan.bonus_points || 0
          };
        }
      }
      
      logger.debug('No matching plan found, using conversion rate');
      
      // For custom amounts, use tiered pricing matching our NEW ₹1 = 1 point logic
      let baseRate = 1; // Default rate (₹1/point)
      let bonus = 0;
      
      // Tiered pricing strategy (matching exact plan pricing)
      if (amount >= 5000) {
        baseRate = 0.8; // Match Enterprise Pack rate (₹4000/5000)
        bonus = Math.floor(amount * 0.20); // 20% bonus (match Enterprise Pack)
      } else if (amount >= 2500) {
        baseRate = 0.85; // Match Professional Pack rate (₹2125/2500)
        bonus = Math.floor(amount * 0.20); // 20% bonus (match Professional Pack)
      } else if (amount >= 1000) {
        baseRate = 0.9; // Match Premium Pack rate (₹900/1000)
        bonus = Math.floor(amount * 0.15); // 15% bonus (match Premium Pack)
      } else if (amount >= 500) {
        baseRate = 0.95; // Match Popular Pack rate (₹475/500)
        bonus = Math.floor(amount * 0.1); // 10% bonus (match Popular Pack)
      } else if (amount >= 100) {
        baseRate = 0.95; // Match Starter Pack rate (₹95/100)
        bonus = Math.floor(amount * 0.05); // 5% bonus (match Starter Pack)
      } else {
        // For amounts less than 100, use standard ₹1/point rate with no bonus
        baseRate = 1;
        bonus = 0;
      }
      
      const finalCost = amount * baseRate;
      
      logger.debug('page.tsx custom calculation:', { amount, baseRate, bonus, cost: finalCost });
      
      return {
        cost: finalCost,
        bonus
      };
    } catch (error) {
      logger.error('Error getting preview:', error);
      throw new Error('Unable to get pricing preview');
    }
  };

  // Show loading state while checking authentication
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // Show login prompt if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <LogIn className="h-16 w-16 text-teal-600 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Login Required</h1>
            <p className="text-gray-600 mb-6">
              You need to be logged in to access your wallet and manage your points.
            </p>
            <Button 
              onClick={() => router.push('/login')}
              className="w-full bg-teal-600 hover:bg-teal-700 text-white"
            >
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 max-w-7xl">
        {/* Header */}
        <div className="mb-4 sm:mb-6 lg:mb-8">
          <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2 sm:gap-3">
                <Wallet className="h-6 w-6 sm:h-8 sm:w-8 text-teal-600" />
                My Wallet
              </h1>
              <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base">Manage your points and unlock premium features</p>
            </div>
            <div className="flex space-x-2 sm:space-x-3">
              <Button
                variant="outline"
                onClick={() => refetch()}
                disabled={walletLoading}
                className="border-teal-300 text-teal-600 hover:bg-teal-50 px-3 sm:px-4"
                size="sm"
              >
                {walletLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                <span className="hidden sm:inline ml-2">Refresh</span>
              </Button>
              <Button
                onClick={() => {
                  trackFBInitiateCheckout({
                    content_ids: ['wallet_recharge'],
                    content_type: 'wallet',
                    value: 0,
                    currency: 'INR',
                  });
                  trackEvent('wallet_top_up_started', {
                    source: 'main_header_button',
                    current_balance: walletData?.balance || 0,
                    user_role: authUser?.role
                  });
                  setShowRechargeModal(true);
                }}
                className="bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-700 hover:to-blue-700 text-white px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                size="sm"
              >
                <Plus className="mr-1 sm:mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                <span className="text-sm sm:text-base">Recharge</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Wallet Balance */}
        <div className="mb-4 sm:mb-6 lg:mb-8">
          <WalletBalance 
            balance={walletData?.balance || 0}
            isLoading={walletLoading}
          />
        </div>

        {/* Main Content */}
        <Tabs defaultValue="overview" className="space-y-4 sm:space-y-6">
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
            <TabsList className="grid w-full grid-cols-4 bg-transparent p-0 h-auto">
              <TabsTrigger 
                value="overview" 
                className="data-[state=active]:bg-teal-600 data-[state=active]:text-white data-[state=inactive]:text-gray-600 data-[state=inactive]:hover:text-gray-900 data-[state=inactive]:hover:bg-gray-50 rounded-none border-r border-gray-200 last:border-r-0 py-3 px-2 sm:px-4 text-xs sm:text-sm font-medium transition-all duration-200 flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2"
              >
                <Eye className="h-4 w-4 sm:h-4 sm:w-4" />
                <span className="block sm:inline">Home</span>
              </TabsTrigger>
              <TabsTrigger 
                value="transactions" 
                className="data-[state=active]:bg-teal-600 data-[state=active]:text-white data-[state=inactive]:text-gray-600 data-[state=inactive]:hover:text-gray-900 data-[state=inactive]:hover:bg-gray-50 rounded-none border-r border-gray-200 last:border-r-0 py-3 px-2 sm:px-4 text-xs sm:text-sm font-medium transition-all duration-200 flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2"
              >
                <History className="h-4 w-4 sm:h-4 sm:w-4" />
                <span className="block sm:inline">History</span>
              </TabsTrigger>
              <TabsTrigger 
                value="plans" 
                className="data-[state=active]:bg-teal-600 data-[state=active]:text-white data-[state=inactive]:text-gray-600 data-[state=inactive]:hover:text-gray-900 data-[state=inactive]:hover:bg-gray-50 rounded-none border-r border-gray-200 last:border-r-0 py-3 px-2 sm:px-4 text-xs sm:text-sm font-medium transition-all duration-200 flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2"
              >
                <ShoppingBag className="h-4 w-4 sm:h-4 sm:w-4" />
                <span className="block sm:inline">Plans</span>
              </TabsTrigger>
              {authUser?.role === 'candidate' && (
                <TabsTrigger 
                  value="earn" 
                  className="data-[state=active]:bg-teal-600 data-[state=active]:text-white data-[state=inactive]:text-gray-600 data-[state=inactive]:hover:text-gray-900 data-[state=inactive]:hover:bg-gray-50 rounded-none py-3 px-2 sm:px-4 text-xs sm:text-sm font-medium transition-all duration-200 flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2"
                >
                  <TrendingUp className="h-4 w-4 sm:h-4 sm:w-4" />
                  <span className="block sm:inline">Earn</span>
                </TabsTrigger>
              )}
              {authUser?.role === 'employer' && (
                <TabsTrigger 
                  value="spend" 
                  className="data-[state=active]:bg-teal-600 data-[state=active]:text-white data-[state=inactive]:text-gray-600 data-[state=inactive]:hover:text-gray-900 data-[state=inactive]:hover:bg-gray-50 rounded-none py-3 px-2 sm:px-4 text-xs sm:text-sm font-medium transition-all duration-200 flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2"
                >
                  <TrendingDown className="h-4 w-4 sm:h-4 sm:w-4" />
                  <span className="block sm:inline">Spend</span>
                </TabsTrigger>
              )}
            </TabsList>
          </div>

          <TabsContent value="overview" className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
              {/* Recent Transactions */}
              <div className="lg:col-span-2 order-2 lg:order-1">
                <WalletHistory 
                  transactions={(walletData?.transactions?.slice(0, 5) || []).map(t => ({
                    id: t.id,
                    description: t.source || 'Transaction',
                    amount: t.points,
                    type: t.type === 'earn' ? 'credit' as const : 'debit' as const,
                    created_at: t.created_at,
                    status: 'completed' as const
                  }))}
                  isLoading={walletLoading}
                />
              </div>
              
              {/* Quick Actions */}
              <div className="order-1 lg:order-2">
                <Card className="bg-white shadow-lg border-0">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-base sm:text-lg font-semibold text-gray-900">Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 p-4 sm:p-6 pt-0">
                    <Button 
                      onClick={() => {
                        trackFBInitiateCheckout({
                          content_ids: ['wallet_recharge'],
                          content_type: 'wallet',
                          value: 0,
                          currency: 'INR',
                        });
                        trackEvent('wallet_top_up_started', {
                          source: 'quick_actions_button',
                          current_balance: walletData?.balance || 0,
                          user_role: authUser?.role
                        });
                        setShowRechargeModal(true);
                      }}
                      className="w-full bg-teal-600 hover:bg-teal-700 text-white text-sm sm:text-base"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add Points
                    </Button>
                    <Button 
                      onClick={() => router.push('/user/billing')}
                      variant="outline" 
                      className="w-full border-gray-300 hover:bg-gray-50 text-sm sm:text-base"
                    >
                      <CreditCard className="mr-2 h-4 w-4" />
                      Manage Billing
                    </Button>

                    <div className="bg-teal-50 p-3 sm:p-4 rounded-lg border border-teal-200 mt-4">
                      <h3 className="font-semibold text-teal-800 mb-2 text-xs sm:text-sm">Point Usage Guide</h3>
                      <ul className="text-xs text-teal-700 space-y-1">
                        {authUser?.role === 'employer' ? (
                          <>
                            <li>• Download resume: 20 points each</li>
                            <li>• Post urgent job: 50 points each</li>
                            <li>• Make job featured: 100 points each</li>
                          </>
                        ) : (
                          <>
                            <li>• Job applications: FREE for candidates</li>
                            <li>• Premium features: FREE for candidates</li>
                            <li>• Resume reviews: FREE for candidates</li>
                            <li>• Interview preparation: FREE for candidates</li>
                          </>
                        )}
                      </ul>
                      <div className="mt-3 pt-2 border-t border-teal-200">
                        <p className="text-xs text-teal-600">
                          💡 <strong>Tip:</strong> Add your billing address for proper GST calculations and professional receipts.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="transactions" className="mt-4 sm:mt-6">
            <div className="px-1">
              <WalletHistory 
                transactions={(walletData?.transactions || []).map(t => ({
                  id: t.id,
                  description: t.source || 'Transaction',
                  amount: t.points,
                  type: t.type === 'earn' ? 'credit' as const : 'debit' as const,
                  created_at: t.created_at,
                  status: 'completed' as const
                }))}
                isLoading={walletLoading}
              />
            </div>
          </TabsContent>

          <TabsContent value="plans" className="mt-4 sm:mt-6">
            <div className="px-1">
              <PointPlans 
                onSelectPlan={(plan) => {
                  // Track plan selection
                  trackEvent('wallet_transaction_initiated', {
                    action: 'plan_selected',
                    plan_title: plan.title,
                    plan_points: plan.points,
                    plan_price: plan.price,
                    current_balance: walletData?.balance || 0,
                    user_role: authUser?.role
                  });
                  
                  // Store the selected plan and open recharge modal
                  setSelectedPlan(plan);
                  setShowRechargeModal(true);
                  addToast({
                    type: 'info',
                    title: 'Plan Selected',
                    message: `${plan.title} plan selected. Proceeding to purchase...`
                  });
                }}
              />
            </div>
          </TabsContent>

          {authUser?.role === 'candidate' && (
            <TabsContent value="earn" className="mt-4 sm:mt-6">
              <div className="px-1">
                <div className="space-y-4 sm:space-y-6">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4 text-gray-900">Earn Points</h2>
                    <p className="text-gray-600 mb-4 sm:mb-6 text-sm sm:text-base">
                      Complete these activities to earn points and unlock premium features.
                    </p>
                  </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {earningOpportunities.map((opportunity) => {
                    const Icon = opportunity.icon;
                    return (
                      <Card key={opportunity.id} className="bg-white shadow-lg border-0 hover:shadow-xl transition-all duration-200 group">
                        <CardContent className="p-4 sm:p-6">
                          <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg ${opportunity.color} flex items-center justify-center mb-3 sm:mb-4 group-hover:scale-110 transition-transform duration-200`}>
                            <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                          </div>
                          <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">{opportunity.title}</h3>
                          <p className="text-gray-600 text-sm mb-4 line-clamp-2">{opportunity.description}</p>
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
                            <Badge className="bg-green-100 text-green-800 font-semibold w-fit">
                              +{opportunity.points} points
                            </Badge>
                            <Button 
                              size="sm" 
                              onClick={() => handleEarnPoints(opportunity.id)}
                              className="bg-teal-600 hover:bg-teal-700 text-white w-full sm:w-auto"
                            >
                              {opportunity.actionText}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
                </div>
              </div>
            </TabsContent>
          )}

          {authUser?.role === 'employer' && (
            <TabsContent value="spend" className="mt-4 sm:mt-6">
              <div className="px-1">
                <div className="space-y-4 sm:space-y-6">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-semibold mb-3 sm:mb-4 text-gray-900">
                      Spend Points
                    </h2>
                    <p className="text-gray-600 mb-4 sm:mb-6 text-sm sm:text-base">
                      Use your points for premium hiring features and enhanced candidate access.
                    </p>
                    
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6">
                      <div className="flex items-center">
                        <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600 mr-2" />
                        <span className="text-blue-800 font-medium text-sm sm:text-base">
                          Current Balance: {walletData?.balance || 0} points
                        </span>
                      </div>
                    </div>
                  </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  {spendingOpportunities.map((opportunity) => {
                    const Icon = opportunity.icon;
                    const canAfford = (walletData?.balance || 0) >= opportunity.points;
                    const isFree = opportunity.points === 0;
                    
                    return (
                      <Card key={opportunity.id} className={`bg-white shadow-lg border-0 hover:shadow-xl transition-all duration-200 group ${!canAfford && !isFree ? 'opacity-75' : ''}`}>
                        <CardContent className="p-4 sm:p-6">
                          <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg ${opportunity.color} flex items-center justify-center mb-3 sm:mb-4 group-hover:scale-110 transition-transform duration-200`}>
                            <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                          </div>
                          <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">{opportunity.title}</h3>
                          <p className="text-gray-600 text-sm mb-4 line-clamp-2">{opportunity.description}</p>
                          <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
                            <div className="flex flex-col">
                              {isFree ? (
                                <Badge className="font-semibold bg-green-100 text-green-800 w-fit">
                                  FREE
                                </Badge>
                              ) : (
                                <>
                                  <Badge className={`font-semibold w-fit ${canAfford ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}>
                                    -{opportunity.points} points
                                  </Badge>
                                  <span className="text-xs text-gray-500 mt-1">
                                    (₹{(opportunity.points * 1).toFixed(2)} value)
                                  </span>
                                </>
                              )}
                            </div>
                            <Button 
                              size="sm" 
                              onClick={() => handleSpendPoints(opportunity.id, opportunity.points)}
                              disabled={!canAfford && !isFree}
                              className={`w-full sm:w-auto text-xs sm:text-sm ${canAfford || isFree
                                ? isFree 
                                  ? 'bg-green-600 hover:bg-green-700 text-white'
                                  : 'bg-red-600 hover:bg-red-700 text-white' 
                                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                              }`}
                            >
                              {isFree ? 'Access Now' : canAfford ? opportunity.actionText : 'Insufficient'}
                            </Button>
                          </div>
                          {!canAfford && !isFree && (
                            <div className="mt-3 text-xs text-gray-500 bg-gray-50 p-2 rounded">
                              Need {opportunity.points - (walletData?.balance || 0)} more points
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
                
                <div className="bg-gradient-to-r from-red-50 to-pink-50 rounded-lg p-4 sm:p-6 border border-red-200">
                  <div className="text-center">
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">Need More Points?</h3>
                    <p className="text-gray-600 mb-4 text-sm sm:text-base">
                      Recharge your wallet to unlock all premium features and enhance your hiring process.
                    </p>
                    <Button 
                      onClick={() => {
                        trackFBInitiateCheckout({
                          content_ids: ['wallet_recharge'],
                          content_type: 'wallet',
                          value: 0,
                          currency: 'INR',
                        });
                        trackEvent('wallet_top_up_started', {
                          source: 'employer_actions_cta',
                          current_balance: walletData?.balance || 0,
                          user_role: authUser?.role
                        });
                        setShowRechargeModal(true);
                      }}
                      className="bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 text-white w-full sm:w-auto"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      <span>Recharge Wallet</span>
                    </Button>
                  </div>
                </div>
                </div>
              </div>
            </TabsContent>
          )}
        </Tabs>
      </div>

      {/* Recharge Modal */}
      <RechargeModal 
        isOpen={showRechargeModal}
        onClose={() => {
          setShowRechargeModal(false);
          setSelectedPlan(null);
        }}
        getPreviewForPoints={getPreviewForPoints}
        selectedPlan={selectedPlan}
        onPaymentRedirect={handlePaymentRedirect}
      />
      </div>
      <Footer />
    </>
  );
}