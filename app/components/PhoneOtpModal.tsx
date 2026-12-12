'use client';

import { useState, useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { sendPhoneOtp, verifyPhoneOtp } from '@/app/services/auth/authService';
import { useToast } from '@/app/components/Toast';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

interface PhoneOtpModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  phone: string;
  onVerified: (data: any) => void;
  onPhoneSubmit?: (phone: string) => void;
  /**
   * 'signup' (default): verify OTP and let the caller create-or-login the user
   * (career-plans flow). 'verify-existing': the user already has an account —
   * after a successful verifyPhoneOtp we do NOT create/login, we only report
   * the backend response back via onVerified so the parent can mark the phone
   * as verified and refresh.
   */
  mode?: 'signup' | 'verify-existing';
}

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

export default function PhoneOtpModal({
  open,
  onOpenChange,
  phone,
  onVerified,
  onPhoneSubmit,
  mode = 'signup',
}: PhoneOtpModalProps) {
  const { addToast } = useToast();
  const [phoneInput, setPhoneInput] = useState(phone);
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const autoSentRef = useRef(false);
  const verifiedOnceRef = useRef(false);

  useEffect(() => {
    if (open) {
      setPhoneInput(phone);
      setOtp('');
      setOtpSent(false);
      setError(null);
      verifiedOnceRef.current = false;
      // Hero flow already knows the number: send the OTP immediately so the
      // user lands directly on the OTP entry screen (no consent step).
      if (phone && !autoSentRef.current) {
        autoSentRef.current = true;
        sendOtp(phone);
      }
    } else {
      autoSentRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const sendOtp = async (targetPhone?: string) => {
    const normalized = normalizePhone(targetPhone ?? phoneInput);
    if (!/^\d{10}$/.test(normalized)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      // Consent is implied by the user requesting the OTP (Get Started).
      const res = await sendPhoneOtp(normalized, true);
      if (res?.status !== 'success') {
        setError(res?.message || 'Failed to send OTP. Please try again.');
        return;
      }
      setPhoneInput(normalized);
      setOtpSent(true);
      onPhoneSubmit?.(normalized);
    } catch (err: any) {
      if (err?.response?.status === 429) {
        addToast({
          type: 'error',
          title:
            err?.response?.data?.message ||
            'Please wait before requesting another OTP.',
        });
      } else {
        setError(
          err?.response?.data?.message ||
            err?.message ||
            'Failed to send OTP. Please try again.'
        );
      }
    } finally {
      setSending(false);
    }
  };

  const verify = async () => {
    if (!otp.trim()) {
      setError('Please enter the OTP');
      return;
    }
    if (otp.length !== 6) {
      setError('OTP must be 6 digits');
      return;
    }
    setVerifying(true);
    setError(null);
    try {
      const res = await verifyPhoneOtp(normalizePhone(phoneInput), otp);
      // 'verify-existing' mode is used to mark a phone on an existing account
      // as verified (apply gate). Backend already knows the account; do NOT
      // create/login here — just report the response so the parent can refresh
      // the user and continue. Guard against double-firing onVerified on
      // repeated verify clicks while the modal is closing.
      if (mode === 'verify-existing') {
        if (verifiedOnceRef.current) return;
        verifiedOnceRef.current = true;
        onVerified(res);
        onOpenChange(false);
        return;
      }
      onVerified(res);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Invalid or expired OTP. Please try again.'
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Verify your number</DialogTitle>
          <DialogDescription>
            {otpSent
              ? `Enter the 6-digit OTP sent via WhatsApp to ${normalizePhone(phoneInput)}.`
              : `We'll send a 6-digit OTP via WhatsApp to your number.`}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-4 mt-4">
          {!otpSent ? (
            <>
              <div>
                <label
                  htmlFor="otp-phone"
                  className="block font-medium text-gray-700 text-sm mb-1"
                >
                  Mobile Number
                </label>
                <div
                  className={`flex items-center w-full border-2 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-joblumin-primary-teal focus-within:border-joblumin-primary-teal transition-all ${
                    error ? 'border-red-500' : 'border-gray-200'
                  }`}
                >
                  <span className="pl-4 pr-2 py-3 text-sm font-semibold text-joblumin-text-secondary border-r border-gray-200 bg-gray-50">
                    +91
                  </span>
                  <input
                    id="otp-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={13}
                    placeholder="98765 43210"
                    value={phoneInput}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '');
                      setPhoneInput(digits);
                      setError(null);
                    }}
                    className="flex-1 px-4 py-3 text-sm bg-transparent outline-none text-joblumin-text-primary placeholder:text-gray-400"
                    style={{ minHeight: '44px' }}
                  />
                </div>
              </div>
              <Button
                type="button"
                onClick={() => sendOtp()}
                disabled={sending}
                aria-busy={sending}
                className="w-full py-4 h-auto bg-gradient-to-r from-joblumin-primary-teal to-joblumin-seafoam-green hover:opacity-90 text-white"
              >
                {sending && <Loader2 className="h-5 w-5 mr-2 animate-spin" />}
                Send OTP via WhatsApp
              </Button>
            </>
          ) : (
            <>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                aria-label="6-digit OTP"
                placeholder="000000"
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setError(null);
                }}
                className={`h-12 w-full rounded-lg border bg-white text-center text-lg font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-joblumin-primary-teal/50 focus:border-joblumin-primary-teal ${
                  error ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              <Button
                onClick={verify}
                disabled={verifying || otp.length !== 6}
                aria-busy={verifying}
                className="w-full py-4 h-auto bg-gradient-to-r from-joblumin-primary-teal to-joblumin-seafoam-green hover:opacity-90 text-white"
              >
                {verifying && <Loader2 className="h-5 w-5 mr-2 animate-spin" />}
                Verify
              </Button>
            </>
          )}

          {error && (
            <p role="alert" className="text-red-500 text-sm">
              {error}
            </p>
          )}

          {otpSent && (
            <div className="flex items-center justify-center gap-1">
              <span className="text-sm text-joblumin-text-muted">
                Didn&apos;t receive the code?
              </span>
              <button
                type="button"
                onClick={() => sendOtp()}
                disabled={sending}
                className="text-sm font-medium text-joblumin-primary-teal hover:underline disabled:opacity-50 min-h-[44px] inline-flex items-center"
              >
                {sending ? 'Sending...' : 'Resend'}
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
