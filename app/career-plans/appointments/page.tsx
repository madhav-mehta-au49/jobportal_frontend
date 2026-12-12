'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { addDays, format, parse, startOfToday } from 'date-fns';
import { Loader2, CalendarCheck, Clock, X, Video } from 'lucide-react';
import { useToast } from '@/app/components/Toast';
import { useAuth } from '@/app/contexts/AuthContext';
import {
  careerPlanService,
  CareerPlanPurchase,
} from '@/app/services/careerPlanService';
import { logger } from '@/app/lib/logger';
import { trackMetaSchedule } from '@/app/lib/analytics';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';

type CalendarValue = Date | [Date | null, Date | null] | null;

const LOGIN_REDIRECT =
  '/login?redirect=' + encodeURIComponent('/career-plans/appointments');

function SlotPicker({
  purchase,
  initialDate,
  confirmLabel,
  onConfirm,
  busy,
}: {
  purchase: CareerPlanPurchase;
  initialDate?: Date | null;
  confirmLabel: string;
  onConfirm: (iso: string) => void;
  busy?: boolean;
}) {
  const minDate = startOfToday();
  const maxDate = addDays(startOfToday(), 30);

  const [selectedDate, setSelectedDate] = useState<Date | null>(
    initialDate ?? null
  );
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  const handleSelect = useCallback(
    async (value: CalendarValue) => {
      if (!value || Array.isArray(value)) return;
      setSelectedDate(value);
      setSelectedSlot(null);
      setSlotsError(null);
      setLoadingSlots(true);
      try {
        const data = await careerPlanService.getAvailableSlots(
          purchase.id,
          format(value, 'yyyy-MM-dd')
        );
        setSlots(data.slots);
      } catch (err: any) {
        logger.error('Failed to load slots:', err);
        setSlotsError(
          err?.response?.data?.message || 'Failed to load time slots for this day.'
        );
      } finally {
        setLoadingSlots(false);
      }
    },
    [purchase.id]
  );

  useEffect(() => {
    if (initialDate) {
      handleSelect(initialDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDate]);

  const handleConfirm = () => {
    if (!selectedDate || !selectedSlot || busy) return;
    // Slot label like "10:00 AM" -> ISO timestamp on the picked day
    // naive local datetime "YYYY-MM-DD HH:mm" — backend interprets it as Asia/Kolkata (IST)
    onConfirm(format(parse(selectedSlot, 'h:mm a', selectedDate), 'yyyy-MM-dd HH:mm'));
  };

  return (
    <div>
      <Calendar
        value={selectedDate}
        onChange={handleSelect}
        minDate={minDate}
        maxDate={maxDate}
        tileDisabled={({ date, view }) => {
          if (view !== 'month') return true;
          if (date.getDay() === 0) return true;
          if (
            date.getTime() < minDate.getTime() ||
            date.getTime() > maxDate.getTime()
          )
            return true;
          return false;
        }}
      />

      <div className="mt-4">
        {loadingSlots && (
          <div className="flex items-center gap-2 text-sm text-joblumin-text-muted">
            <Loader2 className="h-4 w-4 text-joblumin-primary-teal animate-spin" />
            Loading available slots...
          </div>
        )}
        {slotsError && <p className="text-sm text-red-600">{slotsError}</p>}
        {!loadingSlots && !slotsError && selectedDate && slots.length === 0 && (
          <p className="text-sm text-joblumin-text-muted">
            No slots available for this day. Pick another date.
          </p>
        )}
        {slots.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {slots.map((slot) => {
              const isSelected = slot === selectedSlot;
              return (
                <Button
                  key={slot}
                  type="button"
                  variant={isSelected ? 'default' : 'outline'}
                  aria-pressed={isSelected}
                  disabled={busy}
                  onClick={() => setSelectedSlot(slot)}
                  className={
                    isSelected
                      ? 'bg-teal-700 hover:bg-teal-800 text-white'
                      : 'text-joblumin-text-secondary'
                  }
                >
                  {slot}
                </Button>
              );
            })}
          </div>
        )}

        <Button
          type="button"
          disabled={!selectedDate || !selectedSlot || busy}
          onClick={handleConfirm}
          className="mt-4 w-full sm:w-auto bg-teal-700 hover:bg-teal-800 text-white"
        >
          {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}

export default function AppointmentPage() {
  const router = useRouter();
  const { addToast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const [purchases, setPurchases] = useState<CareerPlanPurchase[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const purchase = (purchases ?? []).filter(
    (p) => p.purchase_state === 'active'
  )[0];

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push(LOGIN_REDIRECT);
    }
  }, [authLoading, isAuthenticated, router]);

  const loadPurchases = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await careerPlanService.getMyPurchases();
      setPurchases(data);
    } catch (err: any) {
      if (err?.response?.status === 401) {
        router.push(LOGIN_REDIRECT);
        return;
      }
      logger.error('Failed to load purchases:', err);
      setError(
        err?.response?.data?.message ||
          'Failed to load your career plans. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (authLoading) return;
    loadPurchases();
  }, [authLoading, loadPurchases]);

  const handleBook = async (iso: string) => {
    if (!purchase) return;
    setSubmitting(true);
    try {
      await careerPlanService.bookAppointment(purchase.id, iso);
      try {
        trackMetaSchedule({
          content_name: `Career Session - ${purchase.career_plan.title}`,
          content_category: 'career_session',
        });
      } catch {
        void 0;
      }
      addToast({
        type: 'success',
        title: 'Appointment Booked',
        message: 'Your 1:1 session has been scheduled.',
      });
      await loadPurchases();
    } catch (err: any) {
      logger.error('Booking failed:', err);
      addToast({
        type: 'error',
        title: 'Booking Failed',
        message:
          err?.response?.data?.message || 'Could not book this slot. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReschedule = async (iso: string) => {
    const appointment = purchase?.appointment;
    if (!appointment) return;
    setSubmitting(true);
    try {
      await careerPlanService.rescheduleAppointment(appointment.id, iso);
      addToast({
        type: 'success',
        title: 'Appointment Rescheduled',
        message: 'Your session has been moved to the new slot.',
      });
      setIsRescheduling(false);
      await loadPurchases();
    } catch (err: any) {
      logger.error('Reschedule failed:', err);
      addToast({
        type: 'error',
        title: 'Reschedule Failed',
        message:
          err?.response?.data?.message || 'Could not reschedule. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    const appointment = purchase?.appointment;
    if (!appointment) return;
    setCancelOpen(false);
    setSubmitting(true);
    try {
      await careerPlanService.cancelAppointment(appointment.id);
      addToast({
        type: 'success',
        title: 'Appointment Cancelled',
        message: 'Your appointment has been cancelled. You can book a new slot.',
      });
      await loadPurchases();
    } catch (err: any) {
      logger.error('Cancel failed:', err);
      addToast({
        type: 'error',
        title: 'Cancel Failed',
        message:
          err?.response?.data?.message || 'Could not cancel. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };
  if (isLoading || authLoading) {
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
            onClick={loadPurchases}
            className="bg-teal-700 hover:bg-teal-800 text-white"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  const appointment = purchase?.appointment ?? null;
  const appointmentState = purchase?.appointment_state ?? 'none';
  const isBooked =
    !!appointment &&
    (appointmentState === 'scheduled' || appointmentState === 'confirmed');
  const isUsed =
    appointmentState === 'passed' ||
    appointmentState === 'completed' ||
    purchase?.purchase_state === 'used';

  const pageShell = (content: React.ReactNode) => (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      <div className="min-h-screen bg-gradient-to-br from-joblumin-bg-light to-white py-8">
        {content}
      </div>
      <Footer />
    </>
  );

  if (!purchase) {
    return pageShell(
      <div className="flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="py-10">
            <CalendarCheck className="h-12 w-12 text-joblumin-primary-teal mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-joblumin-text-primary mb-2">
              No Active Career Plan
            </h2>
            <p className="text-joblumin-text-muted mb-6">
              You need an active Career Plan to book a 1:1 session.
            </p>
            <Button
              onClick={() => router.push('/career-plans')}
              className="bg-teal-700 hover:bg-teal-800 text-white"
            >
              View Career Plans
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isUsed) {
    return pageShell(
      <div className="flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardContent className="py-10">
            <CalendarCheck className="h-12 w-12 text-joblumin-primary-teal mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-joblumin-text-primary mb-2">
              Session Used
            </h2>
            <p className="text-joblumin-text-muted mb-6">
              Your session is complete. Buy another appointment to continue your
              job search.
            </p>
            <Button
              onClick={() => router.push('/career-plans')}
              className="bg-teal-700 hover:bg-teal-800 text-white"
            >
              Buy Another Appointment
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <div className="min-h-screen bg-gradient-to-br from-joblumin-bg-light to-white py-8">
        <div className="max-w-3xl mx-auto px-4">
          <h1 className="text-3xl font-bold text-joblumin-text-primary mb-2">
            My Career Plan Session
          </h1>
          <p className="text-joblumin-text-muted mb-8">
            Book or manage your 1:1 HR session.
          </p>

          <Card className="mb-8 border-joblumin-primary-teal/30">
            <CardContent className="flex flex-wrap items-center justify-between gap-4 py-5">
              <div>
                <h2 className="text-lg font-semibold text-joblumin-text-primary">
                  {purchase.career_plan.title}
                </h2>
                <p className="text-sm text-joblumin-text-muted">
                  ₹{purchase.amount} · {purchase.career_plan.session_minutes} min
                  1:1 session
                </p>
              </div>
              <Badge variant="success">Active</Badge>
            </CardContent>
          </Card>

          {isBooked && !isRescheduling ? (
            <Card>
              <CardContent className="py-6">
                <div className="flex items-center gap-3 mb-4">
                  <CalendarCheck className="h-8 w-8 text-joblumin-primary-teal" />
                  <div>
                    <h3 className="text-lg font-semibold text-joblumin-text-primary">
                      Session Scheduled
                    </h3>
                    <Badge
                      variant={appointmentState === 'confirmed' ? 'success' : 'default'}
                      className="mt-1"
                    >
                      {appointmentState === 'confirmed'
                        ? 'Confirmed'
                        : 'Scheduled'}
                    </Badge>
                  </div>
                </div>
                {appointment?.scheduled_at && (
                  <p className="flex items-center gap-2 text-joblumin-text-secondary">
                    <Clock className="h-4 w-4 text-joblumin-primary-teal" />
                    {format(
                      new Date(appointment.scheduled_at),
                      "MMM d, yyyy 'at' h:mm a"
                    )}
                    {' · '}
                    {appointment.duration_minutes} min
                  </p>
                )}
                {appointment?.meeting_link && (
                  <a
                    href={appointment.meeting_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 mt-4 rounded-md bg-teal-600 hover:bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors"
                  >
                    <Video className="h-4 w-4" />
                    Join on Google Meet
                  </a>
                )}
                {appointment?.google_event_id && (
                  <p className="flex items-start gap-2 mt-3 text-sm text-joblumin-text-muted">
                    <CalendarCheck className="h-4 w-4 text-joblumin-primary-teal mt-0.5 shrink-0" />
                    {appointment?.meeting_link
                      ? 'Saved to your Google Calendar — a Meet link is included.'
                      : 'Saved to your Google Calendar.'}
                  </p>
                )}
                <p className="mt-3 text-xs text-joblumin-text-muted">
                  {appointment?.meeting_link
                    ? 'Your 1:1 session runs on Google Meet.'
                    : 'Your meeting link will appear here once confirmed.'}
                </p>
                <div className="flex flex-wrap gap-3 mt-6">
                  <Button
                    variant="outline"
                    onClick={() => setIsRescheduling(true)}
                    disabled={submitting}
                  >
                    Modify / Reschedule
                  </Button>
                  <Button
                    variant="outline"
                    className="text-red-600 border-red-200 hover:bg-red-50"
                    onClick={() => setCancelOpen(true)}
                    disabled={submitting}
                  >
                    Cancel Appointment
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>
                    {isRescheduling
                      ? 'Reschedule Your Session'
                      : 'Book Your Session'}
                  </CardTitle>
                  <CardDescription>
                    {isRescheduling
                      ? 'Pick a new date and time. Your current slot will be released.'
                      : "Choose a slot — we'll add it to your calendar and share your meeting link when available."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <SlotPicker
                    purchase={purchase}
                    initialDate={
                      isRescheduling && appointment?.scheduled_at
                        ? new Date(appointment.scheduled_at)
                        : null
                    }
                    confirmLabel={
                      isRescheduling ? 'Confirm Reschedule' : 'Confirm Booking'
                    }
                    onConfirm={isRescheduling ? handleReschedule : handleBook}
                    busy={submitting}
                  />
                </CardContent>
              </Card>
              {isRescheduling && (
                <Button
                  variant="ghost"
                  className="mt-4"
                  onClick={() => setIsRescheduling(false)}
                  disabled={submitting}
                >
                  <X className="h-4 w-4 mr-2" />
                  Back to Appointment
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      <Footer />

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Appointment?</DialogTitle>
            <DialogDescription>
              This will cancel your scheduled session. You can book a new slot
              anytime.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCancelOpen(false)}
              disabled={submitting}
            >
              Keep Appointment
            </Button>
            <Button variant="destructive" onClick={handleCancel} disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Cancel Appointment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
