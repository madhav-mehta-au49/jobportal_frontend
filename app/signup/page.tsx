"use client";

import { useState, useEffect } from "react";
import { logger } from '@/app/lib/logger';
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FiEye, FiEyeOff, FiUser, FiUsers, FiArrowLeft, FiCheck, FiMail, FiClock, FiBriefcase, FiBell, FiShield } from "react-icons/fi";
import { FaBriefcase } from "react-icons/fa";
import GoogleSignInButton from "@/app/components/GoogleSignInButton";
import Header from "@/app/web/components/header";
import Footer from "@/components/footer";
import { useAuth } from '@/app/contexts/AuthContext';
import { useAnalytics, usePageTracking, getFbp, getFbc } from '@/app/lib/analytics';
import { ANALYTICS_EVENTS, EVENT_CATEGORIES } from '@/app/lib/analytics';
import { initCSRF } from '@/app/lib/csrf';

type UserRole = 'candidate' | 'employer';

interface SignupFormData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: UserRole;
  acceptTerms: boolean;
}

interface RoleOption {
  id: UserRole;
  title: string;
  description: string;
  icon: React.ReactNode;
  features: string[];
}

const roleOptions: RoleOption[] = [
  {
    id: 'candidate',
    title: 'Job Seeker',
    description: 'Looking for your next career opportunity',
    icon: <FiUser className="w-8 h-8" />,
    features: [
      'Create professional profile',
      'Apply to job openings',
      'Track application status',
      'Connect with employers'
    ]
  },
  {
    id: 'employer',
    title: 'Employer / Company',
    description: 'Hiring top talent for your organization',
    icon: <FaBriefcase className="w-8 h-8" />,
    features: [
      'Post job openings',
      'Manage applications',
      'Company dashboard',
      'Access talent pool'
    ]
  }
];

// Public/personal email domains not allowed for employer accounts
const PUBLIC_EMAIL_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'yahoo.co.in',
  'yahoo.fr', 'yahoo.de', 'yahoo.es', 'hotmail.com', 'hotmail.co.uk',
  'hotmail.fr', 'hotmail.de', 'hotmail.es', 'outlook.com', 'live.com',
  'live.co.uk', 'live.fr', 'msn.com', 'icloud.com', 'me.com', 'mac.com',
  'aol.com', 'protonmail.com', 'proton.me', 'mail.com', 'gmx.com',
  'gmx.net', 'zoho.com', 'yandex.com', 'yandex.ru', 'rediffmail.com',
  'inbox.com', 'rocketmail.com', 'att.net', 'verizon.net', 'comcast.net',
]);

const isPublicEmailDomain = (email: string): boolean => {
  const domain = email.split('@')[1]?.toLowerCase();
  return domain ? PUBLIC_EMAIL_DOMAINS.has(domain) : false;
};

const safeRedirect = (r: string | null): string | null =>
  r && r.startsWith('/') && !r.startsWith('//') ? r : null;

