'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { FiEye, FiEyeOff, FiBriefcase, FiUsers, FiBell, FiStar } from 'react-icons/fi';
import Link from 'next/link';
import { useAuth } from '@/app/contexts/AuthContext';
import GoogleSignInButton from '@/app/components/GoogleSignInButton';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';
import { ANALYTICS_EVENTS, EVENT_CATEGORIES } from '@/app/lib/analytics';
import { initCSRF } from '@/app/lib/csrf';
import Header from '@/app/web/components/header';
import Footer from '@/components/footer';
import LoginBenefits from '@/components/LoginBenefits';

interface LoginResponse {
  status: string;
  message?: string;
  data?: {
    id: number;
    name: string;
    email: string;
    role: string;
    must_change_password?: boolean;
    email_verified_at?: string | null;
  };
}

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated, isLoading: authLoading, updateUser, user } = useAuth();
  const { trackEvent } = useAnalytics();
  
  // Use page tracking hook
  usePageTracking();

  // State declarations - must be before useEffect that depends on them
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  
  // Redirect authenticated users away from login page
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      const redirectUrl = getRedirectUrl(user?.role, user?.is_employer);
      logger.debug('🔄 Login page: User already authenticated, redirecting to:', redirectUrl);
      
      // Use window.location.href for hard redirect (same as post-login redirect)
      // This ensures cookie is properly recognized by middleware
      window.location.href = redirectUrl;
      
      // Fallback: If redirect doesn't happen within 3 seconds, try router.push
      const timeoutId = setTimeout(() => {
        logger.warn('⚠️ Hard redirect took too long, trying router.push');
        router.push(redirectUrl);
      }, 3000);
      
      // Cleanup timeout if component unmounts
      return () => clearTimeout(timeoutId);
    }
  }, [isAuthenticated, authLoading, user, router]);

  // Get redirect URL based on user role
  const getRedirectUrl = (userRole?: string, isEmployer?: boolean) => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const redirectParam = urlParams.get('redirect');
      
      // If explicit redirect parameter exists, decode and use it
      if (redirectParam) {
        // Decode the URL parameter to handle encoded characters like %2F (/)
        let target = '';
        try {
          target = decodeURIComponent(redirectParam);
          logger.debug('🔄 Decoded redirect URL:', { original: redirectParam, decoded: target });
        } catch (error) {
          logger.error('Failed to decode redirect URL:', error);
          // Fallback to original if decode fails
          target = redirectParam;
        }
        // Open-redirect guard: only same-site paths, never //host or scheme: (reject https:, javascript:, etc.)
        if (target.startsWith('/') && !target.startsWith('//') && !target.includes('\\')) {
          // Only reject an actual URL scheme (e.g. "javascript:"). A path that starts
          // with "/" cannot contain a scheme, but a colon inside a later segment (e.g.
          // a plan title "Plan: Pro") must be allowed.
          const firstSlashAfter = target.indexOf('/', 1);
          const prefix = firstSlashAfter === -1 ? target : target.slice(0, firstSlashAfter);
          if (!/^[a-z][a-z0-9+.-]*:/i.test(prefix)) {
            return target;
          }
        }
      }
      
      // Otherwise, redirect based on user role
      if (userRole === 'employer' || userRole === 'company' || isEmployer) {
        return '/companies/dashboard';
      }

      if (userRole === 'teacher') {
        return '/teacher';
      }

      if (userRole === 'candidate') {
        return '/'; // Redirect to home page (main dashboard)
      }

      // Default to home for other roles
      return '/';
    }
    return '/';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});

    // Track login attempt
    trackEvent(ANALYTICS_EVENTS.LOGIN_ATTEMPT, {
      category: EVENT_CATEGORIES.USER_LIFECYCLE,
      login_method: 'email',
      timestamp: new Date().toISOString()
    });

    try {
      // Initialize CSRF token before authentication
      await initCSRF();
      
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        credentials: 'include', // Include cookies
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          remember: formData.rememberMe,
        }),
      });
      
      if (response.ok) {
        const data = await response.json() as LoginResponse;
        
        if (data.status === 'success' && data.data) {
          // Track successful login
          trackEvent(ANALYTICS_EVENTS.LOGIN_SUCCESS, {
            category: EVENT_CATEGORIES.USER_LIFECYCLE,
            login_method: 'email',
            user_role: data.data.role,
            remember_me: formData.rememberMe,
            timestamp: new Date().toISOString()
          });

          // Update auth context (token is in httpOnly cookie now)
          login({
            id: data.data.id,
            name: data.data.name,
            email: data.data.email,
            role: data.data.role,
            must_change_password: data.data.must_change_password,
            email_verified_at: data.data.email_verified_at,
            is_teacher: data.data.is_teacher,
            is_employer: data.data.is_employer,
          }, formData.rememberMe);

          // Get redirect URL based on user role
          const redirectUrl = getRedirectUrl(data.data.role, data.data.is_employer);

          // Use window.location for hard redirect to ensure cookie is properly recognized
          // This prevents the middleware from redirecting back to login due to timing issues
          window.location.href = redirectUrl;
          
          // Keep loading state active during redirect
          // Don't set isLoading to false - page will unload during redirect
          return;
        } else {
          setErrors({ email: 'Unexpected response format from server' });
          setIsLoading(false);
          
          // Track login error
          trackEvent(ANALYTICS_EVENTS.LOGIN_FAILED, {
            category: EVENT_CATEGORIES.USER_LIFECYCLE,
            login_method: 'email',
            error_type: 'unexpected_response',
            timestamp: new Date().toISOString()
          });
        }
      } else {
        const errorData = await response.json() as LoginResponse;
        setErrors({ email: errorData.message || 'Invalid credentials' });
        setIsLoading(false);
        
        // Track login failure
        trackEvent(ANALYTICS_EVENTS.LOGIN_FAILED, {
          category: EVENT_CATEGORIES.USER_LIFECYCLE,
          login_method: 'email',
          error_type: 'invalid_credentials',
          error_message: errorData.message || 'Invalid credentials',
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      logger.error('Login error:', error);
      setErrors({ email: 'Login failed. Please check your network connection and try again.' });
      setIsLoading(false);
      
      // Track network error
      trackEvent(ANALYTICS_EVENTS.LOGIN_FAILED, {
        category: EVENT_CATEGORIES.USER_LIFECYCLE,
        login_method: 'email',
        error_type: 'network_error',
        error_message: 'Network connection failed',
        timestamp: new Date().toISOString()
      });
    }
    // Note: finally block removed - isLoading is only set to false on errors
    // On success, we redirect and page unloads, keeping the loading state
  };

  // Track when user starts filling the form
  const handleFormStart = () => {
    trackEvent(ANALYTICS_EVENTS.LOGIN_FORM_STARTED, {
      category: EVENT_CATEGORIES.USER_LIFECYCLE,
      form_type: 'email_login',
      timestamp: new Date().toISOString()
    });
  };

  // INVARIANT CHECK: Show loading screen ONLY if:
  // 1. User is authenticated AND
  // 2. Auth is not loading
  if (isAuthenticated && !authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Already logged in, redirecting...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <Header />

      {/* Hero Section with Login Form on Right */}
      <div className="flex-grow bg-gradient-to-br from-teal-50 via-blue-50 to-gray-50">
        <div className="max-w-7xl mx-auto px-4 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            
            {/* Left Side - Hero Content */}
            <div className="space-y-8">
              <div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6">
                  Welcome Back to <span className="text-teal-600">JobLumin</span>
                </h1>
                <p className="text-lg md:text-xl text-gray-700 mb-8">
                  Sign in to unlock your career potential and connect with thousands of opportunities.
                </p>
              </div>

              {/* Benefits Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                    <FiBriefcase className="w-5 h-5 text-teal-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Thousands of Jobs</h3>
                    <p className="text-sm text-gray-600">Browse opportunities from top companies</p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                    <FiUsers className="w-5 h-5 text-teal-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Connect with Employers</h3>
                    <p className="text-sm text-gray-600">Build meaningful professional relationships</p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                    <FiBell className="w-5 h-5 text-teal-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Real-time Alerts</h3>
                    <p className="text-sm text-gray-600">Stay updated on application status</p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                    <FiStar className="w-5 h-5 text-teal-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Track Applications</h3>
                    <p className="text-sm text-gray-600">Monitor your job search progress</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Side - Login Form */}
            <div className="w-full">
              <div className="bg-white p-6 sm:p-8 lg:p-10 rounded-2xl shadow-xl border border-gray-100">
                <div className="text-center mb-8">
                  <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Sign In</h2>
                  <p className="text-gray-600 mt-2">Continue your career journey</p>
                </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div>
              <label className="block font-medium text-gray-700 mb-2">Email Address</label>
              <input
                type="email"
                placeholder="your.email@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                onFocus={handleFormStart}
                className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent transition ${
                  errors.email ? 'border-red-500' : 'border-gray-300'
                }`}
                required
              />
              {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
            </div>

            {/* Password Field */}
            <div>
              <label className="block font-medium text-gray-700 mb-2">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full p-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
                  required
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-3 flex items-center text-gray-500 hover:text-gray-700"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <FiEyeOff className="w-5 h-5" /> : <FiEye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Remember Me + Forgot Password */}
            <div className="flex justify-between items-center text-sm">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="rememberMe"
                  className="mr-2 w-4 h-4 text-teal-600 border-gray-300 rounded focus:ring-teal-500"
                  checked={formData.rememberMe}
                  onChange={(e) => setFormData({ ...formData, rememberMe: e.target.checked })}
                />
                <label htmlFor="rememberMe" className="text-gray-700">Remember me</label>
              </div>
              <Link href="/auth/forgot-password" className="text-teal-600 hover:text-teal-700 font-medium">
                Forgot password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full bg-teal-600 text-white py-3 rounded-lg font-semibold hover:bg-teal-700 transition-colors shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Signing in...
                </span>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          {/* OR Divider */}
          <div className="flex items-center my-6">
            <hr className="flex-1 border-gray-300" />
            <span className="mx-4 text-gray-500 text-sm font-medium">OR</span>
            <hr className="flex-1 border-gray-300" />
          </div>

          {/* Google Sign In Button */}
          <GoogleSignInButton callbackUrl="/" />

          {/* Sign Up Link */}
          <p className="mt-6 text-center text-gray-600">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="text-teal-600 hover:text-teal-700 font-semibold">
              Sign up for free
            </Link>
          </p>

          <p className="mt-4 text-center text-sm text-gray-600">
            An expert in your field?{" "}
            <Link
              href="/teacher/application"
              className="text-teal-600 hover:text-teal-700 font-semibold"
            >
              Become an instructor
            </Link>
          </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Benefits Section */}
      <LoginBenefits />

      {/* Footer */}
      <Footer />
    </div>
  );
}
