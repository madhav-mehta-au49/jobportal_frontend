/**
 * Resolve the backend API base URL.
 *
 * The Laravel backend listens on `0.0.0.0:8000`, so both `localhost:8000` and
 * `127.0.0.1:8000` reach it. But the session cookie is host-only and
 * `SameSite=Lax`, so the browser will ONLY send it when the page origin and the
 * API origin share the same site (same hostname). Browsing `127.0.0.1:3000`
 * while the API points at `localhost:8000` is a cross-site request and the
 * cookie is dropped → every authenticated API call 401s.
 *
 * Fix (LOCAL DEV ONLY): when the page is served from a local host (localhost or
 * 127.0.0.1), swap the configured API hostname for the page's hostname so the
 * cookie stays same-site. In production the configured absolute URL
 * (e.g. https://api.joblumin.com/api) is used verbatim — the page host
 * (www.joblumin.com) is a DIFFERENT subdomain and must never replace it.
 *
 * SSR/route handlers (no `window`) use the configured value as-is.
 */
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

/** True for localhost and private IPv4 ranges (LAN / WSL / Docker host). */
function isLocalHost(host: string): boolean {
  if (LOCAL_HOSTS.has(host)) return true;
  return (
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host)
  );
}

export function getApiBaseUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

  if (typeof window === 'undefined') {
    return configured;
  }

  const pageHost = window.location.hostname;
  // Only rewrite the host in local development; never in production.
  if (!isLocalHost(pageHost)) {
    return configured;
  }

  try {
    const url = new URL(configured);
    if (pageHost && pageHost !== url.hostname) {
      url.hostname = pageHost;
    }
    return url.toString().replace(/\/$/, '');
  } catch {
    return configured;
  }
}

/** Cached once per page load (hostname never changes mid-session). */
const apiBaseUrl = getApiBaseUrl();

export const API_BASE = apiBaseUrl;
