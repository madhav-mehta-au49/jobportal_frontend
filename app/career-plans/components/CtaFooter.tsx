'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export default function CtaFooter() {
  const router = useRouter();

  const scrollToPlans = () => {
    document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="bg-gradient-to-r from-joblumin-dark-navy to-joblumin-deep-blue text-joblumin-pure-white">
      <div className="container-joblumin pt-14 pb-14 lg:pt-16 lg:pb-16 text-center">
        <h2 className="text-3xl lg:text-4xl font-bold mb-6">
          Ready to Get Hired?
        </h2>
        <p className="text-lg text-joblumin-pure-white/90 mb-8">
          Pick a career plan and book your 1:1 Google Meet session today.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            onClick={scrollToPlans}
            className="bg-joblumin-pure-white text-joblumin-primary-teal w-full sm:w-auto px-8 py-4 rounded-lg font-semibold hover:bg-joblumin-neutral-light"
          >
            Choose a Plan
          </Button>
          <Button
            onClick={() => router.push('/jobs')}
            className="border-2 border-joblumin-pure-white text-joblumin-pure-white w-full sm:w-auto px-8 py-4 rounded-lg font-semibold hover:bg-joblumin-pure-white hover:text-joblumin-primary-teal"
          >
            Browse Jobs
          </Button>
        </div>
      </div>
    </section>
  );
}
