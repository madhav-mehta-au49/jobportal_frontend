'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface ServiceBlock {
  title: string;
  badge?: string;
  description: string;
  image: {
    src: string;
    alt: string;
    width: number;
    height: number;
  };
  features: string[];
}

const BLOCKS: ServiceBlock[] = [
  {
    title: 'Your 1:1 Career Counseling Session',
    description:
      'In your live session on Google Meet, an HR expert reviews your resume, maps out your job search, answers your questions, and shares practical interview tips — Starter gets a focused 10-minute session, while Professional & Premium get the full 30 minutes.',
    image: {
      src: '/career-plans/section-counseling.png',
      alt: 'Booking your 1:1 career counseling session with an HR expert on Google Meet',
      width: 1448,
      height: 1086,
    },
    features: [
      'Live session on Google Meet',
      'Resume and job-search strategy review',
      'Practical interview tips from a real HR',
    ],
  },
  {
    title: 'Resume, LinkedIn & Naukri — Built for You',
    description:
      'Your ATS-friendly resume is rebuilt with recruiter keywords and clean, ATS-safe formatting. We also handle your Naukri Profile Optimization and LinkedIn Profile Optimization — headline, summary, and keyword placement — so recruiters find you.',
    image: {
      src: '/career-plans/section-profiles.png',
      alt: 'ATS-friendly resume and recruiter profile built for you',
      width: 1448,
      height: 1086,
    },
    features: [
      'Resume rebuilt with recruiter keywords',
      'Naukri Profile Optimization',
      'LinkedIn Profile Optimization',
    ],
  },
  {
    title: 'Mock Interview with Real HR Feedback',
    badge: 'Premium Only',
    description:
      'Practice a real interview with an HR expert and get detailed, honest feedback on your answers, communication, and confidence — so you walk into the real interview ready. The mock interview is available only on the Premium plan.',
    image: {
      src: '/career-plans/section-mockinterview.png',
      alt: 'Mock interview practice with real HR feedback on the Premium plan',
      width: 1448,
      height: 1086,
    },
    features: [
      'Real interview practice with an HR expert',
      'Honest, detailed feedback on your answers',
      'Walk into the real interview confident',
    ],
  },
];

export default function ServiceSection() {
  return (
    <section className="pt-14 pb-14 lg:pt-16 lg:pb-16 bg-white">
      <div className="max-w-[1200px] mx-auto px-5">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-6">
            What you actually get
          </h2>
          <p className="text-lg text-joblumin-text-muted leading-relaxed">
            Every plan is built around real work from real HR experts — not
            templates. Here&apos;s exactly what we deliver, step by step.
          </p>
        </div>

        <div className="space-y-10 lg:space-y-14">
          {BLOCKS.map((block, index) => {
            const imageOnRight = index % 2 === 1;
            return (
              <div
                key={block.title}
                className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 items-center"
              >
                <div
                  className={`${
                    imageOnRight ? 'lg:order-2' : 'lg:order-1'
                  }`}
                >
                  <img
                    src={block.image.src}
                    alt={block.image.alt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto aspect-[4/3] object-contain bg-joblumin-bg-subtle rounded-2xl shadow-lg"
                  />
                </div>
                <div
                  className={`${
                    imageOnRight ? 'lg:order-1' : 'lg:order-2'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-3 mb-4">
                    {block.badge && (
                      <Badge className="bg-joblumin-primary-teal/10 text-joblumin-primary-teal border-joblumin-primary-teal/30">
                        {block.badge}
                      </Badge>
                    )}
                    <h3 className="text-2xl lg:text-3xl font-bold text-joblumin-text-primary">
                      {block.title}
                    </h3>
                  </div>
                  <p className="text-joblumin-text-muted leading-relaxed mb-6">
                    {block.description}
                  </p>
                  <ul className="space-y-3">
                    {block.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-3">
                        <span className="mt-0.5 h-6 w-6 rounded-full bg-joblumin-primary-teal/10 flex items-center justify-center flex-shrink-0">
                          <Check
                            className="h-4 w-4 text-joblumin-primary-teal"
                            aria-hidden="true"
                          />
                        </span>
                        <span className="text-sm font-medium text-joblumin-text-secondary leading-relaxed">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
