'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { GraduationCap } from 'lucide-react';
import { teacherApi } from '@/services/lms';
import { useAuth } from '@/app/contexts/AuthContext';
import type { ApiError } from '@/types/lms';
import { ErrorNote, inputClass, labelClass, btnPrimary } from '../_shared';

export default function TeacherRegisterPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [bio, setBio] = useState('');
  const [expertiseText, setExpertiseText] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [upiId, setUpiId] = useState('');
  const [bankDetails, setBankDetails] = useState('');
  const [youtubeChannelId, setYoutubeChannelId] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const prefilledEmail = useRef(false);

  useEffect(() => {
    if (user?.email && !prefilledEmail.current) {
      setEmail(user.email);
      prefilledEmail.current = true;
    }
  }, [user]);

  const handleSendOtp = async () => {
    const target = email.trim();
    if (!target) {
      toast.error('Enter your email first');
      return;
    }
    setSendingOtp(true);
    setError(null);
    try {
      const res = await teacherApi.sendOtp(target);
      setOtpSent(true);
      toast.success(`Verification code sent to ${target}`);
    } catch (err) {
      const apiError = err as ApiError;
      setError(apiError);
      toast.error(apiError?.message || 'Failed to send verification code');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await teacherApi.applyTeacher({
        bio,
        expertise: expertiseText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        qualifications,
        payout_details: { upi_id: upiId, bank_details: bankDetails },
        youtube_channel_id: youtubeChannelId.trim() || undefined,
        email: email.trim(),
        otp: otp.trim(),
      });
      toast.success('Application submitted successfully');
      router.push('/teacher/application');
    } catch (err) {
      const apiError = err as ApiError;
      setError(apiError);
      if (apiError?.status === 422 && apiError?.code === 'lms_teacher_exists') {
        setAlreadyApplied(true);
        toast.error('You already have an application.');
      } else if (apiError?.status === 422) {
        toast.error('Please fix the highlighted fields.');
      } else {
        toast.error(apiError?.message || 'Failed to submit application');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="mx-auto max-w-2xl px-4">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-blue-600 text-white">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Become a Teacher</h1>
            <p className="text-sm text-gray-600">Share your expertise and earn on JobLumin</p>
          </div>
        </div>

        {alreadyApplied && (
          <div className="mb-6 rounded-md border border-teal-200 bg-teal-50 p-4">
            <p className="text-sm text-teal-800">
              You already have a teacher application on file.{' '}
              <Link href="/teacher/application" className="font-semibold underline">
                View application status
              </Link>
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div>
            <label htmlFor="bio" className={labelClass}>
              Bio
            </label>
            <textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={4}
              className={inputClass}
              placeholder="Tell students about your teaching experience and background…"
            />
          </div>

          <div>
            <label htmlFor="expertise" className={labelClass}>
              Expertise
            </label>
            <input
              id="expertise"
              type="text"
              value={expertiseText}
              onChange={(e) => setExpertiseText(e.target.value)}
              className={inputClass}
              placeholder="e.g. React, Node.js, System Design"
            />
            <p className="mt-1 text-xs text-gray-500">Comma-separated list of skills you teach.</p>
          </div>

          <div>
            <label htmlFor="qualifications" className={labelClass}>
              Qualifications
            </label>
            <textarea
              id="qualifications"
              value={qualifications}
              onChange={(e) => setQualifications(e.target.value)}
              rows={3}
              className={inputClass}
              placeholder="Degrees, certifications, notable experience…"
            />
          </div>

          <fieldset className="space-y-4 rounded-lg border border-gray-200 p-4">
            <legend className="px-1 text-sm font-medium text-gray-700">Payout details</legend>
            <div>
              <label htmlFor="upi" className={labelClass}>
                UPI ID
              </label>
              <input
                id="upi"
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className={inputClass}
                placeholder="name@upi"
              />
            </div>
            <div>
              <label htmlFor="bank" className={labelClass}>
                Bank account details
              </label>
              <textarea
                id="bank"
                value={bankDetails}
                onChange={(e) => setBankDetails(e.target.value)}
                rows={2}
                className={inputClass}
                placeholder="Account name, number, IFSC (optional if UPI provided)"
              />
            </div>
          </fieldset>

          <div>
            <label htmlFor="youtube" className={labelClass}>
              YouTube Channel ID <span className="text-gray-400">(optional)</span>
            </label>
            <input
              id="youtube"
              type="text"
              value={youtubeChannelId}
              onChange={(e) => setYoutubeChannelId(e.target.value)}
              className={inputClass}
              placeholder="e.g. UCxxxxxxxxxxxx"
            />
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <div className="mb-3">
              <label htmlFor="contactEmail" className={labelClass}>
                Email address <span className="text-red-500">*</span>
              </label>
              <input
                id="contactEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
                placeholder="your.email@example.com"
                required
              />
              <p className="mt-1 text-xs text-amber-800">
                Pre-filled from your account. You can change it — the verification code will be sent to this
                address.
              </p>
            </div>

            <label htmlFor="otp" className="mb-1 block text-sm font-medium text-gray-700">
              Email verification code <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="otp"
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                inputMode="numeric"
                className={inputClass}
                placeholder="6-digit code sent to your email"
                required
              />
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sendingOtp}
                className="shrink-0 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                {sendingOtp ? 'Sending…' : otpSent ? 'Resend Code' : 'Send Code'}
              </button>
            </div>
            <p className="mt-1 text-xs text-amber-800">
              We&apos;ll email a 6-digit code to {email.trim() || 'the address above'} to confirm your identity.
            </p>
          </div>

          <ErrorNote error={error} />

          <div className="flex items-center justify-between">
            <Link href="/" className="text-sm text-gray-600 hover:text-gray-900">
              Back to home
            </Link>
            <button type="submit" disabled={submitting} className={btnPrimary}>
              {submitting ? 'Submitting…' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
