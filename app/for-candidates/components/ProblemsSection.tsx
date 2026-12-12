'use client';

import React from 'react';
import { logger } from '@/app/lib/logger';
import { AlertCircle, Clock, Search, Target, Zap, Shield } from 'lucide-react';

export default function ProblemsSection() {
  const scrollToSolutions = () => {
    // Look for Core Features & Solutions section by various possible IDs/classes
    const solutionsSection = document.querySelector('#core-features') ||
      document.querySelector('#features-solutions') ||
      document.querySelector('.core-features') ||
      document.querySelector('.features-solutions') ||
      document.querySelector('[data-section="core-features"]') ||
      document.querySelector('[data-section="features-solutions"]') ||
      // Find by heading text as fallback
      Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'))
        .find(el => el.textContent?.toLowerCase().includes('core features') ||
          el.textContent?.toLowerCase().includes('features & solutions') ||
          el.textContent?.toLowerCase().includes('our core features') ||
          el.textContent?.toLowerCase().includes('solutions'))?.parentElement;

    if (solutionsSection) {
      solutionsSection.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    } else {
      logger.debug('Core Features & Solutions section not found');
    }
  };

  const problems = [
    {
      icon: <Search className="w-8 h-8" />,
      title: 'Endless Job Searching',
      description: 'Spending hours browsing through irrelevant job postings that don\'t match your skills or career goals.',
      stat: '73%',
      statLabel: 'of job seekers waste time on irrelevant applications'
    },
    {
      icon: <AlertCircle className="w-8 h-8" />,
      title: 'Application Black Holes',
      description: 'Submitting applications and never hearing back, leaving you wondering what went wrong.',
      stat: '67%',
      statLabel: 'of applications never get a response'
    },
    {
      icon: <Target className="w-8 h-8" />,
      title: 'Skills Mismatch',
      description: 'Finding jobs that either under-utilize your skills or require expertise you don\'t have.',
      stat: '45%',
      statLabel: 'feel overqualified or underqualified for available positions'
    },
    {
      icon: <Clock className="w-8 h-8" />,
      title: 'Lengthy Hiring Process',
      description: 'Dealing with slow, outdated recruitment processes that drag on for months.',
      stat: '89 days',
      statLabel: 'average time to get hired in traditional processes'
    }
  ];

  return (
    <section className="py-16 lg:py-24 bg-white">
      <div className="max-w-[1200px] mx-auto px-5">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-6">
            Tired of the Traditional Job Search Struggle?
          </h2>
          <p className="text-lg text-joblumin-text-muted leading-relaxed">
            You're not alone. Millions of professionals face the same frustrating challenges in today's job market.
            Here are the most common problems that waste your time and energy.
          </p>
        </div>

        {/* Problems Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
          {problems.map((problem, index) => (
            <div
              key={index}
              className="bg-gradient-to-br from-red-50 to-orange-50 rounded-2xl p-8 border border-red-100 hover:shadow-xl hover:border-red-200 transition-all duration-300 group"
            >
              {/* Problem Icon */}
              <div className="flex items-start gap-4 mb-6">
                <div className="flex-shrink-0 w-16 h-16 bg-red-100 rounded-xl flex items-center justify-center text-red-600 group-hover:bg-red-200 transition-colors duration-300">
                  {problem.icon}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-joblumin-text-primary mb-2 group-hover:text-red-700 transition-colors duration-300">
                    {problem.title}
                  </h3>
                </div>
              </div>

              {/* Problem Description */}
              <p className="text-joblumin-text-muted leading-relaxed mb-6">
                {problem.description}
              </p>

              {/* Problem Statistic */}
              <div className="bg-white/80 backdrop-blur-sm rounded-lg p-4 border border-red-100">
                <div className="flex items-center gap-3">
                  <div className="text-2xl font-bold text-red-600">
                    {problem.stat}
                  </div>
                  <div className="text-sm text-joblumin-text-muted">
                    {problem.statLabel}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Call to Action */}
        <div className="text-center mt-16">
          <div className="bg-gradient-to-br from-joblumin-soft-teal-bg to-joblumin-bg-light rounded-2xl p-8 border border-joblumin-primary-teal/20 max-w-4xl mx-auto">
            <h3 className="text-2xl font-bold text-joblumin-text-primary mb-4">
              Ready to Break Free from These Problems?
            </h3>
            <p className="text-lg text-joblumin-text-muted mb-6">
              Joblumin's advanced platform eliminates these frustrations and connects you with opportunities that truly match your potential.
            </p>
            <button
              onClick={scrollToSolutions}
              className="bg-gradient-to-r from-joblumin-bright-coral to-joblumin-accent-yellow text-white px-8 py-4 rounded-lg font-semibold hover:transform hover:-translate-y-1 hover:shadow-2xl transition-all duration-300"
            >
              See How Joblumin Solves This
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}