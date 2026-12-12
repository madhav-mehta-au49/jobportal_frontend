"use client";

import { useState } from "react";
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const { trackEvent } = useAnalytics();
  
  // Use page tracking hook
  usePageTracking();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    
    // Track password reset attempt
    trackEvent('password_reset_attempt', {
      email_domain: email.split('@')[1] || 'unknown'
    });
    
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({ email }),
      });
      if (response.ok) {
        // Track successful password reset request
        trackEvent('password_reset_success', {
          email_domain: email.split('@')[1] || 'unknown'
        });
        
        setSuccess("If your email exists in our system, you will receive a password reset link shortly.");
        setSubmitted(true);
      } else {
        const data = await response.json();
        
        // Track password reset failure
        trackEvent('password_reset_failed', {
          email_domain: email.split('@')[1] || 'unknown',
          error_type: 'server_error',
          error_message: (data as any).message || 'Failed to send reset email'
        });
        
        setError((data as any).message || "Failed to send reset email. Please try again.");
      }
    } catch (err) {
      // Track network/client error
      trackEvent('password_reset_failed', {
        email_domain: email.split('@')[1] || 'unknown',
        error_type: 'network_error',
        error_message: err instanceof Error ? err.message : 'Unknown network error'
      });
      
      setError("Failed to send reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-8">
        <h2 className="text-2xl font-bold text-teal-600 mb-4">Forgot Password</h2>
        {success ? (
          <div className="text-green-600 mb-4">{success}</div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block font-medium">Email</label>
              <input
                type="email"
                className="w-full mt-1 p-2 border rounded-lg focus:ring-teal-500 focus:border-teal-500"
                placeholder="Enter your email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
            {error && <div className="text-red-500 text-sm">{error}</div>}
            <button
              type="submit"
              className="w-full bg-teal-500 text-white p-3 rounded-lg font-bold hover:bg-teal-600 transition"
              disabled={loading}
            >
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
