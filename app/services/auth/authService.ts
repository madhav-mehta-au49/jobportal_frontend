/**
 * Authentication Service
 * 
 * Handles all authentication-related API calls using the centralized 
 * apiClient with proper error handling interceptors.
 * 
 * Used by AuthContext and other components for auth operations.
 */

import { api } from '@/app/services/api';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
  email_verified_at: string | null;
  must_change_password?: boolean;
  phone?: string | null;
  phone_verified_at?: string | null;
  profile?: {
    id: number;
    full_name: string;
    phone: string;
  };
  company?: {
    id: number;
    name: string;
    status: string;
  };
}

export interface AuthResponse {
  status: string;
  user?: AuthUser;
  data?: AuthUser;
  message?: string;
}

/**
 * Get current authenticated user from backend
 * Uses httpOnly cookies for authentication
 */
export const getCurrentUser = async (): Promise<AuthResponse> => {
  const response = await api.get('/user');
  return response.data;
};

/**
 * Logout current user
 * Clears httpOnly cookies on backend
 */
export const logoutUser = async (): Promise<void> => {
  await api.post('/logout');
};

/**
 * Login with email and password
 */
export const loginUser = async (credentials: {
  email: string;
  password: string;
  remember?: boolean;
}): Promise<AuthResponse> => {
  const response = await api.post('/auth/login', credentials);
  return response.data;
};

/**
 * Register new user
 */
export const registerUser = async (userData: {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  role?: string;
}): Promise<AuthResponse> => {
  const response = await api.post('/auth/register', userData);
  return response.data;
};

/**
 * Send OTP for registration
 */
export const sendRegistrationOtp = async (userData: {
  name: string;
  email: string;
  role: string;
}): Promise<AuthResponse> => {
  const response = await api.post('/auth/send-registration-otp', userData);
  return response.data;
};

/**
 * Verify OTP and complete registration
 */
export const verifyOtp = async (otpData: {
  email: string;
  otp: string;
  password: string;
  password_confirmation: string;
  name: string;
  role: string;
}): Promise<AuthResponse> => {
  const response = await api.post('/auth/verify-otp', otpData);
  return response.data;
};

/**
 * Send password reset link
 */
export const sendPasswordResetLink = async (email: string): Promise<AuthResponse> => {
  const response = await api.post('/auth/password/email', { email });
  return response.data;
};

/**
 * Reset password with token
 */
export const resetPassword = async (resetData: {
  email: string;
  password: string;
  password_confirmation: string;
  token: string;
}): Promise<AuthResponse> => {
  const response = await api.post('/auth/password/reset', resetData);
  return response.data;
};

/**
 * Send OTP to phone via WhatsApp for phone-based authentication
 */
export const sendPhoneOtp = async (
  phone: string,
  whatsappConsent = false
): Promise<AuthResponse> => {
  const response = await api.post('/auth/phone/send-otp', {
    phone,
    whatsapp_consent: whatsappConsent,
  });
  return response.data;
};

/**
 * Verify phone OTP and create-or-login user
 */
export const verifyPhoneOtp = async (phone: string, otp: string): Promise<AuthResponse> => {
  const response = await api.post('/auth/phone/verify-otp', { phone, otp });
  return response.data;
};

/**
 * Update the authenticated user's own profile (name/email/phone).
 */
export const updateUserProfile = async (userData: {
  name?: string;
  email?: string;
  phone?: string;
}): Promise<AuthResponse> => {
  const response = await api.put('/user/profile', userData);
  return response.data;
};

export default {
  getCurrentUser,
  logoutUser,
  loginUser,
  registerUser,
  sendRegistrationOtp,
  verifyOtp,
  sendPasswordResetLink,
  resetPassword,
  sendPhoneOtp,
  verifyPhoneOtp,
  updateUserProfile,
};