'use client';

import React, { useEffect, useState } from 'react';
import { Lock, Video, Star, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  trackEvent,
  EVENT_CATEGORIES,
  ANALYTICS_EVENTS,
} from '@/app/lib/analytics';

const TRUST_BADGES = [
  { icon: Lock, label: 'Secure Cashfree payment' },
  { icon: Video, label: 'Instant Google Meet booking' },
  { icon: Star, label: '4.8/5 rating' },
];

const CAREER_WORDS = [
  'ATS-friendly Resumes',
  '1:1 HR Counseling',
  'Mock Interviews',
  'LinkedIn & Naukri Profile Optimization',
  'Interview-Ready Skills',
];

export default function Hero({
  children,
}: {
  children?: React.ReactNode;
}) {
  const [animatedText, setAnimatedText] = useState('');

  // Typing animation - mirrors for-candidates HeroSection typeText() logic
  useEffect(() => {
    let currentIndex = 0;
    let currentCharIndex = 0;
    let isDeleting = false;
    let timeoutId: NodeJS.Timeout;

    function typeText() {
      const currentText = CAREER_WORDS[currentIndex];

      if (!currentText) return;

      if (!isDeleting) {
        if (currentCharIndex <= currentText.length) {
          setAnimatedText(currentText.substring(0, currentCharIndex));
          currentCharIndex++;

          if (currentCharIndex > currentText.length) {
            timeoutId = setTimeout(() => {
              isDeleting = true;
              typeText();
            }, 2000);
            return;
          }
        }
      } else {
        if (currentCharIndex >= 0) {
          setAnimatedText(currentText.substring(0, currentCharIndex));
          currentCharIndex--;

          if (currentCharIndex < 0) {
            isDeleting = false;
            currentIndex = (currentIndex + 1) % CAREER_WORDS.length;
            currentCharIndex = 0;

            timeoutId = setTimeout(() => {
              typeText();
            }, 500);
            return;
          }
        }
      }

      const speed = isDeleting ? 50 : 100;
      timeoutId = setTimeout(typeText, speed);
    }

    typeText();

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, []);

  const scrollToId = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    trackEvent('career_plans_hero_view', {
      category: EVENT_CATEGORIES.CONTENT_CONSUMPTION,
      content_type: 'career_plans_hero',
      content_name: 'Career Plans Hero',
      page: '/career-plans',
    });
  }, []);

  const handleViewPlans = () => {
    scrollToId('plans');
    trackEvent(ANALYTICS_EVENTS.CTA_BUTTON_CLICKED, {
      category: EVENT_CATEGORIES.ENGAGEMENT,
      cta: 'View Plans',
      cta_target: '#plans',
    });
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-joblumin-dark-navy to-joblumin-deep-blue text-joblumin-pure-white">
      <div className="max-w-[1200px] mx-auto px-5 pt-14 pb-16 lg:pt-28 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:items-start">
          <div className="lg:col-start-1 lg:row-start-1">
            <Badge className="bg-joblumin-primary-teal/20 text-joblumin-seafoam-green border-joblumin-primary-teal/30 mb-4">
              <Sparkles className="h-3 w-3 mr-1" aria-hidden="true" />
              Career Plans
            </Badge>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight mb-6">
              Get Hired Faster with{' '}
              <span className="text-joblumin-seafoam-green">{animatedText}</span>
              <span className="animate-blink text-joblumin-primary-teal">|</span>
            </h1>
          </div>

          <div className="lg:col-start-2 lg:row-start-1 lg:row-span-2">
            {children}
          </div>

          <div className="lg:col-start-1 lg:row-start-2">
            <p className="text-base lg:text-lg text-joblumin-pure-white/90 leading-relaxed mb-8">
              ATS-friendly resumes, 1:1 coaching with real HRs, and mock
              interviews — auto-scheduled on Google Meet, so you land more
              interview calls, faster.
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap gap-x-8 gap-y-4 mb-8">
              {TRUST_BADGES.map((item, index) => {
                const Icon = item.icon;
                return (
                  <div key={index} className="flex items-center gap-2">
                    <Icon
                      className="h-4 w-4 text-joblumin-seafoam-green"
                      aria-hidden="true"
                    />
                    <span className="text-sm text-joblumin-pure-white/90">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
            <button
              onClick={handleViewPlans}
              className="text-joblumin-seafoam-green font-semibold hover:underline"
            >
              Compare plan details ↓
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
