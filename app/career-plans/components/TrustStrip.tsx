'use client';

import React from 'react';
import { FileText, Lock, Video, Zap } from 'lucide-react';

const TRUST_ITEMS = [
  { icon: FileText, label: 'ATS-friendly resume in every plan' },
  { icon: Lock, label: 'Secure payment by Cashfree' },
  { icon: Video, label: 'Instant Google Meet booking' },
  { icon: Zap, label: 'Fast turnaround' },
];

export default function TrustStrip() {
  return (
    <section className="border-b border-joblumin-text-muted/20 bg-joblumin-bg-primary">
      <div className="container-joblumin py-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {TRUST_ITEMS.map((item, index) => {
            const Icon = item.icon;
            return (
              <div key={index} className="flex items-center gap-3">
                {/* IMAGE SLOT: trust-icon-{index + 1}.svg — replace with <Image> when asset ready */}
                <div className="flex-shrink-0">
                  <Icon className="h-6 w-6 text-joblumin-primary-teal" />
                </div>
                <span className="text-sm font-medium text-joblumin-text-primary">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
