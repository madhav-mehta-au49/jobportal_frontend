/**
 * Resume Signup Service
 *
 * API calls for the AI resume signup flow (app/candidate-resume-signup).
 *
 * NOTE: NEXT_PUBLIC_API_BASE_URL was undefined in production for a long time
 * (breaking every fetch on this page). Resolution order:
 *   1. NEXT_PUBLIC_API_URL (canonical var, set via .env.production)
 *   2. NEXT_PUBLIC_API_BASE_URL (legacy var)
 *   3. hardcoded production fallback
 * The result is normalized to a bare origin (no trailing /api).
 */

import { logger } from '@/app/lib/logger';

export const API_BASE: string =
  (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/api\/?$/, '') ||
  (process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.joblumin.com').replace(/\/+$/, '');

export interface ResumeSignupUploadData {
  session_id: string;
  email: string;
  name: string;
  otp_sent: boolean;
  expires_in: number;
}

export interface ResumeSignupCompleteData {
  user_id: number;
  candidate_id: number;
  email: string;
  name: string;
  token: string;
  email_verified: boolean;
  skills?: string[];
  experience_level?: string;
  desired_job_title?: string;
  current_job_title?: string;
  location?: string;
}

interface ApiErrorBody {
  message?: string;
  duplicate_email?: boolean;
  errors?: Record<string, string[]>;
}

export const getErrorMessage = (body: ApiErrorBody | null, fallback: string): string =>
  body?.message || (body?.errors && Object.values(body.errors)[0]?.[0]) || fallback;

/** Throw an Error with a readable message for a failed response. */
const throwOnError = async (response: Response, fallback: string): Promise<never> => {
  let body: ApiErrorBody | null = null;
  try {
    body = (await response.json()) as ApiErrorBody;
  } catch {
    // non-JSON error body
  }
  const message = getErrorMessage(body, fallback);
  logger.error(`[resumeSignup] ${fallback} (${response.status}):`, message);
  throw new Error(message);
};

/** Step 1: upload resume, get session + extracted email/name */
export const uploadResume = async (formData: FormData): Promise<ResumeSignupUploadData> => {
  const response = await fetch(`${API_BASE}/api/candidate-resume-signup/upload`, {
    method: 'POST',
    body: formData,
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    let body: ApiErrorBody | null = null;
    try {
      body = (await response.json()) as ApiErrorBody;
    } catch {
      // non-JSON error body
    }
    if (body?.duplicate_email) {
      logger.error('[resumeSignup] upload failed: duplicate email');
      throw new Error('This email is already registered. Please login instead.');
    }
    const message = getErrorMessage(body, 'Failed to process resume');
    logger.error(`[resumeSignup] upload failed (${response.status}):`, message);
    throw new Error(message);
  }
  const result = (await response.json()) as { status: string; message: string; data: ResumeSignupUploadData };
  return result.data;
};

/** Step 2: verify the email OTP sent after upload */
export const verifyEmailOtp = async (sessionId: string, email: string, otp: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/candidate-resume-signup/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ session_id: sessionId, email, otp }),
  });
  if (!response.ok) {
    await throwOnError(response, 'Failed to verify OTP');
  }
};

/** Resend the email OTP */
export const resendEmailOtp = async (sessionId: string, email: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/candidate-resume-signup/resend-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ session_id: sessionId, email }),
  });
  if (!response.ok) {
    await throwOnError(response, 'Failed to resend OTP');
  }
};

/** Step 3: complete signup from the uploaded session, returns the created user */
export const completeSignup = async (
  sessionId: string,
  data?: { name?: string; email?: string; phone?: string }
): Promise<ResumeSignupCompleteData> => {
  const response = await fetch(`${API_BASE}/api/candidate-resume-signup/complete`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ session_id: sessionId, ...data }),
  });
  if (!response.ok) {
    await throwOnError(response, 'Failed to complete signup');
  }
  const result = (await response.json()) as { status: string; message: string; data: ResumeSignupCompleteData };
  return result.data;
};

/**
 * Report a failed WhatsApp OTP delivery to support.
 * Absolute URL (never relative) — the backend route lives under the api prefix.
 */
export const reportOtpComplaint = async (phone: string, message: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/api/support/otp-complaint`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ phone, message }),
  });
  if (!response.ok) {
    await throwOnError(response, 'Failed to submit support report');
  }
};
