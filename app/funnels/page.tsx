import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Compass, Sparkles } from 'lucide-react';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import Breadcrumb from '@/components/Breadcrumb';
import { funnelApi } from '@/services/lms';
import { formatPrice } from '@/services/lms';
import type { LmsFunnelDirectoryItem } from '@/types/lms';

// ISR — funnel directory refreshes every 5 minutes.
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Programs & Offers',
  description: 'Explore joblumin programs, workshops and offers designed to get you hired faster.',
};

const TYPE_LABELS: Array<[string, string]> = [
  ['webinar', 'Webinar'],
  ['ai_kickstart', 'AI Kickstart'],
  ['career_accelerator', 'Career Accelerator'],
  ['professional_readiness', 'Professional Readiness'],
  ['career_launch', 'Career Launch'],
  ['institutional_partnership', 'Institutional Partnership'],
];

const KNOWN_TYPES = new Set(TYPE_LABELS.map(([type]) => type));

function typeLabel(type: string): string {
  return TYPE_LABELS.find(([t]) => t === type)?.[1] ?? type;
}

/** Entry price (paise) from the directory payload's `pricing` object; null when non-numeric. */
function entryPrice(pricing: unknown): number | null {
  if (typeof pricing === 'number') return Math.round(pricing) * 100;
  if (typeof pricing === 'string') {
    const n = Number(pricing.replace(/[₹,\s]/g, ''));
    return Number.isNaN(n) ? null : Math.round(n) * 100;
  }
  if (pricing && typeof pricing === 'object') {
    const p = pricing as Record<string, unknown>;
    for (const key of ['full_price', 'full', 'school_price', 'school', 'college_price', 'college']) {
      const v = p[key];
      if (typeof v === 'number') return Math.round(v) * 100;
      if (typeof v === 'string') {
        const n = Number(v.replace(/[₹,\s]/g, ''));
        if (!Number.isNaN(n)) return Math.round(n) * 100;
      }
    }
  }
  return null;
}

function ctaLabel(type: string): string {
  if (type === 'webinar') return 'Reserve a seat';
  if (type === 'institutional_partnership') return 'Partner with us';
  return 'Learn more';
}

export default async function FunnelsDirectoryPage() {
  let funnels: LmsFunnelDirectoryItem[] = [];
  try {
    funnels = await funnelApi.getFunnels();
  } catch {
    // Backend unreachable during build/dev — render the friendly empty state.
    funnels = [];
  }

  const groups = TYPE_LABELS.map(([type, label]) => ({
    type,
    label,
    items: funnels.filter((f) => f.type === type),
  })).filter((group) => group.items.length > 0);
  const others = funnels.filter((f) => !KNOWN_TYPES.has(f.type));
  if (others.length > 0) {
    groups.push({ type: '__other', label: 'More programs', items: others });
  }

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      <Breadcrumb
        items={[{ name: 'Programs & Offers', current: true }]}
        className="mx-auto max-w-[1200px] px-5 py-4"
      />

      <div className="min-h-screen bg-gradient-to-br from-joblumin-bg-light to-white">
        <section className="relative overflow-hidden bg-gradient-to-br from-joblumin-dark-navy to-joblumin-deep-blue text-white">
          <div className="max-w-[1200px] mx-auto px-5 py-16 lg:py-20">
            <h1 className="text-3xl lg:text-4xl font-bold mb-4">Programs & Offers</h1>
            <p className="text-lg text-white/90 max-w-2xl">
              Pick a program below, drop your details, and our team will reach out with next steps.
            </p>
          </div>
        </section>

        <section className="py-12 lg:py-16">
          <div className="max-w-[1200px] mx-auto px-5">
            {funnels.length === 0 ? (
              <div className="text-center py-16">
                <Compass className="h-12 w-12 text-joblumin-primary-teal/50 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-joblumin-text-primary mb-2">
                  No programs available right now
                </h2>
                <p className="text-joblumin-text-muted">
                  We are putting the finishing touches on our programs. Check back soon.
                </p>
              </div>
            ) : (
              <div className="space-y-12">
                {groups.map((group) => (
                  <div key={group.type}>
                    <h2 className="text-2xl font-bold text-joblumin-text-primary mb-1">
                      {group.label}
                    </h2>
                    <p className="text-sm text-joblumin-text-muted mb-5">
                      {typeLabel(group.type)}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {group.items.map((funnel) => {
                        const price =
                          funnel.type === 'webinar' ? 0 : entryPrice(funnel.pricing);
                        return (
                          <Link
                            key={funnel.id}
                            href={`/funnels/${funnel.slug}`}
                            className="group flex flex-col rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:shadow-lg hover:border-joblumin-primary-teal/40"
                          >
                            <div className="flex items-center gap-2 mb-3">
                              <Sparkles className="h-5 w-5 text-joblumin-primary-teal" />
                              <span className="text-xs font-medium uppercase tracking-wide text-joblumin-text-muted capitalize">
                                {funnel.type.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <h2 className="text-lg font-semibold text-joblumin-text-primary group-hover:text-joblumin-primary-teal mb-2">
                              {funnel.name}
                            </h2>
                            {funnel.meta_description && (
                              <p className="text-sm text-joblumin-text-muted line-clamp-3 mb-4">
                                {funnel.meta_description}
                              </p>
                            )}
                            {price != null && (
                              <span className="mb-3 text-sm font-semibold text-joblumin-text-primary">
                                {price > 0 ? `From ${formatPrice(price)}` : 'Free'}
                              </span>
                            )}
                            {price == null && funnel.type === 'institutional_partnership' && (
                              <span className="mb-3 text-sm font-semibold text-joblumin-text-primary">
                                Partnership plans
                              </span>
                            )}
                            <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-joblumin-primary-teal">
                              {ctaLabel(funnel.type)}
                              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <Footer />
    </>
  );
}
