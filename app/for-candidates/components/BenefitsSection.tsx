'use client';

import React from 'react';
import { Clock, DollarSign, Users, TrendingUp, Award, Globe } from 'lucide-react';

export default function BenefitsSection() {
  const benefits = [
    {
      icon: <Clock className="w-12 h-12" />,
      title: '10x Faster Job Search',
      description: 'Find relevant opportunities in minutes, not weeks. Our AI does the heavy lifting for you.',
      metric: '15+ hours saved per week',
      color: 'bg-blue-500'
    },
    {
      icon: <DollarSign className="w-12 h-12" />,
      title: 'Higher Salary Outcomes',
      description: 'Our users report 23% higher starting salaries compared to traditional job search methods.',
      metric: '23% salary increase on average',
      color: 'bg-green-500'
    },
    {
      icon: <Users className="w-12 h-12" />,
      title: 'Quality Over Quantity',
      description: 'Get matched with fewer, better-fit positions that align with your career goals.',
      metric: '5x higher interview rate',
      color: 'bg-joblumin-primary-teal'
    },
    {
      icon: <TrendingUp className="w-12 h-12" />,
      title: 'Career Growth Focus',
      description: 'Find roles that offer clear advancement paths and skill development opportunities.',
      metric: '78% get promoted within 2 years',
      color: 'bg-purple-500'
    },
    {
      icon: <Award className="w-12 h-12" />,
      title: 'Premium Company Access',
      description: 'Get discovered by top-tier companies actively seeking candidates like you.',
      metric: '500+ fortune companies',
      color: 'bg-joblumin-bright-coral'
    },
    {
      icon: <Globe className="w-12 h-12" />,
      title: 'Remote & Global Opportunities',
      description: 'Access remote positions and international opportunities from anywhere.',
      metric: '60% remote job options',
      color: 'bg-indigo-500'
    }
  ];

  return (
    <section className="py-16 lg:py-24 bg-white">
      <div className="max-w-[1200px] mx-auto px-5">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-6">
            Why Choose Joblumin?
          </h2>
          <p className="text-lg text-joblumin-text-muted leading-relaxed">
            Join thousands of professionals who've transformed their careers with our platform.
            Here's what makes the difference.
          </p>
        </div>

        {/* Benefits Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          {benefits.map((benefit, index) => (
            <div
              key={index}
              className="group relative bg-gradient-to-br from-gray-50 to-white rounded-2xl p-8 border border-gray-100 hover:border-joblumin-primary-teal/30 hover:shadow-xl transition-all duration-500"
            >
              {/* Background Pattern */}
              <div className="absolute top-0 right-0 w-20 h-20 opacity-5 group-hover:opacity-10 transition-opacity duration-300">
                <div className="w-full h-full bg-gradient-to-br from-joblumin-primary-teal to-joblumin-accent-yellow rounded-full"></div>
              </div>

              {/* Icon */}
              <div className={`${benefit.color} w-20 h-20 rounded-2xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform duration-300`}>
                {benefit.icon}
              </div>

              {/* Title */}
              <h3 className="text-xl font-bold text-joblumin-text-primary mb-4 group-hover:text-joblumin-primary-teal transition-colors duration-300">
                {benefit.title}
              </h3>

              {/* Description */}
              <p className="text-joblumin-text-muted leading-relaxed mb-4">
                {benefit.description}
              </p>

              {/* Metric */}
              <div className="inline-flex items-center px-4 py-2 bg-joblumin-soft-teal-bg rounded-full">
                <span className="text-sm font-semibold text-joblumin-primary-teal">
                  {benefit.metric}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Success Stats */}
        <div className="bg-gradient-to-r from-joblumin-dark-navy to-joblumin-deep-blue rounded-2xl p-8 lg:p-12 text-white">
          <div className="text-center mb-8">
            <h3 className="text-2xl lg:text-3xl font-bold mb-4">
              Proven Results That Speak for Themselves
            </h3>
            <p className="text-lg text-white/90">
              Our platform delivers measurable outcomes for job seekers across all industries.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { number: '50K+', label: 'Active Users' },
              { number: '15K+', label: 'Jobs Filled' },
              { number: '98%', label: 'Success Rate' },
              { number: '2.5x', label: 'Faster Hiring' }
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl lg:text-4xl font-bold mb-2 text-joblumin-accent-yellow">
                  {stat.number}
                </div>
                <div className="text-sm lg:text-base text-white/80">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}