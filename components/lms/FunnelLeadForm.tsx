'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Award,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Lock,
  RefreshCw,
  Send,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { funnelApi } from '@/services/lms';
import { formatPrice } from '@/services/lms';
import type { ApiError, LmsCourseCard, LmsFunnel } from '@/types/lms';
import { useAuth } from '@/app/contexts/AuthContext';
import { useToast } from '@/app/components/Toast';
import FunnelPricingPanel from '@/components/lms/FunnelPricingPanel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

type FieldType = 'text' | 'email' | 'tel' | 'number' | 'textarea';

const FIELD_TYPES = new Set<FieldType>(['text', 'email', 'tel', 'number', 'textarea']);

const DEFAULT_FIELDS: Array<{ name: string; type: FieldType }> = [
  { name: 'first_name', type: 'text' },
  { name: 'last_name', type: 'text' },
  { name: 'phone', type: 'tel' },
  { name: 'email', type: 'email' },
];

function fieldLabel(name: string): string {
  return name
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** F1 `lead_form` — an object mapping field name → input type, or the default set. */
function resolveFields(funnel: LmsFunnel): Array<{ name: string; type: FieldType }> {
  const schema = funnel.lead_form;
  if (schema && typeof schema === 'object' && !Array.isArray(schema)) {
    const entries = Object.entries(schema as Record<string, unknown>).filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === 'string' && FIELD_TYPES.has(entry[1] as FieldType)
    );
    if (entries.length > 0) {
      if (!entries.some(([name]) => name === 'first_name')) {
        entries.unshift(['first_name', 'text']);
      }
      return entries.map(([name, type]) => ({ name, type: type as FieldType }));
    }
  }
  return DEFAULT_FIELDS;
}

function sendAuthOtp(email: string): Promise<string> {
  return fetch(`${API_URL}/auth/send-signup-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email }),
  }).then(async (res) => {
    const result = (await res.json()) as { message?: string };
    if (!res.ok) {
      throw new Error(result.message || 'Failed to send the code. Please try again.');
    }
    return result.message || '';
  });
}

function verifyAuthOtp(email: string, otp: string): Promise<void> {
  return fetch(`${API_URL}/auth/verify-signup-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email, otp }),
  }).then(async (res) => {
    const result = (await res.json()) as { message?: string };
    if (!res.ok) {
      throw new Error(result.message || 'Invalid code. Please try again.');
    }
  });
}

interface FunnelLeadFormProps {
  funnel: LmsFunnel;
}

