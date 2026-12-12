import { logger } from '@/app/lib/logger';
import { getApiBaseUrl } from '@/config/apiBaseUrl';
/**
 * Centralized CSRF Token Management
 * Handles Laravel Sanctum CSRF cookie initialization
 * Thread-safe with request deduplication
 */

let csrfInitialized = false;
let csrfToken: string | null = null;
let initPromise: Promise<void> | null = null;

const API_URL = getApiBaseUrl();
const BASE_URL = API_URL.endsWith('/api') ? API_URL.slice(0, -4) : API_URL;

/**
 * Initialize CSRF token from Laravel Sanctum
 * Idempotent - safe to call multiple times
 * Deduplicates concurrent requests
 */
export async function initCSRF(): Promise<void> {
  // Return immediately if already initialized and token exists
  if (csrfInitialized && csrfToken) {
    return;
  }
  
  // Deduplicate concurrent initialization requests
  if (initPromise) {
    return initPromise;
  }
  
  initPromise = (async () => {
    try {
      const csrfUrl = `${BASE_URL}/sanctum/csrf-cookie`;
      logger.debug('🔒 Initializing CSRF token from:', csrfUrl);
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);
      
      try {
        const response = await fetch(csrfUrl, {
          credentials: 'include',
          headers: { 'Accept': 'application/json' },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          throw new Error(`CSRF init failed: ${response.status}`);
        }
        
        csrfToken = getCSRFTokenFromCookie();
        csrfInitialized = true;
        logger.debug('✅ CSRF token initialized');
        
      } catch (fetchError) {
        clearTimeout(timeoutId);
        throw fetchError;
      }
      
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          logger.error('❌ CSRF request timed out');
        } else {
          logger.error('❌ CSRF init failed:', error.message);
        }
      }
      // Do NOT mark as initialized on failure — allow a retry so a slow
      // backend doesn't permanently block login.
      csrfInitialized = false;
    } finally {
      initPromise = null;
    }
  })();
  
  return initPromise;
}

/**
 * Get CSRF token from cookie
 */
export function getCSRFToken(): string | null {
  if (!csrfToken) {
    csrfToken = getCSRFTokenFromCookie();
  }
  return csrfToken;
}

/**
 * Extract CSRF token from document cookies
 */
function getCSRFTokenFromCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Reset CSRF state (useful after logout or token expiry)
 */
export function resetCSRF(): void {
  csrfInitialized = false;
  csrfToken = null;
  initPromise = null;
  logger.debug('🔄 CSRF state reset');
}

/**
 * Check if CSRF is initialized
 */
export function isCSRFInitialized(): boolean {
  return csrfInitialized && !!csrfToken;
}

// Backward compatibility exports
export const initializeCsrf = initCSRF;
export const resetCsrfInitialization = resetCSRF;
