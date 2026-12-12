'use client';

import React, { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { createPortal } from 'react-dom';
import { FiMail, FiClock, FiCheck, FiAlertCircle } from 'react-icons/fi';

interface EmailVerificationProps {
  email: string;
  onVerificationSuccess: () => void;
  onCancel: () => void;
  isVisible: boolean;
}

interface OtpResponse {
  status: string;
  message?: string;
  otp?: string;
  email_error?: string;
  expires_in?: number;
  new_email?: string;
}

const EmailVerification: React.FC<EmailVerificationProps> = ({
  email,
  onVerificationSuccess,
  onCancel,
  isVisible
}) => {
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [mounted, setMounted] = useState(false);

  // Refs for better modal handling
  const otpInputRef = useRef<HTMLInputElement>(null);

  // Ensure we're mounted on client side
  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset state when component becomes visible
  useEffect(() => {
    if (isVisible) {
      setOtp('');
      setError('');
      setSuccess(false);
      
      // Prevent body scroll and scroll to top when modal opens
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
      window.scrollTo(0, 0);
      
      sendOtp(); // Automatically send OTP when component becomes visible
      
      // Auto-focus OTP input after a short delay
      setTimeout(() => {
        if (otpInputRef.current) {
          otpInputRef.current.focus();
        }
      }, 100);
    } else {
      // Restore body scroll when modal closes
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
    }

    // Cleanup function to restore scroll when component unmounts
    return () => {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
    };
  }, [isVisible, email]); // eslint-disable-line react-hooks/exhaustive-deps

  // Countdown timer for resend cooldown
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => {
        setResendCooldown(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  // Handle escape key to close modal
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isVisible) {
        onCancel();
      }
    };

    if (isVisible) {
      document.addEventListener('keydown', handleEscape);
      return () => {
        document.removeEventListener('keydown', handleEscape);
      };
    }
  }, [isVisible, onCancel]);

  const sendOtp = async () => {
    setIsLoading(true);
    setError('');

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      logger.debug('📧 EmailVerification: Sending OTP to:', email);
      logger.debug('📧 EmailVerification: API URL:', `${API_URL}/auth/send-email-change-otp`);
      
      const response = await fetch(`${API_URL}/auth/send-email-change-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include', // Include httpOnly cookies
        body: JSON.stringify({ new_email: email })
      });

      const result = await response.json() as OtpResponse;
      
      logger.debug('📧 EmailVerification: Send OTP response status:', response.status);
      logger.debug('📧 EmailVerification: Send OTP response:', result);
      
      if (response.ok) {
        setResendCooldown(60); // 60 seconds cooldown
      } else {
        logger.debug('❌ EmailVerification: Send OTP failed with status:', response.status);
        setError(result.message || 'Failed to send OTP');
      }
    } catch (error) {
      logger.error('Send OTP error:', error);
      setError('Failed to send OTP. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const verifyOtp = async () => {
    if (!otp.trim()) {
      setError('Please enter the OTP');
      return;
    }

    if (otp.length !== 6) {
      setError('OTP must be 6 digits');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      logger.debug('🔑 EmailVerification: Verifying OTP for email:', email);
      logger.debug('🔑 EmailVerification: OTP:', otp);
      
      const response = await fetch(`${API_URL}/auth/verify-email-change-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include', // Include httpOnly cookies
        body: JSON.stringify({ 
          email: email,  // Backend expects 'email' for verification, not 'new_email'
          otp: otp 
        })
      });

      const result = await response.json() as OtpResponse;
      
      logger.debug('🔑 EmailVerification: Verify OTP response status:', response.status);
      logger.debug('🔑 EmailVerification: Verify OTP response:', result);
      
      if (response.ok) {
        setSuccess(true);
        
        // Show success message if email was updated
        if (result.new_email) {
          logger.debug('✅ Email successfully updated to:', result.new_email);
        }
        
        setTimeout(() => {
          onVerificationSuccess();
        }, 1500);
      } else {
        setError(result.message || 'Invalid OTP');
      }
    } catch (error) {
      logger.error('Verify OTP error:', error);
      setError('Failed to verify OTP. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const resendOtp = async () => {
    if (resendCooldown > 0) return;
    await sendOtp();
  };

  if (!isVisible || !mounted) return null;

  const modalContent = (
    <>
      {success ? (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4"
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
        >
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-2xl">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center w-12 h-12 rounded-full bg-green-100 mb-4">
                <FiCheck className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Email Updated Successfully!</h3>
              <p className="text-sm text-gray-600">
                Your email has been verified and updated. You can now sign in with your new email address.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999] p-4"
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
          onClick={(e) => {
            // Close modal if clicking on backdrop
            if (e.target === e.currentTarget) {
              onCancel();
            }
          }}
        >
          <div 
            className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-2xl transform transition-all"
            onClick={(e) => e.stopPropagation()} // Prevent closing when clicking on modal content
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">Verify Email Change</h3>
              <button
                onClick={onCancel}
                className="text-gray-400 hover:text-gray-600 text-xl leading-none"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center text-blue-600">
                <FiMail className="w-4 h-4 mr-2" />
                <span className="text-sm">
                  We sent a 6-digit code to <strong>{email}</strong>
                </span>
              </div>

              <div className="space-y-2">
                <label htmlFor="otp" className="block text-sm font-medium text-gray-700">
                  Enter 6-digit code
                </label>
                <div className="flex space-x-2">
                  <input
                    ref={otpInputRef}
                    type="text"
                    id="otp"
                    value={otp}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, ''); // Only allow digits
                      setOtp(value);
                      setError(''); // Clear error when user types
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && otp.length === 6 && !isLoading) {
                        verifyOtp();
                      }
                    }}
                    className={`flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-center font-mono text-lg ${
                      error ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="000000"
                    maxLength={6}
                    disabled={isLoading}
                    autoComplete="one-time-code"
                  />
                  <button
                    onClick={verifyOtp}
                    disabled={isLoading || otp.length !== 6}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading ? 'Verifying...' : 'Verify'}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-center text-red-600 text-sm">
                  <FiAlertCircle className="w-4 h-4 mr-2" />
                  {error}
                </div>
              )}

              <div className="flex justify-between items-center text-sm text-gray-600">
                <div className="flex items-center">
                  <FiClock className="w-3 h-3 mr-1" />
                  Code expires in 10 minutes
                </div>
                {resendCooldown > 0 ? (
                  <span>Resend in {resendCooldown}s</span>
                ) : (
                  <button
                    onClick={resendOtp}
                    disabled={isLoading}
                    className="text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Resend Code
                  </button>
                )}
              </div>

              <div className="pt-2 border-t">
                <button
                  onClick={onCancel}
                  className="w-full px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );

  // Use portal to render modal at document root level
  return createPortal(modalContent, document.body);
};

export default EmailVerification;
