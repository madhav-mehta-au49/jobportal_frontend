import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Wallet, TrendingUp, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WalletBalanceProps {
  balance: number;
  isLoading?: boolean;
  className?: string;
}

const WalletBalance: React.FC<WalletBalanceProps> = ({ 
  balance, 
  isLoading = false, 
  className 
}) => {
  const formatBalance = (amount: number) => {
    return new Intl.NumberFormat('en-US').format(amount);
  };

  if (isLoading) {
    return (
      <Card className={cn("bg-gradient-to-r from-teal-50 to-blue-50 text-gray-800 shadow-lg border border-teal-200", className)}>
        <CardContent className="p-4 sm:p-6 lg:p-8">
          <div className="animate-pulse">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 space-y-4 sm:space-y-0">
              <div>
                <div className="h-4 bg-gray-300 rounded w-24 mb-2"></div>
                <div className="h-6 sm:h-8 bg-gray-300 rounded w-32"></div>
              </div>
              <div className="h-10 w-10 sm:h-12 sm:w-12 bg-gray-300 rounded-full self-start sm:self-center"></div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
              <div className="h-4 bg-gray-300 rounded w-20"></div>
              <div className="h-4 bg-gray-300 rounded w-16"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("bg-gradient-to-r from-teal-50 to-blue-50 text-gray-800 shadow-lg border border-teal-200 overflow-hidden relative", className)}>
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-0 right-0 w-32 h-32 bg-teal-300 rounded-full -translate-y-16 translate-x-16"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-blue-300 rounded-full translate-y-12 -translate-x-12"></div>
      </div>
      
            <CardContent className="p-4 sm:p-6 lg:p-8 relative">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 space-y-4 sm:space-y-0">
          <div>
            <p className="text-gray-600 text-sm font-medium mb-1">Available Balance</p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">
              {formatBalance(balance || 0)}
              <span className="text-lg sm:text-xl lg:text-2xl font-normal ml-2 text-gray-700">points</span>
            </h2>
          </div>
          <div className="bg-teal-100 p-3 sm:p-4 rounded-full self-start sm:self-center">
            <Wallet className="h-6 w-6 sm:h-8 sm:w-8 text-teal-600" />
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-6">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-4 w-4 text-teal-600" />
              <span className="text-gray-600 text-sm">Active</span>
            </div>
            <div className="flex items-center space-x-2">
              <Eye className="h-4 w-4 text-gray-600" />
              <span className="text-gray-600 text-sm">INR Equivalent: ₹{(balance * 1).toFixed(2)}</span>
            </div>
          </div>
        </div>
        
        {/* Balance Status */}
        <div className="mt-4 sm:mt-6 p-3 sm:p-4 bg-white/70 rounded-lg backdrop-blur-sm border border-teal-100">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Wallet Status</span>
            <span className="text-gray-800 font-semibold">
              {balance > 100 ? 'Premium' : balance > 50 ? 'Active' : 'Basic'}
            </span>
          </div>
          <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-gradient-to-r from-teal-500 to-blue-500 h-2 rounded-full transition-all duration-500 ease-out" 
              style={{ width: `${Math.min((balance / 500) * 100, 100)}%` }}
            ></div>
          </div>
          <p className="text-gray-500 text-xs mt-2">
            {balance < 500 && `${500 - balance} points to next tier`}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default WalletBalance;