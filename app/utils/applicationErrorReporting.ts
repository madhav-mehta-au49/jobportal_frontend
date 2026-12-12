import { api } from '@/app/services/api';

export type ApplyFailurePhase =
  | 'profile-fetch'
  | 'profile-incomplete'
  | 'submission'
  | 'auth'
  | 'role'
  | 'unknown';

export interface FriendlyApplicationError {
  message: string;
  reason: string;
  code: string;
  httpStatus?: number;
  missingFields?: string[];
}

const BACKEND_MESSAGE_PREFIX = 'Application submission failed: ';

function cleanBackendMessage(message: unknown): string {
  if (typeof message !== 'string' || message.trim() === '') {
    return '';
  }
  let cleaned = message.trim();
  if (cleaned.startsWith(BACKEND_MESSAGE_PREFIX)) {
    cleaned = cleaned.slice(BACKEND_MESSAGE_PREFIX.length).trim();
  }
  cleaned = cleaned.replace(/\s*[.|]+$/, '').trim();
  return cleaned;
}

function extractBackendMessage(error: any): string {
  const message = error?.response?.data?.message;
  return cleanBackendMessage(message);
}

const GENERIC_MESSAGE =
  'Application failed. Please try again.';
const GENERIC_HTTP_ERROR =
  'The application could not be submitted with the current details. Please review them and try again.';

export function getUserFriendlyApplicationError(
  error: any,
  phase: ApplyFailurePhase
): FriendlyApplicationError {
  const backendMessage = extractBackendMessage(error);

  if (error?.code === 'ECONNABORTED') {
    return {
      message:
        'The request timed out. Please check your connection and try again.',
      reason: 'timeout',
      code: 'TIMEOUT',
      httpStatus: error?.response?.status,
    };
  }

  if (error?.code === 'ERR_NETWORK' || !error?.response) {
    return {
      message:
        'Network issue - we could not reach the server. Please check your internet connection and try again.',
      reason: 'network',
      code: 'NETWORK_ERROR',
    };
  }

  const status = error?.response?.status;

  switch (status) {
    case 400:
      return {
        message: backendMessage || GENERIC_HTTP_ERROR,
        reason: 'bad_request',
        code: 'BAD_REQUEST',
        httpStatus: 400,
      };
    case 401:
      return {
        message:
          'Your session has expired. Please log in again and then apply for this job.',
        reason: 'unauthenticated',
        code: 'UNAUTHENTICATED',
        httpStatus: 401,
      };
    case 403:
      return {
        message:
          'You are not eligible to apply for this job. If you believe this is a mistake, please contact support.',
        reason: 'forbidden',
        code: 'FORBIDDEN',
        httpStatus: 403,
      };
    case 404:
      return {
        message:
          'This job is no longer available for applications. It may have been filled or removed.',
        reason: 'job_not_found',
        code: 'JOB_NOT_FOUND',
        httpStatus: 404,
      };
    case 409:
      return {
        message: 'You have already applied for this job position.',
        reason: 'duplicate_application',
        code: 'DUPLICATE_APPLICATION',
        httpStatus: 409,
      };
    case 422:
      return {
        message:
          'Some required details are missing or invalid. Please check your information and try again.',
        reason: 'validation_failed',
        code: 'VALIDATION_FAILED',
        httpStatus: 422,
        missingFields: Array.isArray(error?.response?.data?.missing_fields)
          ? error.response.data.missing_fields.slice(0, 20)
          : undefined,
      };
    case 429:
      return {
        message: 'Too many attempts. Please wait a moment and try again.',
        reason: 'rate_limited',
        code: 'RATE_LIMITED',
        httpStatus: 429,
      };
    case 500:
      return {
        message:
          'Something went wrong on our side while submitting your application. Please try again shortly.',
        reason: 'server_error',
        code: 'SERVER_ERROR',
        httpStatus: 500,
      };
    default:
      break;
  }

  if (backendMessage) {
    return {
      message: backendMessage,
      reason: 'http_error',
      code: 'HTTP_ERROR',
      httpStatus: status,
    };
  }

  const rawMessage = error?.message;
  const cleanedMessage = cleanBackendMessage(rawMessage);
  if (cleanedMessage) {
    return {
      message: cleanedMessage,
      reason: 'unknown',
      code: 'UNKNOWN_ERROR',
      httpStatus: status,
    };
  }

  return {
    message: GENERIC_MESSAGE,
    reason: 'unknown',
    code: 'UNKNOWN_ERROR',
    httpStatus: status,
  };
}

export function reportApplicationFailure(payload: {
  jobId: number | string;
  phase: ApplyFailurePhase;
  message: string;
  reason: string;
  code: string;
  httpStatus?: number;
  missingFields?: string[];
}): void {
  const safe = {
    event: 'job_application_failed',
    job_id: String(payload.jobId),
    phase: payload.phase,
    reason: payload.reason,
    code: payload.code,
    http_status: typeof payload.httpStatus === 'number' ? payload.httpStatus : null,
    message: String(payload.message || '').slice(0, 1000),
    missing_fields: Array.isArray(payload.missingFields)
      ? payload.missingFields.slice(0, 20)
      : [],
    url:
      typeof window !== 'undefined'
        ? window.location.pathname
        : '',
  };

  console.error('[ApplyFailure]', safe);

  if (typeof window !== 'undefined') {
    api.post('/client-error-log', safe).catch(() => {});
  }
}
