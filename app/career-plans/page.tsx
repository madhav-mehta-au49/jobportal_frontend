'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { usePageTracking, trackMetaViewContent, trackMetaPurchase } from '@/app/lib/analytics';
import { useToast } from '@/app/components/Toast';
import { logger } from '@/app/lib/logger';
import { useAuth } from '@/app/contexts/AuthContext';
import { careerPlanService, submitCareerPlanLead, CareerPlan } from '@/app/services/careerPlanService';
import { updateUserProfile } from '@/app/services/auth/authService';
import { billingService, useBillingAddresses } from '@/services/billingService';
import type { BillingAddress } from '@/app/user/types/billing';
import { useWallet } from '@/hooks/useWallet';
import BillingAddressForm from '@/components/billing/BillingAddressForm';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import Hero from '@/app/career-plans/components/Hero';
import StatsBar from '@/app/career-plans/components/StatsBar';
import TrustStrip from '@/app/career-plans/components/TrustStrip';
import PlansSection from '@/app/career-plans/components/PlansSection';
import ServiceSection from '@/app/career-plans/components/ServiceSection';
import AudienceSection from '@/app/career-plans/components/AudienceSection';
import HowItWorks from '@/app/career-plans/components/HowItWorks';
import Testimonials from '@/app/career-plans/components/Testimonials';
import GuaranteeSection from '@/app/career-plans/components/GuaranteeSection';
import Faq from '@/app/career-plans/components/Faq';
import CtaFooter from '@/app/career-plans/components/CtaFooter';
import CareerPlanLeadForm from '@/app/career-plans/components/CareerPlanLeadForm';
import PhoneOtpModal from '@/app/components/PhoneOtpModal';

