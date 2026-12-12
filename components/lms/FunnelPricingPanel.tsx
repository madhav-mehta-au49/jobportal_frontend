'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, GraduationCap, Mail } from 'lucide-react';
import { formatPrice } from '@/services/lms';
import { Button } from '@/components/ui/button';

export interface FunnelTier {
  key: string;
  label: string;
  pricePaise: number | null;
  rawPrice?: string;
  recommended?: boolean;
}

type FunnelLayout = 'webinar' | 'ai_kickstart' | 'career' | 'institutional' | null;

interface FunnelPricingPanelProps {
  /** The funnel's `config` JSON from F1. */
  config: Record<string, unknown>;
  /** Funnel type (career_accelerator/professional_readiness/career_launch share the career layout). */
  type?: string;
  /** Emitted on tier select: tier key + paise amount (null for non-numeric partner pricing). */
  onSelect?: (tierKey: string | null, pricePaise: number | null) => void;
  className?: string;
}

/** Rupee config price (number or '₹X,XXX' string) → paise; null when not numeric. */
function numericPrice(raw: unknown): number | null {
  if (typeof raw === 'number') return Math.round(raw) * 100;
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[₹,\s]/g, '');
  if (cleaned === '') return null;
  const n = Number(cleaned);
  return Number.isNaN(n) ? null : Math.round(n) * 100;
}

/** Reads a price key from the config (top-level or the `prices` sub-object). */
function priceOf(config: Record<string, unknown>, ...keys: string[]): number | null {
  const sub = (typeof config.prices === 'object' && config.prices != null
    ? (config.prices as Record<string, unknown>)
    : {}) as Record<string, unknown>;
  for (const key of keys) {
    const v = numericPrice(config[key]) ?? numericPrice(sub[key]);
    if (v != null) return v;
  }
  return null;
}

/** Layout chosen by explicit funnel type, else inferred from which price keys exist. */
function inferLayout(config: Record<string, unknown>): FunnelLayout {
  const sub = (typeof config.prices === 'object' && config.prices != null
    ? (config.prices as Record<string, unknown>)
    : {}) as Record<string, unknown>;
  const hasAny = (...keys: string[]) => keys.some((k) => config[k] != null || sub[k] != null);
  if (hasAny('school_price', 'school', 'college_price', 'college')) return 'ai_kickstart';
  if (
    hasAny('tier1_price', 'tier1_label', 'tier2_price', 'tier2_label', 'tier3_price', 'tier3_label') ||
    Array.isArray(config.tiers)
  ) {
    return 'institutional';
  }
  if (hasAny('full_price', 'full', 'standard_price', 'standard', 'scholarship_price', 'scholarship')) {
    return 'career';
  }
  if (config.scheduled_date != null) return 'webinar';
  return null;
}

function resolveTiers(layout: Exclude<FunnelLayout, null>, config: Record<string, unknown>): FunnelTier[] {
  if (layout === 'webinar') {
    return [{ key: 'free', label: 'Free Webinar', pricePaise: 0, recommended: true }];
  }
  if (layout === 'ai_kickstart') {
    const school = priceOf(config, 'school_price', 'school');
    const college = priceOf(config, 'college_price', 'college');
    const tiers: FunnelTier[] = [];
    if (school != null) tiers.push({ key: 'school', label: 'School', pricePaise: school });
    if (college != null) tiers.push({ key: 'college', label: 'College', pricePaise: college });
    return tiers;
  }
  if (layout === 'institutional') {
    const list = Array.isArray(config.tiers) ? (config.tiers as unknown[]) : [];
    const tiers: FunnelTier[] = [];
    for (let i = 1; i <= 3; i++) {
      const labelRaw = config[`tier${i}_label`] ?? list[i - 1];
      const priceRaw = config[`tier${i}_price`];
      if (labelRaw == null && priceRaw == null) continue;
      const pricePaise = priceOf(config, `tier${i}_price`);
      tiers.push({
        key: `tier${i}`,
        label: labelRaw != null ? String(labelRaw) : `Tier ${i}`,
        pricePaise,
        rawPrice: pricePaise == null && priceRaw != null ? String(priceRaw) : undefined,
      });
    }
    return tiers;
  }
  // career: full/standard/scholarship
  const full = priceOf(config, 'full_price', 'full');
  const standard = priceOf(config, 'standard_price', 'standard');
  const scholarship = priceOf(config, 'scholarship_price', 'scholarship');
  const tiers: FunnelTier[] = [];
  if (full != null) tiers.push({ key: 'full', label: 'Full Program', pricePaise: full });
  if (standard != null) tiers.push({ key: 'standard', label: 'Standard', pricePaise: standard });
  if (scholarship != null) tiers.push({ key: 'scholarship', label: 'Scholarship', pricePaise: scholarship });
  if (tiers.length > 0) {
    const recommendScholarship =
      scholarship != null && (full == null || scholarship < full) && tiers.some((t) => t.key === 'scholarship');
    if (recommendScholarship) {
      return tiers.map((t) => (t.key === 'scholarship' ? { ...t, recommended: true } : t));
    }
    const [first, ...rest] = tiers;
    if (first) return [{ ...first, recommended: true }, ...rest];
  }
  return tiers;
}

/**
 * Reusable pricing renderer (wave-8 agent 9 web side). Renders the funnel's
 * price tiers as keyboard-navigable radio cards and emits the selected tier to
 * the parent purchase flow. Returns null when the config has no pricing.
 */
