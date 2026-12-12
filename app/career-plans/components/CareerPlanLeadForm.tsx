'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Check,
  Crown,
  FileCheck2,
  Lock,
  Star,
  type LucideIcon,
  Zap,
} from 'lucide-react';

interface CareerPlan {
  id: number;
  title: string;
  slug: string;
  price: number;
  currency: string;
  description: string;
  features: string[];
  badge: string | null;
  session_minutes: number;
  is_active: boolean;
}

interface CareerPlanLeadFormProps {
  plans: CareerPlan[];
  selectedPlanId: number | null;
  onSelectPlan: (plan: CareerPlan) => void;
  phone: string;
  onPhoneChange: (v: string) => void;
  onSubmit: (phone: string, plan: CareerPlan) => void;
}

interface FormErrors {
  plan?: string;
  phone?: string;
}

const AVATAR_GRADIENTS = [
  'from-joblumin-primary-teal to-joblumin-deep-blue',
  'from-joblumin-bright-coral to-joblumin-warm-coral',
  'from-joblumin-deep-blue to-joblumin-primary-teal',
  'from-joblumin-seafoam-green to-joblumin-primary-teal',
];

const AVATAR_INITIALS = ['AK', 'RS', 'MP', 'JT'];

const PLAN_ICONS: Record<string, LucideIcon> = {
  starter: FileCheck2,
  professional: Briefcase,
  premium: Crown,
};

