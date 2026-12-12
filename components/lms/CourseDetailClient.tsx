'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BadgeCheck,
  BarChart3,
  Bolt,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  CreditCard,
  FileText,
  Infinity,
  Languages,
  Lightbulb,
  Lock,
  Package,
  PlayCircle,
  ShieldCheck,
  ShoppingCart,
  Star,
  X,
  Users,
  Video,
  Wallet,
} from 'lucide-react';
import { catalogApi, studentApi, formatPrice } from '@/services/lms';
import type {
  ApiError,
  LmsCourseCard,
  LmsCourseDetail,
  LmsReview,
} from '@/types/lms';
import { useAuth } from '@/app/contexts/AuthContext';
import FAQSection from '@/components/FAQ/FAQSection';
import DefaultAvatar from '@/components/DefaultAvatar';
import Breadcrumb from '@/components/Breadcrumb';
import { SkeletonLoader } from '@/components/LoadingStates';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';

interface CourseDetailClientProps {
  course: LmsCourseDetail;
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '';
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function formatClock(seconds: number): string {
  if (!seconds || seconds <= 0) return '';
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function formatDate(date: string | null | undefined): string {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function capitalize(value: string): string {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function RatingStars({ value, size = 'h-5 w-5' }: { value: number; size?: string }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = value >= star ? 1 : value >= star - 0.5 ? 0.5 : 0;
        if (fill === 1) {
          return <Star key={star} className={`${size} fill-[#F59E0B] text-[#F59E0B]`} />;
        }
        if (fill === 0.5) {
          return (
            <span key={star} className={`relative inline-block ${size}`}>
              <Star className={`${size} absolute inset-0 text-[#D1DBEC]`} />
              <span className="absolute inset-0 overflow-hidden" style={{ width: '50%' }}>
                <Star className={`${size} fill-[#F59E0B] text-[#F59E0B]`} />
              </span>
            </span>
          );
        }
        return <Star key={star} className={`${size} text-[#D1DBEC]`} />;
      })}
    </div>
  );
}

