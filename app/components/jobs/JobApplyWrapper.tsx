"use client";

import { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { JobListing } from '@/app/user/types/jobs';
import AutoApplyHandler from './AutoApplyHandler';
import ProfileCompletionModal from '@/components/ProfileCompletionModal';
import { ValidationErrorGroup } from '@/app/utils/profileValidationFormatter';

interface JobApplyWrapperProps {
  isOpen: boolean;
  onClose: () => void;
  job: JobListing;
  onApplicationSubmitted?: () => void;
}

export default function JobApplyWrapper({
  isOpen,
  onClose,
  job,
  onApplicationSubmitted
}: JobApplyWrapperProps) {
  const [isAutoApplyComplete, setIsAutoApplyComplete] = useState(false);
  const [applicationSuccessful, setApplicationSuccessful] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  
  // Profile completion modal state
  const [showProfileModal, setShowProfileModal] = useState(false);
  // Synchronous marker so the auto-apply complete callback can see a validation
  // failure before React flushes the hasFailed state update.
  const validationFailedRef = useRef(false);
  // When the phone-OTP verify modal is open (apply gate), the wrapper must not
  // auto-close — the OTP modal is rendered by AutoApplyHandler and unmounting
  // it mid-verification would kill the flow.
  const phoneOtpRef = useRef(false);
  const [validationData, setValidationData] = useState<{
    errorGroups: ValidationErrorGroup[];
    completionPercentage: number;
    totalErrors: number;
    criticalErrors: number;
    profileSlug: string;
  } | null>(null);
  
  // Reset state when modal is opened
  useEffect(() => {
    if (isOpen) {
      setIsAutoApplyComplete(false);
      setApplicationSuccessful(false);
      setHasFailed(false);
      setShowProfileModal(false);
      setValidationData(null);
      validationFailedRef.current = false;
      phoneOtpRef.current = false;
    }
  }, [isOpen]);
  
  // Listen for application events
  useEffect(() => {
    const handleApplicationSuccess = (event: CustomEvent) => {
      if (event.detail.jobId === job.id) {
        logger.debug('✅ JobApplyWrapper: Application successful for job:', job.id);
        setApplicationSuccessful(true);
        setIsAutoApplyComplete(true);
        // Clear any pending phone-OTP skip so future opens behave normally.
        phoneOtpRef.current = false;
        
        // Mark the job as applied locally only on success
        if (job && typeof job === 'object') {
          job.has_applied = true;
          (job as any).application_status = 'pending';
        }
        
        // Notify parent component
        if (onApplicationSubmitted) {
          onApplicationSubmitted();
        }
        
        onClose();
      }
    };
    
    const handleApplicationFailure = (event: CustomEvent) => {
      if (event.detail.jobId === job.id) {
        logger.debug('❌ JobApplyWrapper: Application failed for job:', job.id);
        setApplicationSuccessful(false);

        if (event.detail?.message) {
          console.error('[ApplyFailure] wrapper', { jobId: job.id, message: event.detail.message });
        }

        // If validation failed, the profile completion modal is already shown.
        // Skip the delayed close so the modal stays open.
        if (validationFailedRef.current) return;

        // Apply gate: when the phone is not WhatsApp-OTP-verified the failure
        // carries reason='phone_not_verified' and AutoApplyHandler opens the
        // shared PhoneOtpModal. Skip the delayed close so the OTP modal (which
        // lives inside AutoApplyHandler) is not unmounted mid-verification.
        if (event.detail?.reason === 'phone_not_verified') {
          phoneOtpRef.current = true;
          return;
        }

        // Apply gate: user dismissed the OTP modal without verifying — abort
        // and let the wrapper close normally.
        if (event.detail?.reason === 'phone_otp_dismissed') {
          phoneOtpRef.current = false;
          setTimeout(() => {
            setHasFailed(true);
            setIsAutoApplyComplete(true);
            onClose();
          }, 2500);
          return;
        }

        // If the phone-OTP verify modal is open (apply gate), skip the delayed
        // close so the modal stays open.
        if (phoneOtpRef.current) return;

        // Don't mark as applied on failure
        // The global manager already shows the failure toast - don't add a duplicate here
        // Close after a delay to allow the user to see the toast
        setTimeout(() => {
          setHasFailed(true);
          setIsAutoApplyComplete(true);
          onClose();
        }, 2500); // 2.5 second delay to let user read the toast
      }
    };

    const handleValidationFailure = (event: CustomEvent) => {
      if (event.detail.jobId === job.id) {
        logger.debug('📋 JobApplyWrapper: Validation failed, showing profile completion modal for job:', job.id);
        
        // Mark synchronously FIRST so handleAutoApplyComplete (called right after
        // this event) can see it before the hasFailed state update flushes.
        validationFailedRef.current = true;

        // Store validation data
        setValidationData({
          errorGroups: event.detail.errorGroups || [],
          completionPercentage: event.detail.completionPercentage || 0,
          totalErrors: event.detail.totalErrors || 0,
          criticalErrors: event.detail.criticalErrors || 0,
          profileSlug: event.detail.profileSlug || 'edit',
        });
        
        // Show profile completion modal
        setShowProfileModal(true);
        
        // Mark as failed
        setHasFailed(true);
      }
    };
    
    // Add event listeners
    window.addEventListener('jobApplicationSubmitted', handleApplicationSuccess as EventListener);
    window.addEventListener('jobApplicationFailed', handleApplicationFailure as EventListener);
    window.addEventListener('jobApplicationValidationFailed', handleValidationFailure as EventListener);
    
    // Cleanup
    return () => {
      window.removeEventListener('jobApplicationSubmitted', handleApplicationSuccess as EventListener);
      window.removeEventListener('jobApplicationFailed', handleApplicationFailure as EventListener);
      window.removeEventListener('jobApplicationValidationFailed', handleValidationFailure as EventListener);
    };
  }, [job.id, onApplicationSubmitted, onClose]);
  
  // When auto-apply completes (this should only be called for generic completion)
  const handleAutoApplyComplete = () => {
    logger.debug('✅ JobApplyWrapper: Generic application complete for job:', job.id);
    // Only close if it hasn't failed via events (state OR synchronous ref)
    if (!hasFailed && !validationFailedRef.current) {
      setIsAutoApplyComplete(true);
      onClose();
    }
  };

  const handleProfileModalClose = () => {
    setShowProfileModal(false);
    // Also close the main wrapper after profile modal closes
    onClose();
  };
  
  if (!isOpen) {
    return null;
  }

  // Show profile completion modal if validation failed
  if (showProfileModal && validationData) {
    return (
      <ProfileCompletionModal
        isOpen={showProfileModal}
        onClose={handleProfileModalClose}
        errorGroups={validationData.errorGroups}
        completionPercentage={validationData.completionPercentage}
        profileSlug={validationData.profileSlug}
        totalErrors={validationData.totalErrors}
        criticalErrors={validationData.criticalErrors}
      />
    );
  }

  // Always use AutoApplyHandler for one-click experience
  // No fallback to JobApplicationModal
  if (!isAutoApplyComplete) {
    return (
      <AutoApplyHandler
        job={job}
        onComplete={handleAutoApplyComplete}
        onShowApplicationForm={handleAutoApplyComplete} // 🔧 Changed: No longer shows form, just completes
      />
    );
  }

  // This will only render when auto-apply has completed and the modal has closed
  return null;
}
