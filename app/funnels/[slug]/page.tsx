import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import Breadcrumb from '@/components/Breadcrumb';
import JSONLDScript from '@/components/lms/JSONLDScript';
import FunnelLeadForm from '@/components/lms/FunnelLeadForm';
import FunnelCourseLanding from '@/components/lms/FunnelCourseLanding';
import { funnelApi } from '@/services/lms';
import type { LmsFunnel, LmsCourseCard } from '@/types/lms';

// ISR — funnel pages refresh every 5 minutes.
export const revalidate = 300;

interface PageProps {
  params: { slug: string };
}

function resolvePrice(funnel: LmsFunnel): number | null {
  const config = (funnel.config ?? {}) as Record<string, unknown>;
  const sub = (typeof config.prices === 'object' && config.prices != null
    ? (config.prices as Record<string, unknown>)
    : {}) as Record<string, unknown>;

  const toPaise = (v: unknown): number | null => {
    if (typeof v === 'number') return Math.round(v) * 100;
    if (typeof v === 'string') {
      const n = Number(v.replace(/[₹,\s]/g, ''));
      return Number.isNaN(n) ? null : Math.round(n) * 100;
    }
    return null;
  };

  // Advertise the full program price when present; else the entry tier
  // (school for ai_kickstart) or the existing course-price fallback.
  for (const key of ['full_price', 'full', 'school_price', 'school', 'college_price', 'college', 'standard_price', 'standard']) {
    const v = toPaise(config[key]) ?? toPaise(sub[key]);
    if (v != null) return v;
  }

  if (funnel.course && 'price' in funnel.course) {
    const course = funnel.course as LmsCourseCard;
    return course.effective_price ?? course.price ?? null;
  }
  return null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  let funnel: LmsFunnel;
  try {
    funnel = await funnelApi.getFunnel(params.slug);
  } catch {
    // Disabled/unknown funnels 404 at the API — nothing to index.
    return {};
  }
  return {
    title: funnel.meta_title || funnel.name,
    description: funnel.meta_description || undefined,
  };
}

export default async function FunnelPage({ params }: PageProps) {
  let funnel: LmsFunnel;
  try {
    funnel = await funnelApi.getFunnel(params.slug);
  } catch {
    notFound();
  }

  const price = resolvePrice(funnel);
  const config = (funnel.config ?? {}) as Record<string, unknown>;
  const scheduledDate = typeof config.scheduled_date === 'string' ? config.scheduled_date : null;
  const isCourseFunnel = Array.isArray(config.courses) && (config.courses as unknown[]).length > 0;

  // 07.8 — webinar funnels carry Event schema; everything else Product.
  let jsonLd: Record<string, unknown>;
  if (funnel.type === 'webinar' && scheduledDate && scheduledDate.trim() !== '') {
    const start = new Date(scheduledDate);
    jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: funnel.name,
      startDate: Number.isNaN(start.getTime()) ? scheduledDate : start.toISOString(),
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
      location: {
        '@type': 'VirtualLocation',
        url: typeof config.meet_link === 'string' ? config.meet_link : undefined,
      },
      organizer: { '@type': 'Organization', name: 'JobLumin' },
      description: funnel.meta_description ?? undefined,
    };
  } else {
    jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: funnel.name,
    };
    if (funnel.meta_description) {
      jsonLd.description = funnel.meta_description;
    }
    if (price != null && price > 0) {
      jsonLd.offers = {
        '@type': 'Offer',
        price: (price / 100).toFixed(2),
        priceCurrency: 'INR',
      };
    }
  }

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      <Breadcrumb
        items={[
          { name: 'Programs & Offers', href: '/funnels' },
          { name: funnel.name, current: true },
        ]}
        className="mx-auto max-w-[1200px] px-5 py-4"
      />

      <JSONLDScript data={jsonLd} />

      {isCourseFunnel ? (
        <FunnelCourseLanding funnel={funnel} />
      ) : (
        <div className="min-h-screen bg-gradient-to-br from-joblumin-bg-light to-white">
          <section className="relative overflow-hidden bg-gradient-to-br from-joblumin-dark-navy to-joblumin-deep-blue text-white">
            <div className="max-w-[1200px] mx-auto px-5 py-16 lg:py-20">
              <p className="text-xs font-medium uppercase tracking-wide text-joblumin-seafoam-green mb-3">
                {funnel.type}
              </p>
              <h1 className="text-3xl lg:text-4xl font-bold mb-4">{funnel.name}</h1>
              {funnel.meta_description && (
                <p className="text-lg text-white/90 max-w-2xl">{funnel.meta_description}</p>
              )}
            </div>
          </section>

          <section className="py-12 lg:py-16">
            <div className="max-w-[1200px] mx-auto px-5">
              <FunnelLeadForm funnel={funnel} />
            </div>
          </section>
        </div>
      )}

      <Footer />
    </>
  );
}
