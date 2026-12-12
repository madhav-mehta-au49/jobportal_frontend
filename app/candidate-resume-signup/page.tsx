'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
import { Upload, Loader2, CheckCircle2, ArrowRight, FileText, Shield, Sparkles, Zap, Clock, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import Script from 'next/script';
import Footer from '@/components/footer';
import Header from '@/app/web/components/header';
import { FcGoogle } from 'react-icons/fc';
import FunnelJobsByCategory from '@/app/for-candidates/components/FunnelJobsByCategory';
import FeaturesSection from '@/app/for-candidates/components/FeaturesSection';
import { useAuth } from '@/app/contexts/AuthContext';
import { trackMetaCompleteRegistration } from '@/app/lib/analytics';
import { sendPhoneOtp, verifyPhoneOtp } from '@/app/services/auth/authService';
import {
  uploadResume,
  verifyEmailOtp,
  resendEmailOtp,
  completeSignup,
  reportOtpComplaint,
} from '@/app/services/candidate/resumeSignupService';

// reCAPTCHA v3 type
declare global {
  interface Window {
    grecaptcha: {
      ready: (callback: () => void) => void;
      execute: (siteKey: string, options: { action: string }) => Promise<string>;
    };
  }
}

type Step = 'upload' | 'verify' | 'complete';

const safeRedirect = (r: string | null): string | null => (r && r.startsWith('/') && !r.startsWith('//') && !r.includes('\\') ? r : null);

/** Normalize an Indian mobile number to bare 10 digits (+91 / leading 0 stripped). */
const normalizePhone = (value: string): string => {
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('91') && digits.length === 12) digits = digits.slice(2);
  if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1);
  return digits;
};

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

const RESEND_COOLDOWN_SECONDS = 60;

