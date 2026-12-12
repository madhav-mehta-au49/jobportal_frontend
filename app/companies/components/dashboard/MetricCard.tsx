'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon: LucideIcon;
  iconColor?: string;
  trend?: {
    value: number;
    label: string;
    isPositive: boolean;
  };
  onClick?: () => void;
  className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  description,
  icon: Icon,
  iconColor = 'text-teal-600',
  trend,
  onClick,
  className = '',
}) => {
  const cardContent = (
    <>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-4">
        <CardTitle className="text-xs font-medium text-gray-600">
          {title}
        </CardTitle>
        <Icon className={`h-4 w-4 ${iconColor}`} />
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <div className="text-xl font-bold text-gray-900">{value}</div>
        {description && (
          <p className="text-xs text-gray-500 mt-1">{description}</p>
        )}
        {trend && (
          <div className="flex items-center mt-2">
            <span
              className={`text-xs font-medium ${
                trend.isPositive ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
            </span>
            <span className="text-xs text-gray-500 ml-2">{trend.label}</span>
          </div>
        )}
      </CardContent>
    </>
  );

  if (onClick) {
    return (
      <Card
        className={`hover:shadow-md transition-shadow cursor-pointer ${className}`}
        onClick={onClick}
      >
        {cardContent}
      </Card>
    );
  }

  return <Card className={className}>{cardContent}</Card>;
};

interface StatItem {
  label: string;
  value: string | number;
  color?: string;
}

interface StatsCardProps {
  title: string;
  icon: LucideIcon;
  iconColor?: string;
  stats: StatItem[];
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export const StatsCard: React.FC<StatsCardProps> = ({
  title,
  icon: Icon,
  iconColor = 'text-teal-600',
  stats,
  action,
  className = '',
}) => {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 p-4">
        <div className="flex items-center space-x-2">
          <div className={`p-1.5 rounded-lg bg-gray-50`}>
            <Icon className={`h-4 w-4 ${iconColor}`} />
          </div>
          <CardTitle className="text-base font-semibold text-gray-900">
            {title}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <div className="space-y-2">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="flex justify-between items-center py-1.5 border-b border-gray-100 last:border-0"
            >
              <span className="text-xs text-gray-600">{stat.label}</span>
              <span
                className={`text-sm font-semibold ${
                  stat.color || 'text-gray-900'
                }`}
              >
                {stat.value}
              </span>
            </div>
          ))}
        </div>
        {action && (
          <button
            onClick={action.onClick}
            className="mt-3 w-full text-center text-xs text-teal-600 hover:text-teal-700 font-medium py-2 hover:bg-teal-50 rounded-lg transition-colors"
          >
            {action.label} →
          </button>
        )}
      </CardContent>
    </Card>
  );
};
