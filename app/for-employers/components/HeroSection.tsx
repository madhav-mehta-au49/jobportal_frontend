'use client';

import React, { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { Eye, EyeOff, Mail, Lock, User, ArrowRight, CheckCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FcGoogle } from 'react-icons/fc';
import { useAuth } from '@/app/contexts/AuthContext';
import { getFbp, getFbc } from '@/app/lib/analytics';

export default function HeroSection() {
    const router = useRouter();
    const { login } = useAuth();
    const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

    const [currentStep, setCurrentStep] = useState('signup'); // 'signup' or 'otp'
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [animatedText, setAnimatedText] = useState('');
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

    const texts = [
        'Top Talent Fast',
        'Quality Candidates',
        'Smart Hiring',
        'Perfect Team Fits',
        'Efficient Recruitment'
    ];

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

                logger.debug('🧹 Clearing any stale auth data on hero mount');
                // Note: authToken is httpOnly cookie, cleared by backend
                localStorage.removeItem('user');
                localStorage.removeItem('lastAuthTime');

                // Clear cookies (auth_token is httpOnly, so we can't clear it client-side)
                document.cookie = 'user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
            } catch (error) {
                logger.debug('Error clearing stale auth data:', error);
            }
        };

        clearStaleAuthData();
    }, []);

    // Text animation effect
    useEffect(() => {
        let currentIndex = 0;
        let currentCharIndex = 0;
        let isDeleting = false;
        let timeoutId: NodeJS.Timeout;

        function typeText() {
            const currentText = texts[currentIndex];

            if (!isDeleting) {
                if (currentCharIndex <= currentText.length) {
                    setAnimatedText(currentText.substring(0, currentCharIndex));
                    currentCharIndex++;

                    if (currentCharIndex > currentText.length) {
                        isDeleting = true;
                        timeoutId = setTimeout(() => {
                            typeText();
                        }, 2000);
                        return;
                    }
                }
            } else {
                if (currentCharIndex >= 0) {
                    setAnimatedText(currentText.substring(0, currentCharIndex));
                    currentCharIndex--;

                    if (currentCharIndex < 0) {
                        isDeleting = false;
                        currentIndex = (currentIndex + 1) % texts.length;
                        currentCharIndex = 0;

                        timeoutId = setTimeout(() => {
                            typeText();
                        }, 500);
                        return;
                    }
                }
            }

            const speed = isDeleting ? 50 : 100;
            timeoutId = setTimeout(typeText, speed);
        }

        // Start typing animation
        typeText();

        // Cleanup
        return () => {
            if (timeoutId) {
                clearTimeout(timeoutId);
            }
        };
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
    };

    const togglePasswordVisibility = () => {
        setShowPassword(prev => !prev);
    };

    const toggleConfirmPasswordVisibility = () => {
        setShowConfirmPassword(prev => !prev);
    };

    const validateForm = () => {
        const newErrors: { [key: string]: string } = {};

        if (!formData.firstName.trim()) newErrors.firstName = 'First name is required';
        if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required';
        if (!formData.email.trim()) {
            newErrors.email = 'Email is required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = 'Invalid email format';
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

    const scrollToSuccessStories = () => {
        const successSection = document.querySelector('#success-stories') ||
            document.querySelector('.success-stories') ||
            document.querySelector('[data-section="success-stories"]') ||
            Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'))
                .find(el => el.textContent?.toLowerCase().includes('success') ||
                    el.textContent?.toLowerCase().includes('testimonial'))?.parentElement;

        if (successSection) {
            successSection.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) return;

        setLoading(true);
        setErrors({});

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
                setCurrentStep('otp');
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

            // Focus on the next empty input or the last one
            const nextIndex = Math.min(index + digits.length, 5);
            setTimeout(() => {
                otpInputRefs.current[nextIndex]?.focus();
            }, 0);
        } else if (/^\d?$/.test(value)) {
            const newOtpValues = [...otpValues];
            newOtpValues[index] = value;
            setOtpValues(newOtpValues);

            // Auto-focus next input
            if (value && index < 5) {
                setTimeout(() => {
                    otpInputRefs.current[index + 1]?.focus();
                }, 0);
            }
        }

        // Clear OTP error when user starts typing
        if (errors.otp) {
            setErrors(prev => ({ ...prev, otp: '' }));
        }
    };

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
            setTimeout(() => {
                otpInputRefs.current[index - 1]?.focus();
            }, 0);
        }
    };

    const handleVerifyOtp = async (e: React.FormEvent) => {
        e.preventDefault();

        const otpCode = otpValues.join('');
        if (otpCode.length !== 6) {
            setErrors({ otp: 'Please enter the complete 6-digit code' });
            return;
        }

        setLoading(true);
        setErrors({});

        try {
            const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

            logger.debug('🔍 Attempting employer registration with OTP:', {
                email: formData.email,
                name: `${formData.firstName} ${formData.lastName}`,
                otpLength: otpCode.length,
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
                    otp: otpCode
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
                    password_confirmation: formData.password,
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

                // --- Meta Pixel: HR / Employer CompleteRegistration with dedup ---
                try {
                    const eventId = `reg_${Date.now()}`;
                    if (typeof window !== 'undefined' && (window as any).fbq) {
                        (window as any).fbq('track', 'CompleteRegistration', {
                            content_name: 'HR Employer Signup',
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
                                external_id: userData?.id?.toString(),
                                fbp,
                                fbc,
                            },
                            custom_data: {
                                user_type: 'employer',
                                registration_method: 'email',
                            },
                        }),
                    }).catch(() => {/* ignore */});
                } catch (_) {/* ignore tracking errors */}
                // --- End Meta Pixel ---

                // Add debug logging and small delay to ensure auth is stored
                logger.debug('✅ Employer account created successfully! Auth data stored:', {
                    isAuthenticated: !!localStorage.getItem('isAuthenticated'),
                    userId: localStorage.getItem('userId'),
                    userRole: localStorage.getItem('userRole')
                });

                // Push signup_complete event to GTM dataLayer for Google Ads conversion tracking
                window.dataLayer = window.dataLayer || [];
                window.dataLayer.push({ event: 'signup_complete', user_type: 'employer' });

                // Delay redirect to allow Meta Pixel + CAPI requests to complete
                setTimeout(() => {
                    logger.debug('🔄 Redirecting to company profile create page...');
                    window.location.href = '/companies/create';
                }, 500);
            } else {
                const data = await registerResponse.json();
                logger.error('❌ Employer registration failed:', data);
                setErrors({ otp: data.message || 'Failed to create employer account. Please try again.' });
            }
        } catch (error) {
            logger.error('OTP verification error:', error);
            setErrors({ otp: 'Network error. Please try again.' });
        } finally {
            setLoading(false);
        }
    };

    const handleResendOtp = async () => {
        if (resendCooldown > 0) return;

        setLoading(true);
        setErrors({});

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
            } else {
                const data = await response.json();
                setErrors({ otp: data.message || 'Failed to resend code' });
            }
        } catch (error) {
            logger.error('Resend OTP error:', error);
            setErrors({ otp: 'Network error. Please try again.' });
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
        logger.debug('🔍 Employer HeroSection OAuth redirect:', {
            url: `${BASE_URL}/auth/google?state=${encodedState}`,
            state: state,
            encodedState: encodedState
        });

        window.location.href = `${BASE_URL}/auth/google?state=${encodedState}`;
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-joblumin-dark-navy via-joblumin-primary-teal to-joblumin-deep-blue relative overflow-hidden">
            {/* Background Overlay */}
            <div className="absolute inset-0 bg-joblumin-dark-navy/70 z-10"></div>

            {/* Animated Background Particles */}
            <div className="absolute inset-0 overflow-hidden z-20">
                {[...Array(4)].map((_, i) => (
                    <div
                        key={i}
                        className="absolute w-1 h-1 bg-joblumin-accent-yellow rounded-full opacity-60"
                        style={{
                            left: `${10 + i * 20}%`,
                            animationDelay: `${i}s`
                        }}
                        data-animate="particleFloat"
                    />
                ))}
            </div>

            <div className="relative z-30 max-w-[1200px] mx-auto px-5 py-20 lg:py-24">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
                    {/* Left Content */}
                    <div className="text-white space-y-6 lg:space-y-8">
                        {/* Badge */}
                        <div className="inline-flex items-center px-4 py-2 bg-joblumin-primary-teal/20 backdrop-blur-md border border-joblumin-primary-teal/30 rounded-full text-sm font-medium">
                            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M12.316 3.051a1 1 0 01.633 1.265l-4 12a1 1 0 11-1.898-.632l4-12a1 1 0 011.265-.633zM5.707 6.293a1 1 0 010 1.414L3.414 10l2.293 2.293a1 1 0 11-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0zm8.586 0a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 11-1.414-1.414L16.586 10l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
                            </svg>
                            Smart Hiring Platform
                        </div>            {/* Main Heading */}
                        <h1 className="text-3xl lg:text-4xl xl:text-5xl font-bold leading-tight">
                            Hire Top Talent with{' '}
                            <span className="bg-gradient-to-r from-joblumin-primary-teal to-joblumin-accent-yellow bg-clip-text text-transparent">
                                AI Matching
                            </span>
                            <br />
                            <div className="inline-block min-h-[1.2em] min-w-[280px]">
                                <span className="bg-gradient-to-r from-joblumin-primary-teal via-joblumin-accent-yellow to-joblumin-bright-coral bg-clip-text text-transparent animate-gradientShift bg-[length:200%_100%]">
                                    <span id="animated-text">{animatedText}</span>
                                    <span className="animate-blink text-joblumin-primary-teal">|</span>
                                </span>
                            </div>
                        </h1>

                        {/* Subtitle */}
                        <p className="text-lg lg:text-xl text-white/85 max-w-2xl leading-relaxed">
                            Join hundreds of companies who found their perfect team members through our comprehensive hiring platform. Get AI-powered candidate matching, connect directly with talent, and accelerate your recruitment process with our professional solutions.
                        </p>

                        {/* Benefits Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {[
                                {
                                    icon: (
                                        <svg className="w-6 h-6 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                        </svg>
                                    ),
                                    text: '50K+ Pre-Verified Candidates'
                                },
                                {
                                    icon: (
                                        <svg className="w-6 h-6 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                        </svg>
                                    ),
                                    text: '95% Candidate Match Quality'
                                },
                                {
                                    icon: (
                                        <svg className="w-6 h-6 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                                        </svg>
                                    ),
                                    text: '60% Faster Hiring Process'
                                },
                                {
                                    icon: (
                                        <svg className="w-6 h-6 text-cyan-400" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                                        </svg>
                                    ),
                                    text: 'Direct Candidate Connect'
                                }
                            ].map((benefit, index) => (
                                <div
                                    key={index}
                                    className="flex items-center bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 hover:bg-white/15 transition-all duration-300"
                                >
                                    <div className="mr-3 flex-shrink-0">{benefit.icon}</div>
                                    <span className="font-semibold text-sm">{benefit.text}</span>
                                </div>
                            ))}
                        </div>

                        {/* CTA Buttons */}
                        <div className="flex flex-col sm:flex-row gap-4 pt-4">
                            <button className="bg-gradient-to-r from-joblumin-bright-coral to-joblumin-accent-yellow text-white px-6 py-3 rounded-lg font-semibold hover:transform hover:-translate-y-1 hover:shadow-2xl transition-all duration-300">
                                Post Jobs Free
                            </button>
                            <button
                                onClick={scrollToSuccessStories}
                                className="border-2 border-white/50 text-white px-6 py-3 rounded-xl font-semibold backdrop-blur-md hover:bg-white hover:text-joblumin-dark-navy hover:transform hover:-translate-y-1 transition-all duration-300"
                            >
                                View Success Stories
                            </button>
                        </div>


                    </div>

                    {/* Right Side - Signup Form */}
                    <div className="bg-white/95 backdrop-blur-xl rounded-2xl p-8 shadow-2xl border border-white/20 max-w-md mx-auto lg:mx-0">
                        {currentStep === 'signup' ? (
                            <>
                                {/* Signup Form Header */}
                                <div className="text-center mb-6">
                                    <h2 className="text-3xl font-bold text-joblumin-text-primary mb-2">Start Hiring Today</h2>
                                    <p className="text-joblumin-text-muted text-sm">Join hundreds of companies and get matched with your perfect candidates</p>
                                </div>

                                {/* Signup Form */}
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    {errors.submit && (
                                        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                                            {errors.submit}
                                        </div>
                                    )}

                                    {/* Name Fields */}
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-sm font-medium text-joblumin-text-secondary mb-1">
                                                First Name
                                            </label>
                                            <input
                                                type="text"
                                                name="firstName"
                                                value={formData.firstName}
                                                onChange={handleInputChange}
                                                className={`w-full px-3 py-3 border rounded-lg focus:outline-none focus:ring-3 transition-all duration-300 ${errors.firstName ? 'border-red-500 focus:border-red-500 focus:ring-red-500/10' : 'border-gray-300 focus:border-joblumin-primary-teal focus:ring-joblumin-primary-teal/10'
                                                    }`}
                                                placeholder="John"
                                                required
                                            />
                                            {errors.firstName && <span className="text-red-500 text-xs mt-1">{errors.firstName}</span>}
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-joblumin-text-secondary mb-1">
                                                Last Name
                                            </label>
                                            <input
                                                type="text"
                                                name="lastName"
                                                value={formData.lastName}
                                                onChange={handleInputChange}
                                                className={`w-full px-3 py-3 border rounded-lg focus:outline-none focus:ring-3 transition-all duration-300 ${errors.lastName ? 'border-red-500 focus:border-red-500 focus:ring-red-500/10' : 'border-gray-300 focus:border-joblumin-primary-teal focus:ring-joblumin-primary-teal/10'
                                                    }`}
                                                placeholder="Doe"
                                                required
                                            />
                                            {errors.lastName && <span className="text-red-500 text-xs mt-1">{errors.lastName}</span>}
                                        </div>
                                    </div>

                                    {/* Email Field */}
                                    <div>
                                        <label className="block text-sm font-medium text-joblumin-text-secondary mb-1">
                                            Work Email Address
                                        </label>
                                        <input
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleInputChange}
                                            className={`w-full px-3 py-3 border rounded-lg focus:outline-none focus:ring-3 transition-all duration-300 ${errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500/10' : 'border-gray-300 focus:border-joblumin-primary-teal focus:ring-joblumin-primary-teal/10'
                                                }`}
                                            placeholder="you@company.com"
                                            required
                                        />
                                        {errors.email && <span className="text-red-500 text-xs mt-1">{errors.email}</span>}
                                    </div>

                                    {/* Password Fields */}
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="relative">
                                            <label className="block text-sm font-medium text-joblumin-text-secondary mb-1">
                                                Password
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type={showPassword ? 'text' : 'password'}
                                                    name="password"
                                                    value={formData.password}
                                                    onChange={handleInputChange}
                                                    className={`w-full px-3 py-3 pr-10 border rounded-lg focus:outline-none focus:ring-3 transition-all duration-300 ${errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500/10' : 'border-gray-300 focus:border-joblumin-primary-teal focus:ring-joblumin-primary-teal/10'
                                                        }`}
                                                    placeholder="••••••••"
                                                    required
                                                />
                                                <button
                                                    type="button"
                                                    onClick={togglePasswordVisibility}
                                                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                                                >
                                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </button>
                                            </div>
                                            {errors.password && <span className="text-red-500 text-xs mt-1">{errors.password}</span>}
                                        </div>
                                        <div className="relative">
                                            <label className="block text-sm font-medium text-joblumin-text-secondary mb-1">
                                                Confirm Password
                                            </label>
                                            <div className="relative">
                                                <input
                                                    type={showConfirmPassword ? 'text' : 'password'}
                                                    name="confirmPassword"
                                                    value={formData.confirmPassword}
                                                    onChange={handleInputChange}
                                                    className={`w-full px-3 py-3 pr-10 border rounded-lg focus:outline-none focus:ring-3 transition-all duration-300 ${errors.confirmPassword ? 'border-red-500 focus:border-red-500 focus:ring-red-500/10' : 'border-gray-300 focus:border-joblumin-primary-teal focus:ring-joblumin-primary-teal/10'
                                                        }`}
                                                    placeholder="••••••••"
                                                    required
                                                />
                                                <button
                                                    type="button"
                                                    onClick={toggleConfirmPasswordVisibility}
                                                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                                                >
                                                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </button>
                                            </div>
                                            {errors.confirmPassword && <span className="text-red-500 text-xs mt-1">{errors.confirmPassword}</span>}
                                        </div>
                                    </div>

                                    {/* Verify Email Button */}
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full bg-gradient-to-r from-joblumin-bright-coral to-joblumin-accent-yellow text-white py-3 rounded-lg font-semibold hover:-translate-y-1 transition-all duration-300 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                                    >
                                        {loading ? 'Sending Code...' : 'Verify Email'}
                                    </button>

                                    {/* Divider */}
                                    <div className="flex items-center gap-4">
                                        <div className="flex-1 h-px bg-gray-200"></div>
                                        <span className="text-sm text-gray-500">or</span>
                                        <div className="flex-1 h-px bg-gray-200"></div>
                                    </div>

                                    {/* Google Signup */}
                                    <button
                                        type="button"
                                        onClick={handleGoogleSignup}
                                        className="w-full flex items-center justify-center gap-2 border border-gray-300 bg-white py-3 rounded-lg font-medium text-joblumin-text-secondary hover:bg-gray-50 hover:-translate-y-1 transition-all duration-300"
                                    >
                                        <FcGoogle className="w-5 h-5" />
                                        Continue with Google
                                    </button>

                                    {/* Terms */}
                                    <p className="text-xs text-joblumin-text-muted text-center leading-relaxed">
                                        By signing up, you agree to our{' '}
                                        <a href="/terms" className="text-joblumin-primary-teal hover:underline">Terms of Service</a>
                                        {' '}and{' '}
                                        <a href="/privacy-policy" className="text-joblumin-primary-teal hover:underline">Privacy Policy</a>
                                    </p>

                                    {/* Job Seeker Link */}
                                    <div className="text-center text-sm text-joblumin-text-secondary">
                                        <span className="font-semibold text-joblumin-text-primary">Are you a job seeker?</span>{' '}
                                        <a href="/for-candidates" className="text-joblumin-primary-teal font-medium hover:underline">
                                            Click here
                                        </a>
                                    </div>
                                </form>
                            </>
                        ) : (
                            <>
                                {/* OTP Form Header */}
                                <div className="text-center mb-6">
                                    <div className="flex items-center justify-center gap-2 mb-4">
                                        <Mail className="w-5 h-5 text-joblumin-primary-teal" />
                                        <h3 className="text-lg font-semibold text-joblumin-text-primary">Enter Verification Code</h3>
                                    </div>
                                    <p className="text-joblumin-text-muted text-sm">
                                        We sent a 6-digit code to <span className="font-medium">{formData.email}</span>
                                    </p>
                                </div>

                                <form onSubmit={handleVerifyOtp} className="space-y-6">
                                    {errors.otp && (
                                        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm text-center">
                                            {errors.otp}
                                        </div>
                                    )}

                                    {/* OTP Inputs */}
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
                                                className="w-12 h-12 text-center border-2 border-gray-300 rounded-lg text-lg font-semibold bg-white text-gray-800 focus:outline-none focus:border-joblumin-primary-teal focus:ring-2 focus:ring-joblumin-primary-teal/20 transition-all duration-300"
                                                placeholder="0"
                                            />
                                        ))}
                                    </div>

                                    {/* Create Account Button */}
                                    <button
                                        type="submit"
                                        disabled={loading || otpValues.join('').length !== 6}
                                        className="w-full bg-gradient-to-r from-joblumin-bright-coral to-joblumin-accent-yellow text-white py-3 rounded-lg font-semibold hover:-translate-y-1 transition-all duration-300 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                                    >
                                        {loading ? 'Creating Account...' : 'Create Employer Account'}
                                    </button>

                                    {/* Resend Code */}
                                    <div className="text-center">
                                        <p className="text-sm text-joblumin-text-muted">
                                            Didn't receive code?{' '}
                                            <button
                                                type="button"
                                                onClick={handleResendOtp}
                                                disabled={resendCooldown > 0 || loading}
                                                className="text-joblumin-bright-coral font-semibold hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
                                            </button>
                                        </p>
                                    </div>
                                </form>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}