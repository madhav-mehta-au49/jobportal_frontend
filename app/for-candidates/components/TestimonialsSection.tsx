'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { Star, Quote, ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface SuccessStory {
  id: number;
  name: string;
  role: string;
  company: string;
  quote: string;
  image_url: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export default function TestimonialsSection() {
  const [successStories, setSuccessStories] = useState<SuccessStory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSuccessStories();
  }, []);

  const fetchSuccessStories = async () => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/success-stories?limit=3`);

      if (!response.ok) throw new Error('Failed to fetch success stories');

      const data = await response.json();

      if (data.status === 'success' && Array.isArray(data.data)) {
        setSuccessStories(data.data);
      }
    } catch (error) {
      logger.error('Error fetching success stories:', error);
      // Keep fallback testimonials if API fails   
    } finally {
      setLoading(false);
    }
  };

  const scrollToHorizontalSignup = () => {
    // Look for horizontal signup section by various possible selectors
    const horizontalSignupSection = document.querySelector('#horizontal-signup') ||
      document.querySelector('.horizontal-signup') ||
      document.querySelector('.horizontal-signup-section') ||
      document.querySelector('[data-section="horizontal-signup"]') ||
      // Find by more specific heading text for horizontal signup
      Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'))
        .find(el => el.textContent?.toLowerCase().includes('join 50,000+ successful') ||
          el.textContent?.toLowerCase().includes('successful job seekers') ||
          el.textContent?.toLowerCase().includes('create your account'))?.parentElement ||
      // Look for the last section on the page (horizontal signup is usually at the bottom)
      Array.from(document.querySelectorAll('section')).pop();

    if (horizontalSignupSection) {
      horizontalSignupSection.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    } else {
      logger.debug('Horizontal signup section not found');
    }
  };

  return (
    <section className="py-16 lg:py-24 bg-gradient-to-br from-joblumin-bg-light to-joblumin-soft-teal-bg">
      <div className="max-w-[1200px] mx-auto px-5">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-joblumin-text-primary mb-6">
            Success Stories from Real Users
          </h2>
          <p className="text-lg text-joblumin-text-muted leading-relaxed">
            Don't just take our word for it. Here's what professionals like you are saying about their Joblumin experience.
          </p>
        </div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          {loading ? (
            // Loading skeleton
            [...Array(3)].map((_, index) => (
              <div key={index} className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 animate-pulse">
                <div className="flex items-center justify-between mb-6">
                  <div className="w-8 h-8 bg-gray-200 rounded"></div>
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="w-4 h-4 bg-gray-200 rounded"></div>
                    ))}
                  </div>
                </div>
                <div className="space-y-2 mb-6">
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
                <div className="bg-gray-100 rounded-lg p-3 mb-6">
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-24"></div>
                    <div className="h-3 bg-gray-200 rounded w-32"></div>
                  </div>
                </div>
              </div>
            ))
          ) : successStories.length > 0 ? (
            successStories.map((story) => (
              <div
                key={story.id}
                className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl border border-gray-100 hover:border-joblumin-primary-teal/30 transition-all duration-500 group cursor-pointer"
              >
                {/* Quote Icon */}
                <div className="flex items-center justify-between mb-6">
                  <Quote className="w-8 h-8 text-joblumin-primary-teal opacity-60" />
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-joblumin-accent-yellow text-joblumin-accent-yellow" />
                    ))}
                  </div>
                </div>

                {/* Testimonial Text */}
                <p className="text-joblumin-text-muted leading-relaxed mb-6 italic">
                  "{story.quote}"
                </p>

                {/* User Info */}
                <div className="flex items-center gap-4 mt-6">
                  {story.image_url ? (
                    <img
                      src={story.image_url}
                      alt={story.name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-joblumin-primary-teal"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        target.nextElementSibling?.classList.remove('hidden');
                      }}
                    />
                  ) : null}
                  <div className={`w-12 h-12 bg-gradient-to-br from-joblumin-primary-teal to-joblumin-seafoam-green rounded-full flex items-center justify-center ${story.image_url ? 'hidden' : ''}`}>
                    <span className="text-white font-semibold text-sm">
                      {story.name.split(' ').map(n => n[0]).join('')}
                    </span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-joblumin-text-primary">
                      {story.name}
                    </h4>
                    <p className="text-sm text-joblumin-text-muted">
                      {story.role}{story.company ? ` at ${story.company}` : ''}
                    </p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            // No stories available message
            <div className="col-span-full text-center py-12">
              <p className="text-joblumin-text-muted text-lg">No success stories available at the moment.</p>
              <p className="text-sm text-joblumin-text-muted mt-2">Check back soon for inspiring career stories!</p>
            </div>
          )}
        </div>

        {/* Overall Stats */}
        <div className="bg-white rounded-2xl p-8 lg:p-12 shadow-xl border border-gray-100">
          <div className="text-center mb-8">
            <h3 className="text-2xl lg:text-3xl font-bold text-joblumin-text-primary mb-4">
              Join the Success Community
            </h3>
            <p className="text-lg text-joblumin-text-muted">
              Thousands of professionals have transformed their careers with Joblumin.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div className="text-center">
              <div className="text-3xl lg:text-4xl font-bold text-joblumin-primary-teal mb-2">
                4.9/5
              </div>
              <div className="flex justify-center gap-1 mb-2">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-joblumin-accent-yellow text-joblumin-accent-yellow" />
                ))}
              </div>
              <p className="text-sm text-joblumin-text-muted">Average User Rating</p>
            </div>

            <div className="text-center">
              <div className="text-3xl lg:text-4xl font-bold text-joblumin-primary-teal mb-2">
                92%
              </div>
              <p className="text-sm text-joblumin-text-muted">Would Recommend to Friends</p>
            </div>

            <div className="text-center">
              <div className="text-3xl lg:text-4xl font-bold text-joblumin-primary-teal mb-2">
                15K+
              </div>
              <p className="text-sm text-joblumin-text-muted">Success Stories</p>
            </div>
          </div>

          <div className="text-center flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              href="/#testimonials-section"
              className="inline-flex items-center gap-2 bg-white text-joblumin-primary-teal px-6 py-3 rounded-lg font-semibold border-2 border-joblumin-primary-teal hover:bg-joblumin-primary-teal hover:text-white transition-all duration-300"
            >
              View All Success Stories
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              onClick={scrollToHorizontalSignup}
              className="bg-gradient-to-r from-joblumin-bright-coral to-joblumin-accent-yellow text-white px-8 py-4 rounded-lg font-semibold hover:transform hover:-translate-y-1 hover:shadow-2xl transition-all duration-300"
            >
              Start Your Success Story
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}