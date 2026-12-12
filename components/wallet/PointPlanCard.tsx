'use client';

import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check } from 'lucide-react';

interface PointPlanCardProps {
  plan: {
    id: number;
    points: number;
    price: number;
    currency: string;
    currency_symbol: string;
    is_popular: boolean;
    bonus_percentage?: number;
    description?: string;
    features?: string[];
  };
  onSelect: (plan: any) => void;
  isSelected?: boolean;
}

export default function PointPlanCard({ plan, onSelect, isSelected = false }: PointPlanCardProps) {
  const features = plan.features || [
    'Instant wallet credit',
    'No expiration date',
    'Use for premium features',
    'Secure payment processing'
  ];

  return (
    <Card 
      className={`relative transition-all duration-200 hover:shadow-lg cursor-pointer ${
        isSelected ? 'ring-2 ring-primary shadow-lg' : ''
      } ${plan.is_popular ? 'border-primary' : ''}`}
      onClick={() => onSelect(plan)}
    >
      {plan.is_popular && (
        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 z-10">
          <Badge className="bg-primary text-primary-foreground px-3 py-1">
            Most Popular
          </Badge>
        </div>
      )}
      
      <CardContent className="p-6 text-center">
        <div className="mb-4">
          <div className="text-3xl font-bold text-primary mb-1">
            {plan.points.toLocaleString()}
          </div>
          <div className="text-sm text-muted-foreground">Points</div>
        </div>
        
        <div className="mb-4">
          <div className="text-4xl font-bold mb-1">
            {plan.currency_symbol}{plan.price}
          </div>
          <div className="text-sm text-muted-foreground">
            {plan.currency_symbol}{(plan.price / plan.points).toFixed(3)} per point
          </div>
        </div>

        {plan.bonus_percentage && (
          <div className="mb-4">
            <Badge variant="outline" className="text-green-600 border-green-600">
              +{plan.bonus_percentage}% Bonus Points
            </Badge>
          </div>
        )}

        {plan.description && (
          <p className="text-muted-foreground text-sm mb-4">
            {plan.description}
          </p>
        )}

        <div className="space-y-2">
          {features.map((feature, index) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
              <span>{feature}</span>
            </div>
          ))}
        </div>
      </CardContent>
      
      <CardFooter className="p-6 pt-0">
        <Button 
          className="w-full" 
          variant={isSelected ? "default" : "outline"}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(plan);
          }}
        >
          {isSelected ? 'Selected' : 'Select Plan'}
        </Button>
      </CardFooter>
    </Card>
  );
}