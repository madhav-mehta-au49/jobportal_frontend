'use client';

import { ShieldCheck, Check } from 'lucide-react';

const GUARANTEES = [
  'ATS-ready resume or we rework it until it is.',
  'A real 1:1 session with an HR expert on Google Meet — not a template.',
  "If we can't deliver your session, we'll reschedule or refund you.",
];

export default function GuaranteeSection() {
  return (
    <section className="bg-joblumin-bg-subtle pt-14 pb-14 lg:pt-16 lg:pb-16">
      <div className="max-w-3xl mx-auto px-5">
        <div className="flex flex-col items-center text-center">
          <ShieldCheck className="h-14 w-14 text-joblumin-primary-teal mb-6" />
          <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-4">
            Our promise to you
          </h2>
          <p className="text-lg text-joblumin-text-muted leading-relaxed mb-8">
            Three commitments we actually keep.
          </p>
          <ul className="space-y-4 mb-8 w-full text-left">
            {GUARANTEES.map((guarantee, index) => (
              <li
                key={index}
                className="flex items-start gap-3 bg-joblumin-bg-primary/70 rounded-xl px-5 py-4 border border-joblumin-primary-teal/15"
              >
                <Check className="h-5 w-5 text-joblumin-primary-teal flex-shrink-0 mt-0.5" />
                <span className="text-joblumin-text-secondary leading-relaxed">
                  {guarantee}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-joblumin-text-muted leading-relaxed">
            Pay securely with Cashfree. Your session is auto-scheduled on Google
            Calendar with a Meet link.
          </p>
        </div>
      </div>
    </section>
  );
}
