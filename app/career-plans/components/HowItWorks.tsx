'use client';

import React from 'react';
import { Sparkles, CreditCard, CalendarCheck } from 'lucide-react';

interface Step {
  icon: React.ElementType;
  title: string;
  description: string;
}

const STEPS: Step[] = [
  { icon: Sparkles, title: 'Verify with WhatsApp OTP', description: 'Enter your mobile number and get an OTP on WhatsApp to verify instantly — no email signup needed.' },
  { icon: CreditCard, title: 'Pay securely', description: 'Checkout is handled safely by Cashfree, or use your wallet points.' },
  { icon: CalendarCheck, title: 'Book your 1:1 session', description: 'Pick a time that works for you — your session is auto-scheduled on Google Meet with an HR expert.' },
];

export default function HowItWorks() {
  return (
    <section className="pt-14 pb-14 lg:pt-16 lg:pb-16 bg-joblumin-bg-primary">
      <div className="max-w-[1200px] mx-auto px-5">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-6">
            How It Works
          </h2>
          <p className="text-lg text-joblumin-text-muted leading-relaxed">
            Verify your number, pay, and book your 1:1 session in three simple steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <div key={index} className="text-center">
                {/* IMAGE SLOT: how-it-works-{index + 1}.svg — replace with <Image> when asset ready */}
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-joblumin-primary-teal/10 to-joblumin-seafoam-green/10 border border-joblumin-primary-teal/20 flex items-center justify-center">
                  <Icon className="h-7 w-7 text-joblumin-primary-teal" />
                </div>
                <div className="text-2xl font-bold text-joblumin-primary-teal mb-2">
                  {String(index + 1).padStart(2, '0')}
                </div>
                <h3 className="text-lg font-semibold text-joblumin-text-primary mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-joblumin-text-muted leading-relaxed">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