export default function CandidateResumeSignup() {
  const router = useRouter();
  const { login } = useAuth();
  
  // reCAPTCHA state
  const [recaptchaLoaded, setRecaptchaLoaded] = useState(false);
  const RECAPTCHA_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI'; // Test key as fallback
  
  // Tab state
  const [activeTab, setActiveTab] = useState<'ai' | 'standard'>('ai'); // AI is default
  
  // State management
  const [currentStep, setCurrentStep] = useState<Step>('upload');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  
  // Session data
  const [sessionId, setSessionId] = useState('');
  const [extractedEmail, setExtractedEmail] = useState('');
  const [extractedName, setExtractedName] = useState('');
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  
  // Email OTP verification
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [emailResendCooldown, setEmailResendCooldown] = useState(0);
  
  // WhatsApp phone OTP verification
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneOtp, setPhoneOtp] = useState(['', '', '', '', '', '']);
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [phoneSending, setPhoneSending] = useState(false);
  const [phoneVerifying, setPhoneVerifying] = useState(false);
  const [phoneResendCooldown, setPhoneResendCooldown] = useState(0);
  const [phoneOtpError, setPhoneOtpError] = useState('');
  const [otpDeliveryFailed, setOtpDeliveryFailed] = useState(false);
  const [reportingOtpIssue, setReportingOtpIssue] = useState(false);
  
  // Completion
  const [completing, setCompleting] = useState(false);

  // Resend cooldown countdowns (60s each)
  const phoneCounting = phoneResendCooldown > 0;
  const emailCounting = emailResendCooldown > 0;
  useEffect(() => {
    if (!phoneCounting && !emailCounting) return;
    const timer = setInterval(() => {
      setPhoneResendCooldown((c) => (c > 0 ? c - 1 : 0));
      setEmailResendCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [phoneCounting, emailCounting]);

  // Get reCAPTCHA token
  const getRecaptchaToken = async (action: string): Promise<string> => {
    if (!recaptchaLoaded || !window.grecaptcha) {
      logger.warn('reCAPTCHA not loaded, proceeding without token');
      return '';
    }
    
    try {
      const token = await window.grecaptcha.execute(RECAPTCHA_SITE_KEY, { action });
      return token;
    } catch (error) {
      logger.error('reCAPTCHA error:', error);
      return '';
    }
  };

  // File validation
  const validateFile = (file: File): string | null => {
    const maxSize = 5 * 1024 * 1024; // 5MB
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    
    if (file.size > maxSize) {
      return 'File size must be less than 5MB';
    }
    
    if (!allowedTypes.includes(file.type)) {
      return 'Please upload a PDF or Word document';
    }
    
    return null;
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      const validationError = validateFile(file);
      if (validationError) {
        toast.error(validationError);
        return;
      }
      setResumeFile(file);
      setError('');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const validationError = validateFile(file);
      if (validationError) {
        toast.error(validationError);
        return;
      }
      setResumeFile(file);
      setError('');
    }
  };

  // Step 1: Upload resume and extract email
  const handleUpload = async () => {
    if (!resumeFile) {
      toast.error('Please select a resume file');
      return;
    }

    setUploading(true);
    setError('');

    try {
      // Get reCAPTCHA token
      const recaptchaToken = await getRecaptchaToken('resume_upload');
      
      const formData = new FormData();
      formData.append('resume', resumeFile);
      if (recaptchaToken) {
        formData.append('recaptcha_token', recaptchaToken);
      }

      const data = await uploadResume(formData);
      
      // Store session data
      setSessionId(data.session_id);
      setExtractedEmail(data.email);
      setExtractedName(data.name);
      
      toast.success('Resume processed! Check your email for OTP.');
      setCurrentStep('verify');
      
    } catch (err: any) {
      const message = err.message || 'Failed to process resume';
      logger.error('[resume-signup] resume upload failed:', err);
      setError(message);
      toast.error(message, { duration: 4000 });
    } finally {
      setUploading(false);
    }
  };

  // Step 2: Verify email OTP, then complete signup
  const handleVerifyOtp = async () => {
    const otpCode = otp.join('');
    
    if (otpCode.length !== 6) {
      toast.error('Please enter the complete 6-digit OTP');
      return;
    }

    if (!phoneVerified) {
      const message = 'Please verify your phone number to continue.';
      setError(message);
      toast.error(message);
      return;
    }

    setVerifying(true);
    setError('');

    try {
      await verifyEmailOtp(sessionId, extractedEmail, otpCode);
      setEmailVerified(true);
      toast.success('Email verified successfully!');
      
      // Proceed to complete signup
      await handleCompleteSignup();
      
    } catch (err: any) {
      const message = err.message || 'Failed to verify OTP';
      logger.error('[resume-signup] email OTP verify failed:', err);
      setError(message);
      toast.error(message);
    } finally {
      setVerifying(false);
    }
  };

  // WhatsApp phone OTP: send
  const handleSendPhoneOtp = async () => {
    const normalized = normalizePhone(phoneInput);
    if (!INDIAN_MOBILE_REGEX.test(normalized)) {
      const message = 'Enter a valid 10-digit Indian mobile number.';
      setPhoneOtpError(message);
      toast.error(message);
      return;
    }

    setPhoneSending(true);
    setPhoneOtpError('');
    setOtpDeliveryFailed(false);

    try {
      await sendPhoneOtp(normalized, true); // consent implied by requesting the OTP
      setPhoneInput(normalized);
      setPhoneOtpSent(true);
      setPhoneResendCooldown(RESEND_COOLDOWN_SECONDS);
      setPhoneOtp(['', '', '', '', '', '']);
      toast.success('OTP sent to your WhatsApp');
    } catch (err: any) {
      const message = err?.response?.data?.message || err?.message || 'Failed to send OTP';
      const isDeliveryFailure = err?.response?.status === 502 || /OTP_DELIVERY_FAILED/.test(message);
      logger.error('[resume-signup] send phone OTP failed:', err);
      if (isDeliveryFailure) {
        setPhoneOtpError('OTP sending failed. Please try again or contact support.');
        setOtpDeliveryFailed(true);
        toast.error('OTP sending failed. Please try again or contact support.');
      } else {
        setPhoneOtpError(message);
        toast.error(message);
      }
    } finally {
      setPhoneSending(false);
    }
  };

  // WhatsApp phone OTP: verify
  const handleVerifyPhoneOtp = async () => {
    const otpCode = phoneOtp.join('');
    if (otpCode.length !== 6) {
      setPhoneOtpError('Please enter the complete 6-digit OTP');
      return;
    }

    setPhoneVerifying(true);
    setPhoneOtpError('');

    try {
      await verifyPhoneOtp(phoneInput, otpCode);
      setPhoneVerified(true);
      toast.success('Phone verified successfully!');
    } catch (err: any) {
      const message = err?.response?.data?.message || err?.message || 'Invalid or expired OTP. Please try again.';
      logger.error('[resume-signup] verify phone OTP failed:', err);
      setPhoneOtpError(message);
      toast.error(message);
    } finally {
      setPhoneVerifying(false);
    }
  };

  // WhatsApp phone OTP: report delivery failure to support
  const handleReportOtpIssue = async () => {
    setReportingOtpIssue(true);
    try {
      await reportOtpComplaint(`+91${phoneInput}`, 'OTP delivery failed during resume signup. Please assist.');
      toast.success('Issue reported. Our support team will reach out shortly.');
      setOtpDeliveryFailed(false);
      setPhoneOtpError('');
    } catch (err: any) {
      const message = err.message || 'Failed to submit report. Please try again.';
      logger.error('[resume-signup] otp complaint failed:', err);
      toast.error(message);
    } finally {
      setReportingOtpIssue(false);
    }
  };

  // Step 3: Complete signup
  const handleCompleteSignup = async () => {
    if (!phoneVerified) {
      const message = 'Please verify your phone number to continue.';
      setError(message);
      toast.error(message);
      return;
    }

    setCompleting(true);
    setError('');

    try {
      const data = await completeSignup(sessionId, {
        name: extractedName,
        email: extractedEmail,
        phone: `+91${phoneInput}`,
      });
      
      // Validate that we have minimum required resume data
      const hasMinimalData = !!(data.name && data.email);
      const hasUsefulResumeData = !!(
        (data.skills && data.skills.length > 0) ||
        data.desired_job_title ||
        data.current_job_title ||
        data.experience_level
      );
      
      // Store auth state using centralized system
      login({
        id: data.user_id,
        name: data.name,
        email: data.email,
        role: 'candidate',
        phone: `+91${phoneInput}`,
      }, false);
      
      // Store additional user info
      localStorage.setItem('verifiedEmail', data.email);
      localStorage.setItem('userEmail', data.email);
      localStorage.setItem('lastAuthTime', Date.now().toString());

      // If data extraction failed or is incomplete, redirect to standard signup
      if (!hasMinimalData || !hasUsefulResumeData) {
        logger.warn('[resume-signup] Resume data incomplete or failed to parse:', {
          hasMinimalData,
          hasUsefulResumeData,
          data,
        });
        
        toast.error('Resume data extraction incomplete. Please complete your profile manually.');
        
        // Redirect to profile creation for manual completion
        setTimeout(() => {
          router.push('/user/candidate/create');
        }, 2000);
        
        return;
      }
      
      toast.success('Account created successfully! Finding jobs for you...');
      setCurrentStep('complete');
      
      // Build job search query based on extracted resume data
      const searchParams = new URLSearchParams();
      
      // Add skills if available (limit to top 3)
      if (data.skills && Array.isArray(data.skills) && data.skills.length > 0) {
        const topSkills = data.skills.slice(0, 3).join(',');
        searchParams.set('skills', topSkills);
      }
      
      // Add job title search
      const jobTitle = data.desired_job_title || data.current_job_title || '';
      if (jobTitle) {
        searchParams.set('search', jobTitle);
      }
      
      // Add location filter
      if (data.location) {
        searchParams.set('location', data.location);
      }
      
      // Add experience level - must match jobs page parameter name
      if (data.experience_level) {
        searchParams.set('experience_level', data.experience_level);
      }
      
      // Push signup_complete event to GTM dataLayer for Google Ads conversion tracking
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'signup_complete', user_type: 'candidate' });

      // Redirect to jobs page with filters (or honored ?redirect= param)
      const jobsUrl = `/jobs${searchParams.toString() ? '?' + searchParams.toString() : ''}`;
      const redirectParam = new URLSearchParams(window.location.search).get('redirect');
      const destination = safeRedirect(redirectParam) || jobsUrl;
      setTimeout(() => {
        router.push(destination);
      }, 2000);
      
      // --- Meta CAPI: Candidate CompleteRegistration (fires browser pixel + server event) ---
      try {
        trackMetaCompleteRegistration({ content_name: 'Candidate Signup', status: 'completed' });
      } catch (e) {
        logger.error('[resume-signup] Meta CompleteRegistration tracking failed:', e);
      }
      
    } catch (err: any) {
      const message = err.message || 'Failed to complete signup';
      logger.error('[resume-signup] complete signup failed:', err);
      setError(message);
      toast.error(message);
    } finally {
      setCompleting(false);
    }
  };

  // Resend email OTP
  const handleResendOtp = async () => {
    if (emailResendCooldown > 0) return;

    setResending(true);

    try {
      await resendEmailOtp(sessionId, extractedEmail);
      setEmailResendCooldown(RESEND_COOLDOWN_SECONDS);
      setOtp(['', '', '', '', '', '']); // Reset OTP inputs
      toast.success('New OTP sent to your email');
      
    } catch (err: any) {
      logger.error('[resume-signup] resend email OTP failed:', err);
      toast.error(err.message || 'Failed to resend OTP');
    } finally {
      setResending(false);
    }
  };

  // OTP input handler (email)
  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return; // Only allow single digit
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    
    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  // OTP backspace handler (email)
  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      prevInput?.focus();
    }
  };

  // Phone OTP input handlers
  const handlePhoneOtpChange = (index: number, value: string) => {
    if (value.length > 1) return;
    
    const newOtp = [...phoneOtp];
    newOtp[index] = value;
    setPhoneOtp(newOtp);
    
    if (value && index < 5) {
      const nextInput = document.getElementById(`phone-otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handlePhoneOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !phoneOtp[index] && index > 0) {
      const prevInput = document.getElementById(`phone-otp-${index - 1}`);
      prevInput?.focus();
    }
  };

  return (
    <>
      {/* Load reCAPTCHA v3 */}
      <Script
        src={`https://www.google.com/recaptcha/api.js?render=${RECAPTCHA_SITE_KEY}`}
        onLoad={() => {
          window.grecaptcha.ready(() => {
            setRecaptchaLoaded(true);
            logger.debug('reCAPTCHA v3 loaded');
          });
        }}
      />
      
      <div className="min-h-screen bg-white">
        <Header />
      
        {/* Hero Section with Side Form */}
        <section className="relative bg-gradient-to-br from-blue-50 via-white to-teal-50 py-16 lg:py-24">
          <div className="container mx-auto px-4">
            <div className="grid lg:grid-cols-2 gap-12 items-start">
              {/* Left: Hero Content */}
              <div className="lg:pr-8">
                <div className="inline-flex items-center space-x-2 px-4 py-2 bg-teal-100 text-teal-800 rounded-full text-sm font-medium mb-6">
                  <Zap className="w-4 h-4" />
                  <span>AI-Powered • 60 Seconds • No Forms</span>
                </div>
                <h1 className="text-4xl lg:text-5xl xl:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                  Get Your Dream Job with{' '}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-500 to-blue-500">
                    AI Resume Signup
                  </span>
                </h1>
                <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                  Skip the boring forms. Upload your resume and our AI creates your complete profile instantly. 
                  Start matching with top employers in seconds.
                </p>

                {/* Benefits Grid */}
                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                      <Clock className="w-5 h-5 text-teal-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">60 Seconds</h3>
                      <p className="text-sm text-gray-600">Complete signup</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">AI-Powered</h3>
                      <p className="text-sm text-gray-600">Smart profile creation</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <Shield className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">100% Secure</h3>
                      <p className="text-sm text-gray-600">Your data protected</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Instant Match</h3>
                      <p className="text-sm text-gray-600">Find perfect jobs</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-4 text-sm text-gray-600">
                  <div className="flex items-center space-x-1">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span>No credit card</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span>Free forever</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span>Cancel anytime</span>
                  </div>
                </div>
              </div>

              {/* Right: Signup Form with Tabs */}
              <div className="lg:sticky lg:top-24">
                <div className="bg-white rounded-2xl shadow-2xl p-8 border border-gray-100">
                  {/* Tabs */}
                  <div className="flex space-x-2 mb-6 bg-gray-100 rounded-xl p-1">
                    <button
                      onClick={() => setActiveTab('ai')}
                      className={`flex-1 px-4 py-3 rounded-lg font-semibold transition-all ${
                        activeTab === 'ai'
                          ? 'bg-gradient-to-r from-teal-500 to-blue-500 text-white shadow-lg shadow-teal-500/50 animate-pulse'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <div className="flex items-center justify-center space-x-2">
                        <Sparkles className="w-4 h-4" />
                        <span>AI Signup</span>
                      </div>
                    </button>
                    <button
                      onClick={() => setActiveTab('standard')}
                      className={`flex-1 px-4 py-3 rounded-lg font-semibold transition-all ${
                        activeTab === 'standard'
                          ? 'bg-white text-gray-900 shadow-md'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      Standard Signup
                    </button>
                  </div>

                  {/* AI Signup Tab Content */}
                  {activeTab === 'ai' && (
                    <div>
                      {currentStep === 'upload' && (
                        <>
                          <h3 className="text-2xl font-bold text-gray-900 mb-2 text-center">Upload Your Resume</h3>
                          <p className="text-sm text-gray-600 mb-6 text-center">AI will create your profile in seconds</p>

                          {/* Drag and drop area */}
                          <div
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
                              isDragging
                                ? 'border-teal-500 bg-teal-50'
                                : 'border-gray-300 hover:border-teal-400'
                            }`}
                          >
                            <input
                              type="file"
                              id="resume-upload"
                              onChange={handleFileChange}
                              accept=".pdf,.doc,.docx"
                              className="hidden"
                            />
                            
                            {resumeFile ? (
                              <div className="space-y-3">
                                <FileText className="w-12 h-12 text-teal-600 mx-auto" />
                                <div>
                                  <p className="font-semibold text-gray-900">{resumeFile.name}</p>
                                  <p className="text-sm text-gray-500">{(resumeFile.size / 1024 / 1024).toFixed(2)} MB</p>
                                </div>
                                <button
                                  onClick={() => setResumeFile(null)}
                                  className="text-sm text-red-600 hover:underline"
                                >
                                  Remove
                                </button>
                              </div>
                            ) : (
                              <label htmlFor="resume-upload" className="cursor-pointer block">
                                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                                <p className="text-base font-medium text-gray-900 mb-1">
                                  Click or drag to upload
                                </p>
                                <p className="text-xs text-gray-500">
                                  PDF, DOC, DOCX (Max 5MB)
                                </p>
                              </label>
                            )}
                          </div>

                          {error && (
                            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                              {error}
                            </div>
                          )}

                          <button
                            onClick={handleUpload}
                            disabled={!resumeFile || uploading}
                            className="w-full mt-6 px-6 py-4 bg-gradient-to-r from-teal-500 to-blue-500 text-white rounded-xl font-bold hover:from-teal-600 hover:to-blue-600 transition-all disabled:from-gray-300 disabled:to-gray-300 disabled:cursor-not-allowed flex items-center justify-center space-x-2 shadow-lg"
                          >
                            {uploading ? (
                              <>
                                <Loader2 className="w-5 h-5 animate-spin" />
                                <span>AI is reading...</span>
                              </>
                            ) : (
                              <>
                                <span>Continue</span>
                                <ArrowRight className="w-5 h-5" />
                              </>
                            )}
                          </button>

                          <div className="relative my-4">
                            <div className="absolute inset-0 flex items-center">
                              <div className="w-full border-t border-gray-300"></div>
                            </div>
                            <div className="relative flex justify-center text-xs">
                              <span className="px-2 bg-white text-gray-500">or</span>
                            </div>
                          </div>

                          <button
                            onClick={() => {
                              toast.error('Google signup coming soon!');
                            }}
                            className="w-full px-4 py-3 bg-white border-2 border-gray-300 rounded-lg font-semibold hover:bg-gray-50 transition-colors flex items-center justify-center space-x-2"
                          >
                            <FcGoogle className="w-5 h-5" />
                            <span className="text-sm text-gray-700">Sign up with Google</span>
                          </button>

                          <p className="text-xs text-gray-500 text-center mt-4">
                            Protected by reCAPTCHA
                          </p>
                        </>
                      )}

                      {currentStep === 'verify' && (
                        <>
                          <h3 className="text-2xl font-bold text-gray-900 mb-2 text-center">Verify Email</h3>
                          <p className="text-sm text-gray-600 mb-6 text-center">Enter the 6-digit code sent to your email</p>

                          {/* Email Edit */}
                          <div className="mb-4">
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Email {!isEditingEmail && <button onClick={() => setIsEditingEmail(true)} className="text-teal-600 hover:underline">(edit)</button>}
                            </label>
                            <input
                              type="email"
                              value={extractedEmail}
                              onChange={(e) => setExtractedEmail(e.target.value)}
                              disabled={!isEditingEmail || emailVerified}
                              className="w-full px-3 py-2 text-sm border rounded-lg disabled:bg-gray-50"
                            />
                          </div>

                          {process.env.NODE_ENV === 'development' && (
                            <div className="mb-4 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
                              <strong>Dev:</strong> Use <code className="bg-yellow-100 px-1">123456</code>
                            </div>
                          )}

                          <div className="flex justify-center space-x-2 mb-4">
                            {otp.map((digit, index) => (
                              <input
                                key={index}
                                id={`otp-${index}`}
                                type="text"
                                inputMode="numeric"
                                maxLength={1}
                                value={digit}
                                onChange={(e) => handleOtpChange(index, e.target.value)}
                                onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                className="w-10 h-10 text-center text-xl font-bold border-2 rounded-lg focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
                              />
                            ))}
                          </div>

                          {error && (
                            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                              {error}
                            </div>
                          )}

                          <button
                            onClick={handleVerifyOtp}
                            disabled={verifying || completing}
                            className="w-full px-6 py-4 bg-gradient-to-r from-teal-500 to-blue-500 text-white rounded-xl font-bold hover:from-teal-600 hover:to-blue-600 transition-all disabled:from-gray-300 disabled:to-gray-300 flex items-center justify-center space-x-2"
                          >
                            {verifying || completing ? (
                              <>
                                <Loader2 className="w-5 h-5 animate-spin" />
                                <span>Verifying...</span>
                              </>
                            ) : (
                              <>
                                <span>Verify & Continue</span>
                                <ArrowRight className="w-5 h-5" />
                              </>
                            )}
                          </button>

                          <button
                            onClick={handleResendOtp}
                            disabled={resending || emailResendCooldown > 0}
                            className="w-full mt-3 text-sm text-teal-600 hover:text-teal-700 font-medium"
                          >
                            {resending
                              ? 'Sending...'
                              : emailResendCooldown > 0
                                ? `Resend Code (${emailResendCooldown}s)`
                                : 'Resend Code'}
                          </button>

                          {/* Phone (WhatsApp) Verification */}
                          <div className="relative my-6">
                            <div className="absolute inset-0 flex items-center">
                              <div className="w-full border-t border-gray-300"></div>
                            </div>
                            <div className="relative flex justify-center text-xs">
                              <span className="px-2 bg-white text-gray-500">Also verify your phone</span>
                            </div>
                          </div>

                          {phoneVerified ? (
                            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center space-x-2 text-green-700 text-sm">
                              <CheckCircle2 className="w-5 h-5" />
                              <span>Phone verified: +91 {phoneInput}</span>
                            </div>
                          ) : (
                            <div className="mb-4 space-y-3">
                              <div>
                                <label className="block text-xs font-medium text-gray-700 mb-1">
                                  <Phone className="w-3.5 h-3.5 inline mr-1" />
                                  WhatsApp Mobile Number (India)
                                </label>
                                <div className="flex">
                                  <span className="inline-flex items-center px-3 text-sm font-semibold text-gray-600 border border-r-0 border-gray-300 rounded-l-lg bg-gray-50">
                                    +91
                                  </span>
                                  <input
                                    type="tel"
                                    inputMode="numeric"
                                    maxLength={10}
                                    value={phoneInput}
                                    onChange={(e) => setPhoneInput(e.target.value.replace(/[^\d]/g, ''))}
                                    disabled={phoneOtpSent}
                                    placeholder="10-digit mobile number"
                                    className="w-full px-3 py-2 text-sm border rounded-r-lg disabled:bg-gray-50"
                                  />
                                </div>
                              </div>

                              {!phoneOtpSent ? (
                                <button
                                  onClick={handleSendPhoneOtp}
                                  disabled={phoneSending}
                                  className="w-full px-4 py-2.5 bg-gray-900 text-white rounded-lg font-semibold hover:bg-gray-800 transition-all disabled:bg-gray-300 flex items-center justify-center space-x-2"
                                >
                                  {phoneSending ? (
                                    <>
                                      <Loader2 className="w-4 h-4 animate-spin" />
                                      <span>Sending OTP...</span>
                                    </>
                                  ) : (
                                    <span>Send OTP</span>
                                  )}
                                </button>
                              ) : (
                                <>
                                  <div className="flex justify-center space-x-2">
                                    {phoneOtp.map((digit, index) => (
                                      <input
                                        key={index}
                                        id={`phone-otp-${index}`}
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={1}
                                        value={digit}
                                        onChange={(e) => handlePhoneOtpChange(index, e.target.value)}
                                        onKeyDown={(e) => handlePhoneOtpKeyDown(index, e)}
                                        className="w-10 h-10 text-center text-xl font-bold border-2 rounded-lg focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
                                      />
                                    ))}
                                  </div>

                                  <button
                                    onClick={handleVerifyPhoneOtp}
                                    disabled={phoneVerifying}
                                    className="w-full px-4 py-2.5 bg-teal-600 text-white rounded-lg font-semibold hover:bg-teal-700 transition-all disabled:bg-gray-300 flex items-center justify-center space-x-2"
                                  >
                                    {phoneVerifying ? (
                                      <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        <span>Verifying...</span>
                                      </>
                                    ) : (
                                      <span>Verify Phone</span>
                                    )}
                                  </button>

                                  <button
                                    onClick={handleSendPhoneOtp}
                                    disabled={phoneSending || phoneResendCooldown > 0}
                                    className="w-full text-xs text-teal-600 hover:text-teal-700 font-medium"
                                  >
                                    {phoneSending
                                      ? 'Sending...'
                                      : phoneResendCooldown > 0
                                        ? `Resend OTP (${phoneResendCooldown}s)`
                                        : 'Resend OTP'}
                                  </button>
                                </>
                              )}

                              {phoneOtpError && (
                                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                                  {phoneOtpError}
                                </div>
                              )}

                              {otpDeliveryFailed && (
                                <button
                                  onClick={handleReportOtpIssue}
                                  disabled={reportingOtpIssue}
                                  className="w-full text-xs text-red-600 hover:text-red-700 font-medium"
                                >
                                  {reportingOtpIssue ? 'Submitting...' : 'Report issue'}
                                </button>
                              )}
                            </div>
                          )}
                        </>
                      )}

                      {currentStep === 'complete' && (
                        <div className="text-center py-8">
                          <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
                          <h3 className="text-2xl font-bold text-gray-900 mb-2">Success!</h3>
                          <p className="text-gray-600 mb-4">Redirecting to your profile...</p>
                          <Loader2 className="w-8 h-8 text-teal-500 animate-spin mx-auto" />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Standard Signup Tab Content */}
                  {activeTab === 'standard' && (
                    <div className="text-center py-8">
                      <p className="text-gray-600 mb-4">Standard signup form coming soon!</p>
                      <button
                        onClick={() => router.push('/signup')}
                        className="text-teal-600 hover:text-teal-700 font-semibold"
                      >
                        Go to traditional signup →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Job Listings Section - Reusing existing component */}
        <FunnelJobsByCategory />

        {/* Features Section - Reusing existing component */}
        <FeaturesSection />

        <Footer />
      </div>
    </>
  );
}