export default function CareerPlansPage() {
  usePageTracking();
  const router = useRouter();
  const { addToast } = useToast();
  const { isAuthenticated, login, user, updateUser } = useAuth();
  const { addresses } = useBillingAddresses();
  const { data: walletData } = useWallet();
  const walletBalance = walletData?.balance ?? 0;

  const [plans, setPlans] = useState<CareerPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [walletPlan, setWalletPlan] = useState<CareerPlan | null>(null);
  const [walletAddressDialogOpen, setWalletAddressDialogOpen] = useState(false);
  const [submittingWallet, setSubmittingWallet] = useState(false);
  const [leadPhone, setLeadPhone] = useState('');
  const [leadPlan, setLeadPlan] = useState<CareerPlan | null>(null);
  const [leadSelectedPlanId, setLeadSelectedPlanId] = useState<number | null>(null);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [billingAddressDialogOpen, setBillingAddressDialogOpen] = useState(false);
  const [billingAddressPlan, setBillingAddressPlan] = useState<CareerPlan | null>(null);

  const fetchPlans = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await careerPlanService.getPlans();
      setPlans(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to load career plans. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  useEffect(() => {
    if (plans.length > 0) {
      trackMetaViewContent({
        content_type: 'career_plan',
        content_ids: plans.map((p) => p.id.toString()),
        content_name: 'Career Plans',
        content_category: 'career_plan',
        currency: 'INR',
      });
    }
  }, [plans]);

  const getQueryString = (plan: CareerPlan) =>
    `type=career&planId=${plan.id}&title=${encodeURIComponent(plan.title)}&points=0&price=${plan.price}`;

  const pointsForPlan = (plan: CareerPlan) => {
    const defaultAddress = addresses[0];
    return defaultAddress?.gstin
      ? Math.round(plan.price * 1.18)
      : Math.round(plan.price);
  };

  // The verified phone (E.164, e.g. +917041978181) is prefilled in the billing
  // form as a bare 10-digit number — the form validates 10 digits and rejects a
  // country-code prefix. Name/email are NOT prefilled: the user must type them.
  const normalizedVerifiedPhone = () => {
    if (!user?.phone) return undefined;
    let digits = user.phone.replace(/\D/g, '');
    if (digits.startsWith('91') && digits.length === 12) {
      digits = digits.slice(2);
    }
    if (digits.startsWith('0') && digits.length === 11) {
      digits = digits.slice(1);
    }
    return /^\d{10}$/.test(digits) ? digits : undefined;
  };

  const buyWithWalletPoints = async (
    plan: CareerPlan,
    billingAddressId?: number | null
  ) => {
    setSubmittingWallet(true);
    try {
      await careerPlanService.purchaseWithPoints(plan.id, billingAddressId);
      try {
        trackMetaPurchase({
          content_ids: [plan.id.toString()],
          content_type: 'career_plan',
          value: plan.price,
          currency: 'INR',
          num_items: 1,
          order_id: `points_${plan.id}_${Date.now()}`,
        });
      } catch {
        void 0;
      }
      // Full-page navigation: the career page has hydration mismatches that break
      // in-place React reconciliation on client-side router.push + toast, so use a
      // hard navigation. The appointments page confirms the purchase (no toast here).
      window.location.href = '/career-plans/appointments';
    } catch (err: any) {
      addToast({
        type: 'error',
        title:
          err?.response?.data?.message ||
          err?.message ||
          'Purchase failed. Please try again.',
      });
      if (err?.response?.data?.code === 'INSUFFICIENT_POINTS') {
        const qs = getQueryString(plan);
        localStorage.setItem('payment_return_url', '/career-plans/appointments');
        window.location.href = `/payment?${qs}`;
      }
    } finally {
      setSubmittingWallet(false);
    }
  };

  const proceedToCheckout = (plan: CareerPlan) => {
    const qs = getQueryString(plan);
    if (walletBalance >= pointsForPlan(plan)) {
      setWalletPlan(plan);
      return;
    }
    if (addresses.length === 0) {
      // Ask for the billing address in a popup, then continue to payment.
      setBillingAddressPlan(plan);
      setBillingAddressDialogOpen(true);
      return;
    }
    localStorage.setItem('payment_return_url', '/career-plans/appointments');
    router.push(`/payment?${qs}`);
  };

  const handleBuy = (plan: CareerPlan) => {
    if (isAuthenticated) {
      proceedToCheckout(plan);
      return;
    }
    // Guest -> open the phone OTP modal directly. The modal collects the phone
    // number when none is set yet (compare-plans entry).
    setLeadPlan(plan);
    setLeadSelectedPlanId(plan.id);
    setLeadPhone('');
    setOtpModalOpen(true);
  };

  const handleLeadSubmit = async (phone: string, plan: CareerPlan) => {
    setLeadPhone(phone);
    setLeadPlan(plan);
    setOtpModalOpen(true);
  };

  const handleOtpVerified = async (data: any) => {
    // Backend returns the user object at `data.data`; some consumers wrap it as
    // `data.data.user`. Accept both so the handler is shape-agnostic.
    const userData = data?.data?.user ?? data?.data;
    if (!userData?.id) {
      addToast({
        type: 'error',
        title: 'Verification failed. Please try again.',
      });
      return;
    }
    login({
      id: userData.id,
      name: userData.name,
      email: userData.email,
      role: userData.role,
      phone: userData.phone ?? null,
      must_change_password: userData.must_change_password ?? false,
      email_verified_at: userData.email_verified_at ?? null,
      phone_verified_at: userData.phone_verified_at ?? null,
    });
    setOtpModalOpen(false);
    setLeadSelectedPlanId(leadPlan?.id ?? null);

    // Refresh billing addresses now that the user is authenticated so a repeat
    // checkout skips the popup when an address already exists.
    let hasAddress = addresses.length > 0;
    try {
      const fresh = await billingService.getBillingAddresses();
      hasAddress = fresh.length > 0;
    } catch {
      void 0;
    }

    if (!leadPlan) return;

    const qs = getQueryString(leadPlan);
    if (walletBalance >= pointsForPlan(leadPlan)) {
      setWalletPlan(leadPlan);
      return;
    }
    if (hasAddress) {
      localStorage.setItem('payment_return_url', '/career-plans/appointments');
      router.push(`/payment?${qs}`);
      return;
    }
    // Profile created on OTP verify -> ask for billing address in a popup.
    setBillingAddressPlan(leadPlan);
    setBillingAddressDialogOpen(true);
  };

  // Captured whenever the OTP modal collects a number (hero form + compare plans).
  const handleLeadPhoneSubmit = async (phone: string) => {
    const plan = leadPlan;
    if (!plan) return;
    try {
      await submitCareerPlanLead({ phone, career_plan_id: plan.id });
    } catch {
      // Lead capture is best-effort; never block the OTP/payment flow.
    }
  };

  const handleBillingAddressSaved = async (savedAddress: BillingAddress) => {
    const plan = billingAddressPlan;
    if (!plan) return;
    syncProfileFromBillingAddress(savedAddress);
    setBillingAddressDialogOpen(false);
    setBillingAddressPlan(null);
    const qs = getQueryString(plan);
    localStorage.setItem('payment_return_url', '/career-plans/appointments');
    router.push(`/payment?${qs}`);
  };

  // Best-effort: sync name/email from the billing address onto the User profile.
  // The verified phone (E.164, +91...) already lives on the user and is what the
  // form prefill was derived from — never overwrite it with the form's 10-digit
  // value. Never blocks redirect to /payment on failure.
  const syncProfileFromBillingAddress = async (savedAddress: BillingAddress) => {
    const profile: { name: string; email: string; phone?: string } = {
      name: savedAddress.full_name,
      email: savedAddress.email,
      phone: user?.phone ?? undefined,
    };
    // Optimistically update local state so the UI reflects the new name
    // immediately, regardless of when the API call resolves.
    updateUser(profile);
    try {
      await updateUserProfile(profile);
    } catch (err) {
      logger.error('Failed to sync profile from billing address:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-joblumin-bg-light to-white flex items-center justify-center">
        <Loader2 className="h-12 w-12 text-joblumin-primary-teal animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-joblumin-bg-light to-white flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <p className="text-red-600 mb-6">{error}</p>
          <Button
            onClick={fetchPlans}
            className="bg-joblumin-primary-teal hover:bg-joblumin-primary-teal/90 text-white"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <div className="min-h-screen bg-gradient-to-br from-joblumin-bg-light to-white">
        <Hero>
          {plans.length > 0 && (
            <div id="career-lead-form" className="scroll-mt-24 mb-8">
              <CareerPlanLeadForm
                plans={plans}
                selectedPlanId={leadSelectedPlanId}
                onSelectPlan={(p) => {
                  setLeadSelectedPlanId(p.id);
                  setLeadPlan(p);
                }}
                phone={leadPhone}
                onPhoneChange={setLeadPhone}
                onSubmit={handleLeadSubmit}
              />
            </div>
          )}
        </Hero>
        <StatsBar />
        <TrustStrip />
        <PlansSection plans={plans} onBuy={handleBuy} />
        <ServiceSection />
        <AudienceSection />
        <HowItWorks />
        <Testimonials />
        <GuaranteeSection />
        <Faq />
        <CtaFooter />
        <PhoneOtpModal
          open={otpModalOpen}
          onOpenChange={setOtpModalOpen}
          phone={leadPhone}
          onVerified={handleOtpVerified}
          onPhoneSubmit={handleLeadPhoneSubmit}
        />
      </div>

      <Footer />

      {/* Wallet purchase Dialog */}
      {walletPlan && (
        <Dialog
          open={!!walletPlan}
          onOpenChange={(open) => {
            if (!open) setWalletPlan(null);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Buy with Wallet Points</DialogTitle>
              <DialogDescription>
                {walletPlan.title} costs {pointsForPlan(walletPlan)} points. You
                have {walletBalance} points. Use your wallet points to buy now?
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 gap-4 mt-4">
              <Button
                onClick={() => {
                  const plan = walletPlan;
                  if (!plan) return;
                  // Close the wallet dialog BEFORE the async purchase + redirect so the
                  // Radix dialog portal is torn down before navigation (avoids a React
                  // DOM-mutation crash mid-redirect).
                  if (addresses.length === 0) {
                    setWalletAddressDialogOpen(true);
                  } else {
                    setWalletPlan(null);
                    buyWithWalletPoints(plan, addresses[0]?.id);
                  }
                }}
                disabled={submittingWallet}
                className="w-full py-4 h-auto bg-gradient-to-r from-joblumin-primary-teal to-joblumin-seafoam-green hover:opacity-90 text-white"
              >
                {submittingWallet && (
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                )}
                Use Wallet Points
              </Button>
              <Button
                onClick={() => {
                  setWalletPlan(null);
                  const qs = getQueryString(walletPlan);
                  if (addresses.length === 0) {
                    setBillingAddressPlan(walletPlan);
                    setBillingAddressDialogOpen(true);
                  } else {
                    localStorage.setItem(
                      'payment_return_url',
                      '/career-plans/appointments'
                    );
                    router.push(`/payment?${qs}`);
                  }
                }}
                variant="outline"
                className="w-full py-4 h-auto border-joblumin-primary-teal text-joblumin-primary-teal hover:bg-joblumin-primary-teal hover:text-white"
              >
                Pay with card instead
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Add Billing Address Dialog */}
      <Dialog
        open={walletAddressDialogOpen}
        onOpenChange={setWalletAddressDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Billing Address</DialogTitle>
            <DialogDescription>
              Add a billing address to complete your wallet purchase.
            </DialogDescription>
          </DialogHeader>
          <BillingAddressForm
            onSave={async (addr) => {
              const plan = walletPlan;
              if (!plan) return;
              syncProfileFromBillingAddress(addr);
              setWalletPlan(null);
              setWalletAddressDialogOpen(false);
              await buyWithWalletPoints(plan, addr.id);
            }}
            onCancel={() => setWalletAddressDialogOpen(false)}
            defaults={{ phone: normalizedVerifiedPhone() }}
          />
        </DialogContent>
      </Dialog>

      {/* Post-OTP Billing Address Dialog */}
      <Dialog
        open={billingAddressDialogOpen}
        onOpenChange={setBillingAddressDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Billing Address</DialogTitle>
            <DialogDescription>
              Add a billing address to continue to payment.
            </DialogDescription>
          </DialogHeader>
          <BillingAddressForm
            onSave={handleBillingAddressSaved}
            onCancel={() => {
              setBillingAddressDialogOpen(false);
              setBillingAddressPlan(null);
            }}
            defaults={{ phone: normalizedVerifiedPhone() }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
