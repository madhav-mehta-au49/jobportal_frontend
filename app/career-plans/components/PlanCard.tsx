'use client';

import { Check, CalendarCheck, Star, Briefcase } from 'lucide-react';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CareerPlan } from '@/app/services/careerPlanService';
import { trackMetaInitiateCheckout } from '@/app/lib/analytics';

interface PlanCardProps {
  plan: CareerPlan;
  onBuy: (plan: CareerPlan) => void;
}

export default function PlanCard({ plan, onBuy }: PlanCardProps) {
  const isBestValue = plan.badge === 'best_value';
  const isPopular = plan.badge === 'popular';
  const hasBadge = isBestValue || isPopular;
  const includesMockInterview = (plan.features ?? []).some((feature) =>
    /mock interview/i.test(feature)
  );
  const WAS_PRICE: Record<string, number> = {
    starter: 1249,
    professional: 2499,
    premium: 4999,
  };
  const was = WAS_PRICE[plan.slug] ?? Math.round(plan.price / 0.2);
  const wasLabel = '₹' + was.toLocaleString('en-IN');
  const handleBuy = () => {
    try {
      trackMetaInitiateCheckout({
        content_ids: [plan.id.toString()],
        content_type: 'subscription',
        num_items: 1,
        value: plan.price,
        currency: 'INR',
      });
    } catch {
      void 0;
    }
    onBuy(plan);
  };

  return (
    <Card
      className={`relative flex flex-col h-full bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-500 border overflow-hidden ${
        isBestValue
          ? 'border-joblumin-primary-teal ring-4 ring-joblumin-primary-teal/20 lg:scale-105'
          : 'border-joblumin-text-muted/20 hover:border-joblumin-primary-teal/30'
      }`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-joblumin-bg-subtle">
        <img
          src={`/career-plans/plan-${plan.slug}.png`}
          alt={`${plan.title} plan`}
          className="w-full h-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
        {hasBadge && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-10">
            <Badge
              className={`bg-gradient-to-r ${
                isBestValue
                  ? 'from-joblumin-primary-teal to-joblumin-deep-blue'
                  : 'from-joblumin-primary-teal to-joblumin-seafoam-green'
              } text-white px-4 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shadow-lg whitespace-nowrap`}
            >
              <Star className="h-3 w-3 fill-current" />
              {isBestValue ? 'Best Value' : 'Most Popular'}
            </Badge>
          </div>
        )}
      </div>

      <CardContent className="flex-1 p-5">
        <h3 className="text-xl font-bold text-joblumin-text-primary mb-2">
          {plan.title}
        </h3>

        <div className="flex flex-wrap items-baseline mb-2">
          <span className="text-3xl font-bold text-joblumin-text-primary">
            ₹{plan.price}
          </span>
          <span className="text-xs text-joblumin-text-muted ml-2">
            one-time payment
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-600">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            80% OFF
          </span>
          <span className="text-xs text-joblumin-text-muted line-through">
            {wasLabel}
          </span>
        </div>

        {plan.session_minutes > 0 && (
          <div className="flex items-center gap-1.5 mb-3">
            <CalendarCheck className="h-4 w-4 text-joblumin-primary-teal" />
            <span className="text-xs font-medium text-joblumin-text-secondary">
              {plan.session_minutes} min 1:1 session
            </span>
          </div>
        )}

        {plan.description && (
          <p className="text-joblumin-text-muted text-xs mb-4">
            {plan.description}
          </p>
        )}

        {includesMockInterview && (
          <div className="mb-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-joblumin-soft-teal-bg text-joblumin-primary-teal border border-joblumin-seafoam-green">
              <Briefcase className="h-3.5 w-3.5" />
              Includes 1:1 Mock Interview
            </span>
          </div>
        )}

        <div className="space-y-2 mb-6 text-left">
          {plan.features.map((feature, featureIndex) => (
            <div key={featureIndex} className="flex items-start gap-3">
              <Check className="h-4 w-4 text-joblumin-primary-teal flex-shrink-0 mt-0.5" />
              <span className="text-joblumin-text-secondary text-xs">
                {feature}
              </span>
            </div>
          ))}
        </div>
      </CardContent>

      <CardFooter className="p-5 pt-0 mt-auto">
        <Button
          onClick={handleBuy}
          variant="outline"
          className="w-full py-2.5 rounded-lg font-semibold border-joblumin-primary-teal text-joblumin-primary-teal hover:bg-joblumin-soft-teal-bg hover:text-joblumin-primary-teal"
        >
          Book Appointment
        </Button>
      </CardFooter>
    </Card>
  );
}
