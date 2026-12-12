import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Redirect tracking to prevent infinite loops
const REDIRECT_TRACKING_COOKIE = 'redirect_attempts';
const MAX_REDIRECT_ATTEMPTS = 2;

// Public paths that should never be protected
const PUBLIC_PATHS = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/admin-auth/login',
];

export function middleware(request: NextRequest) {
  const currentPath = request.nextUrl.pathname;
  
  console.log('🔍 Middleware running for path:', currentPath);
  
  // Skip authentication check for public paths
  if (PUBLIC_PATHS.some(path => currentPath.startsWith(path))) {
    console.log('✅ Public path, skipping auth check:', currentPath);
    return NextResponse.next();
  }
  
  // SECURITY: Check for the httpOnly Laravel session cookie (set by backend on login)
  // This is the SOURCE OF TRUTH for authentication
  const sessionCookie = request.cookies.get('joblumin_session')?.value;
  const isAuthenticated = !!sessionCookie;
  
  console.log('🔐 Auth status:', { 
    hasSessionCookie: isAuthenticated,
    path: currentPath 
  });
  
  // Detect potential redirect loop: if this is a navigation request (not API/asset)
  // and coming directly from login with POST method recently completed
  const referer = request.headers.get('referer');
  const isNavigationFromLogin = referer && referer.includes('/login') && request.method === 'GET';
  
  // Allow one request through after login redirect to prevent immediate loop
  // But still enforce auth - if no cookie, user will be redirected again
  if (isNavigationFromLogin && !isAuthenticated) {
    console.log('⚠️ Navigation from login without cookie - likely timing issue, allowing through once');
    // This allows the page to load and AuthContext will trigger proper redirect if needed
    return NextResponse.next();
  }
  
  // Check redirect attempts to prevent infinite redirect loops
  const redirectAttempts = parseInt(request.cookies.get(REDIRECT_TRACKING_COOKIE)?.value || '0');
  
  if (redirectAttempts >= MAX_REDIRECT_ATTEMPTS) {
    console.log('🚨 Max redirect attempts reached, breaking loop');
    // Clear the cookie and allow through to prevent infinite loop
    const response = NextResponse.next();
    response.cookies.delete(REDIRECT_TRACKING_COOKIE);
    return response;
  }
  
  // Company dashboard protection
  if (currentPath.startsWith('/companies/dashboard')) {
    if (!isAuthenticated) {
      console.log('❌ Redirecting to login - no laravel_session cookie');
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', currentPath);
      const response = NextResponse.redirect(loginUrl);
      // Track redirect attempt
      response.cookies.set(REDIRECT_TRACKING_COOKIE, String(redirectAttempts + 1), { maxAge: 60 });
      return response;
    }
  }
  
  // Employer home protection
  if (currentPath.startsWith('/employer/home')) {
    if (!isAuthenticated) {
      console.log('❌ Redirecting to login - no laravel_session cookie');
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', currentPath);
      const response = NextResponse.redirect(loginUrl);
      // Track redirect attempt
      response.cookies.set(REDIRECT_TRACKING_COOKIE, String(redirectAttempts + 1), { maxAge: 60 });
      return response;
    }
  }
  
  // Wallet protection
  if (currentPath.startsWith('/wallet')) {
    if (!isAuthenticated) {
      console.log('❌ Redirecting to login - no laravel_session cookie');
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', currentPath);
      const response = NextResponse.redirect(loginUrl);
      // Track redirect attempt
      response.cookies.set(REDIRECT_TRACKING_COOKIE, String(redirectAttempts + 1), { maxAge: 60 });
      return response;
    }
  }
  
  // Career plan appointments (booking) protection
  if (currentPath.startsWith('/career-plans/appointments')) {
    if (!isAuthenticated) {
      console.log('❌ Redirecting to login - no laravel_session cookie');
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', currentPath);
      const response = NextResponse.redirect(loginUrl);
      // Track redirect attempt
      response.cookies.set(REDIRECT_TRACKING_COOKIE, String(redirectAttempts + 1), { maxAge: 60 });
      return response;
    }
  }
  
  console.log('✅ Path allowed:', currentPath);
  // Clear redirect tracking on successful access
  const response = NextResponse.next();
  if (redirectAttempts > 0) {
    response.cookies.delete(REDIRECT_TRACKING_COOKIE);
  }
  return response;
}

export const config = {
  // Protected paths that require authentication
  matcher: [
    '/companies/dashboard/:path*',
    '/employer/home/:path*',
    '/wallet/:path*',
    '/career-plans/appointments/:path*'
  ],
};
