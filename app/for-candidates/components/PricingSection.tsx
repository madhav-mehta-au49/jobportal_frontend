'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/app/contexts/AuthContext';
import { careerPlanService, CareerPlan } from '@/app/services/careerPlanService';
import PlanCard from '@/app/career-plans/components/PlanCard';

export default function PricingSection() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  const [plans, setPlans] = useState<CareerPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPlans = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await careerPlanService.getPlans();
      setPlans(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to load career plans. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const handleBuy = (plan: CareerPlan) => {
    const qs = `type=career&planId=${plan.id}&title=${encodeURIComponent(plan.title)}&points=0&price=${plan.price}`;
    if (isAuthenticated) {
      router.push(`/payment?${qs}`);
      return;
    }
    router.push(`/signup?redirect=${encodeURIComponent('/payment?' + qs)}`);
  };

  return (
    <section className="py-16 lg:py-24 bg-gradient-to-br from-joblumin-bg-light to-white">
      <div className="max-w-[1200px] mx-auto px-5">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-6">
            Choose Your Path to Success
          </h2>
          <p className="text-lg text-joblumin-text-muted leading-relaxed">
            One-time career plans designed to get you interview-ready. No subscription, no hidden fees.
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-10 w-10 text-joblumin-primary-teal animate-spin" />
          </div>
        ) : error ? (
          <div className="text-center py-20">
            <p className="text-red-600 mb-6">{error}</p>
            <button
              onClick={fetchPlans}
              className="bg-joblumin-primary-teal hover:bg-joblumin-primary-teal/90 text-white px-8 py-3 rounded-lg font-semibold transition-all duration-300"
            >
              Try Again
            </button>
          </div>
        ) : plans.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-joblumin-text-muted">Plans are being prepared. Check back soon.</p>
          </div>
        ) : (
          /* Pricing Cards */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch mb-16">
            {plans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} onBuy={handleBuy} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
