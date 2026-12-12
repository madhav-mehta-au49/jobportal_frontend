import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { History, ArrowUpRight, ArrowDownLeft, Clock, Calendar } from 'lucide-react';

interface Transaction {
  id: number;
  type: 'credit' | 'debit';
  amount: number;
  description: string;
  created_at: string;
  status?: 'completed' | 'pending' | 'failed';
}

interface WalletHistoryProps {
  transactions: Transaction[];
  isLoading?: boolean;
}

const WalletHistory: React.FC<WalletHistoryProps> = ({ 
  transactions = [], 
  isLoading = false 
}) => {
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Invalid date';
    }
  };

  const getTransactionIcon = (type: string) => {
    return type === 'credit' ? 
      <ArrowDownLeft className="h-4 w-4 text-green-600" /> :
      <ArrowUpRight className="h-4 w-4 text-red-600" />;
  };

  const getStatusColor = (status: string = 'completed') => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <Card className="shadow-sm border-gray-200">
        <CardHeader className="pb-4 px-4 sm:px-6">
          <CardTitle className="flex items-center space-x-2 text-gray-900">
            <History className="h-4 w-4 sm:h-5 sm:w-5 text-teal-600" />
            <span className="text-base sm:text-lg font-semibold">Transaction History</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 sm:px-6">
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="h-10 w-10 bg-gray-200 rounded-full"></div>
                    <div>
                      <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-24"></div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="h-4 bg-gray-200 rounded w-16 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-12"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!Array.isArray(transactions) || transactions.length === 0) {
    return (
      <Card className="shadow-sm border-gray-200">
        <CardHeader className="pb-4 px-4 sm:px-6">
          <CardTitle className="flex items-center space-x-2 text-gray-900">
            <History className="h-4 w-4 sm:h-5 sm:w-5 text-teal-600" />
            <span className="text-base sm:text-lg font-semibold">Transaction History</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 sm:px-6">
          <div className="text-center py-8 sm:py-12">
            <div className="bg-gray-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <Clock className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions yet</h3>
            <p className="text-gray-500 text-sm">
              Your transaction history will appear here once you start using your wallet.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm border-gray-200">
      <CardHeader className="pb-4 px-4 sm:px-6">
        <CardTitle className="flex items-center justify-between text-gray-900">
          <div className="flex items-center space-x-2">
            <History className="h-4 w-4 sm:h-5 sm:w-5 text-teal-600" />
            <span className="text-sm sm:text-base lg:text-lg font-semibold">Transaction History</span>
          </div>
          <Badge variant="secondary" className="bg-teal-100 text-teal-800 text-xs sm:text-sm flex-shrink-0">
            {transactions.length} transaction{transactions.length !== 1 ? 's' : ''}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 sm:px-6">
        <div className="space-y-3">
          {transactions.map((transaction) => (
            <div 
              key={transaction.id} 
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors duration-200 border border-gray-100 space-y-3 sm:space-y-0"
            >
              <div className="flex items-center space-x-3 sm:space-x-4">
                <div className={`p-2 rounded-full flex-shrink-0 ${
                  transaction.type === 'credit' 
                    ? 'bg-green-100' 
                    : 'bg-red-100'
                }`}>
                  {getTransactionIcon(transaction.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 text-sm truncate">
                    {transaction.description || 'Transaction'}
                  </p>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-2 mt-1 space-y-1 sm:space-y-0">
                    <div className="flex items-center space-x-1">
                      <Calendar className="h-3 w-3 text-gray-400" />
                      <p className="text-xs text-gray-500">
                        {formatDate(transaction.created_at)}
                      </p>
                    </div>
                    {transaction.status && (
                      <Badge 
                        className={`text-xs px-2 py-0.5 w-fit ${getStatusColor(transaction.status)}`}
                      >
                        {transaction.status}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex justify-between sm:block sm:text-right">
                <p className={`font-semibold text-sm ${
                  transaction.type === 'credit' 
                    ? 'text-green-600' 
                    : 'text-red-600'
                }`}>
                  {transaction.type === 'credit' ? '+' : '-'}
                  {typeof transaction.amount === 'number' 
                    ? transaction.amount.toLocaleString() 
                    : '0'
                  } points
                </p>
                <p className="text-xs text-gray-500 sm:mt-1">
                  ₹{((typeof transaction.amount === 'number' ? transaction.amount : 0) * 1).toFixed(2)}
                </p>
              </div>
            </div>
          ))}
        </div>
        
        {transactions.length > 10 && (
          <div className="mt-6 text-center">
            <button className="text-teal-600 hover:text-teal-700 text-sm font-medium">
              View all transactions
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default WalletHistory;