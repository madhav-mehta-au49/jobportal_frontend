'use client';

import { Star, FileText, CalendarCheck, TrendingUp } from 'lucide-react';

// PLACEHOLDER STATS — conservative values; replace with real data when available.
const STATS = [
  { value: '4.7/5', label: 'Average user rating', icon: Star },
  { value: '1,200+', label: 'Resumes delivered', icon: FileText },
  { value: '180+', label: '1:1 sessions booked', icon: CalendarCheck },
  { value: '35%', label: 'More interview calls', icon: TrendingUp },
];

export default function StatsBar() {
  return (
    <section className="border-b border-joblumin-text-muted/20 bg-joblumin-bg-primary">
      <div className="container-joblumin py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-6">
          {STATS.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="text-center">
                <Icon
                  className="h-6 w-6 text-joblumin-primary-teal mx-auto mb-2"
                  aria-hidden="true"
                />
                <div className="text-2xl lg:text-3xl font-bold text-joblumin-text-primary">
                  {stat.value}
                </div>
                <p className="text-sm text-joblumin-text-muted mt-1">
                  {stat.label}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
