'use client';

import { Star } from 'lucide-react';
import { Card } from '@/components/ui/card';

interface Testimonial {
  name: string;
  quote: string;
  role: string;
  outcome: string;
  avatar: string;
}

const TESTIMONIALS: Testimonial[] = [
  {
    name: 'Sneha R.',
    quote:
      'The resume rewrite alone was worth it — recruiters started calling me within a week.',
    role: 'Software Engineer',
    outcome: 'Placed in 4 weeks',
    avatar: '/career-plans/avatars/avatar-1.svg',
  },
  {
    name: 'Arjun M.',
    quote:
      'The 1:1 session fixed exactly what was missing in my interview approach.',
    role: 'Marketing Manager',
    outcome: '3 interview calls in 2 weeks',
    avatar: '/career-plans/avatars/avatar-2.svg',
  },
  {
    name: 'Kavya P.',
    quote:
      'As a fresher I had no idea how to present myself. My plan made it simple.',
    role: 'Recent Graduate',
    outcome: 'First job offer as a fresher',
    avatar: '/career-plans/avatars/avatar-3.svg',
  },
  {
    name: 'Ravi V.',
    quote:
      'The mock interview with real feedback gave me the confidence to negotiate.',
    role: 'Senior IT Professional',
    outcome: '40% salary hike',
    avatar: '/career-plans/avatars/avatar-4.svg',
  },
  {
    name: 'Nisha D.',
    quote:
      'Clean process, quick turnaround, and genuinely useful feedback on my profile.',
    role: 'HR Professional',
    outcome: 'Interview-ready in 10 days',
    avatar: '/career-plans/avatars/avatar-5.svg',
  },
  {
    name: 'Aditya S.',
    quote:
      'They helped me position my transferable skills — I finally got calls in the new field.',
    role: 'Career Changer',
    outcome: 'Switched industry successfully',
    avatar: '/career-plans/avatars/avatar-6.svg',
  },
];

export default function Testimonials() {
  return (
    <section className="pt-14 pb-14 lg:pt-16 lg:pb-16">
      <div className="max-w-[1200px] mx-auto px-5">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-6">
            What Our Users Say
          </h2>
          <p className="text-lg text-joblumin-text-muted leading-relaxed">
            Real results from real job seekers.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {TESTIMONIALS.map((testimonial, index) => (
            <Card
              key={index}
              className="bg-joblumin-bg-primary rounded-2xl border border-joblumin-text-muted/20 p-8 shadow-lg hover:shadow-xl transition-all duration-500"
            >
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, starIndex) => (
                  <Star
                    key={starIndex}
                    className="h-4 w-4 text-joblumin-accent-yellow fill-current"
                  />
                ))}
              </div>
              <p className="text-joblumin-text-secondary leading-relaxed mb-6">
                &quot;{testimonial.quote}&quot;
              </p>
              <div className="flex items-center gap-3">
                <img
                  src={testimonial.avatar}
                  alt={testimonial.name}
                  className="w-10 h-10 rounded-full"
                />
                <div>
                  <div className="font-semibold text-joblumin-text-primary text-sm">
                    {testimonial.name}
                  </div>
                  <div className="text-xs text-joblumin-text-muted">
                    {testimonial.role}
                  </div>
                  <div className="text-xs font-medium text-joblumin-text-muted">
                    {testimonial.outcome}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
