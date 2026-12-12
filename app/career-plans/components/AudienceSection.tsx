'use client';

import React from 'react';
import { GraduationCap, Briefcase, RefreshCw, Users } from 'lucide-react';

const AUDIENCES = [
  {
    icon: GraduationCap,
    title: 'Freshers & Graduates',
    description:
      'No experience? We build your ATS-friendly resume and guide your first job search, step by step.',
  },
  {
    icon: Briefcase,
    title: 'Job Switchers',
    description:
      'Polish your profile, practice interviews, and land a better role — faster.',
  },
  {
    icon: RefreshCw,
    title: 'Career Changers',
    description:
      'We position your transferable skills so you can switch fields with confidence.',
  },
  {
    icon: Users,
    title: 'IT & Non-IT Professionals',
    description:
      'From engineering to marketing to HR — a 1:1 session tailored to your industry.',
  },
];

export default function AudienceSection() {
  return (
    <section className="pt-14 pb-14 lg:pt-16 lg:pb-16">
      <div className="max-w-[1200px] mx-auto px-5">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-4">
            Who is this for?
          </h2>
          <p className="text-lg text-joblumin-text-muted leading-relaxed">
            Career plans built for job seekers at every stage.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-8">
          {AUDIENCES.map((audience, index) => {
            const Icon = audience.icon;
            return (
              <div
                key={index}
                className="bg-joblumin-bg-primary rounded-2xl border border-joblumin-bg-subtle p-6 lg:p-8 text-center shadow-sm hover:shadow-lg transition-all duration-500"
              >
                <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-joblumin-primary-teal/10 flex items-center justify-center">
                  <Icon className="h-7 w-7 text-joblumin-primary-teal" />
                </div>
                <h3 className="text-base lg:text-lg font-semibold text-joblumin-text-primary mb-2">
                  {audience.title}
                </h3>
                <p className="text-sm text-joblumin-text-muted leading-relaxed">
                  {audience.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