export default function CareerPlanLeadForm({
  plans,
  selectedPlanId,
  onSelectPlan,
  phone,
  onPhoneChange,
  onSubmit,
}: CareerPlanLeadFormProps) {
  const [errors, setErrors] = useState<FormErrors>({});

  const selectedPlan = useMemo(
    () => plans.find((plan) => plan.id === selectedPlanId) ?? null,
    [plans, selectedPlanId]
  );

  const normalizePhone = (value: string): string => {
    let digits = value.replace(/\D/g, '');
    if (digits.startsWith('91') && digits.length === 12) {
      digits = digits.slice(2);
    }
    if (digits.startsWith('0') && digits.length === 11) {
      digits = digits.slice(1);
    }
    return digits;
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    if (!selectedPlan) {
      nextErrors.plan = 'Please select a plan.';
    }

    const normalized = normalizePhone(phone);
    if (!/^\d{10}$/.test(normalized)) {
      nextErrors.phone = 'Enter a valid 10-digit mobile number.';
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    onSubmit(normalized, selectedPlan);
  };

  return (
    <div className="relative animate-fadeInUp">
      {/* soft glow halo behind the card */}
      <div
        aria-hidden="true"
        className="absolute -inset-1 rounded-2xl bg-joblumin-primary-teal/40 blur-2xl"
      />

      {/* animated gradient border */}
      <div className="relative rounded-2xl bg-gradient-to-br from-joblumin-primary-teal via-joblumin-deep-blue to-joblumin-seafoam-green bg-[length:200%_200%] animate-gradientShift p-[2.5px] shadow-2xl shadow-joblumin-deep-blue/50">
        <div className="rounded-[13px] bg-white p-5">
          {/* offer ribbon */}
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-joblumin-warm-coral to-joblumin-bright-coral px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-md">
              <Zap className="h-3 w-3" aria-hidden="true" />
              Limited time · 80% off
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-joblumin-primary-teal">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              No email signup
            </span>
          </div>

          {/* headline */}
          <h3 className="text-lg font-extrabold leading-snug text-joblumin-text-primary">
            Get Interview-Ready in 24 Hours
          </h3>
          <p className="mt-0.5 text-xs text-joblumin-text-muted">
            Pick a plan, drop your number — an HR expert follows up instantly.
          </p>

          {/* social proof */}
          <div className="mt-3 flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className="flex -space-x-2"
            >
              {AVATAR_INITIALS.map((ini, i) => (
                <span
                  key={ini}
                  className={`flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br ${
                    AVATAR_GRADIENTS[i % AVATAR_GRADIENTS.length]
                  } text-[8px] font-bold text-white ring-2 ring-white`}
                >
                  {ini}
                </span>
              ))}
            </div>
            <div className="flex flex-col">
              <span className="flex items-center gap-0.5 text-joblumin-accent-yellow">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-3 w-3 fill-current" aria-hidden="true" />
                ))}
              </span>
              <span className="text-[11px] leading-tight text-joblumin-text-muted">
                Trusted by 10,000+ job seekers
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3">
            <fieldset>
              <legend className="sr-only">Select a plan</legend>
              <div className="grid grid-cols-3 gap-2">
                {plans.map((plan) => {
                  const selected = plan.id === selectedPlanId;
                  const PlanIcon = PLAN_ICONS[plan.slug] ?? Star;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onSelectPlan(plan)}
                      className={`relative aspect-square flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 p-1.5 text-center transition-all duration-200 bg-gradient-to-br from-white via-joblumin-bg-light to-joblumin-soft-teal-bg bg-[length:200%_200%] animate-gradientShift ${
                        selected
                          ? 'scale-[1.03] border-joblumin-primary-teal ring-2 ring-joblumin-primary-teal/40 shadow-lg shadow-joblumin-primary-teal/25'
                          : 'border-gray-200 hover:-translate-y-0.5 hover:border-joblumin-primary-teal/60 hover:shadow-md'
                      }`}
                    >
                      {selected && (
                        <span className="absolute -top-2 -right-2 bg-joblumin-primary-teal text-white rounded-full p-1 shadow">
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                      )}
                      <PlanIcon
                        className={`h-5 w-5 ${
                          selected
                            ? 'text-joblumin-primary-teal'
                            : 'text-joblumin-text-muted'
                        }`}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span className="block w-full truncate text-[11px] font-semibold text-joblumin-text-primary">
                        {plan.title}
                      </span>
                      <span className="block text-xs font-bold text-joblumin-text-primary">
                        ₹{plan.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            {errors.plan && (
              <p className="text-red-500 text-xs mt-1" role="alert">
                {errors.plan}
              </p>
            )}

            <div>
              <label
                htmlFor="lead-phone"
                className="block font-medium text-gray-700 text-sm mb-1"
              >
                Mobile Number
              </label>
              <div className={`flex items-center w-full border-2 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-joblumin-primary-teal focus-within:border-joblumin-primary-teal transition-all ${
                errors.phone ? 'border-red-500' : 'border-gray-200'
              }`}>
                <span className="pl-4 pr-2 py-3 text-sm font-semibold text-joblumin-text-secondary border-r border-gray-200 bg-gray-50">
                  +91
                </span>
                <input
                  id="lead-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={13}
                  placeholder="98765 43210"
                  value={phone}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '');
                    onPhoneChange(digits);
                  }}
                  aria-invalid={errors.phone ? true : undefined}
                  aria-describedby={errors.phone ? 'lead-phone-error' : undefined}
                  className="flex-1 px-4 py-3 text-sm bg-transparent outline-none text-joblumin-text-primary placeholder:text-gray-400"
                  style={{ minHeight: '44px' }}
                />
              </div>
              {errors.phone && (
                <p
                  id="lead-phone-error"
                  className="text-red-500 text-xs mt-1"
                  role="alert"
                >
                  {errors.phone}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="group relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-[linear-gradient(120deg,#14B8A6,#1E3A8A,#14B8A6)] bg-[length:200%_200%] animate-gradientShift text-white text-base font-bold shadow-lg shadow-joblumin-primary-teal/30 transition-all hover:shadow-xl hover:shadow-joblumin-primary-teal/40 hover:brightness-110 active:scale-[0.98]"
            >
              <span className="relative z-10">Get Started</span>
              <ArrowRight
                className="relative z-10 h-5 w-5 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
              {/* shine sweep on hover */}
              <span
                aria-hidden="true"
                className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full"
              />
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-joblumin-text-muted">
              <Lock className="h-3.5 w-3.5 text-joblumin-primary-teal" aria-hidden="true" />
              No spam. Secure Cashfree payment · 100% refund if unsatisfied.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