export default function CourseDetailClient({ course }: CourseDetailClientProps) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  const [checkingOut, setCheckingOut] = useState(false);
  const [walletInsufficient, setWalletInsufficient] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showFinalCheckout, setShowFinalCheckout] = useState<boolean>(() => {
    try {
      return localStorage.getItem('lms_buy_redirect') === course.slug;
    } catch {
      return false;
    }
  });
  const [walletBalance, setWalletBalance] = useState(0);
  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);

  // Wallet balance (points) for the confirm dialog.
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'}/wallet?limit=1`, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('wallet fetch failed'))))
      .then((res) => {
        if (active) setWalletBalance(Number(res?.data?.balance ?? res?.balance ?? 0));
      })
      .catch(() => {
        try {
          const saved = localStorage.getItem('userPoints');
          if (saved) setWalletBalance(parseInt(saved, 10) || 0);
        } catch {
          /* ignore */
        }
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const [reviews, setReviews] = useState<LmsReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);

  const [related, setRelated] = useState<LmsCourseCard[]>([]);

  // Reviews + review form state.
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Course preview video modal + real "Sale ends in X" countdown.
  const [showPreview, setShowPreview] = useState(false);
  const [saleEndsIn, setSaleEndsIn] = useState('');

  useEffect(() => {
    if (!course.discount_flag) return;
    const tick = () => {
      // Prefer a precise sale_ends_at countdown when set and still active.
      if (course.sale_ends_at) {
        const diff = new Date(course.sale_ends_at).getTime() - Date.now();
        if (diff > 0) {
          const mins = Math.floor(diff / 60000);
          const h = Math.floor(mins / 60);
          const m = mins % 60;
          if (h >= 24) {
            const d = Math.floor(h / 24);
            setSaleEndsIn(`${d}d ${h % 24}h`);
          } else {
            setSaleEndsIn(`${h}h ${m}m`);
          }
          return;
        }
      }
      // Otherwise drive the countdown from the expiry days (Limited time).
      if (course.expiry_days) {
        setSaleEndsIn(`${course.expiry_days} days`);
        return;
      }
      setSaleEndsIn('');
    };
    tick();
    const id = setInterval(tick, 60000);
    return () => clearInterval(id);
  }, [course.sale_ends_at, course.expiry_days, course.discount_flag]);

  const [expandedSections, setExpandedSections] = useState<Record<number, boolean>>(() => {
    const map: Record<number, boolean> = {};
    course.curriculum.forEach((section, i) => {
      map[section.id] = i === 0;
    });
    return map;
  });

  const faqs =
    course.faqs?.map((f) =>
      typeof f === 'string' ? { question: 'Course FAQ', answer: f } : f
    ) ?? [];

  const totalLectures = course.curriculum.reduce((n, s) => n + s.lessons.length, 0);
  const totalSeconds = course.curriculum.reduce(
    (n, s) => n + s.lessons.reduce((m, l) => m + (l.duration_seconds || 0), 0),
    0
  );
  const totalDuration = formatDuration(totalSeconds) || '0 min';
  const expiryLabel = course.expiry_days ? `${course.expiry_days} days` : 'Lifetime';
  const categorySlug = course.category?.slug;

  useEffect(() => {
    document.title = `${course.title} â€” JobLumin`;
  }, [course.title]);

  useEffect(() => {
    let active = true;
    catalogApi
      .getReviews(course.slug)
      .then((res) => {
        if (active) setReviews(res.data);
      })
      .catch(() => {
        if (active) setReviews([]);
      })
      .finally(() => {
        if (active) setReviewsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [course.slug]);

useEffect(() => {
  if (!categorySlug) return;
  let active = true;
  const pick = (list: LmsCourseCard[]): LmsCourseCard[] =>
    list.filter((c) => c.id !== course.id);
  catalogApi
    .getCourses({ category: categorySlug, per_page: 6 })
    .then(async (res) => {
      if (!active) return;
      let items = pick(res.data).slice(0, 3);
      // Fall back to latest courses when the same category is sparse.
      if (items.length < 3) {
        try {
          const all = await catalogApi.getCourses({ per_page: 6 });
          if (!active) return;
          const seen = new Set(items.map((c) => c.id));
          for (const c of all.data) {
            if (seen.has(c.id) || c.id === course.id) continue;
            items.push(c);
            seen.add(c.id);
            if (items.length >= 3) break;
          }
        } catch {
          /* keep category results */
        }
      }
      setRelated(items);
    })
    .catch(() => {
      if (active) setRelated([]);
    });
  return () => {
    active = false;
  };
}, [course.id, categorySlug]);

  const runCheckout = async (paymentMethod: 'wallet' | 'gateway', coupon?: string) => {
    if (!isAuthenticated) {
      router.push(`/login?redirect=${encodeURIComponent(`/courses/${course.slug}`)}`);
      return;
    }

    setCheckingOut(true);
    setWalletInsufficient(null);
    try {
      const result = await studentApi.checkout({
        course_id: course.id,
        payment_method: paymentMethod,
        coupon_code: coupon,
      });

      // Gateway path â€” open the Cashfree checkout popup.
      if (paymentMethod === 'gateway' && result.payment_session_id) {
        if (typeof window !== 'undefined' && !(window as any).Cashfree) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Failed to load payment SDK'));
            document.head.appendChild(script);
          });
        }
        const cashfree = (window as any).Cashfree({ mode: 'production' });
        cashfree
          .checkout({
            paymentSessionId: result.payment_session_id,
            returnUrl: `${window.location.origin}/wallet/payment/success?order_id=${result.order_id}&type=lms`,
          })
          .then((res: any) => {
            if (res.redirect) {
              toast.success('Payment successful! Enrolling you nowâ€¦');
              // The webhook creates the enrollment; redirect to the library shortly.
              setTimeout(() => router.push('/my-courses'), 2500);
            } else if (res.error) {
              toast.error(res.error?.message || 'Payment could not be processed.');
            }
          })
          .catch(() => toast.error('Payment could not be completed.'));
        return;
      }

      toast.success('Enrolled successfully! Happy learning. 🎉');
      try {
        localStorage.removeItem('lms_buy_redirect');
        setShowFinalCheckout(false);
      } catch {
        /* ignore */
      }
      router.push('/my-courses');
    } catch (err) {
      const apiError = err as ApiError;
      if (apiError?.code === 'lms_wallet_insufficient') {
        setWalletInsufficient(apiError.message || 'Insufficient wallet balance to enroll.');
      } else if (apiError?.status === 409) {
        toast(() => (
          <span>
            You are already enrolled.{' '}
            <Link href="/my-courses" className="font-semibold text-teal-600 underline">
              Go to my courses
            </Link>
          </span>
        ));
      } else {
        toast.error(apiError?.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setCheckingOut(false);
    }
  };

  const handleWalletEnroll = () => runCheckout('wallet', couponCode.trim() || undefined);
  // Coupons apply to wallet payments only (gateway orders charge full price).
  const handleGatewayEnroll = () => runCheckout('gateway');

  const handleApplyCoupon = () => {
    const code = couponCode.trim();
    if (!code) {
      setCouponApplied(false);
      return;
    }
    setCouponApplied(true);
  };

  const handleBuyNow = () => {
    if (course.is_free) {
      handleWalletEnroll();
      return;
    }
    setWalletInsufficient(null);
    setShowConfirm(true);
  };

  const handleAddToCart = (courseId?: number) => {
    const id = courseId ?? course.id;
    try {
      const raw = localStorage.getItem('joblumin_lms_cart');
      const existing: number[] = raw ? (JSON.parse(raw) as number[]) : [];
      if (!Array.isArray(existing)) throw new Error('Invalid cart');
      if (!existing.includes(id)) {
        localStorage.setItem('joblumin_lms_cart', JSON.stringify([...existing, id]));
      }
      toast.success('Added to cart');
    } catch {
      toast.error('Could not add to cart.');
    }
  };

  const handleReviewSubmit = async () => {
    if (rating < 1) return;
    setSubmittingReview(true);
    try {
      const created = await studentApi.postReview(course.slug, {
        rating,
        review: reviewText.trim() || undefined,
      });
      setReviews((prev) => [created, ...prev]);
      setReviewText('');
      toast.success('Thanks for your review!');
    } catch (err) {
      const apiError = err as ApiError;
      toast.error(apiError?.message || 'Could not submit your review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const toggleSection = (sectionId: number) => {
    setExpandedSections((prev) => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  const allExpanded =
    course.curriculum.length > 0 && course.curriculum.every((s) => expandedSections[s.id]);

  const toggleAll = () => {
    const next: Record<number, boolean> = {};
    course.curriculum.forEach((s) => {
      next[s.id] = !allExpanded;
    });
    setExpandedSections(next);
  };

  const price = course.is_free ? 0 : course.effective_price ?? course.price;
  const pointsNeeded = Math.ceil(price / 100);
  const showDiscount =
    Boolean(course.discount_flag) &&
    course.discounted_price != null &&
    course.discounted_price > 0 &&
    course.discounted_price < course.price;
  const discountPct = showDiscount
    ? Math.round((1 - (course.discounted_price ?? course.price) / course.price) * 100)
    : 0;

  const ratingDistribution = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((r) => r.rating === stars).length;
    const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
    return { stars, count, pct };
  });

  const infoChips: Array<{
    icon: React.ComponentType<{ className?: string }>;
    iconClass: string;
    label: string;
    show?: boolean;
  }> = [
    {
      icon: PlayCircle,
      iconClass: 'text-[#00685F]',
      label: `${totalLectures} Lectures`,
      show: course.curriculum.length > 0,
    },
    {
      icon: BarChart3,
      iconClass: 'text-[#0051D5]',
      label: `Skill level: ${capitalize(course.level)}`,
    },
    {
      icon: Infinity,
      iconClass: 'text-[#00685F]',
      label: `Expiry period: ${expiryLabel}`,
    },
    {
      icon: Languages,
      iconClass: 'text-[#6D7A77]',
      label: `Language: ${course.language ?? 'English'}`,
      show: Boolean(course.language),
    },
    {
      icon: Clock3,
  CreditCard,
      iconClass: 'text-[#00685F]',
      label: `Total ${totalDuration}`,
      show: totalSeconds > 0,
    },
  ];

  const trustBullets: Array<{ icon: React.ComponentType<{ className?: string }>; text: string }> = [];
  // Access — dynamic from the course's expiry setting (never hardcoded).
  trustBullets.push({
    icon: Check,
    text: course.expiry_days ? `Access for ${course.expiry_days} days on web & mobile` : 'Full lifetime access on web & mobile',
  });
  // Certificate — only when the course actually certifies.
  if (course.certification_details && course.certification_details.length > 0) {
    trustBullets.push({ icon: Award, text: 'Certificate of completion (accredited)' });
  }
  // Refund policy — shown exactly as the course declares it (no invented guarantee).
  if (course.refund_policy) {
    trustBullets.push({ icon: ShieldCheck, text: course.refund_policy });
  }
  // Job assistance — only when the course offers it.
  if (course.job_assistance) {
    trustBullets.push({ icon: Briefcase, text: course.job_assistance });
  }

  // "This course includes" — from the course's own highlights (accurate per course).
  const courseHighlights = course.highlights ?? [];
  const includes: Array<{ icon: React.ComponentType<{ className?: string }>; text: string }> = courseHighlights.map(
    (text) => ({ icon: Check, text })
  );
  if (includes.length === 0) {
    includes.push({ icon: Video, text: 'On-demand video course' });
    includes.push({ icon: Award, text: 'Certificate of completion' });
  }

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <main className="w-full max-w-[1320px] mx-auto px-5 py-6 bg-[#F8F9FF]">
        {/* BREADCRUMB */}
        <Breadcrumb
          items={[
            { name: 'Home', href: '/' },
            { name: 'Courses', href: '/courses' },
            { name: course.category?.name ?? 'Course', href: course.category ? `/courses/category/${course.category.slug}` : undefined },
            { name: course.title, current: true },
          ]}
          className="mb-6"
        />

        {/* 2-COLUMN HERO & OVERVIEW */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT PRIMARY COLUMN */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* Hero Header Box */}
            <div className="flex flex-col gap-4">
              <div className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-[#89F5E7] text-[#005049] border border-[#BCC9C6] text-[13px] font-semibold">
                <Lightbulb className="h-4 w-4" />
                {course.category?.name ?? 'Course'}
              </div>
              <h1 className="text-3xl lg:text-[40px] lg:leading-[48px] font-extrabold text-[#121C28] tracking-tight">
                {course.title}
              </h1>
              {course.short_description && (
                <p className="text-lg leading-7 text-[#3D4947] max-w-2xl">
                  {course.short_description}
                </p>
              )}

              {/* Social Proof & Ratings Row */}
              <div className="flex flex-wrap items-center gap-3 text-sm text-[#3D4947] pt-1">
                <div className="flex items-center gap-1">
                  <RatingStars value={course.avg_rating} size="h-5 w-5" />
                  <span className="text-base font-semibold text-[#121C28] ml-1">
                    {course.avg_rating > 0 ? course.avg_rating.toFixed(1) : 'New'}
                  </span>
                </div>
                {course.rating_count > 0 && (
                  <>
                    <span className="text-[#6D7A77]">({course.rating_count} ratings)</span>
                    <span className="text-[#BCC9C6]">|</span>
                  </>
                )}
                <span className="flex items-center gap-1 font-semibold text-[#121C28]">
                  <Users className="h-4 w-4 text-[#00685F]" />
                  {course.enrollment_count} students enrolled
                </span>
              </div>

              {/* Instructor Identity Row */}
              {course.instructors && course.instructors.length > 0 ? (
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {course.instructors.slice(0, 3).map((instructor) => (
                    <div key={instructor.id} className="flex items-center gap-2">
                      {instructor.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={instructor.avatar}
                          alt={instructor.name ?? 'Instructor'}
                          className="w-12 h-12 rounded-full object-cover border border-[#BCC9C6] shadow-sm"
                        />
                      ) : (
                        <DefaultAvatar name={instructor.name ?? undefined} size="md" type="candidate" />
                      )}
                      <Link
                        href={`/teachers/${instructor.id}`}
                        className="text-[15px] font-semibold text-[#121C28] hover:text-[#00685F]"
                      >
                        {instructor.name ?? 'Instructor'}
                      </Link>
                    </div>
                  ))}
                  {course.instructors.length > 3 && (
                    <span className="inline-flex items-center rounded-full bg-[#EEF4FF] px-2.5 py-1 text-sm font-semibold text-[#121C28]">
                      +{course.instructors.length - 3} more
                    </span>
                  )}
                </div>
              ) : (
                course.teacher && (
                <div className="flex items-center gap-3 pt-2">
                  {course.teacher.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={course.teacher.avatar}
                      alt={course.teacher.name ?? 'Instructor'}
                      className="w-12 h-12 rounded-full object-cover border border-[#BCC9C6] shadow-sm"
                    />
                  ) : (
                    <DefaultAvatar name={course.teacher.name ?? undefined} size="md" type="candidate" />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/teachers/${course.teacher.id}`}
                        className="text-[15px] font-semibold text-[#121C28] hover:text-[#00685F]"
                      >
                        {course.teacher.name ?? 'Instructor'}
                      </Link>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#005049] bg-[#89F5E7] px-2 py-0.5 rounded-full border border-[#BCC9C6]">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        Verified Instructor
                      </span>
                    </div>
                    {course.teacher.bio ? (
                      <p className="text-[13px] text-[#6D7A77] max-w-md truncate">{course.teacher.bio}</p>
                    ) : (
                      course.teacher.avg_rating > 0 && (
                        <p className="text-[13px] text-[#6D7A77]">
                          {course.teacher.avg_rating.toFixed(1)} rating Â· {course.teacher.course_count} courses
                        </p>
                      )
                    )}
                  </div>
                </div>
                )
              )}

              {/* Quick Metadata Chips Bar */}
              <div className="flex flex-wrap gap-2.5 pt-3">
                {infoChips
                  .filter((chip) => chip.show !== false)
                  .map((chip) => {
                    const Icon = chip.icon;
                    return (
                      <div
                        key={chip.label}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-lg border border-[#BCC9C6] text-sm text-[#3D4947]"
                      >
                        <Icon className={`h-[15px] w-[15px] ${chip.iconClass}`} />
                        {chip.label}
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* CARD: WHAT YOU WILL LEARN */}
            {course.outcomes.length > 0 && (
              <div className="bg-white rounded-xl border border-[#BCC9C6] p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-[#121C28] mb-4 flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-[#00685F]" />
                  What you will learn
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {course.outcomes.map((outcome, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#89F5E7]">
                        <Check className="h-3.5 w-3.5 text-[#005049]" strokeWidth={3} />
                      </span>
                      <p className="text-sm text-[#3D4947]">{outcome}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CARD: REQUIREMENTS */}
            {course.requirements.length > 0 && (
              <div className="bg-white rounded-xl border border-[#BCC9C6] p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-[#121C28] mb-3 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-[#0051D5]" />
                  Requirements
                </h2>
                <ul className="space-y-3">
                  {course.requirements.map((req, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#6D7A77] shrink-0 mt-2"></span>
                      <span className="text-sm text-[#3D4947]">{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* CARD: ABOUT THIS COURSE */}
            {course.description && (
              <div className="bg-white rounded-xl border border-[#BCC9C6] p-6 shadow-sm space-y-4">
                <h2 className="text-lg font-semibold text-[#121C28]">About this course</h2>
                {course.description.split('\n').filter(Boolean).map((para, i) => (
                  <p key={i} className="text-base text-[#3D4947] leading-relaxed">
                    {para}
                  </p>
                ))}
              </div>
            )}

            {/* CARD: COURSE CURRICULUM */}
            {course.curriculum.length > 0 && (
              <div className="bg-white rounded-xl border border-[#BCC9C6] overflow-hidden shadow-sm">
                {/* Accordion Header */}
                <div className="p-6 border-b border-[#BCC9C6] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#EEF4FF]">
                  <div>
                    <h2 className="text-lg font-semibold text-[#121C28]">Course curriculum</h2>
                    <p className="text-sm text-[#6D7A77]">
                      {course.curriculum.length} sections • {totalLectures} lectures • {totalDuration} total length
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleAll}
                    className="text-[#00685F] text-[13px] font-semibold hover:underline self-start sm:self-auto"
                  >
                    {allExpanded ? 'Collapse all sections' : 'Expand all sections'}
                  </button>
                </div>

                {/* Sections */}
                {course.curriculum.map((section) => {
                  const sectionSeconds = section.lessons.reduce(
                    (n, l) => n + (l.duration_seconds || 0),
                    0
                  );
                  const expanded = Boolean(expandedSections[section.id]);
                  return (
                    <div key={section.id} className="border-b border-[#BCC9C6] last:border-b-0">
                      <button
                        type="button"
                        onClick={() => toggleSection(section.id)}
                        className="w-full flex items-center justify-between p-4 bg-[#F8F9FF] hover:bg-[#EEF4FF] transition-colors text-left"
                      >
                        <div className="flex items-center gap-3">
                          <ChevronDown
                            className={`h-6 w-6 text-[#6D7A77] shrink-0 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                          />
                          <span className="text-base font-semibold text-[#121C28]">{section.title}</span>
                        </div>
                        <span className="text-sm text-[#6D7A77] shrink-0 ml-2">
                          {section.lessons.length} lessons â€¢ {formatDuration(sectionSeconds)}
                        </span>
                      </button>
                      {expanded && (
                        <div className="divide-y divide-[#BCC9C6] bg-white">
                          {section.lessons.map((lesson) => (
                            <div
                              key={lesson.id}
                              className="py-3 px-6 pl-12 flex items-center justify-between hover:bg-[#F8F9FF] transition-colors"
                            >
                              <div className="flex items-center gap-3">
                                {lesson.is_free ? (
                                  <PlayCircle className="h-5 w-5 shrink-0 text-[#00685F]" />
                                ) : (
                                  <Lock className="h-5 w-5 shrink-0 text-[#6D7A77]" />
                                )}
                                <span
                                  className={`text-sm ${lesson.is_free ? 'font-medium text-[#121C28]' : 'text-[#3D4947]'}`}
                                >
                                  {lesson.title}
                                </span>
                                {lesson.is_free && (
                                  <span className="bg-[#89F5E7] text-[#005049] text-[11px] font-bold px-2 py-0.5 rounded">
                                    Free Preview
                                  </span>
                                )}
                              </div>
                              <span className="text-sm text-[#6D7A77] shrink-0">
                                {formatClock(lesson.duration_seconds)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN (Sticky Purchase Card & Course Inclusions) */}
          <div className="lg:col-span-4 sticky top-24 space-y-6">
            {/* PRIMARY CONVERSION STICKY CARD */}
            <div className="bg-white border border-[#BCC9C6] rounded-xl p-6 shadow-md">
              {/* Course Thumbnail Preview */}
              <div className="relative rounded-lg overflow-hidden mb-5 group cursor-pointer aspect-video bg-[#D1DBEC] flex items-center justify-center">
                {course.thumbnail_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={course.thumbnail_url}
                    alt={`${course.title} Course Preview`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#008378] to-[#0051D5]" />
                )}
<div className="absolute inset-0 bg-[#121C28]/40 flex items-center justify-center group-hover:bg-[#121C28]/30 transition-colors"
  onClick={() => course.overview_video_url && setShowPreview(true)}
>
<div className="w-14 h-14 rounded-full bg-white/90 text-[#00685F] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
<PlayCircle className="h-7 w-7" fill="currentColor" />
</div>
</div>
<span
onClick={() => course.overview_video_url && setShowPreview(true)}
className="absolute bottom-2.5 right-2.5 bg-[#121C28]/80 text-white text-[11px] font-bold px-2 py-0.5 rounded backdrop-blur-sm cursor-pointer"
>
Preview Course
</span>
              </div>

              {/* Pricing Block */}
              <div className="space-y-1.5 mb-4">
                {course.is_free ? (
                  <div className="flex items-baseline gap-3">
                    <span className="text-[28px] font-extrabold text-[#121C28]">Free</span>
                  </div>
                ) : (
                  <>
                    <div className="flex items-baseline gap-3">
                      <span className="text-[28px] font-extrabold text-[#121C28]">{formatPrice(price)}</span>
                      {showDiscount && (
                        <>
                          <span className="text-lg line-through text-[#6D7A77]">{formatPrice(course.price)}</span>
                          <span className="bg-[#FFDDB8] text-[#653E00] text-[11px] font-bold px-2 py-0.5 rounded-full">
                            {discountPct}% OFF
                          </span>
                        </>
                      )}
                    </div>
{showDiscount && saleEndsIn && (
<div className="flex items-center gap-1.5 text-[#825100] text-[13px] font-semibold">
<Clock3 className="h-4 w-4" />
<span>Sale ends in {saleEndsIn} at this price!</span>
</div>
)}
                  </>
                )}
              </div>

              {/* Action CTAs */}
              {course.is_enrolled ? (
                <div className="space-y-3 mb-5">
                  <Link
                    href={`/courses/${course.slug}/learn`}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-lg shadow-sm text-white text-[15px] font-semibold hover:opacity-95 transition-opacity"
                    style={{ background: 'linear-gradient(90deg, #0D9488 0%, #2563EB 100%)' }}
                  >
                    <PlayCircle className="h-5 w-5" />
                    Continue Learning
                  </Link>
                </div>
) : (
                <div className="space-y-3 mb-5">
                  {showFinalCheckout && !course.is_free && (
                    <div className="rounded-lg border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800">
                      <p className="font-semibold">Wallet funded — complete your purchase</p>
                      <p className="mt-0.5 text-xs">
                        Your wallet now has enough points. Confirm buying this course for{' '}
                        <span className="font-bold">{formatPrice(price)}</span>.
                      </p>
                      <button
                        type="button"
                        disabled={checkingOut}
                        onClick={handleWalletEnroll}
                        className="mt-2 w-full rounded-lg py-2.5 text-white text-sm font-semibold hover:opacity-95 disabled:opacity-50"
                        style={{ background: 'linear-gradient(90deg, #0D9488 0%, #2563EB 100%)' }}
                      >
                        Buy Course Now
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={checkingOut}
                    onClick={handleBuyNow}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-lg shadow-sm text-white text-[15px] font-semibold hover:opacity-95 transition-opacity disabled:opacity-50"
                    style={{ background: 'linear-gradient(90deg, #0D9488 0%, #2563EB 100%)' }}
                  >
                    <Bolt className="h-5 w-5" />
                    {checkingOut ? 'Processing…' : course.is_free ? 'Enroll Free' : 'Buy Now'}
                  </button>
                </div>
              )}

              {/* Trust & Value Bullets */}
              <div className="space-y-2.5 border-t border-[#BCC9C6] pt-4 mb-4">
                {trustBullets.map(({ icon: Icon, text }) => (
                  <div key={text} className="flex items-start gap-2.5 text-sm text-[#3D4947]">
                    <Icon className="h-5 w-5 text-[#00685F] shrink-0 mt-0.5" />
                    <span>{text}</span>
                  </div>
                ))}
              </div>

              {/* Wallet / Micro Note */}
              <div className="bg-[#EEF4FF] rounded-lg p-3 flex items-center gap-2.5 text-sm text-[#3D4947]">
                <Wallet className="h-5 w-5 text-[#00685F] shrink-0" />
                <span>Pay with your wallet points or via Card / UPI for instant access</span>
              </div>

              {walletInsufficient && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800"
                >
                  <p className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    {walletInsufficient}
                  </p>
                  <Link
                    href="/payment"
                    className="mt-2 inline-block font-semibold text-amber-900 underline hover:text-amber-950"
                  >
                    Recharge wallet â†’
                  </Link>
                </div>
              )}
            </div>

            {/* SECONDARY SIDEBAR CARD: THIS COURSE INCLUDES */}
            <div className="bg-white border border-[#BCC9C6] rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-[#121C28] mb-4">This course includes</h3>
              <ul className="space-y-3.5 text-sm text-[#3D4947]">
                {includes.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-3">
                    <Icon className="h-5 w-5 text-[#00685F] shrink-0" />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>

              {course.kit_contents && course.kit_contents.length > 0 && (
                <>
                  <h4 className="mt-6 mb-3 flex items-center gap-2 text-sm font-semibold text-[#121C28]">
                    <Package className="h-4 w-4 text-[#00685F]" />
                    Kit included (yours to keep)
                  </h4>
                  <ul className="space-y-2 text-sm text-[#3D4947]">
                    {course.kit_contents.slice(0, 10).map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#00685F] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                    {course.kit_contents.length > 10 && (
                      <li className="text-xs text-[#6B7280]">
                        +{course.kit_contents.length - 10} more components…
                      </li>
                    )}
                  </ul>
                </>
              )}

              {course.certification_details && course.certification_details.length > 0 && (
                <>
                  <h4 className="mt-6 mb-3 flex items-center gap-2 text-sm font-semibold text-[#121C28]">
                    <Award className="h-4 w-4 text-[#00685F]" />
                    Assessment & Certification
                  </h4>
                  <ul className="space-y-2 text-sm text-[#3D4947]">
                    {course.certification_details.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <BadgeCheck className="h-4 w-4 text-[#00685F] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>

        {/* STUDENT REVIEWS SECTION */}
        <section className="mt-12 pt-8 border-t border-[#BCC9C6]">
          <h2 className="text-[30px] leading-[38px] font-bold text-[#121C28] mb-6">Student Reviews</h2>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Score & Distribution Card */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white border border-[#BCC9C6] rounded-xl p-6 shadow-sm">
                <div className="text-center pb-4 border-b border-[#BCC9C6] mb-5">
                  <span className="text-[40px] leading-[48px] font-extrabold text-[#121C28]">
                    {course.avg_rating > 0 ? course.avg_rating.toFixed(1) : 'New'}
                  </span>
                  <div className="flex justify-center my-2">
                    <RatingStars value={course.avg_rating} size="h-5 w-5" />
                  </div>
                  <p className="text-sm text-[#6D7A77]">{course.rating_count} ratings</p>
                </div>

                {reviews.length > 0 && (
                  <div className="space-y-3">
                    {ratingDistribution.map(({ stars, pct }) => (
                      <div key={stars} className="flex items-center gap-3 text-sm">
                        <span className="w-12 shrink-0 text-[#6D7A77]">{stars} Stars</span>
                        <div className="flex-grow bg-[#E5EEFF] h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              stars >= 4 ? 'bg-[#00685F]' : stars === 3 ? 'bg-[#6BD8CB]' : 'bg-[#BCC9C6]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-8 shrink-0 text-right font-medium text-[#121C28]">{pct}%</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {course.is_enrolled && (
                <div className="bg-white border border-[#BCC9C6] rounded-xl p-5 shadow-sm">
                  <h3 className="text-base font-semibold text-[#121C28]">Leave a review</h3>
                  <div className="mt-3 flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        aria-label={`Rate ${value} out of 5`}
                        onClick={() => setRating(value)}
                      >
                        <Star
                          className={`h-7 w-7 ${value <= rating ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#D1DBEC]'}`}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Share what you liked about this courseâ€¦"
                    rows={3}
                    className="mt-3 w-full rounded-lg border border-[#BCC9C6] px-3 py-2 text-sm text-[#121C28] focus:border-[#00685F] focus:ring-1 focus:ring-[#00685F] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={submittingReview}
                    onClick={handleReviewSubmit}
                    className="mt-3 rounded-lg bg-[#00685F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#005049] disabled:opacity-50"
                  >
                    {submittingReview ? 'Submittingâ€¦' : 'Submit review'}
                  </button>
                </div>
              )}
            </div>

            {/* Student Reviews List */}
            <div className="lg:col-span-8 space-y-4">
              {reviewsLoading ? (
                <SkeletonLoader type="list" count={3} />
              ) : reviews.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#BCC9C6] bg-white py-10 text-center text-sm text-[#3D4947]">
                  No reviews yet. Be the first to review this course!
                </p>
              ) : (
                reviews.map((review) => (
                  <div key={review.id} className="bg-white border border-[#BCC9C6] rounded-xl p-5 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <DefaultAvatar name={review.user?.name ?? undefined} size="md" type="candidate" />
                        <div>
                          <h4 className="text-[15px] font-semibold text-[#121C28]">
                            {review.user?.name ?? 'Student'}
                          </h4>
                          <p className="text-[11px] text-[#6D7A77]">{formatDate(review.created_at)}</p>
                        </div>
                      </div>
                    </div>
                    <div className="mb-2">
                      <RatingStars value={review.rating} size="h-4 w-4" />
                    </div>
                    {review.review && (
                      <p className="text-sm leading-relaxed text-[#3D4947]">{review.review}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* FAQ */}
        {faqs.length > 0 && (
          <FAQSection faqs={faqs} title="Frequently Asked Questions" className="py-12" />
        )}

        {/* STUDENTS ALSO BOUGHT SECTION */}
        {related.length > 0 && (
          <section className="mt-14 mb-10 pt-8 border-t border-[#BCC9C6]">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-[30px] leading-[38px] font-bold text-[#121C28]">Students also bought</h2>
              {categorySlug && (
                <Link
                  href={`/courses/category/${categorySlug}`}
                  className="text-[#00685F] text-[13px] font-semibold hover:underline flex items-center gap-1"
                >
                  Explore similar tracks
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((relatedCourse) => {
                const cardPrice =
                  relatedCourse.discounted_price != null &&
                  relatedCourse.discounted_price > 0 &&
                  relatedCourse.discounted_price < relatedCourse.price
                    ? relatedCourse.discounted_price
                    : relatedCourse.price;
                const hasDiscount =
                  relatedCourse.discounted_price != null &&
                  relatedCourse.discounted_price > 0 &&
                  relatedCourse.discounted_price < relatedCourse.price;
                return (
                  <div
                    key={relatedCourse.id}
                    className="bg-white border border-[#BCC9C6] rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow group flex flex-col"
                  >
                    <div className="h-44 bg-[#D1DBEC] overflow-hidden relative">
                      {relatedCourse.thumbnail_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={relatedCourse.thumbnail_url}
                          alt={relatedCourse.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#008378] to-[#0051D5]" />
                      )}
                      {relatedCourse.category?.name && (
                        <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-[#121C28] text-[11px] font-bold px-2.5 py-1 rounded">
                          {relatedCourse.category.name}
                        </span>
                      )}
                    </div>
                    <div className="p-5 flex flex-col flex-grow justify-between">
                      <div>
                        <Link href={`/courses/${relatedCourse.slug}`}>
                          <h3 className="text-base font-semibold text-[#121C28] mb-2 group-hover:text-[#00685F] transition-colors">
                            {relatedCourse.title}
                          </h3>
                        </Link>
                        <div className="flex items-center gap-1.5 text-sm text-[#6D7A77] mb-3">
                          <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" />
                          <span className="font-bold text-[#121C28]">
                            {relatedCourse.avg_rating > 0 ? relatedCourse.avg_rating.toFixed(1) : 'New'}
                          </span>
                          <span>({relatedCourse.rating_count})</span>
                        </div>
                      </div>
                      <div className="flex items-baseline justify-between pt-3 border-t border-[#BCC9C6]">
                        <div className="flex items-baseline gap-2">
                          <span className="text-lg font-bold text-[#121C28]">{formatPrice(cardPrice)}</span>
                          {hasDiscount && (
                            <span className="line-through text-[#6D7A77] text-sm">{formatPrice(relatedCourse.price)}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          aria-label="Add to Cart"
                          onClick={() => handleAddToCart(relatedCourse.id)}
                          className="p-2 rounded-lg bg-[#EEF4FF] hover:bg-[#00685F] hover:text-white text-[#00685F] transition-colors"
                        >
                          <ShoppingCart className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Buy confirmation modal */}
      {showConfirm && !course.is_free && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setShowConfirm(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-[#121C28]">Confirm purchase</h3>
            <p className="mt-1 text-sm text-[#3D4947]">
              {course.title} · <span className="font-bold">{formatPrice(price)}</span>
            </p>

            <div className="mt-4">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => {
                    setCouponCode(e.target.value);
                    setCouponApplied(false);
                  }}
                  placeholder="Discount code"
                  className="w-full rounded-lg border border-[#BCC9C6] px-3 py-2 text-sm text-[#121C28] focus:border-[#00685F] focus:ring-1 focus:ring-[#00685F] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="shrink-0 rounded-lg bg-[#00685F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#005049]"
                >
                  Apply
                </button>
              </div>
              {couponApplied ? (
                <p className="mt-1.5 text-xs text-teal-700">
                  Coupon “{couponCode.trim()}” will be applied at checkout.
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-[#6D7A77]">
                  Have a coupon? Enter it above — the discount is applied at checkout.
                </p>
              )}
            </div>

            {walletBalance >= pointsNeeded ? (
              <>
                <div className="mt-4 rounded-lg bg-teal-50 px-4 py-3 text-sm text-teal-800">
                  <p>
                    You have <span className="font-bold">{walletBalance} points</span> (worth{' '}
                    {formatPrice(walletBalance * 100)}).
                  </p>
                  <p className="mt-0.5 text-xs">
                    Purchase this course for {formatPrice(price)} ({pointsNeeded} points)?
                  </p>
                </div>
                {walletInsufficient && (
                  <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{walletInsufficient}</p>
                )}
                <div className="mt-5 space-y-3">
                  <button
                    type="button"
                    disabled={checkingOut}
                    onClick={handleWalletEnroll}
                    className="w-full flex items-center justify-center gap-2 rounded-lg py-3 text-white text-sm font-semibold hover:opacity-95 disabled:opacity-50"
                    style={{ background: 'linear-gradient(90deg, #0D9488 0%, #2563EB 100%)' }}
                  >
                    <Wallet className="h-5 w-5" />
                    {checkingOut ? 'Processing…' : `Yes, Buy with Wallet (${pointsNeeded} points)`}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowConfirm(false);
                      handleGatewayEnroll();
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-lg border border-[#00685F] py-3 text-sm font-semibold text-[#00685F] hover:bg-[#89F5E7]/20"
                  >
                    <CreditCard className="h-5 w-5" />
                    Purchase with Card / UPI
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowConfirm(false)}
                    className="w-full py-1 text-xs text-gray-500 hover:text-gray-700"
                  >
                    No, not now
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  <p>
                    Your wallet has <span className="font-bold">{walletBalance} points</span>, but this course costs{' '}
                    <span className="font-bold">{pointsNeeded} points</span> ({formatPrice(price)}).
                  </p>
                  <p className="mt-0.5 text-xs">Recharge your wallet or pay directly with Card / UPI.</p>
                </div>
                {walletInsufficient && (
                  <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{walletInsufficient}</p>
                )}
                <div className="mt-5 space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        localStorage.setItem('lms_buy_redirect', course.slug);
                      } catch {
                        /* ignore */
                      }
                      setShowConfirm(false);
                      router.push('/wallet');
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-lg py-3 text-white text-sm font-semibold hover:opacity-95"
                    style={{ background: 'linear-gradient(90deg, #0D9488 0%, #2563EB 100%)' }}
                  >
                    <Wallet className="h-5 w-5" />
                    Recharge Wallet
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowConfirm(false);
                      handleGatewayEnroll();
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-lg border border-[#00685F] py-3 text-sm font-semibold text-[#00685F] hover:bg-[#89F5E7]/20"
                  >
                    <CreditCard className="h-5 w-5" />
                    Pay {formatPrice(price)} via Card / UPI
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowConfirm(false)}
                    className="w-full py-1 text-xs text-gray-500 hover:text-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Course preview video modal */}
      {showPreview && course.overview_video_url && (() => {
        const ytMatch = course.overview_video_url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([\w-]{11})/);
        const isYoutube = !!ytMatch;
        const embedSrc = ytMatch ? `https://www.youtube.com/embed/${ytMatch[1]}` : course.overview_video_url;
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            onClick={() => setShowPreview(false)}
          >
            <div
              className="relative w-full max-w-4xl overflow-hidden rounded-xl bg-black"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setShowPreview(false)}
                className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 text-[#121C28] hover:bg-white"
              >
                <X className="h-5 w-5" />
              </button>
              {isYoutube ? (
                <iframe
                  className="aspect-video w-full"
                  src={embedSrc}
                  title={`${course.title} preview`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video className="aspect-video w-full" src={course.overview_video_url} controls autoPlay />
              )}
            </div>
          </div>
        );
      })()}

      <Footer />
    </>
  );
}