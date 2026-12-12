'use client';

import { CareerPlan } from '@/app/services/careerPlanService';
import PlanCard from './PlanCard';

interface PlansSectionProps {
  plans: CareerPlan[];
  onBuy: (plan: CareerPlan) => void;
}

export default function PlansSection({ plans, onBuy }: PlansSectionProps) {
  return (
    <section id="plans" className="pt-14 pb-14 lg:pt-16 lg:pb-16 scroll-mt-20">
      <div className="max-w-[1200px] mx-auto px-5">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-6">
            Compare Plans
          </h2>
          <p className="text-lg text-joblumin-text-muted leading-relaxed">
            One-time plans designed to get you interview-ready. No subscription,
            no hidden fees.
          </p>
        </div>

        {plans.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-joblumin-text-muted">
              Plans are being prepared. Check back soon.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 items-stretch gap-6 lg:gap-8">
            {plans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} onBuy={onBuy} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
