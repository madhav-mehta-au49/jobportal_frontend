'use client';

import React, { useState, useRef, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { ArrowRight, Shield, CheckCircle, Mail, User, Phone, Eye, EyeOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FcGoogle } from 'react-icons/fc';
import { useAuth } from '@/app/contexts/AuthContext';
import { trackMetaCompleteRegistration } from '@/app/lib/analytics';

export default function HorizontalSignupSection() {
  const router = useRouter();
  const { login } = useAuth();
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [showOtp, setShowOtp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [otpValues, setOtpValues] = useState(Array(6).fill(''));
  const [resendCooldown, setResendCooldown] = useState(0);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  // Clear any stale authentication data on component mount (but preserve fresh auth)
  useEffect(() => {
    const clearStaleAuthData = async () => {
      try {
        // Check if we have fresh auth data (within last 10 seconds)
        const lastAuthTime = localStorage.getItem('lastAuthTime');
        const currentTime = Date.now();
        const tenSecondsAgo = currentTime - 10000; // 10 seconds

        if (lastAuthTime && parseInt(lastAuthTime) > tenSecondsAgo) {
          logger.debug('🔒 Preserving fresh auth data from recent signup');
          return; // Don't clear fresh auth data
        }

        // Only clear if no fresh auth or it's older than 10 seconds
        logger.debug('🧹 Clearing stale auth data for fresh signup');
        const { clearUserAuth } = await import('@/app/utils/auth');
        clearUserAuth();

        // Also clear any verification state
        localStorage.removeItem('verifiedEmail');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userFirstName');
        localStorage.removeItem('userLastName');

        // Clear all cookies manually as well
        document.cookie.split(";").forEach((c) => {
          const eqPos = c.indexOf("=");
          const name = eqPos > -1 ? c.substr(0, eqPos).trim() : c.trim();
          if (name.includes('auth') || name.includes('user') || name.includes('User')) {
            document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
            document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=" + window.location.hostname;
          }
        });
      } catch (error) {
        logger.error('Error clearing auth data:', error);
      }
    };

    clearStaleAuthData();
  }, []);

  // Resend cooldown effect
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }

    // Clear any stale auth data when user starts entering new information
    if (name === 'email' && value && value !== '') {
      const existingAuthEmail = localStorage.getItem('userEmail') || localStorage.getItem('verifiedEmail');
      if (existingAuthEmail && existingAuthEmail !== value) {
        logger.debug('🧹 Email changed, clearing stale auth data');
        try {
          import('@/app/utils/auth').then(({ clearUserAuth }) => {
            clearUserAuth();
          });
        } catch (error) {
          logger.error('Error importing clearUserAuth:', error);
        }
      }
    }
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/auth/send-signup-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          firstName: formData.firstName,
          lastName: formData.lastName
        }),
      });

      if (response.ok) {
        setShowOtp(true);
        setResendCooldown(60);
      } else {
        const data = await response.json();
        // Error handling now done by centralized interceptors
        setErrors({ submit: data.message || 'Failed to send verification code' });
      }
    } catch (error) {
      logger.error('OTP send error:', error);
      setErrors({ submit: 'Network error. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) {
      // Handle paste or multiple digits
      const digits = value.slice(0, 6).split('');
      const newOtpValues = [...otpValues];

      digits.forEach((digit, i) => {
        if (index + i < 6) {
          newOtpValues[index + i] = digit;
        }
      });

      setOtpValues(newOtpValues);

      // Focus the next empty input or the last input
      const nextIndex = Math.min(index + digits.length, 5);
      otpInputRefs.current[nextIndex]?.focus();
    } else {
      const newOtpValues = [...otpValues];
      newOtpValues[index] = value;
      setOtpValues(newOtpValues);

      // Auto-focus next input
      if (value && index < 5) {
        otpInputRefs.current[index + 1]?.focus();
      }
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();

    const otp = otpValues.join('');
    if (otp.length !== 6) {
      setErrors({ otp: 'Please enter complete OTP' });
      return;
    }

    setLoading(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      logger.debug('🔍 Attempting employer registration with OTP:', {
        email: formData.email,
        name: `${formData.firstName} ${formData.lastName}`,
        otpLength: otp.length,
        hasPassword: !!formData.password
      });

      // Step 1: Verify OTP first (REQUIRED by backend)
      const verifyResponse = await fetch(`${API_URL}/auth/verify-signup-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          otp: otp
        }),
      });

      if (!verifyResponse.ok) {
        const verifyData = await verifyResponse.json();
        logger.error('❌ OTP verification failed:', verifyData);
        setErrors({ otp: verifyData.message || 'Invalid or expired OTP. Please try again.' });
        return;
      }

      const verifyData = await verifyResponse.json();
      logger.debug('✅ OTP verified successfully:', verifyData);

      // Step 2: Register user as employer (now that OTP is verified)
      const registerResponse = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: `${formData.firstName} ${formData.lastName}`,
          email: formData.email,
          password: formData.password,
          password_confirmation: formData.confirmPassword,
          role: 'employer' // Always employer for this funnel
        }),
      });

      if (registerResponse.ok) {
        const data = await registerResponse.json();
        logger.debug('✅ Employer registration successful:', data);

        // Store auth state using centralized system
        if (data.user || data.data) {
          const userData = data.user || data.data;
          
          login({
            id: userData.id,
            name: userData.name || `${formData.firstName} ${formData.lastName}`,
            email: userData.email || formData.email,
            role: 'employer'
          }, false);

          // Also store additional user data
          localStorage.setItem('userEmail', userData.email || formData.email);
          localStorage.setItem('userFirstName', formData.firstName);
          localStorage.setItem('userLastName', formData.lastName);
          localStorage.setItem('verifiedEmail', userData.email || formData.email);

          // Set timestamp to prevent auth clearing on redirect
          localStorage.setItem('lastAuthTime', Date.now().toString());

          logger.debug('✅ Employer authentication data stored successfully with timestamp');
        }

        // Add debug logging and small delay to ensure auth is stored
        logger.debug('✅ Employer account created successfully! Auth data stored:', {
          isAuthenticated: !!localStorage.getItem('isAuthenticated'),
          userId: localStorage.getItem('userId'),
          userRole: localStorage.getItem('userRole')
        });

        // Fire Meta Pixel CompleteRegistration conversion event
        try {
          trackMetaCompleteRegistration({ content_name: 'HR Employer Signup', status: 'completed' });
        } catch (error) {
          logger.error('Failed to track Meta CompleteRegistration event:', error);
        }

        // Small delay to ensure all auth data is properly stored
        setTimeout(() => {
          logger.debug('🔄 Redirecting to company profile create page...');
          window.location.href = '/companies/create';
        }, 200);
      } else {
        const data = await registerResponse.json();
        logger.error('❌ Employer registration failed:', data);
        setErrors({ otp: data.message || 'Failed to create employer account. Please try again.' });
      }
    } catch (error) {
      logger.error('❌ Network error:', error);
      setErrors({ otp: 'Network error. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;

    setLoading(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/auth/resend-signup-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: formData.email }),
      });

      if (response.ok) {
        setResendCooldown(60);
        setErrors({ otp: '' });
      }
    } catch (error) {
      logger.error('Resend failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = () => {
    // OAuth routes are in web.php, not api.php, so don't use /api prefix
    const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:8000';

    // Create state with employer role and redirect URL
    const state = {
      role: 'employer',
      redirect: '/companies/create'
    };
    const encodedState = btoa(JSON.stringify(state));

    // Use correct OAuth URL structure (no /api prefix)
    logger.debug('🔍 Employer HorizontalSignup OAuth redirect:', {
      url: `${BASE_URL}/auth/google?state=${encodedState}`,
      state: state,
      encodedState: encodedState
    });

    window.location.href = `${BASE_URL}/auth/google?state=${encodedState}`;
  };

  return (
    <section id="signup" className="py-16 lg:py-20 bg-gradient-to-br from-joblumin-dark-navy via-joblumin-primary-teal to-joblumin-deep-blue relative overflow-hidden">
      {/* Background Overlay */}
      <div className="absolute inset-0 bg-joblumin-dark-navy/60"></div>

      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
          backgroundSize: '50px 50px'
        }}></div>
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-5">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center px-4 py-2 bg-joblumin-accent-yellow/20 backdrop-blur-md border border-joblumin-accent-yellow/30 rounded-full text-sm font-medium text-joblumin-accent-yellow mb-6">
            <CheckCircle className="w-4 h-4 mr-2" />
            Join 500+ Employers Who Trust Joblumin
          </div>

          <h2 className="text-3xl lg:text-5xl font-bold text-white mb-4">
            Ready to Transform Your Hiring Process?
          </h2>
          <p className="text-xl text-white/90 max-w-3xl mx-auto leading-relaxed">
            Start your free employer account today and discover why hundreds of companies choose Joblumin to find top talent faster.
          </p>
        </div>

        {/* Horizontal Signup Form */}
        <div className="bg-white/95 backdrop-blur-xl rounded-2xl p-8 lg:p-10 shadow-2xl border border-white/20 max-w-6xl mx-auto">
          <form onSubmit={showOtp ? handleCreateAccount : handleSendCode} className="space-y-6">
            {!showOtp ? (
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-joblumin-text-primary mb-2">Create Your Employer Account</h3>
                <p className="text-joblumin-text-muted">Get started with hiring the best talent</p>
              </div>
            ) : (
              <div className="text-center mb-6">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <Mail className="w-6 h-6 text-joblumin-primary-teal" />
                  <h3 className="text-2xl font-bold text-joblumin-text-primary">Verify Your Email</h3>
                </div>
                <p className="text-joblumin-text-muted">
                  We sent a 6-digit code to <strong>{formData.email}</strong>
                </p>
              </div>
            )}

            {(errors.submit || errors.otp) && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm text-center">
                {errors.submit || errors.otp}
              </div>
            )}

            {/* Form Fields - Hidden when OTP is showing */}
            {!showOtp && (
              <>
                {/* Horizontal Form Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-end">
                  {/* First Name */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-joblumin-text-primary">
                      First Name *
                    </label>
                    <input
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-300 ${errors.firstName ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-gray-200 focus:border-joblumin-primary-teal focus:ring-joblumin-primary-teal/20'
                        }`}
                      placeholder="John"
                      required
                    />
                    {errors.firstName && <span className="text-red-500 text-xs mt-1">{errors.firstName}</span>}
                  </div>

                  {/* Last Name */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-joblumin-text-primary">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-300 ${errors.lastName ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-gray-200 focus:border-joblumin-primary-teal focus:ring-joblumin-primary-teal/20'
                        }`}
                      placeholder="Doe"
                      required
                    />
                    {errors.lastName && <span className="text-red-500 text-xs mt-1">{errors.lastName}</span>}
                  </div>

                  {/* Email */}
                  <div className="space-y-2 lg:col-span-2">
                    <label className="block text-sm font-semibold text-joblumin-text-primary">
                      Work Email Address *
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-300 ${errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-gray-200 focus:border-joblumin-primary-teal focus:ring-joblumin-primary-teal/20'
                        }`}
                      placeholder="john@company.com"
                      required
                    />
                    {errors.email && <span className="text-red-500 text-xs mt-1">{errors.email}</span>}
                  </div>

                  {/* Send Code Button */}
                  <div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-gradient-to-r from-joblumin-bright-coral to-joblumin-accent-yellow text-white px-6 py-3 rounded-xl font-bold hover:transform hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                    >
                      {loading ? 'Sending...' : 'Send Code'}
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
                    </button>
                  </div>
                </div>

                {/* Password Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-joblumin-text-primary">
                      Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-300 pr-12 ${errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-gray-200 focus:border-joblumin-primary-teal focus:ring-joblumin-primary-teal/20'
                          }`}
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => {
                          logger.debug('Password toggle clicked:', !showPassword);
                          setShowPassword(!showPassword);
                        }}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-joblumin-text-muted hover:text-joblumin-text-primary z-10 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {errors.password && <span className="text-red-500 text-xs mt-1">{errors.password}</span>}
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-joblumin-text-primary">
                      Confirm Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-300 pr-12 ${errors.confirmPassword ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-gray-200 focus:border-joblumin-primary-teal focus:ring-joblumin-primary-teal/20'
                          }`}
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => {
                          logger.debug('Confirm password toggle clicked:', !showConfirmPassword);
                          setShowConfirmPassword(!showConfirmPassword);
                        }}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-joblumin-text-muted hover:text-joblumin-text-primary z-10 cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {errors.confirmPassword && <span className="text-red-500 text-xs mt-1">{errors.confirmPassword}</span>}
                  </div>
                </div>

                {/* Divider */}
                <div className="flex items-center gap-4">
                  <div className="flex-1 h-px bg-gray-200"></div>
                  <span className="text-sm text-gray-500">or</span>
                  <div className="flex-1 h-px bg-gray-200"></div>
                </div>

                {/* Google Signup */}
                <div className="text-center">
                  <button
                    type="button"
                    onClick={handleGoogleSignup}
                    className="inline-flex items-center justify-center gap-3 bg-white border-2 border-gray-200 px-8 py-3 rounded-xl font-semibold text-joblumin-text-secondary hover:bg-gray-50 hover:border-joblumin-primary-teal hover:transform hover:-translate-y-1 transition-all duration-300 shadow-sm hover:shadow-lg"
                  >
                    <FcGoogle className="w-6 h-6" />
                    Continue with Google
                  </button>
                </div>

                {/* Benefits Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-gray-200">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-joblumin-primary-teal flex-shrink-0" />
                    <span className="text-sm text-joblumin-text-secondary font-medium">
                      Free forever • No credit card required
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-joblumin-primary-teal flex-shrink-0" />
                    <span className="text-sm text-joblumin-text-secondary font-medium">
                      Find candidates in under 24 hours
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-joblumin-primary-teal flex-shrink-0" />
                    <span className="text-sm text-joblumin-text-secondary font-medium">
                      Access to 50,000+ qualified professionals
                    </span>
                  </div>
                </div>
              </>
            )}

            {/* OTP Section - Only shown when showOtp is true */}
            {showOtp && (
              <>
                {/* OTP Input Row */}
                <div className="flex justify-center gap-3 mb-6">
                  {otpValues.map((value, index) => (
                    <input
                      key={index}
                      ref={(el) => (otpInputRefs.current[index] = el)}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      value={value}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      className="w-14 h-14 text-center text-xl font-bold border-2 border-gray-300 rounded-xl focus:outline-none focus:border-joblumin-primary-teal focus:ring-4 focus:ring-joblumin-primary-teal/20 transition-all duration-300"
                      placeholder="0"
                    />
                  ))}
                </div>

                {/* Action Buttons Row */}
                <div className="flex flex-col sm:flex-row gap-4 items-center justify-center">
                  <button
                    type="submit"
                    disabled={loading || otpValues.join('').length !== 6}
                    className="bg-gradient-to-r from-joblumin-bright-coral to-joblumin-accent-yellow text-white px-8 py-3 rounded-xl font-bold hover:transform hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                  >
                    {loading ? 'Creating Account...' : 'Create Employer Account'}
                    <CheckCircle className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowOtp(false)}
                    className="text-joblumin-text-muted hover:text-joblumin-primary-teal font-medium transition-colors duration-300"
                  >
                    ← Change Email
                  </button>
                </div>

                <div className="text-center">
                  <p className="text-sm text-joblumin-text-muted">
                    Didn't receive the code?{' '}
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={resendCooldown > 0 || loading}
                      className="text-joblumin-primary-teal font-semibold hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
                    </button>
                  </p>
                </div>
              </>
            )}
          </form>

          {/* Job Seeker Link */}
          <div className="text-center text-sm text-white/80 mt-6">
            <span className="font-semibold text-black">Are you a job seeker?</span>{' '}
            <a href="/for-candidates" className="text-joblumin-primary-teal font-medium hover:underline">
              Click here
            </a>
          </div>

          {/* Privacy Note */}
          <div className="flex items-center justify-center gap-2 pt-6 border-t border-gray-200 mt-6">
            <Shield className="w-4 h-4 text-joblumin-text-muted" />
            <p className="text-xs text-joblumin-text-muted text-center">
              Your privacy is protected. We never share your information.{' '}
              <a href="/privacy-policy" className="text-joblumin-primary-teal hover:underline font-medium">
                Privacy Policy
              </a>
            </p>
          </div>
        </div>

        {/* Bottom Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mt-16 text-center">
          <div>
            <div className="text-3xl lg:text-4xl font-bold text-white mb-2">500+</div>
            <div className="text-white/80 text-sm">Active Employers</div>
          </div>
          <div>
            <div className="text-3xl lg:text-4xl font-bold text-joblumin-accent-yellow mb-2">15K+</div>
            <div className="text-white/80 text-sm">Positions Filled</div>
          </div>
          <div>
            <div className="text-3xl lg:text-4xl font-bold text-joblumin-seafoam-green mb-2">70%</div>
            <div className="text-white/80 text-sm">Cost Savings</div>
          </div>
          <div>
            <div className="text-3xl lg:text-4xl font-bold text-white mb-2">24hrs</div>
            <div className="text-white/80 text-sm">Average Time to Hire</div>
          </div>
        </div>
      </div>
    </section>
  );
}