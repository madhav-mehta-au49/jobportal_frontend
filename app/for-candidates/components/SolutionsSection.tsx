'use client';

import React from 'react';
import { logger } from '@/app/lib/logger';
import { Bot, Target, Zap, Users, TrendingUp, Shield } from 'lucide-react';

export default function SolutionsSection() {
  const scrollToSignupForm = () => {
    // Look for hero section signup form by various possible selectors
    const heroSection = document.querySelector('#hero') ||
      document.querySelector('.hero-section') ||
      document.querySelector('[data-section="hero"]') ||
      // Look for signup form elements
      document.querySelector('.signup-form') ||
      document.querySelector('#signup-form') ||
      // Find form elements in hero
      document.querySelector('form') ||
      // Fallback to top of page
      document.body;

    if (heroSection) {
      heroSection.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToVideoSection = () => {
    // Look for video section by various possible selectors
    const videoSection = document.querySelector('#video') ||
      document.querySelector('#demo-video') ||
      document.querySelector('.video-section') ||
      document.querySelector('.demo-section') ||
      document.querySelector('[data-section="video"]') ||
      document.querySelector('[data-section="demo"]') ||
      // Find by video element
      document.querySelector('video')?.parentElement ||
      // Find by heading text
      Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'))
        .find(el => el.textContent?.toLowerCase().includes('video') ||
          el.textContent?.toLowerCase().includes('demo') ||
          el.textContent?.toLowerCase().includes('watch'))?.parentElement;

    if (videoSection) {
      videoSection.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    } else {
      logger.debug('Video section not found');
    }
  };

  const solutions = [
    {
      icon: <Bot className="w-8 h-8" />,
      title: 'Smart Job Matching',
      description: 'Our advanced system analyzes your skills, experience, and preferences to find jobs that are perfect fits.',
      benefits: ['98% match accuracy', 'Save 15+ hours per week', 'Higher interview success rate'],
      color: 'from-blue-500 to-purple-600'
    },
    {
      icon: <Target className="w-8 h-8" />,
      title: 'Smart Application Tracking',
      description: 'Never lose track of your applications again. Get real-time updates and insights on your job search progress.',
      benefits: ['Real-time status updates', 'Application analytics', 'Follow-up reminders'],
      color: 'from-joblumin-primary-teal to-joblumin-seafoam-green'
    },
    {
      icon: <Zap className="w-8 h-8" />,
      title: 'Instant Profile Optimization',
      description: 'Get smart suggestions to improve your profile and increase your visibility to top employers.',
      benefits: ['Profile strength score', 'Keyword optimization', 'Industry-specific tips'],
      color: 'from-joblumin-bright-coral to-joblumin-warm-coral'
    },
    {
      icon: <Users className="w-8 h-8" />,
      title: 'Direct Employer Connect',
      description: 'Skip the black hole. Connect directly with hiring managers and decision-makers at top companies.',
      benefits: ['Direct messaging', 'Company insights', 'Interview scheduling'],
      color: 'from-green-500 to-emerald-600'
    },
    {
      icon: <TrendingUp className="w-8 h-8" />,
      title: 'Career Growth Insights',
      description: 'Get personalized career advice and skill recommendations based on market trends and your goals.',
      benefits: ['Market trend analysis', 'Skill gap identification', 'Learning recommendations'],
      color: 'from-joblumin-accent-yellow to-yellow-500'
    },
    {
      icon: <Shield className="w-8 h-8" />,
      title: 'Privacy & Security First',
      description: 'Your job search stays confidential. Control who sees your profile and when you\'re looking.',
      benefits: ['Anonymous browsing', 'Profile visibility controls', 'Secure communications'],
      color: 'from-indigo-500 to-purple-600'
    }
  ];

  return (
    <section className="py-16 lg:py-24 bg-gradient-to-br from-joblumin-bg-light to-white">
      <div className="max-w-[1200px] mx-auto px-5">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-6">
            The Joblumin Advantage
          </h2>
          <p className="text-lg text-joblumin-text-muted leading-relaxed">
            Experience a smarter, faster, and more effective way to find your dream job.
            Our advanced platform transforms every aspect of your job search journey.
          </p>
        </div>

        {/* Solutions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {solutions.map((solution, index) => (
            <div
              key={index}
              className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl border border-gray-100 hover:border-joblumin-primary-teal/30 transition-all duration-500 group hover:-translate-y-2"
            >
              {/* Solution Icon */}
              <div className={`w-16 h-16 bg-gradient-to-r ${solution.color} rounded-xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform duration-300`}>
                {solution.icon}
              </div>

              {/* Solution Title */}
              <h3 className="text-xl font-bold text-joblumin-text-primary mb-4 group-hover:text-joblumin-primary-teal transition-colors duration-300">
                {solution.title}
              </h3>

              {/* Solution Description */}
              <p className="text-joblumin-text-muted leading-relaxed mb-6">
                {solution.description}
              </p>

              {/* Solution Benefits */}
              <ul className="space-y-2">
                {solution.benefits.map((benefit, benefitIndex) => (
                  <li key={benefitIndex} className="flex items-center text-sm">
                    <div className="w-2 h-2 bg-joblumin-primary-teal rounded-full mr-3 flex-shrink-0"></div>
                    <span className="text-joblumin-text-secondary font-medium">{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-16">
          <div className="bg-gradient-to-r from-joblumin-primary-teal to-joblumin-deep-blue rounded-2xl p-8 lg:p-12 text-white max-w-4xl mx-auto">
            <h3 className="text-2xl lg:text-3xl font-bold mb-4">
              Ready to Transform Your Job Search?
            </h3>
            <p className="text-lg mb-8 text-white/90">
              Join thousands of professionals who've already discovered a better way to find their dream jobs.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={scrollToSignupForm}
                className="bg-white text-joblumin-primary-teal px-8 py-4 rounded-lg font-semibold hover:bg-gray-100 hover:transform hover:-translate-y-1 transition-all duration-300 shadow-lg"
              >
                Start Free Today
              </button>
              <button
                onClick={scrollToVideoSection}
                className="border-2 border-white text-white px-8 py-4 rounded-lg font-semibold hover:bg-white hover:text-joblumin-primary-teal hover:transform hover:-translate-y-1 transition-all duration-300"
              >
                Watch Demo Video
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}