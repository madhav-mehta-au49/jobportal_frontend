'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { X, Bell, CheckCircle, Plus, Briefcase } from 'lucide-react';
import { JobService } from '@/app/services/jobs/jobService';
import { toast } from 'react-hot-toast';
import { trackMetaSubscribe } from '@/app/lib/analytics';

interface SimpleJobAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
}

export const SimpleJobAlertModal: React.FC<SimpleJobAlertModalProps> = ({
  isOpen,
  onClose,
  className = ''
}) => {
  const [email, setEmail] = useState('');
  const [keywords, setKeywords] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Create a general job alert with optional keywords
      const alertData = keywords.trim() ? { keywords: keywords.trim() } : {};
      await JobService.createJobAlert(email, undefined, alertData);
      trackMetaSubscribe({ content_name: 'job_alert_general', value: 0 });
      
      setIsSuccess(true);
      toast.success('Job alert created successfully! You\'ll receive notifications for new job opportunities.');
      
      // Reset form after short delay
      setTimeout(() => {
        handleClose();
      }, 2000);
      
    } catch (error: any) {
      logger.error('Error creating job alert:', error);
      const errorMessage = error.response?.data?.message || 'Failed to create job alert. Please try again.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle modal close
  const handleClose = () => {
    setEmail('');
    setKeywords('');
    setError(null);
    setIsSuccess(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className={`bg-white rounded-lg shadow-xl max-w-md w-full ${className}`}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center">
              <Bell className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Create Job Alert</h2>
              <p className="text-sm text-gray-600">Get notified for similar job opportunities</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Success State */}
        {isSuccess && (
          <div className="p-6 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Job Alert Created!</h3>
            <p className="text-gray-600 mb-4">
              We'll notify you when similar jobs are posted.
            </p>
            <p className="text-sm text-gray-500">
              Check your email for confirmation.
            </p>
          </div>
        )}

        {/* Form */}
        {!isSuccess && (
          <div className="p-6">
            <div className="mb-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <div className="flex items-start gap-3">
                  <Bell className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-blue-900 mb-1">Smart Job Alerts</h4>
                    <p className="text-sm text-blue-700">
                      We'll notify you when jobs are posted that match similar criteria to the jobs you're browsing, 
                      including same categories, experience levels, locations, and required skills.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(null);
                  }}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                    error ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="your.email@example.com"
                  required
                />
              </div>

              {/* Keywords Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Job Keywords (Optional)
                </label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="e.g., React, JavaScript, Full Stack Developer"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Leave empty to get alerts for all new jobs, or add keywords to filter specific job types
                </p>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              {/* Form Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                  disabled={isLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading || !email.trim()}
                  className="flex-1 px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      Create Alert
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default SimpleJobAlertModal;