export default function FunnelLeadForm({ funnel }: FunnelLeadFormProps) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const slug = funnel.slug;

  const fields = useMemo(() => resolveFields(funnel), [funnel]);

  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [leadId, setLeadId] = useState<number | null>(null);

  // Auto-create (F2 `data.auto_create`) — on by default when the funnel asks for it.
  const [autoCreate, setAutoCreate] = useState<boolean>(
    funnel.config?.auto_create === true || funnel.config?.auto_create_account === true
  );

  // OTP step (F2 OTP-gated auto-create, defensive against a future backend gate).
  const [otpRequired, setOtpRequired] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const resendTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Wallet purchase (WAL4).
  const [purchaseLoading, setPurchaseLoading] = useState(false);
  const [purchaseError, setPurchaseError] = useState('');
  const [insufficient, setInsufficient] = useState(false);

  // Selected pricing tier (wave-8 agent 9 renderer → purchase attribution).
  const [tier, setTier] = useState<{ key: string; pricePaise: number | null } | null>(null);
  const handleTierSelect = useCallback((key: string | null, pricePaise: number | null) => {
    setTier(key ? { key, pricePaise } : null);
  }, []);

  const config = funnel.config ?? {};
  const bonusText =
    typeof config.bonus_text === 'string' && config.bonus_text.trim() !== '' ? config.bonus_text : null;
  const subPrices = (typeof config.prices === 'object' && config.prices != null
    ? (config.prices as Record<string, unknown>)
    : {}) as Record<string, unknown>;
  const scholarshipRaw =
    config.scholarship_price ?? config.scholarship ?? subPrices.scholarship_price ?? subPrices.scholarship;
  const hasScholarship =
    scholarshipRaw != null && String(scholarshipRaw).trim() !== '' && String(scholarshipRaw).trim() !== '0';
  const hasIsa = config.isa_percent != null && config.isa_cap != null;

  const course = funnel.course && 'price' in funnel.course ? (funnel.course as LmsCourseCard) : null;
  const price = course ? (course.effective_price ?? course.price) : null;

  // F9 — fire-and-forget view tracking.
  useEffect(() => {
    funnelApi.trackFunnel(slug, 'view').catch(() => {
      // Tracking is best-effort; never block the page on it.
    });
    return () => {
      if (resendTimer.current) clearInterval(resendTimer.current);
    };
  }, [slug]);

  const startResendCooldown = useCallback(() => {
    setResendIn(60);
    if (resendTimer.current) clearInterval(resendTimer.current);
    resendTimer.current = setInterval(() => {
      setResendIn((prev) => {
        if (prev <= 1) {
          if (resendTimer.current) clearInterval(resendTimer.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const sendOtpCode = useCallback(async () => {
    const email = values.email?.trim();
    if (!email) {
      setOtpError('Enter your email to receive the code.');
      return;
    }
    setOtpBusy(true);
    setOtpError('');
    try {
      await sendAuthOtp(email);
      startResendCooldown();
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Failed to send the code.');
    } finally {
      setOtpBusy(false);
    }
  }, [values.email, startResendCooldown]);

  const buildLeadBody = useCallback(
    (overrides?: { otp?: string; autoCreate: boolean }) => {
      const data = {
        ...(overrides?.autoCreate ? { auto_create: true } : {}),
        ...(tier?.key ? { price_tier: tier.key } : {}),
      };
      return {
        first_name: values.first_name?.trim() || '',
        last_name: values.last_name?.trim() || undefined,
        phone: values.phone?.trim() || undefined,
        email: values.email?.trim() || undefined,
        otp: overrides?.otp,
        data: Object.keys(data).length > 0 ? data : undefined,
      };
    },
    [values, tier]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors: Record<string, string> = {};
    if (!values.first_name?.trim()) {
      nextErrors.first_name = 'First name is required.';
    }
    const email = values.email?.trim();
    const phone = values.phone?.trim();
    if (!email && !phone) {
      nextErrors.email = 'Provide an email or phone number so we can reach you.';
    }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const lead = await funnelApi.submitFunnelLead(slug, buildLeadBody({ autoCreate }));
      setLeadId(lead.id);
      addToast({ type: 'success', title: 'Thank you!', message: 'Your details were received.' });
      router.push(`/funnels/${slug}/success`);
    } catch (err) {
      const apiError = err as ApiError;
      if (apiError.code === 'lms_otp_invalid') {
        // OTP-gated auto-create: send a code and show the verify step.
        setOtpRequired(true);
        await sendOtpCode();
      } else {
        setErrors({ form: apiError.message || 'Submission failed. Please try again.' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const finishLead = async (body: Parameters<typeof funnelApi.submitFunnelLead>[1]) => {
    const lead = await funnelApi.submitFunnelLead(slug, body);
    setLeadId(lead.id);
    addToast({ type: 'success', title: 'Thank you!', message: 'Your details were received.' });
    router.push(`/funnels/${slug}/success`);
  };

  const handleVerifyOtp = async () => {
    const email = values.email?.trim();
    if (!email || otpValue.trim().length !== 6) {
      setOtpError('Enter the 6-digit code emailed to you.');
      return;
    }
    setOtpBusy(true);
    setOtpError('');
    try {
      await verifyAuthOtp(email, otpValue.trim());
      await finishLead(buildLeadBody({ otp: otpValue.trim(), autoCreate: true }));
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : 'Verification failed. Please try again.');
    } finally {
      setOtpBusy(false);
    }
  };

  const skipAutoCreate = async () => {
    setOtpBusy(true);
    setOtpError('');
    try {
      await finishLead(buildLeadBody({ autoCreate: false }));
    } catch (err) {
      const apiError = err as ApiError;
      setOtpError(apiError.message || 'Submission failed. Please try again.');
    } finally {
      setOtpBusy(false);
    }
  };

  const handlePurchase = async () => {
    if (!isAuthenticated) {
      addToast({
        type: 'warning',
        title: 'Sign in required',
        message: 'Sign in to buy with your wallet.',
      });
      router.push(`/login?redirect=${encodeURIComponent(`/funnels/${slug}`)}`);
      return;
    }
    setPurchaseLoading(true);
    setPurchaseError('');
    setInsufficient(false);
    try {
      const purchaseBody = {
        lead_id: leadId ?? undefined,
        course_id: course?.id ?? undefined,
        tier: tier?.key ?? undefined,
      };
      const result = await funnelApi.purchaseFunnel(slug, purchaseBody);
      addToast({
        type: 'success',
        title: 'Enrolled!',
        message: `You now own "${result.course.title}".`,
      });
      router.push('/my-courses');
    } catch (err) {
      const apiError = err as ApiError;
      if (apiError.code === 'lms_wallet_insufficient') {
        setInsufficient(true);
      } else if (apiError.status === 401) {
        addToast({
          type: 'warning',
          title: 'Sign in required',
          message: 'Sign in to buy with your wallet.',
        });
        router.push(`/login?redirect=${encodeURIComponent(`/funnels/${slug}`)}`);
      } else if (apiError.code === 'lms_already_enrolled') {
        addToast({ type: 'info', title: 'Already enrolled', message: apiError.message });
        router.push('/my-courses');
      } else {
        setPurchaseError(apiError.message || 'Purchase failed. Please try again.');
      }
    } finally {
      setPurchaseLoading(false);
    }
  };

  const inputType = (type: FieldType): string => (type === 'textarea' ? 'text' : type);
  const inputMode = (type: FieldType): 'text' | 'numeric' | 'tel' | 'email' | undefined =>
    type === 'number' ? 'numeric' : type === 'tel' ? 'tel' : type === 'email' ? 'email' : 'text';

  return (
    <div className="space-y-8">
      <FunnelPricingPanel config={config} type={funnel.type} onSelect={handleTierSelect} />

      {bonusText && (
        <div className="flex items-start gap-2 rounded-lg border border-joblumin-primary-teal/30 bg-joblumin-bg-light px-4 py-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-joblumin-primary-teal" />
          <p className="text-sm text-joblumin-text-primary">{bonusText}</p>
        </div>
      )}

      {(hasScholarship || hasIsa) && (
        <div className="flex flex-wrap gap-2">
          {hasScholarship && (
            <span className="inline-flex items-center gap-1 rounded-full border border-joblumin-primary-teal/40 bg-joblumin-bg-light px-3 py-1 text-xs font-medium text-joblumin-primary-teal">
              <Award className="h-3.5 w-3.5" />
              Scholarship available
            </span>
          )}
          {hasIsa && (
            <span className="inline-flex items-center gap-1 rounded-full border border-joblumin-primary-teal/40 bg-joblumin-bg-light px-3 py-1 text-xs font-medium text-joblumin-primary-teal">
              <GraduationCap className="h-3.5 w-3.5" />
              Pay after placement (ISA)
            </span>
          )}
        </div>
      )}

      <div id="funnel-lead-form" className="grid grid-cols-1 lg:grid-cols-2 gap-8 scroll-mt-24">
      {/* Lead form */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 lg:p-8 shadow-sm">
        <h2 className="text-xl font-bold text-joblumin-text-primary mb-1">Get Started</h2>
        <p className="text-sm text-joblumin-text-muted mb-6">
          Share your details and our team will reach out with next steps.
        </p>

        {errors.form && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {errors.form}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {fields.map((field) => {
            const id = `funnel-${field.name}`;
            return (
              <div key={field.name}>
                <Label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">
                  {fieldLabel(field.name)}
                  {field.name === 'first_name' && <span className="text-red-500"> *</span>}
                </Label>
                {field.type === 'textarea' ? (
                  <textarea
                    id={id}
                    name={field.name}
                    rows={3}
                    value={values[field.name] ?? ''}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                    }
                    aria-invalid={!!errors[field.name]}
                    aria-describedby={errors[field.name] ? `${id}-error` : undefined}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-joblumin-primary-teal/60 focus:border-joblumin-primary-teal"
                  />
                ) : (
                  <Input
                    id={id}
                    name={field.name}
                    type={inputType(field.type)}
                    inputMode={inputMode(field.type)}
                    value={values[field.name] ?? ''}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                    }
                    aria-invalid={!!errors[field.name]}
                    aria-describedby={errors[field.name] ? `${id}-error` : undefined}
                    className="w-full"
                  />
                )}
                {errors[field.name] && (
                  <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
                    {errors[field.name]}
                  </p>
                )}
              </div>
            );
          })}

          <label className="flex items-start gap-2 text-sm text-joblumin-text-secondary">
            <input
              type="checkbox"
              checked={autoCreate}
              onChange={(e) => setAutoCreate(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-joblumin-primary-teal focus:ring-joblumin-primary-teal"
            />
            <span>Create an account with this email so we can keep you updated on your progress.</span>
          </label>

          <Button
            type="submit"
            disabled={submitting || otpBusy}
            className="w-full bg-gradient-to-r from-joblumin-primary-teal to-joblumin-seafoam-green hover:opacity-90 text-white py-3 font-semibold"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Send className="h-4 w-4 mr-2" />
            )}
            {submitting ? 'Submitting…' : 'Get Started'}
          </Button>
          <p className="flex items-center justify-center gap-1 text-xs text-joblumin-text-muted">
            <Lock className="h-3 w-3" />
            Your details are safe with us.
          </p>
        </form>

        {/* OTP step */}
        {otpRequired && (
          <div className="mt-6 rounded-lg border border-joblumin-primary-teal/30 bg-joblumin-bg-light p-4">
            <h3 className="text-sm font-semibold text-joblumin-text-primary mb-1">
              Verify your email
            </h3>
            <p className="text-xs text-joblumin-text-muted mb-3">
              Enter the 6-digit code we emailed to {values.email?.trim()}.
            </p>
            <div className="flex gap-2">
              <Input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpValue}
                onChange={(e) => {
                  setOtpValue(e.target.value.replace(/\D/g, ''));
                  setOtpError('');
                }}
                placeholder="6-digit code"
                aria-label="Verification code"
                className="flex-1"
              />
              <Button
                type="button"
                onClick={handleVerifyOtp}
                disabled={otpBusy}
                className="bg-joblumin-primary-teal hover:bg-joblumin-primary-teal/90 text-white"
              >
                {otpBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify'}
              </Button>
            </div>
            {otpError && (
              <p role="alert" className="mt-2 text-xs text-red-600">
                {otpError}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                disabled={resendIn > 0 || otpBusy}
                onClick={sendOtpCode}
                className="inline-flex items-center gap-1 font-medium text-joblumin-primary-teal hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw className="h-3 w-3" />
                {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
              </button>
              <button
                type="button"
                disabled={otpBusy}
                onClick={skipAutoCreate}
                className="font-medium text-joblumin-text-muted hover:text-joblumin-text-primary"
              >
                Skip — submit without creating an account
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Purchase panel */}
      {course && (
        <aside className="h-fit rounded-xl border border-gray-200 bg-white p-6 lg:p-8 shadow-sm lg:sticky lg:top-24">
          <h2 className="text-xl font-bold text-joblumin-text-primary mb-1">{course.title}</h2>
          {course.thumbnail_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={course.thumbnail_url}
              alt={course.title}
              className="mt-4 aspect-video w-full rounded-lg object-cover"
            />
          )}

          <div className="mt-6 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-joblumin-text-primary">
              {formatPrice(tier?.pricePaise ?? price)}
            </span>
            {course.is_free && (
              <Link
                href={`/courses/${course.slug}`}
                className="text-sm font-medium text-joblumin-primary-teal hover:underline"
              >
                View course
              </Link>
            )}
          </div>

          {insufficient && (
            <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3">
              <p className="text-sm text-amber-800">
                Your wallet balance is insufficient for this purchase. Recharge your wallet and
                come back to enroll.
              </p>
              <Button
                type="button"
                onClick={() => router.push('/wallet')}
                className="mt-3 w-full bg-amber-500 hover:bg-amber-600 text-white font-semibold"
              >
                Recharge Wallet
              </Button>
            </div>
          )}

          {!course.is_free && (
            <Button
              type="button"
              onClick={handlePurchase}
              disabled={purchaseLoading || insufficient}
              className="mt-6 w-full bg-gradient-to-r from-joblumin-primary-teal to-joblumin-deep-blue hover:opacity-90 text-white py-3 font-semibold"
            >
              {purchaseLoading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Wallet className="h-4 w-4 mr-2" />
              )}
              Buy with Wallet
            </Button>
          )}

          {purchaseError && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {purchaseError}
            </p>
          )}

          {!insufficient && leadId && !course.is_free && (
            <p className="mt-3 flex items-start gap-2 text-xs text-joblumin-text-muted">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-joblumin-primary-teal" />
              You have submitted your details. Buying now connects your enrollment to this lead.
            </p>
          )}

          <p className="mt-4 text-xs text-joblumin-text-muted">
            Wallet purchase is instant and secure. Already purchased? Your enrollment appears under
            My Courses.
          </p>
        </aside>
      )}
      </div>
    </div>
  );
}
