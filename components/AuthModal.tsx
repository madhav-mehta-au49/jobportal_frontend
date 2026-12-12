import React, { useState, useRef, useEffect } from 'react';
import { FiX } from 'react-icons/fi';
import { logger } from '@/app/lib/logger';
import { Eye, EyeOff, Mail } from 'lucide-react';
import { trackMetaCompleteRegistration } from '@/app/lib/analytics';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { FcGoogle } from 'react-icons/fc';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: 'login' | 'signup';
  redirectUrl?: string;
  onAuthSuccess?: () => void;
}

export default function AuthModal({
  isOpen,
  onClose,
  defaultMode = 'login',
  redirectUrl,
  onAuthSuccess
}: AuthModalProps) {
  const router = useRouter();
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // State management
  const [mode, setMode] = useState<'login' | 'signup'>(defaultMode);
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
    confirmPassword: '',
    role: 'employer' as 'employer' | 'candidate'
  });

  // Resend cooldown effect
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  // Form input handler
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Validation
  const validateSignupForm = () => {
    const newErrors: { [key: string]: string } = {};
    
    if (!formData.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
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

  // Send verification code
  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateSignupForm()) return;

    setLoading(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/auth/send-signup-otp`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          firstName: formData.firstName,
          lastName: formData.lastName
        })
      });

      if (!response.ok) {
        const errorData = await response.json() as { message?: string };
        throw new Error(errorData.message || 'Failed to send verification code');
      }

      setShowOtp(true);
      setResendCooldown(60);
      toast.success('Verification code sent to your email!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to send code');
    } finally {
      setLoading(false);
    }
  };

  // Handle login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password) {
      toast.error('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password
        })
      });

      if (!response.ok) {
        const errorData = await response.json() as { message?: string };
        throw new Error(errorData.message || 'Login failed');
      }

      const result = await response.json() as { success?: boolean; data?: any; token?: string; user?: any };
      
      // Handle different response formats
      const data = result.data || result;
      const user = result.user || data.user || data;
      
      // SECURITY: Backend sets httpOnly cookie (auth_token)
      // Frontend only stores UI state (NO tokens in localStorage)
      const { storeUserAuth } = await import('@/app/utils/auth');
      storeUserAuth({
        id: user.id,
        name: user.name,
        role: user.role
      });
      
      toast.success('Logged in successfully!');
      onClose();
      
      // Redirect based on user role or provided redirectUrl
      if (onAuthSuccess) {
        onAuthSuccess();
      } else {
        // Determine redirect URL
        const targetUrl = redirectUrl && redirectUrl !== '/login' 
          ? redirectUrl 
          : (user.role === 'employer' ? '/companies/dashboard' : user.role === 'teacher' ? '/teacher' : '/');
        
        // Use window.location for hard redirect to ensure cookie is properly recognized
        // This prevents middleware from redirecting back due to timing issues
        window.location.href = targetUrl;
      }
    } catch (error: any) {
      toast.error(error.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  // OTP handling
  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return;
    if (!/^\d*$/.test(value)) return;

    const newOtpValues = [...otpValues];
    newOtpValues[index] = value;
    setOtpValues(newOtpValues);

    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  // Create account with OTP
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const otp = otpValues.join('');

    if (otp.length !== 6) {
      toast.error('Please enter complete verification code');
      return;
    }

    setLoading(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      // Step 1: Verify OTP first
      const verifyResponse = await fetch(`${API_URL}/auth/verify-signup-otp`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          otp: otp
        })
      });

      if (!verifyResponse.ok) {
        const verifyData = await verifyResponse.json() as { message?: string };
        throw new Error(verifyData.message || 'Invalid or expired OTP');
      }

      // Step 2: Register user
      const registerResponse = await fetch(`${API_URL}/register`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${formData.firstName} ${formData.lastName}`,
          email: formData.email,
          password: formData.password,
          password_confirmation: formData.confirmPassword,
          role: formData.role
        })
      });

      if (!registerResponse.ok) {
        const registerData = await registerResponse.json() as { message?: string };
        throw new Error(registerData.message || 'Registration failed');
      }

      const result = await registerResponse.json() as { success?: boolean; data?: any; token?: string; user?: any };
      
      // Handle different response formats
      const data = result.data || result;
      const user = result.user || data.user || data;
      
      // SECURITY: Backend sets httpOnly cookie (auth_token)
      // Frontend only stores UI state (NO tokens in localStorage)
      const { storeUserAuth } = await import('@/app/utils/auth');
      storeUserAuth({
        id: user.id,
        name: user.name || `${formData.firstName} ${formData.lastName}`,
        role: formData.role
      });

      toast.success('Account created successfully!');
      trackMetaCompleteRegistration({
        content_name: formData.role === 'employer' ? 'HR Employer Signup' : 'Candidate Signup',
        status: 'completed'
      });
      onClose();
      
      // Redirect based on user role or provided redirectUrl
      if (onAuthSuccess) {
        onAuthSuccess();
      } else if (redirectUrl && redirectUrl !== '/login') {
        // Use the provided redirect URL if it's not the login page
        setTimeout(() => router.push(redirectUrl), 100);
      } else {
        // Redirect to appropriate dashboard based on role
        const targetUrl = formData.role === 'employer' ? '/companies/dashboard' : '/';
        setTimeout(() => window.location.href = targetUrl, 100);
      }
    } catch (error: any) {
      toast.error(error.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;

    setLoading(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/auth/resend-signup-otp`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email
        })
      });

      if (!response.ok) {
        throw new Error('Failed to resend code');
      }

      setResendCooldown(60);
      setOtpValues(Array(6).fill(''));
      toast.success('Verification code resent!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to resend code');
    } finally {
      setLoading(false);
    }
  };

  // Google OAuth
  const handleGoogleAuth = () => {
    // OAuth routes are in web.php, not api.php, so don't use /api prefix
    const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:8000';

    // Create state with role and redirect URL
    const state = {
      role: mode === 'signup' ? formData.role : 'employer', // Default to employer for login
      redirect: redirectUrl || window.location.pathname,
      mode: mode // Store whether this was login or signup
    };
    const encodedState = btoa(JSON.stringify(state));

    // Use correct OAuth URL structure (no /api prefix)
    logger.debug('🔍 AuthModal Google OAuth redirect:', {
      url: `${BASE_URL}/auth/google?state=${encodedState}`,
      state: state,
      encodedState: encodedState,
      mode: mode,
      role: formData.role
    });

    // Redirect to Google OAuth
    window.location.href = `${BASE_URL}/auth/google?state=${encodedState}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[95vh] overflow-y-auto border border-gray-100">
        {/* Header with gradient */}
        <div className="bg-gradient-to-r from-joblumin-primary-teal via-joblumin-bright-coral to-joblumin-accent-yellow p-6 rounded-t-2xl relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
          >
            <FiX className="text-xl" />
          </button>
          <h2 className="text-2xl font-bold text-white">
            {mode === 'login' ? 'Welcome Back!' : 'Create Your Account'}
          </h2>
          <p className="text-white/90 mt-1">
            {mode === 'login' ? 'Sign in to continue' : 'Join Joblumin today'}
          </p>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Mode Toggle */}
          <div className="flex gap-2 mb-6">
            <button
              onClick={() => { setMode('login'); setShowOtp(false); }}
              className={`flex-1 py-2.5 px-4 rounded-xl font-semibold transition-all ${
                mode === 'login'
                  ? 'bg-joblumin-primary-teal text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Login
            </button>
            <button
              onClick={() => { setMode('signup'); setShowOtp(false); }}
              className={`flex-1 py-2.5 px-4 rounded-xl font-semibold transition-all ${
                mode === 'signup'
                  ? 'bg-joblumin-primary-teal text-white shadow-md'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Sign Up
            </button>
          </div>

          {/* Login Form */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="your@email.com"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-joblumin-primary-teal focus:ring-4 focus:ring-joblumin-primary-teal/20 transition-all outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="Enter your password"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-joblumin-primary-teal focus:ring-4 focus:ring-joblumin-primary-teal/20 transition-all outline-none pr-12"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-joblumin-primary-teal to-joblumin-bright-coral text-white font-semibold py-3 px-6 rounded-xl hover:shadow-lg transform hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white text-gray-500">Or continue with</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoogleAuth}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 border-2 border-gray-200 rounded-xl hover:bg-gray-50 transition-all font-semibold text-gray-700"
              >
                <FcGoogle className="text-2xl" />
                Continue with Google
              </button>
            </form>
          )}

          {/* Signup Form */}
          {mode === 'signup' && !showOtp && (
            <form onSubmit={handleSendCode} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">I am a</label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-joblumin-primary-teal focus:ring-4 focus:ring-joblumin-primary-teal/20 transition-all outline-none bg-white"
                >
                  <option value="employer">Employer - Hiring talent</option>
                  <option value="candidate">Job Seeker - Looking for opportunities</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">First Name</label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    placeholder="John"
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:border-joblumin-primary-teal focus:ring-4 focus:ring-joblumin-primary-teal/20 transition-all outline-none ${
                      errors.firstName ? 'border-red-300' : 'border-gray-200'
                    }`}
                    required
                  />
                  {errors.firstName && <p className="text-red-500 text-xs mt-1">{errors.firstName}</p>}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Last Name</label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    placeholder="Doe"
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:border-joblumin-primary-teal focus:ring-4 focus:ring-joblumin-primary-teal/20 transition-all outline-none ${
                      errors.lastName ? 'border-red-300' : 'border-gray-200'
                    }`}
                    required
                  />
                  {errors.lastName && <p className="text-red-500 text-xs mt-1">{errors.lastName}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="your@email.com"
                  className={`w-full px-4 py-3 border-2 rounded-xl focus:border-joblumin-primary-teal focus:ring-4 focus:ring-joblumin-primary-teal/20 transition-all outline-none ${
                    errors.email ? 'border-red-300' : 'border-gray-200'
                  }`}
                  required
                />
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="Min. 8 characters"
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:border-joblumin-primary-teal focus:ring-4 focus:ring-joblumin-primary-teal/20 transition-all outline-none pr-12 ${
                      errors.password ? 'border-red-300' : 'border-gray-200'
                    }`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Confirm Password</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    placeholder="Re-enter password"
                    className={`w-full px-4 py-3 border-2 rounded-xl focus:border-joblumin-primary-teal focus:ring-4 focus:ring-joblumin-primary-teal/20 transition-all outline-none pr-12 ${
                      errors.confirmPassword ? 'border-red-300' : 'border-gray-200'
                    }`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-joblumin-primary-teal to-joblumin-bright-coral text-white font-semibold py-3 px-6 rounded-xl hover:shadow-lg transform hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Sending Code...' : 'Send Verification Code'}
              </button>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white text-gray-500">Or continue with</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoogleAuth}
                className="w-full flex items-center justify-center gap-3 px-4 py-3 border-2 border-gray-200 rounded-xl hover:bg-gray-50 transition-all font-semibold text-gray-700"
              >
                <FcGoogle className="text-2xl" />
                Continue with Google
              </button>
            </form>
          )}

          {/* OTP Verification */}
          {mode === 'signup' && showOtp && (
            <form onSubmit={handleCreateAccount} className="space-y-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-joblumin-primary-teal/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Mail className="text-joblumin-primary-teal" size={32} />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Verify Your Email</h3>
                <p className="text-gray-600 text-sm">
                  We've sent a 6-digit code to <span className="font-semibold">{formData.email}</span>
                </p>
              </div>

              <div className="flex gap-2 justify-center">
                {otpValues.map((value, index) => (
                  <input
                    key={index}
                    ref={(el) => { otpInputRefs.current[index] = el; }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={value}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    className="w-12 h-14 text-center text-2xl font-bold border-2 border-gray-200 rounded-xl focus:border-joblumin-primary-teal focus:ring-4 focus:ring-joblumin-primary-teal/20 transition-all outline-none"
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-joblumin-primary-teal to-joblumin-bright-coral text-white font-semibold py-3 px-6 rounded-xl hover:shadow-lg transform hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0 || loading}
                  className="text-sm text-joblumin-primary-teal hover:underline disabled:text-gray-400 disabled:no-underline disabled:cursor-not-allowed"
                >
                  {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : 'Resend verification code'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