export default function SignupPage() {
  const router = useRouter();
  const { login, isAuthenticated, isLoading: authLoading } = useAuth();
  const { trackEvent } = useAnalytics();

  // Redirect authenticated users away from signup page
  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      logger.debug('✅ User already authenticated, redirecting to home');
      if (typeof window !== 'undefined' && !new URLSearchParams(window.location.search).get('redirect')) {
        router.push('/');
      }
    }
  }, [isAuthenticated, authLoading, router]);
  
  // Use page tracking hook
  usePageTracking();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Role Selection, 2: Complete Form with Email Verification
  const [formData, setFormData] = useState<SignupFormData>({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'candidate',
    acceptTerms: false
  });
  const [errors, setErrors] = useState<Partial<SignupFormData>>({});
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  
  // Effect removed as we no longer need step 3
  // useEffect(() => {
  //   if (step === 3 && typeof window !== 'undefined') {
  //     const verifiedEmail = localStorage.getItem('verifiedEmail');
  //     if (verifiedEmail) {
  //       setFormData(prevData => ({
  //         ...prevData,
  //         email: verifiedEmail
  //       }));
  //     }
  //   }
  // }, [step]);

  // Email validation for step 2
  const validateEmail = (): boolean => {
    const newErrors: Partial<SignupFormData> = {};
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else {
      // Enhanced email validation with more comprehensive rules
      // Checks for proper format: username@domain.tld
      // Username allows alphanumeric, dots, underscores, dashes, plus signs
      // Domain must have valid characters and TLD between 2-63 characters
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}$/;
      
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Please enter a valid email address (example@domain.com)';
      } else {
        // Additional checks
        const parts = formData.email.split('@');
        const domain = parts[1];
        
        // Check for consecutive dots which are invalid
        if (formData.email.includes('..')) {
          newErrors.email = 'Email cannot contain consecutive dots';
        }
        // Check domain parts length
        else if (domain && domain.split('.').some(part => part.length === 0)) {
          newErrors.email = 'Invalid domain format in email';
        }
        // Employer accounts require a company domain email
        else if (formData.role === 'employer' && isPublicEmailDomain(formData.email)) {
          newErrors.email = 'Employer accounts require a company email address. Personal email providers (Gmail, Yahoo, Hotmail, etc.) are not allowed. Please use your official company email.';
        }
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Send OTP to email
  const sendOtp = async () => {
    if (!validateEmail()) return;
    
    setIsLoading(true);
    setOtpError('');
    
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/auth/send-signup-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          email: formData.email,
        }),
      });

      const result = await response.json() as { 
        otp?: string;
        email_error?: boolean;
        dev_note?: string;
        message?: string;
      };
      
      if (response.ok) {
        setOtpSent(true);
        startResendCooldown();
      } else {
        setErrors({ email: result.message || 'Failed to send OTP' });
      }
    } catch (error) {
      logger.error('Send OTP error:', error);
      setErrors({ email: 'Failed to send OTP. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  // Verify OTP
  const verifyOtp = async () => {
    if (!otp.trim()) {
      setOtpError('Please enter the OTP');
      return;
    }

    if (otp.length !== 6) {
      setOtpError('OTP must be 6 digits');
      return;
    }

    setIsLoading(true);
    setOtpError('');

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/auth/verify-signup-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          email: formData.email,
          otp: otp,
        }),
      });

      const result = await response.json() as { message?: string };
      
      if (response.ok) {
        // Store verified email in localStorage for profile auto-fill
        if (typeof window !== 'undefined') {
          localStorage.setItem('verifiedEmail', formData.email);
          logger.debug('✅ STORED verifiedEmail in localStorage:', formData.email);
          
          // Double-check it was stored
          const checkStored = localStorage.getItem('verifiedEmail');
          logger.debug('🔍 VERIFY verifiedEmail was stored:', checkStored);
        }
        setEmailVerified(true);
        setOtpError('');
        setOtp('');
      } else {
        setOtpError(result.message || 'Invalid OTP');
      }
    } catch (error) {
      logger.error('Verify OTP error:', error);
      setOtpError('Failed to verify OTP. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Resend OTP
  const resendOtp = async () => {
    if (resendCooldown > 0) return;

    setIsLoading(true);
    setOtpError('');

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/auth/resend-signup-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          email: formData.email,
        }),
      });

      const result = await response.json() as { 
        otp?: string;
        email_error?: boolean;
        dev_note?: string;
        message?: string;
      };
      
      if (response.ok) {
        startResendCooldown();
      } else {
        setOtpError(result.message || 'Failed to resend OTP');
      }
    } catch (error) {
      logger.error('Resend OTP error:', error);
      setOtpError('Failed to resend OTP. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Start resend cooldown timer
  const startResendCooldown = () => {
    setResendCooldown(60);
    const timer = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Full form validation for final step
  const validateForm = (): boolean => {
    const newErrors: Partial<SignupFormData> = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    } else if (formData.firstName.trim().length < 2) {
      newErrors.firstName = 'First name must be at least 2 characters';
    } else if (!/^[a-zA-Z\s'-]+$/.test(formData.firstName.trim())) {
      newErrors.firstName = 'First name can only contain letters, spaces, hyphens, and apostrophes';
    }
    
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    } else if (formData.lastName.trim().length < 2) {
      newErrors.lastName = 'Last name must be at least 2 characters';
    } else if (!/^[a-zA-Z\s'-]+$/.test(formData.lastName.trim())) {
      newErrors.lastName = 'Last name can only contain letters, spaces, hyphens, and apostrophes';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else {
      // Enhanced email validation with more comprehensive rules
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}$/;
      
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Please enter a valid email address (example@domain.com)';
      } else if (formData.email.includes('..')) {
        newErrors.email = 'Email cannot contain consecutive dots';
      } else {
        const parts = formData.email.split('@');
        const domain = parts[1];
        if (domain && domain.split('.').some(part => part.length === 0)) {
          newErrors.email = 'Invalid domain format in email';
        } else if (formData.role === 'employer' && isPublicEmailDomain(formData.email)) {
          newErrors.email = 'Employer accounts require a company email address. Personal email providers (Gmail, Yahoo, Hotmail, etc.) are not allowed. Please use your official company email.';
        }
      }
    }
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    if (!formData.acceptTerms) {
      newErrors.acceptTerms = true;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    
    // Track registration attempt
    trackEvent('registration_attempt', {
      user_type: formData.role,
      email_domain: formData.email.split('@')[1] || 'unknown'
    });

    // Debug the role before sending
    logger.debug('🔍 SIGNUP DEBUG - About to send registration request:', {
      role: formData.role,
      fullFormData: formData
    });

    try {
      // Initialize CSRF token before authentication
      await initCSRF();
      
      // Call the API to register user with role
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      logger.debug('🔍 SIGNUP DEBUG - About to send registration request:', {
        role: formData.role,
        fullFormData: formData
      });

      // SAFETY CHECK: Ensure role is valid
      const roleToSend = formData.role || 'candidate';
      if (!['candidate', 'employer'].includes(roleToSend)) {
        logger.error('❌ Invalid role detected, defaulting to candidate:', roleToSend);
      }

      const response = await fetch(`${API_URL}/register`, {
        method: 'POST',
        credentials: 'include', // Include cookies for session auth
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          name: `${formData.firstName} ${formData.lastName}`,
          email: formData.email,
          password: formData.password,
          password_confirmation: formData.confirmPassword,
          role: roleToSend, // Use the safety-checked role
        }),
      });

      if (response.ok) {
        const data = await response.json() as {
          data?: {
            id: number;
            name: string;
            role: string;
            email: string;
          };
          token?: string;
          message?: string;
        };
        logger.debug('Registration success:', data);
        
        // Debug the role being sent and received
        logger.debug('🔍 SIGNUP DEBUG:', {
          sentRole: formData.role,
          receivedRole: data.data?.role,
          fullRegistrationData: data
        });
        
        // Track successful registration
        trackEvent('registration_success', {
          user_type: formData.role,
          user_id: data.data?.id || 'unknown'
        });
        
        if (data.data) {
          logger.debug('🔍 SIGNUP DEBUG - Registration successful:', {
            role: data.data.role,
            id: data.data.id,
            name: data.data.name
          });

          // Update auth context (token is in httpOnly cookie now)
          login({
            id: data.data.id,
            name: data.data.name,
            email: data.data.email,
            role: data.data.role,
          }, false); // No "remember me" for signup by default

          // Store user details for profile auto-fill (non-sensitive data only)
          localStorage.setItem('userFirstName', formData.firstName);
          localStorage.setItem('userLastName', formData.lastName);

          // --- Meta Pixel: role-based CompleteRegistration with dedup ---
          try {
            const eventId = `reg_${Date.now()}`;
            const pixelUserType = formData.role === 'employer' ? 'HR Employer Signup' : 'Candidate Signup';
            if (typeof window !== 'undefined' && (window as any).fbq) {
              (window as any).fbq('track', 'CompleteRegistration', {
                content_name: pixelUserType,
                status: 'completed',
              }, { eventID: eventId });
            }
            const fbp = getFbp();
            const fbc = getFbc();
            fetch('/api/analytics/facebook-conversion', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                event_name: 'CompleteRegistration',
                event_id: eventId,
                event_source_url: window.location.href,
                user_data: {
                  email: formData.email,
                  fn: formData.firstName,
                  ln: formData.lastName,
                  external_id: data.data?.id?.toString(),
                  fbp,
                  fbc,
                },
                custom_data: {
                  user_type: formData.role === 'employer' ? 'employer' : 'candidate',
                  registration_method: 'email',
                },
              }),
            }).catch(() => {/* ignore */});
          } catch (_) {/* ignore tracking errors */}
          // --- End Meta Pixel ---
          
          logger.debug('✅ User registered and authenticated, redirecting to home');

          // Push signup_complete event to GTM dataLayer for Google Ads conversion tracking
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({ event: 'signup_complete', user_type: formData.role });

          // Delay redirect to allow Meta Pixel + CAPI requests to complete
          setTimeout(() => {
            window.location.href = safeRedirect(new URLSearchParams(window.location.search).get('redirect')) ?? '/';
          }, 500);
          
          // Keep loading state active during redirect
          return;
        } else {
          trackEvent('registration_failed', {
            user_type: formData.role,
            error_type: 'server_error',
            error_message: 'Unexpected response format from server'
          });
          setErrors({ email: 'Unexpected response format from server' });
        }
      } else {
        const errorData = await response.json() as { 
          message?: string; 
          errors?: Record<string, string[]>; 
        };
        
        // Track registration failure
        trackEvent('registration_failed', {
          user_type: formData.role,
          error_type: 'server_error',
          error_message: errorData.message || 'Registration failed'
        });
        
        // Handle validation errors
        if (errorData.errors) {
          const newErrors: Partial<SignupFormData> = {};
          Object.entries(errorData.errors).forEach(([field, messages]) => {
            if (field === 'email' && messages.length > 0) {
              newErrors.email = messages[0];
            } else if (field === 'password' && messages.length > 0) {
              newErrors.password = messages[0];
            }
          });
          setErrors(newErrors);
        } else {
          setErrors({ email: errorData.message || 'Registration failed' });
        }
      }
    } catch (error) {
      logger.error('Registration error:', error);
      
      // Track network/client error
      trackEvent('registration_failed', {
        user_type: formData.role,
        error_type: 'network_error',
        error_message: error instanceof Error ? error.message : 'Unknown network error'
      });
      
      setErrors({ email: 'Registration failed. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };  const handleSocialAuth = (provider: 'google') => {
    // Track social registration attempt
    trackEvent('social_registration_attempt', {
      provider: provider,
      user_type: formData.role
    });

    const BACKEND_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

    logger.debug('🔍 OAuth signup attempt:', {
      provider,
      role: formData.role,
      redirectUrl: `${BACKEND_URL}/auth/${provider}?role=${formData.role}`
    });
    
    // Redirect to backend OAuth route with role parameter  
    window.location.href = `${BACKEND_URL}/auth/${provider}?role=${formData.role}`;
  };

  // Role Selection Step
  if (step === 1) {
    return (
      <div className="flex flex-col min-h-screen">
        {/* Header */}
        <Header />

        {/* Hero Section with Role Selection */}
        <div className="flex-grow bg-gradient-to-br from-teal-50 via-blue-50 to-gray-50">
          <div className="max-w-7xl mx-auto px-4 py-12 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
              
              {/* Left Side - Hero Content */}
              <div className="space-y-8">
                <div>
                  <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6">
                    Start Your Journey with <span className="text-teal-600">JobLumin</span>
                  </h1>
                  <p className="text-lg md:text-xl text-gray-700 mb-8">
                    Join thousands of professionals and companies building successful careers and teams.
                  </p>
                </div>

                {/* Benefits Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                      <FiBriefcase className="w-5 h-5 text-teal-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Unlimited Opportunities</h3>
                      <p className="text-sm text-gray-600">Access thousands of job listings</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                      <FiUsers className="w-5 h-5 text-teal-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Professional Network</h3>
                      <p className="text-sm text-gray-600">Connect with industry leaders</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                      <FiBell className="w-5 h-5 text-teal-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Smart Notifications</h3>
                      <p className="text-sm text-gray-600">Stay updated on matches</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                      <FiShield className="w-5 h-5 text-teal-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Secure Platform</h3>
                      <p className="text-sm text-gray-600">Your data is protected</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Side - Role Selection */}
              <div className="w-full">
                <div className="bg-white p-6 sm:p-8 lg:p-10 rounded-2xl shadow-xl border border-gray-100">
                  <div className="text-center mb-8">
                    <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4">Choose Your Account Type</h2>
                    <p className="text-gray-600">Select how you want to use JobLumin</p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 mb-6">
                    {/* Candidate Option */}
                    <div 
                      className={`p-6 rounded-xl border-2 cursor-pointer transition-all relative ${
                        formData.role === 'candidate' 
                          ? 'border-teal-500 bg-teal-50 shadow-md' 
                          : 'border-gray-200 hover:border-teal-300'
                      }`}
                      onClick={() => {
                        logger.debug('🎯 ROLE SELECTION: User clicked on Job Seeker');
                        setFormData({ ...formData, role: 'candidate' });
                        trackEvent('form_interaction', {
                          field_name: 'role_selection',
                          field_value: 'candidate',
                          page: 'signup'
                        });
                      }}
                    >
                      {formData.role === 'candidate' && (
                        <div className="absolute -top-2 -right-2 bg-teal-500 text-white rounded-full p-1.5">
                          <FiCheck className="w-4 h-4" />
                        </div>
                      )}
                      <div className="flex items-center space-x-4">
                        <div className={`w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          formData.role === 'candidate' ? 'bg-teal-200' : 'bg-teal-100'
                        }`}>
                          <FiUser className={`w-6 h-6 ${formData.role === 'candidate' ? 'text-teal-700' : 'text-teal-600'}`} />
                        </div>
                        <div className="flex-grow text-left">
                          <h3 className={`text-lg font-semibold mb-1 ${
                            formData.role === 'candidate' ? 'text-teal-900' : 'text-gray-900'
                          }`}>Job Seeker</h3>
                          <p className="text-sm text-gray-600">Find opportunities and grow your career</p>
                        </div>
                      </div>
                    </div>

                    {/* Employer Option */}
                    <div 
                      className={`p-6 rounded-xl border-2 cursor-pointer transition-all relative ${
                        formData.role === 'employer' 
                          ? 'border-teal-500 bg-teal-50 shadow-md' 
                          : 'border-gray-200 hover:border-teal-300'
                      }`}
                      onClick={() => {
                        logger.debug('🎯 ROLE SELECTION: User clicked on Employer');
                        setFormData({ ...formData, role: 'employer' });
                        trackEvent('form_interaction', {
                          field_name: 'role_selection',
                          field_value: 'employer',
                          page: 'signup'
                        });
                      }}
                    >
                      {formData.role === 'employer' && (
                        <div className="absolute -top-2 -right-2 bg-teal-500 text-white rounded-full p-1.5">
                          <FiCheck className="w-4 h-4" />
                        </div>
                      )}
                      <div className="flex items-center space-x-4">
                        <div className={`w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          formData.role === 'employer' ? 'bg-teal-200' : 'bg-teal-100'
                        }`}>
                          <FaBriefcase className={`w-6 h-6 ${formData.role === 'employer' ? 'text-teal-700' : 'text-teal-600'}`} />
                        </div>
                        <div className="flex-grow text-left">
                          <h3 className={`text-lg font-semibold mb-1 ${
                            formData.role === 'employer' ? 'text-teal-900' : 'text-gray-900'
                          }`}>Employer / Company</h3>
                          <p className="text-sm text-gray-600">Post jobs and find top talent</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="text-center mt-8">
                    <div className="mb-4 p-2 bg-gray-100 rounded-lg">
                      <span className="text-sm text-gray-600">
                        Selected: <strong>{formData.role === 'candidate' ? 'Job Seeker' : 'Employer'}</strong>
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        logger.debug('🎯 CONTINUE BUTTON: Proceeding with role:', formData.role);
                        setStep(2);
                      }}
                      className="bg-teal-500 text-white px-8 py-3 rounded-lg font-semibold hover:bg-teal-600 transition"
                    >
                      Continue as {formData.role === 'candidate' ? 'Job Seeker' : 'Employer'} ✓
                    </button>
                  </div>

                  <p className="mt-6 text-center text-gray-700">
                    Already have an account?{" "}
                    <Link href="/login" className="text-teal-600 font-bold">
                      Log in
                    </Link>
                  </p>

                  <p className="mt-3 text-center text-sm text-gray-600">
                    An expert in your field?{" "}
                    <Link
                      href="/teacher/application"
                      className="text-teal-600 font-bold"
                    >
                      Become an instructor
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <Footer />
      </div>
    );
  }

  // Step 2: Complete Registration Form with Email Verification
  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <Header />

      {/* Hero Section with Registration Form */}
      <div className="flex-grow bg-gradient-to-br from-teal-50 via-blue-50 to-gray-50">
        <div className="max-w-7xl mx-auto px-4 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">
            
            {/* Left Side - Benefits & Why Sign Up */}
            <div className="space-y-8">
              <div>
                <button
                  onClick={() => setStep(1)}
                  className="mb-4 flex items-center text-teal-600 hover:text-teal-700 font-medium transition"
                >
                  <FiArrowLeft className="w-4 h-4 mr-2" />
                  Change Account Type
                </button>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6">
                  {formData.role === 'candidate' ? 'Launch Your Career' : 'Hire Top Talent'}
                </h1>
                <p className="text-lg md:text-xl text-gray-700 mb-8">
                  {formData.role === 'candidate' 
                    ? 'Connect with opportunities that match your skills and aspirations. Your dream job is just a few clicks away.'
                    : 'Build your dream team with access to thousands of qualified professionals ready to contribute.'
                  }
                </p>
              </div>

              {/* Benefits List */}
              <div className="space-y-6">
                <h3 className="text-2xl font-bold text-gray-900 mb-4">
                  Why join JobLumin?
                </h3>
                
                {formData.role === 'candidate' ? (
                  <div className="space-y-4">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center">
                        <FiBriefcase className="w-6 h-6 text-teal-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-1">Thousands of Opportunities</h4>
                        <p className="text-sm text-gray-600">Access exclusive job postings from top companies across industries</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center">
                        <FiUsers className="w-6 h-6 text-teal-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-1">Professional Network</h4>
                        <p className="text-sm text-gray-600">Connect directly with recruiters and hiring managers</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center">
                        <FiBell className="w-6 h-6 text-teal-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-1">Real-time Job Alerts</h4>
                        <p className="text-sm text-gray-600">Get notified instantly when matching jobs are posted</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center">
                        <FiCheck className="w-6 h-6 text-teal-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-1">Application Tracking</h4>
                        <p className="text-sm text-gray-600">Monitor your applications and interview progress in one place</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center">
                        <FiUsers className="w-6 h-6 text-teal-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-1">Access Talent Pool</h4>
                        <p className="text-sm text-gray-600">Browse thousands of qualified candidates actively seeking opportunities</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center">
                        <FiBriefcase className="w-6 h-6 text-teal-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-1">Post Unlimited Jobs</h4>
                        <p className="text-sm text-gray-600">Create and manage multiple job postings with detailed requirements</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center">
                        <FiCheck className="w-6 h-6 text-teal-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-1">Applicant Tracking System</h4>
                        <p className="text-sm text-gray-600">Streamline your hiring process with powerful management tools</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center">
                        <FiBell className="w-6 h-6 text-teal-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-1">Instant Notifications</h4>
                        <p className="text-sm text-gray-600">Get alerts when qualified candidates apply to your positions</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Side - Registration Form */}
            <div className="w-full">
              <div className="bg-white p-6 sm:p-8 lg:p-10 rounded-2xl shadow-xl border border-gray-100">
                <div className="text-center mb-6">
                  <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
                    Create Your Account
                  </h2>
                  <p className="text-gray-600 text-sm">
                    {formData.role === 'candidate' ? 'Job Seeker Account' : 'Employer Account'}
                  </p>
                </div>

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
            {/* Name Fields - Mobile Responsive */}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <div className="flex-1">
                <label className="block font-medium text-gray-700 text-sm sm:text-base mb-1">First Name</label>
                <input
                  type="text"
                  placeholder="John"
                  value={formData.firstName}
                  onChange={(e) => {
                    // Only allow letters, spaces, and common name characters (hyphens, apostrophes)
                    const value = e.target.value.replace(/[^a-zA-Z\s'-]/g, '');
                    setFormData({ ...formData, firstName: value });
                  }}
                  className={`w-full p-3 sm:p-4 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm sm:text-base ${
                    errors.firstName ? 'border-red-500' : 'border-gray-300'
                  }`}
                  style={{ minHeight: '44px' }} // Ensure minimum touch target
                  maxLength={50}
                  required
                />
                {errors.firstName && <p className="text-red-500 text-xs sm:text-sm mt-1">{errors.firstName}</p>}
              </div>
              <div className="flex-1">
                <label className="block font-medium text-gray-700 text-sm sm:text-base mb-1">Last Name</label>
                <input
                  type="text"
                  placeholder="Doe"
                  value={formData.lastName}
                  onChange={(e) => {
                    // Only allow letters, spaces, and common name characters (hyphens, apostrophes)
                    const value = e.target.value.replace(/[^a-zA-Z\s'-]/g, '');
                    setFormData({ ...formData, lastName: value });
                  }}
                  className={`w-full p-3 sm:p-4 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm sm:text-base ${
                    errors.lastName ? 'border-red-500' : 'border-gray-300'
                  }`}
                  style={{ minHeight: '44px' }} // Ensure minimum touch target
                  maxLength={50}
                  required
                />
                {errors.lastName && <p className="text-red-500 text-xs sm:text-sm mt-1">{errors.lastName}</p>}
              </div>
            </div>

            {/* Email Field with Verification - Mobile Responsive */}
            <div>
              <label className="block font-medium text-gray-700 text-sm sm:text-base mb-1">Email Address</label>
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    placeholder="john.doe@example.com"
                    value={formData.email}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      // Reset verification state when email changes
                      if (emailVerified && e.target.value !== formData.email) {
                        setEmailVerified(false);
                        setOtpSent(false);
                        setOtp('');
                        setOtpError('');
                      }
                    }}
                    className={`flex-1 p-3 sm:p-4 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm sm:text-base ${
                      errors.email ? 'border-red-500' : emailVerified ? 'border-green-500 bg-green-50' : 'border-gray-300'
                    }`}
                    style={{ minHeight: '44px' }} // Ensure minimum touch target
                    required
                    disabled={emailVerified}
                  />
                  {emailVerified ? (
                    <div className="flex items-center px-3 py-2 sm:px-4 sm:py-3 bg-green-100 text-green-700 rounded-lg border border-green-300 min-h-[44px]">
                      <FiCheck className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                      <span className="text-xs sm:text-sm font-medium">Verified</span>
                    </div>
                  ) : !otpSent ? (
                    <button
                      type="button"
                      onClick={sendOtp}
                      disabled={isLoading || !formData.email.trim()}
                      className="w-full sm:w-auto px-4 py-3 sm:px-6 sm:py-3 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition disabled:opacity-50 text-sm font-medium min-h-[44px]"
                    >
                      {isLoading ? 'Sending...' : 'Send Code'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtp('');
                        setOtpError('');
                      }}
                      className="w-full sm:w-auto px-4 py-3 sm:px-6 sm:py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition text-sm font-medium min-h-[44px]"
                    >
                      Change
                    </button>
                  )}
                </div>
                {errors.email && <p className="text-red-500 text-xs sm:text-sm mt-1">{errors.email}</p>}

                {/* OTP Verification Section - Mobile Responsive */}
                {otpSent && !emailVerified && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4 space-y-3">
                    <div className="flex items-center text-blue-800">
                      <FiMail className="w-4 h-4 mr-2" />
                      <span className="text-xs sm:text-sm font-medium">
                        We sent a 6-digit code to {formData.email}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        placeholder="000000"
                        value={otp}
                        onChange={(e) => {
                          const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                          setOtp(value);
                          setOtpError('');
                        }}
                        className={`flex-1 p-3 sm:p-4 border rounded-lg text-center font-mono tracking-widest focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base sm:text-lg ${
                          otpError ? 'border-red-500' : 'border-gray-300'
                        }`}
                        style={{ minHeight: '44px' }}
                        maxLength={6}
                        required
                      />
                      <button
                        type="button"
                        onClick={verifyOtp}
                        disabled={isLoading || otp.length !== 6}
                        className="w-full sm:w-auto px-4 py-3 sm:px-6 sm:py-3 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition disabled:opacity-50 text-sm font-medium min-h-[44px]"
                      >
                        {isLoading ? 'Verifying...' : 'Verify Code'}
                      </button>
                    </div>
                    {otpError && <p className="text-red-500 text-sm">{otpError}</p>}

                    <div className="flex justify-between items-center text-xs text-gray-600">
                      <div className="flex items-center">
                        <FiClock className="w-3 h-3 mr-1" />
                        Code expires in 10 minutes
                      </div>
                      {resendCooldown > 0 ? (
                        <span>Resend in {resendCooldown}s</span>
                      ) : (
                        <button
                          type="button"
                          onClick={resendOtp}
                          disabled={isLoading}
                          className="text-teal-600 hover:text-teal-700 font-medium disabled:opacity-50"
                        >
                          Resend Code
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {emailVerified && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="flex items-center text-green-800">
                      <FiCheck className="w-4 h-4 mr-2" />
                      <span className="text-sm font-medium">Email verified successfully!</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Password Fields - Only show after email verification - Mobile Responsive */}
            {emailVerified && (
              <>
                {/* Password Field */}
                <div>
                  <label className="block font-medium text-gray-700 text-sm sm:text-base mb-1">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className={`w-full p-3 sm:p-4 pr-12 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm sm:text-base ${
                        errors.password ? 'border-red-500' : 'border-gray-300'
                      }`}
                      style={{ minHeight: '44px' }}
                      required
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-3 flex items-center text-gray-600 hover:text-gray-800 p-2"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <FiEyeOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <FiEye className="w-4 h-4 sm:w-5 sm:h-5" />}
                    </button>
                  </div>
                  {errors.password && <p className="text-red-500 text-xs sm:text-sm mt-1">{errors.password}</p>}
                </div>

                {/* Confirm Password Field */}
                <div>
                  <label className="block font-medium text-gray-700 text-sm sm:text-base mb-1">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      className={`w-full p-3 sm:p-4 pr-12 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm sm:text-base ${
                        errors.confirmPassword ? 'border-red-500' : 'border-gray-300'
                      }`}
                      style={{ minHeight: '44px' }}
                      required
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-3 flex items-center text-gray-600 hover:text-gray-800 p-2"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? <FiEyeOff className="w-4 h-4 sm:w-5 sm:h-5" /> : <FiEye className="w-4 h-4 sm:w-5 sm:h-5" />}
                    </button>
                  </div>
                  {errors.confirmPassword && <p className="text-red-500 text-xs sm:text-sm mt-1">{errors.confirmPassword}</p>}
                </div>

                {/* Terms & Conditions - Mobile Responsive */}
                <div className="flex items-start space-x-3">
                  <input 
                    type="checkbox" 
                    className="mt-1 w-4 h-4 sm:w-5 sm:h-5 rounded border-gray-300 text-teal-600 focus:ring-teal-500" 
                    checked={formData.acceptTerms}
                    onChange={(e) => setFormData({ ...formData, acceptTerms: e.target.checked })}
                    required 
                  />
                  <span className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                    I agree to the{" "}
                    <Link href="/terms" className="text-teal-600 underline hover:text-teal-700">
                      Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link href="/privacy-policy" className="text-teal-600 underline hover:text-teal-700">
                      Privacy Policy
                    </Link>
                  </span>
                </div>
                {errors.acceptTerms && <p className="text-red-500 text-xs sm:text-sm mt-1">{errors.acceptTerms}</p>}

                {/* Submit Button - Mobile Responsive */}
                <button
                  type="submit"
                  className="w-full bg-teal-500 text-white p-4 sm:p-5 rounded-lg font-bold hover:bg-teal-600 active:bg-teal-700 transition-colors disabled:opacity-50 text-base sm:text-lg min-h-[50px] touch-manipulation"
                  disabled={isLoading}
                >
                  {isLoading ? "Creating Account..." : `Create ${formData.role === 'candidate' ? 'Job Seeker' : 'Employer'} Account`}
                </button>
              </>
            )}

            {/* Email verification required message - Mobile Responsive */}
            {!emailVerified && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 sm:p-4">
                <div className="flex items-center text-yellow-800">
                  <FiMail className="w-4 h-4 mr-2 flex-shrink-0" />
                  <span className="text-xs sm:text-sm font-medium">
                    Please verify your email address to continue with password setup
                  </span>
                </div>
              </div>
            )}
          </form>

          {/* OR Divider - Only show if email is not verified yet and not employer - Mobile Responsive */}
          {!emailVerified && formData.role !== 'employer' && (
            <>
              <div className="flex items-center my-4 sm:my-6">
                <hr className="flex-1 border-gray-300" />
                <span className="mx-3 sm:mx-4 text-gray-500 text-xs sm:text-sm">or continue with</span>
                <hr className="flex-1 border-gray-300" />
              </div>

              {/* Google Sign In Button */}
              <GoogleSignInButton 
                callbackUrl={`/user/${formData.role}/create`}
                role={formData.role}
                trackRegistration
              />
            </>
          )}

          {/* Login Link - Mobile Responsive */}
          <p className="mt-4 sm:mt-6 text-center text-gray-700 text-sm sm:text-base">
            Already have an account?{" "}
            <Link href="/login" className="text-teal-600 font-bold">
              Log in
            </Link>
          </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <Footer />
      </div>
    );
  }
