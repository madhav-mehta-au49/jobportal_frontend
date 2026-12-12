'use client';

import React from 'react';
import { ArrowRight, Zap, Users, TrendingUp } from 'lucide-react';

export default function CTASection() {
  return (
    <section className="py-16 lg:py-24 bg-gradient-to-br from-joblumin-dark-navy via-joblumin-primary-teal to-joblumin-deep-blue relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 bg-joblumin-dark-navy/70"></div>
      <div className="absolute inset-0 overflow-hidden">
        {/* Floating particles */}
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-joblumin-accent-yellow rounded-full opacity-60 animate-particleFloat"
            style={{
              left: `${10 + i * 15}%`,
              animationDelay: `${i * 0.8}s`
            }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-[1200px] mx-auto px-5">
        <div className="text-center max-w-4xl mx-auto">
          {/* Main CTA Content */}
          <div className="mb-12">
            <h2 className="text-3xl lg:text-5xl font-bold text-white mb-6 leading-tight">
              Your Dream Job is Just One Click Away
            </h2>
            <p className="text-xl lg:text-2xl text-white/90 mb-8 leading-relaxed">
              Join 50,000+ professionals who've transformed their careers with Joblumin's advanced platform.
            </p>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <div className="w-12 h-12 bg-joblumin-accent-yellow rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-6 h-6 text-joblumin-dark-navy" />
              </div>
              <div className="text-3xl font-bold text-white mb-2">50K+</div>
              <p className="text-white/80 text-sm">Active Job Seekers</p>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <div className="w-12 h-12 bg-joblumin-seafoam-green rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div className="text-3xl font-bold text-white mb-2">98%</div>
              <p className="text-white/80 text-sm">Success Rate</p>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
              <div className="w-12 h-12 bg-joblumin-bright-coral rounded-full flex items-center justify-center mx-auto mb-4">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div className="text-3xl font-bold text-white mb-2">14 Days</div>
              <p className="text-white/80 text-sm">Average Time to Interview</p>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-12">
            <button className="group bg-gradient-to-r from-joblumin-bright-coral to-joblumin-accent-yellow text-white px-10 py-5 rounded-2xl font-bold text-lg hover:transform hover:-translate-y-2 hover:shadow-2xl transition-all duration-300 flex items-center gap-3">
              Get Started Free Today
              <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform duration-300" />
            </button>

            <button className="border-3 border-white text-white px-10 py-5 rounded-2xl font-bold text-lg hover:bg-white hover:text-joblumin-primary-teal hover:transform hover:-translate-y-2 transition-all duration-300 backdrop-blur-sm">
              Watch 2-Minute Demo
            </button>
          </div>

          {/* Trust Indicators */}
          <div className="text-center">
            <p className="text-white/70 text-sm mb-4">
              ✓ No Credit Card Required • ✓ 14-Day Free Trial • ✓ Cancel Anytime
            </p>

            {/* Social Proof */}
            <div className="flex flex-wrap justify-center items-center gap-6 text-white/60 text-sm">
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="w-8 h-8 bg-gradient-to-br from-joblumin-primary-teal to-joblumin-seafoam-green rounded-full border-2 border-white"></div>
                  ))}
                </div>
                <span>Join 50,000+ professionals</span>
              </div>
            </div>
          </div>
        </div>

        {/* Secondary CTA Section */}
        <div className="mt-20 bg-white/5 backdrop-blur-md rounded-3xl p-8 lg:p-12 border border-white/20 max-w-5xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <h3 className="text-2xl lg:text-3xl font-bold text-white mb-4">
                Still Not Sure? Let's Talk!
              </h3>
              <p className="text-lg text-white/90 mb-6">
                Schedule a free consultation with our career experts. We'll show you exactly how Joblumin can accelerate your job search and help you land your dream role.
              </p>

              <div className="space-y-3">
                {[
                  'Personalized job search strategy',
                  'AI matching demo with real jobs',
                  'Profile optimization tips',
                  'Market insights for your industry'
                ].map((benefit, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-joblumin-accent-yellow rounded-full"></div>
                    <span className="text-white/90">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="text-center lg:text-left">
              <div className="bg-white rounded-2xl p-6 mb-6">
                <div className="text-2xl font-bold text-joblumin-text-primary mb-2">
                  Free 30-Minute Consultation
                </div>
                <div className="text-joblumin-text-muted mb-4">
                  One-on-one with a career expert
                </div>
                <div className="flex items-center justify-center gap-2 text-sm text-joblumin-text-muted">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <span>Available today</span>
                </div>
              </div>

              <button className="w-full bg-white text-joblumin-primary-teal px-8 py-4 rounded-xl font-semibold hover:bg-gray-100 hover:transform hover:-translate-y-1 transition-all duration-300">
                Schedule Free Consultation
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}