export default function FunnelPricingPanel({ config, type, onSelect, className }: FunnelPricingPanelProps) {
  const layout = useMemo<FunnelLayout>(() => {
    switch (type) {
      case 'career_accelerator':
      case 'professional_readiness':
      case 'career_launch':
        return 'career';
      case 'ai_kickstart':
        return 'ai_kickstart';
      case 'webinar':
        return 'webinar';
      case 'institutional_partnership':
        return 'institutional';
      default:
        return inferLayout(config);
    }
  }, [type, config]);

  const tiers = useMemo(() => (layout ? resolveTiers(layout, config) : []), [layout, config]);

  const isa = useMemo(() => {
    if (config.isa_percent == null || config.isa_cap == null) return null;
    const cap = numericPrice(config.isa_cap);
    if (cap == null) return null;
    return { percent: String(config.isa_percent), capPaise: cap };
  }, [config]);

  const contactEmail =
    typeof config.contact_email === 'string' && config.contact_email.trim() !== ''
      ? config.contact_email.trim()
      : null;

  const defaultKey = useMemo(
    () => tiers.find((t) => t.recommended)?.key ?? tiers[0]?.key ?? null,
    [tiers]
  );

  const [selectedKey, setSelectedKey] = useState<string | null>(defaultKey);

  useEffect(() => {
    if (defaultKey && (selectedKey == null || !tiers.some((t) => t.key === selectedKey))) {
      setSelectedKey(defaultKey);
    }
  }, [defaultKey, selectedKey, tiers]);

  const emit = useCallback((key: string | null, price: number | null) => onSelect?.(key, price), [onSelect]);

  useEffect(() => {
    if (selectedKey) {
      const tier = tiers.find((t) => t.key === selectedKey);
      emit(selectedKey, tier?.pricePaise ?? null);
    }
  }, [selectedKey, tiers, emit]);

  if (!layout || (tiers.length === 0 && !isa)) return null;

  const selected = tiers.find((t) => t.key === selectedKey) ?? null;
  const mailto = contactEmail
    ? `mailto:${contactEmail}?subject=${encodeURIComponent(
        selected ? `Partnership enquiry — ${selected.label}` : 'Partnership enquiry'
      )}`
    : null;

  const reserveSeat = () => {
    emit('free', 0);
    document.getElementById('funnel-lead-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className={className}>
      <fieldset>
        <legend className="mb-3 text-sm font-semibold text-joblumin-text-primary">
          Choose your plan
        </legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tiers.map((tier) => {
            const isSelected = tier.key === selectedKey;
            const priceText = tier.rawPrice ?? formatPrice(tier.pricePaise);
            return (
              <label
                key={tier.key}
                htmlFor={`funnel-tier-${tier.key}`}
                className={`relative flex cursor-pointer flex-col rounded-xl border p-5 transition-all focus-within:ring-2 focus-within:ring-joblumin-primary-teal ${
                  isSelected
                    ? 'border-joblumin-primary-teal bg-joblumin-bg-light shadow-sm'
                    : 'border-gray-200 bg-white hover:border-joblumin-primary-teal/40'
                }`}
              >
                <input
                  id={`funnel-tier-${tier.key}`}
                  type="radio"
                  name="funnel-tier"
                  value={tier.key}
                  checked={isSelected}
                  onChange={() => setSelectedKey(tier.key)}
                  className="sr-only"
                />
                {tier.recommended && (
                  <span className="absolute -top-2 left-4 rounded-full bg-joblumin-primary-teal px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    {tier.key === 'scholarship' ? 'Best value' : 'Most popular'}
                  </span>
                )}
                {isSelected && (
                  <span className="absolute right-3 top-3 flex h-4 w-4 items-center justify-center rounded-full bg-joblumin-primary-teal text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
                <span className="text-sm font-semibold text-joblumin-text-primary">{tier.label}</span>
                <span className="mt-2 text-2xl font-bold text-joblumin-text-primary">{priceText}</span>
              </label>
            );
          })}
        </div>

        {layout === 'webinar' && (
          <Button
            type="button"
            onClick={reserveSeat}
            className="mt-5 w-full bg-gradient-to-r from-joblumin-primary-teal to-joblumin-deep-blue py-3 font-semibold text-white hover:opacity-90"
          >
            Reserve Seat
          </Button>
        )}

        {layout === 'institutional' && mailto && (
          <Button
            asChild
            className="mt-5 w-full bg-gradient-to-r from-joblumin-primary-teal to-joblumin-deep-blue py-3 font-semibold text-white hover:opacity-90"
          >
            <a href={mailto}>
              <Mail className="mr-2 h-4 w-4" />
              Contact our team
            </a>
          </Button>
        )}

        {isa && (
          <p className="mt-4 flex items-start gap-2 rounded-lg border border-joblumin-primary-teal/30 bg-joblumin-bg-light px-4 py-3 text-sm text-joblumin-text-primary">
            <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-joblumin-primary-teal" />
            Pay {formatPrice(selected?.pricePaise ?? priceOf(config, 'full_price', 'full') ?? 0)} upfront, or{' '}
            {isa.percent}% of income up to {formatPrice(isa.capPaise)} after placement.
          </p>
        )}
      </fieldset>
    </div>
  );
}
