'use client'

import { useEffect, useRef } from 'react';
import { useAnalytics } from '@/app/components/analytics/AnalyticsProvider';
import { ANALYTICS_EVENTS, EVENT_CATEGORIES } from '@/app/lib/analytics';

interface AnalyticsTrackingClientProps {
  children: React.ReactNode;
  sectionId: string;
  eventType: 'stats' | 'testimonials' | 'features';
}

export default function AnalyticsTrackingClient({ 
  children, 
  sectionId, 
  eventType 
}: AnalyticsTrackingClientProps) {
  const { trackEvent } = useAnalytics();
  const hasTracked = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasTracked.current) {
            hasTracked.current = true;
            
            switch (eventType) {
              case 'stats':
                trackEvent(ANALYTICS_EVENTS.STATS_SECTION_VIEWED, {
                  category: EVENT_CATEGORIES.CONTENT_CONSUMPTION,
                  page: 'homepage',
                });
                break;
              case 'testimonials':
                trackEvent(ANALYTICS_EVENTS.TESTIMONIAL_SECTION_VIEWED, {
                  category: EVENT_CATEGORIES.CONTENT_CONSUMPTION,
                  page: 'homepage',
                });
                break;
            }
          }
        });
      },
      { threshold: 0.5 }
    );

    const section = document.getElementById(sectionId);
    if (section) {
      observer.observe(section);
    }

    return () => {
      if (section) {
        observer.unobserve(section);
      }
    };
  }, [sectionId, eventType, trackEvent]);

  return <>{children}</>;
}