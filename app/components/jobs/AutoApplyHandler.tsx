"use client";

import { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { getCurrentUserCandidateProfile } from '@/app/services/candidate/candidateApi';
import { JobApplicationService, checkApplicationStatus } from '@/app/services/jobs/jobApplicationService';
import { JobListing } from '@/app/user/types/jobs';
import { useRouter } from 'next/navigation';
import { useToast } from '@/app/components/Toast';
import { toastDeduplicator, toastIds, globalToastHandler } from '@/app/utils/toastDeduplicator';
import { safeJobApplication } from '@/app/utils/globalApplicationManager';
import { useAuth } from '@/app/contexts/AuthContext';
import { processValidationErrors, calculateCompletionPercentage } from '@/app/utils/profileValidationFormatter';
import PhoneOtpModal from '@/app/components/PhoneOtpModal';
import { trackMetaSubmitApplication } from '@/app/lib/analytics';

interface AutoApplyHandlerProps {
  job: JobListing;
  onComplete: () => void;
  onShowApplicationForm: () => void;
}

export default function AutoApplyHandler({
  job,
  onComplete,
  onShowApplicationForm
}: AutoApplyHandlerProps) {
  const [isApplying, setIsApplying] = useState(false);
  const [hasProcessed, setHasProcessed] = useState(false); // Add guard to prevent multiple executions
  const [applicationCompleted, setApplicationCompleted] = useState(false); // Flag for completed applications
  // Opens the shared PhoneOtpModal in verify-existing mode when the backend
  // requires WhatsApp OTP verification of the candidate's phone before applying.
  const [phoneOtpOpen, setPhoneOtpOpen] = useState(false);
  // True once the phone has been verified, so closing the modal afterwards is
  // a programmatic close, not a user dismissal (which should abort the apply).
  const phoneVerifiedRef = useRef(false);
  // Bumped after a successful phone verification so the apply flow re-runs.
  const [retryToken, setRetryToken] = useState(0);
  // Latest fetched profile, read on retry after OTP verification so the
  // effect re-run does not depend on a stale closure of checkProfileAndApply.
  const profileRef = useRef<any>(null);
  const router = useRouter();
  const { addToast } = useToast();
  const { isAuthenticated, user, isLoading, login, checkAuth } = useAuth(); // Use AuthContext instead of localStorage

  // Create unique component ID for debugging
  const componentId = useRef(`AutoApplyHandler-${job.id}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);

  // Debug: Track component creation
  logger.debug('🏗️ AutoApplyHandler: Component created for job:', job.id, 'ID:', componentId.current, 'at', new Date().toISOString());

  const checkProfileAndApply = async () => {
    // Wait for auth to load before processing
    if (isLoading) {
      logger.debug('⏳ AutoApplyHandler: Waiting for auth to load...');
      return;
    }

    // First, try to start processing with the global application manager
    if (!safeJobApplication.attempt(job.id, 'auto-apply-handler', addToast)) {
      logger.debug('🚫 AutoApplyHandler: GlobalApplicationManager blocked execution for job:', job.id);
      return;
    }

    // Prevent multiple executions
    if (hasProcessed || isApplying || applicationCompleted) {
      logger.debug('🛑 AutoApplyHandler: Already processing/completed application, skipping...', {
        hasProcessed,
        isApplying,
        applicationCompleted,
        jobId: job.id
      });
      safeJobApplication.failed(job.id); // Mark as failed in global manager
      return;
    }

    logger.debug('🚀 AutoApplyHandler: Starting profile check and apply process for job:', job.id);

    try {
      // Check if user is authenticated using AuthContext
      if (!isAuthenticated) {
        logger.debug('User not authenticated, redirecting to login');
        const returnUrl = encodeURIComponent(window.location.pathname + `?apply=true`);

        // Use deduplication for auth required toast
        const authToastId = toastIds.authenticationRequired(job.id);
        if (!toastDeduplicator.isActive(authToastId)) {
          toastDeduplicator.markActive(authToastId, 4000);

          // Emit failure event before redirecting
          const failEvent = new CustomEvent('jobApplicationFailed', {
            detail: { jobId: job.id }
          });
          window.dispatchEvent(failEvent);

          router.push(`/login?redirect=${returnUrl}`);
        }
        return;
      }

      // Check user role from AuthContext
      const userRole = user?.role;

      // Check user role - only candidates can apply
      if (userRole !== 'candidate') {
        logger.debug('User is not a candidate, cannot apply');

        // Emit failure event
        const failEvent = new CustomEvent('jobApplicationFailed', {
          detail: { jobId: job.id }
        });
        window.dispatchEvent(failEvent);

        if (userRole === 'employer') {
          addToast({
            type: 'error',
            title: 'Cannot Apply',
            message: 'Employers cannot apply for jobs. This feature is only available for job seekers.',
            duration: 4000
          });
        } else {
          addToast({
            type: 'error',
            title: 'Authentication Required',
            message: 'Please log in as a job seeker to apply for jobs.',
            duration: 4000
          });
          router.push('/login?message=Please log in as a job seeker to apply for jobs');
        }
        // Don't call onComplete() here for role failures - let JobApplyWrapper handle the timing
        // Reset processed state so user can try again
        setHasProcessed(false);
        return;
      }

      // Try to fetch candidate profile with better error handling EARLY - before any state changes
      let profileResponse;
      try {
        profileResponse = await getCurrentUserCandidateProfile();
      } catch (profileError: any) {
        logger.error('❌ Profile fetch failed:', profileError.response?.status || profileError.message);

        // Handle specific 404 error - candidate profile doesn't exist
        if (profileError.response?.status === 404 || profileError.message?.includes('404')) {
          logger.debug('Candidate profile not found (404), redirecting to profile creation');

          // Emit failure event
          const failEvent = new CustomEvent('jobApplicationFailed', {
            detail: { jobId: job.id }
          });
          window.dispatchEvent(failEvent);

          // Use deduplication for profile required toast
          const profileToastId = toastIds.profileRequired(job.id);
          if (!toastDeduplicator.isActive(profileToastId)) {
            toastDeduplicator.markActive(profileToastId, 4000);

            addToast({
              type: 'error',
              title: 'Profile Required',
              message: 'Please create your profile first to apply for jobs.',
              duration: 4000
            });
          }

          router.push('/user/candidate/create?returnTo=' + encodeURIComponent(window.location.pathname));
          setHasProcessed(false); // Reset so user can try again after creating profile
          return;
        }

        // For other errors, show error message and guidance
        logger.error('Failed to retrieve profile:', profileError);

        // Emit failure event
        const failEvent = new CustomEvent('jobApplicationFailed', {
          detail: { jobId: job.id }
        });
        window.dispatchEvent(failEvent);

        // NO silent errors: surface the actual backend message when available.
        addToast({
          type: 'error',
          title: 'Profile Error',
          message: profileError?.response?.data?.message || profileError?.response?.data?.error || profileError?.message || 'Failed to retrieve your profile. Please try again later or contact support if the issue persists.',
          duration: 5000
        });
        // Don't call onComplete() here for profile errors - let JobApplyWrapper handle the timing
        setHasProcessed(false); // Reset so user can try again
        return;
      }

      // Check if profile response is valid
      if (!profileResponse || !profileResponse.candidate) {
        logger.debug('No candidate profile found in response, redirecting to profile creation');

        // Emit failure event
        const failEvent = new CustomEvent('jobApplicationFailed', {
          detail: { jobId: job.id }
        });
        window.dispatchEvent(failEvent);

        addToast({
          type: 'error',
          title: 'Profile Required',
          message: 'Please create your profile first to apply for jobs.',
          duration: 4000
        });
        router.push('/user/candidate/create?returnTo=' + encodeURIComponent(window.location.pathname));
        setHasProcessed(false); // Reset so user can try again after creating profile
        return;
      }

      const profile = profileResponse.candidate;
      logger.debug('Retrieved candidate profile:', profile);
      logger.debug('Profile keys:', Object.keys(profile || {}));
      logger.debug('Profile resume_url specifically:', profile?.resume_url);

      // Phone-verified gate: the backend returns 403 PHONE_NOT_VERIFIED on
      // application submit until the candidate's WhatsApp phone is OTP-verified.
      // Check the flag from GET /candidates/me (mirrors backend truth) BEFORE
      // the completeness gate so a verified-but-incomplete profile still gets
      // the profile completion modal, and an unverified profile gets the OTP
      // modal. Compare phone digits loosely: the profile may store +91/0 prefixes.
      if (!profile?.phone_verified) {
        logger.warn('📱 AutoApplyHandler: Phone not verified for job:', job.id, profile?.phone);

        // Emit failure event so the apply wrapper closes / resets apply state
        const failEvent = new CustomEvent('jobApplicationFailed', {
          detail: { jobId: job.id, reason: 'phone_not_verified' }
        });
        window.dispatchEvent(failEvent);
        safeJobApplication.failed(job.id);
        setHasProcessed(false);
        profileRef.current = profile;

        // The shared modal already knows the number; auto-sends the OTP.
        setPhoneOtpOpen(true);
        return;
      }

      profileRef.current = profile;

      // Calculate profile completion based on mandatory fields - CHECK RESUME FIRST
      const { isComplete, missingFields, criticalMissing, profileErrors } = checkProfileCompleteness(profile);

      logger.debug('🔍 Profile completion check results:', {
        isComplete,
        missingFields,
        criticalMissing,
        profileErrors,
        profile_resume_url: profile.resume_url
      });      // If profile is not complete, dispatch validation failed event with structured errors
      if (!isComplete) {
        logger.debug('❌ Profile incomplete. Missing critical fields:', criticalMissing);
        logger.debug('📋 Profile errors:', profileErrors);

        // Process validation errors using utility
        const formattedErrors = processValidationErrors(profileErrors, undefined, profile);

        // Emit validation failed event IMMEDIATELY with structured error data
        const validationFailedEvent = new CustomEvent('jobApplicationValidationFailed', {
          detail: {
            jobId: job.id,
            errorGroups: formattedErrors.errorGroups,
            completionPercentage: formattedErrors.completionPercentage,
            totalErrors: formattedErrors.totalErrors,
            criticalErrors: formattedErrors.criticalErrors,
            profileSlug: profile.slug || 'edit',
            source: 'frontend',
          }
        });
        window.dispatchEvent(validationFailedEvent);

        // Also emit the generic failure event for backward compatibility
        const failEvent = new CustomEvent('jobApplicationFailed', {
          detail: { jobId: job.id }
        });
        window.dispatchEvent(failEvent);

        // Mark application as failed in global manager
        safeJobApplication.failed(job.id);

        // Reset processed state so user can try again after fixing the issue
        setHasProcessed(false);

        // Callback to notify parent component
        onComplete();
        return;
      }

      // NOW proceed with application status check and setting loading states
      setIsApplying(true);
      setHasProcessed(true); // Mark as processed to prevent re-execution

      // Emit event that application process has started
      const startEvent = new CustomEvent('jobApplicationStarted', {
        detail: { jobId: job.id }
      });
      window.dispatchEvent(startEvent);

      // Check if the user has already applied to this job using API FIRST
      // Do this BEFORE proceeding with application submission to avoid race conditions
      logger.debug('=== Checking application status FIRST ===');
      logger.debug('Job ID:', job.id);

      let userHasAlreadyApplied = false;
      try {
        const applicationStatus = await checkApplicationStatus(job.id);
        logger.debug('Application status response:', applicationStatus);
        if (applicationStatus.has_applied) {
          logger.debug('User has already applied for this job - stopping here');
          userHasAlreadyApplied = true;

          // Use global toast handler for already applied messages
          const statusText = applicationStatus.application?.status || '';
          const wasShown = globalToastHandler.showAlreadyApplied(
            job.id,
            addToast,
            'api-check',
            statusText
          );

          if (wasShown) {
            logger.debug('ℹ️ AutoApplyHandler: Showing already applied toast (API check) for job:', job.id);

            // Emit success event FIRST for instant UI update
            const event = new CustomEvent('jobApplicationSubmitted', {
              detail: { jobId: job.id }
            });
            window.dispatchEvent(event);
          } else {
            logger.debug('🚫 AutoApplyHandler: Already applied toast already active (API check) for job:', job.id);
          }

          // Update the job object to reflect applied status
          if (job && typeof job === 'object') {
            job.has_applied = true;
            if (applicationStatus.application) {
              (job as any).application_status = applicationStatus.application.status;
            }
          }

          // Mark as successful in global manager without toast (to prevent double toast)
          safeJobApplication.success(job.id);

          setApplicationCompleted(true); // Mark as completed
          onComplete(); // Notify parent component to update UI
          return;
        }
      } catch (statusError) {
        logger.warn('Could not check application status, proceeding with application:', statusError);
        // Continue with application process if status check fails
      }

      // Legacy check as fallback
      if (job.has_applied) {
        logger.debug('User has already applied to this job (legacy check)');

        // Use global toast handler for already applied messages
        const wasShown = globalToastHandler.showAlreadyApplied(job.id, addToast, 'legacy-check');

        if (wasShown) {
          logger.debug('ℹ️ AutoApplyHandler: Showing already applied toast (legacy check) for job:', job.id);

          // Emit success event since user has already applied
          const event = new CustomEvent('jobApplicationSubmitted', {
            detail: { jobId: job.id }
          });
          window.dispatchEvent(event);
        } else {
          logger.debug('🚫 AutoApplyHandler: Already applied toast already active (legacy check) for job:', job.id);
        }

        // Mark as successful in global manager since user already applied
        safeJobApplication.success(job.id);

        setApplicationCompleted(true); // Mark as completed
        onComplete();
        return;
      }

      // Profile is complete, proceed with direct application
      await submitDirectApplication(profile, job);

    } catch (error: any) {
      logger.error('Error in auto-apply process:', error);

      // PHONE_NOT_VERIFIED already surfaced the OTP modal — no toast here, but
      // still reset state so the flow can re-run after verification.
      if (error?.message === 'PHONE_NOT_VERIFIED') {
        safeJobApplication.failed(job.id);
        setHasProcessed(false);
        return; // finally still runs; no silent swallow
      }

      // NO silent errors: surface the actual failure message.
      const message =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        'Something went wrong while applying. Please try again.';
      safeJobApplication.failed(job.id, addToast, message);
      addToast({
        type: 'error',
        title: 'Application Failed',
        message,
        duration: 5000
      });

      // Don't call onComplete() here - let JobApplyWrapper handle the timing
      setHasProcessed(false); // Reset so user can try again
    } finally {
      // Only reset isApplying if it was actually set to true
      if (isApplying) {
        setIsApplying(false);
      }
    }
  };

  // Enhanced profile completeness check with detailed feedback and validation
  // PRODUCT RULE: only name + phone + resume are REQUIRED to apply for a job.
  // Everything else is a recommendation and never blocks the application.
  const checkProfileCompleteness = (profile: any): { isComplete: boolean; missingFields: string[]; criticalMissing: string[]; profileErrors: { field: string; message: string; section: string }[] } => {
    const missingFields: string[] = [];
    const criticalMissing: string[] = [];
    const profileErrors: { field: string; message: string; section: string }[] = [];

    // REQUIRED (critical): Full Name
    if (!profile.name || profile.name.trim() === '') {
      missingFields.push('Full Name');
      criticalMissing.push('Full Name');
      profileErrors.push({ field: 'name', message: 'Full name is required for job applications', section: 'basic-info' });
    }

    // REQUIRED (critical): Phone
    if (!profile.phone || profile.phone.trim() === '') {
      missingFields.push('Phone Number');
      criticalMissing.push('Phone Number');
      profileErrors.push({ field: 'phone', message: 'Phone number is required for job applications', section: 'basic-info' });
    }

    // REQUIRED (critical): Resume
    logger.debug('🔍 Checking resume_url:', profile.resume_url, 'Type:', typeof profile.resume_url);
    if (!profile.resume_url) {
      logger.debug('❌ Resume is missing, adding to critical missing fields');
      missingFields.push('Resume');
      criticalMissing.push('Resume');
      profileErrors.push({ field: 'resume_url', message: 'Resume is required for job applications', section: 'basic-info' });
    } else {
      logger.debug('✅ Resume found:', profile.resume_url);
    }

    // REQUIRED (critical): Email — apply gate: email is STRICTLY required to apply.
    if (!profile.email || profile.email.trim() === '') {
      missingFields.push('Email');
      criticalMissing.push('Email');
      profileErrors.push({ field: 'email', message: 'Email address is required for job applications', section: 'basic-info' });
    }

    // RECOMMENDED (never blocks): Location
    if (!profile.location || profile.location.trim() === '') {
      missingFields.push('Current Location');
      profileErrors.push({ field: 'location', message: 'Current location helps employers evaluate fit', section: 'basic-info' });
    }

    // RECOMMENDED (never blocks): Salary expectation
    if (!profile.desired_salary || profile.desired_salary.trim() === '') {
      missingFields.push('Expected Salary');
      profileErrors.push({ field: 'desired_salary', message: 'Expected salary helps employers evaluate fit', section: 'basic-info' });
    } else {
      // Validate salary format and minimum value (informational only)
      const salaryStr = profile.desired_salary.toString();
      let isValidSalary = false;

      if (salaryStr.includes('LPA')) {
        const numberMatches = salaryStr.match(/\d+/g);
        if (numberMatches && numberMatches.length >= 1) {
          const minValue = parseFloat(numberMatches[0]);
          isValidSalary = (minValue * 100000) >= 100000; // At least 1 LPA
        }
      } else if (salaryStr.includes('-')) {
        const parts = salaryStr.split('-');
        const minValue = parseFloat(parts[0].replace(/[^0-9]/g, ''));
        if (!isNaN(minValue)) {
          isValidSalary = (minValue * 100000) >= 100000;
        }
      }

      if (!isValidSalary) {
        missingFields.push('Valid Expected Salary');
        profileErrors.push({ field: 'desired_salary', message: 'Expected salary must be at least ₹1 LPA', section: 'basic-info' });
      }
    }

    // RECOMMENDED (never blocks): Work type preference
    if (!profile.work_type_preference || profile.work_type_preference.trim() === '') {
      missingFields.push('Work Type Preference');
      profileErrors.push({ field: 'work_type_preference', message: 'Work type preference helps employers evaluate fit', section: 'basic-info' });
    }

    // RECOMMENDED (never blocks): Skills
    const hasSkills = profile.skills && Array.isArray(profile.skills) && profile.skills.length > 0;
    if (!hasSkills) {
      missingFields.push('Skills');
      profileErrors.push({ field: 'skills', message: 'Adding skills helps employers find you', section: 'skills' });
    }

    // RECOMMENDED (never blocks): Education
    const hasEducation = profile.educations && Array.isArray(profile.educations) && profile.educations.length > 0;
    if (!hasEducation) {
      missingFields.push('Education');
      profileErrors.push({ field: 'educations', message: 'Education details help employers evaluate your background', section: 'education' });
    }

    // RECOMMENDED (never blocks): Professional headline
    if (!profile.headline || profile.headline.trim() === '') {
      missingFields.push('Professional Headline');
      profileErrors.push({ field: 'headline', message: 'Professional headline helps employers understand your role', section: 'basic-info' });
    }

    // RECOMMENDED (never blocks): Experience or job title
    const hasJobTitle = profile.current_job_title && profile.current_job_title.trim() !== '';
    const hasExperience = profile.experiences &&
      Array.isArray(profile.experiences) &&
      profile.experiences.length > 0 &&
      profile.experiences.some((exp: any) => exp.title || exp.job_title);

    if (!hasJobTitle && !hasExperience) {
      missingFields.push('Job Title or Work Experience');
      profileErrors.push({ field: 'experience', message: 'Current job title or work experience helps employers evaluate your background', section: 'experience' });
    }

    // Check for about section (recommended)
    if (!profile.about || profile.about.trim() === '') {
      missingFields.push('About/Summary');
      profileErrors.push({ field: 'about', message: 'About section helps employers understand your background and goals', section: 'basic-info' });
    }

    const isComplete = criticalMissing.length === 0; // Only require critical fields

    logger.debug('Profile completeness check:', {
      isComplete,
      missingFields,
      criticalMissing,
      profileErrors,
      totalErrors: profileErrors.length
    });

    return { isComplete, missingFields, criticalMissing, profileErrors };
  };

  // Check if profile has all required fields for job application (keeping original method as backup)
  const isProfileCompleteForJobApplication = (profile: any): boolean => {
    const { isComplete } = checkProfileCompleteness(profile);
    return isComplete;
  };

  const submitDirectApplication = async (profile: any, job: JobListing) => {
    logger.debug('💼 SUBMITTING APPLICATION FOR JOB:', job.id);

    try {
      logger.debug('Proceeding with direct application for job:', job.id);
      logger.debug('Using profile data:', profile);

      // Extract name parts with better validation
      const fullName = (profile.name || '').trim();
      if (!fullName) {
        throw new Error('Profile name is required for application submission');
      }

      const nameParts = fullName.split(' ').filter((part: string) => part.length > 0);
      let firstName: string, lastName: string;

      if (nameParts.length >= 2) {
        firstName = nameParts[0];
        lastName = nameParts.slice(1).join(' ');
      } else {
        firstName = fullName;
        lastName = profile.last_name || fullName; // Use last_name if available, otherwise duplicate
      }

      // Get skills with better validation
      let skills: string[] = [];
      if (profile.skills && Array.isArray(profile.skills)) {
        skills = profile.skills.map((skill: any) => {
          if (typeof skill === 'string') return skill;
          return skill.name || skill.skill_name || '';
        }).filter((name: string) => name && name.trim() !== '');
      }

      // Extract job title from profile or experiences
      const jobTitle = profile.current_job_title ||
        profile.job_title ||
        (profile.experiences && profile.experiences.length > 0 ?
          profile.experiences[0].title || profile.experiences[0].job_title :
          '') || 'Professional';

      // Extract company from profile or experiences
      const company = profile.current_company ||
        profile.company ||
        (profile.experiences && profile.experiences.length > 0 ?
          profile.experiences[0].company || profile.experiences[0].company_name :
          '') || '';

      // Validate and format phone number (lenient — backend accepts 10-15 chars with +, -, spaces, parens)
      let formattedPhone = profile.phone || '';
      if (formattedPhone) {
        // Remove all non-digits for the stored value
        formattedPhone = formattedPhone.replace(/\D/g, '');

        // If it starts with country code like 91, remove it
        if (formattedPhone.startsWith('91') && formattedPhone.length === 12) {
          formattedPhone = formattedPhone.substring(2);
        }

        // If it starts with 0, remove it (Indian mobile numbers)
        if (formattedPhone.startsWith('0') && formattedPhone.length === 11) {
          formattedPhone = formattedPhone.substring(1);
        }

        // Only enforce a sane length range (10-15 digits); don't hard-require 10
        if (formattedPhone.length < 10 || formattedPhone.length > 15) {
          throw new Error('Please enter a valid phone number (10-15 digits).');
        }
      } else {
        throw new Error('Phone number is required for job application');
      }

      // Validate required fields before submission — only phone (and name via firstName) are strictly required;
      // email is optional but useful for the employer, so default to the profile value if present
      if (!formattedPhone) {
        throw new Error('Phone number is required for job application');
      }

      if (!profile.resume_url) {
        throw new Error('Resume is required for job application');
      }

      // Prepare application data from profile
      const applicationData = {
        job_listing_id: job.id,

        // Personal Information
        first_name: firstName,
        last_name: lastName,
        email: profile.email,
        phone: formattedPhone, // Use the formatted phone number
        current_location: profile.location || profile.current_location || 'Not specified',
        linkedin_url: profile.linkedin_url || profile.linkedin || '',
        portfolio_url: profile.website || profile.portfolio_url || '',

        // Professional Information
        current_job_title: jobTitle || 'Professional',
        current_company: company || 'Not specified',
        total_experience: profile.total_experience || profile.years_of_experience || '0',
        current_salary: (() => {
          if (!profile.current_salary) return undefined;

          // Handle salary ranges like "6-10", "50+" etc.
          const salaryStr = profile.current_salary.toString();

          // Handle "50+" case
          if (salaryStr.includes('+')) {
            const baseValue = parseFloat(salaryStr.replace(/[^0-9]/g, ''));
            return isNaN(baseValue) ? undefined : Math.floor(baseValue * 100000); // Convert LPA to annual
          }

          // Handle range cases like "6-10"
          if (salaryStr.includes('-')) {
            const parts = salaryStr.split('-');
            // Strip non-digits before parsing — salaries may be formatted
            // "₹6-10 LPA" or "6 LPA - 10 LPA"; raw parseFloat("₹6") is NaN.
            const minValue = parseFloat(parts[0].replace(/[^0-9.]/g, ''));
            const maxValue = parseFloat(parts[1].replace(/[^0-9.]/g, ''));
            if (!isNaN(minValue) && !isNaN(maxValue)) {
              const avgValue = (minValue + maxValue) / 2;
              const annualValue = Math.floor(avgValue * 100000); // Convert LPA to annual
              logger.debug('🔍 AutoApplyHandler Current Salary Range Processing:', {
                original: profile.current_salary,
                range: `${minValue}-${maxValue}`,
                average: avgValue,
                final: annualValue,
                type: typeof annualValue
              });
              return annualValue;
            }
          }

          // Fallback: try to parse as number (for backward compatibility)
          const numericValue = parseFloat(salaryStr.replace(/[^0-9.]/g, ''));
          if (!isNaN(numericValue) && numericValue > 0) {
            // If it's a small number, assume it's in LPA
            const finalValue = numericValue < 100 ? numericValue * 100000 : numericValue;
            return Math.floor(finalValue);
          }

          return undefined;
        })(),
        notice_period: (() => {
          const noticePeriod = profile.notice_period || '1 month';
          // Transform frontend display values to backend expected values
          // Handle both old format (with spaces) and new format (with dashes)
          const transformations = {
            'Immediate': 'immediate',
            'immediate': 'immediate',
            'immediately': 'immediate',
            '15 days': '15-days',
            '15-days': '15-days',
            '1 month': '1-month',
            '1-month': '1-month',
            'one month': '1-month',
            '2 months': '2-months',
            '2-months': '2-months',
            'two months': '2-months',
            '3 months': '3-months',
            '3-months': '3-months',
            'three months': '3-months',
            'Serving notice period': 'other',
            'other': 'other'
          };
          
          // First try exact match
          if (transformations[noticePeriod as keyof typeof transformations]) {
            return transformations[noticePeriod as keyof typeof transformations];
          }
          
          // Try case-insensitive match
          const lowerNoticePeriod = noticePeriod.toLowerCase().trim();
          for (const [key, value] of Object.entries(transformations)) {
            if (key.toLowerCase() === lowerNoticePeriod) {
              return value;
            }
          }
          
          // Default fallback
          return '1-month';
        })(),
        work_type_preference: profile.preferred_work_type || profile.work_type_preference || 'any',
        willing_to_relocate: profile.willing_to_relocate || 'yes',

        // Application Details
        salary_expectation: (() => {
          // Apply gate: never send a fabricated "3-6" default. When the
          // candidate has no salary set, send nothing at all — submitApplication
          // skips null/undefined FormData fields.
          const rawValue = profile.desired_salary || profile.expected_salary;
          if (!rawValue) return undefined;
          const salaryStr = rawValue.toString();

          logger.debug('🔍 AutoApplyHandler Salary Expectation Processing:', {
            rawValue,
            salaryStr,
            type: typeof rawValue
          });

          // Handle LPA format with currency symbol (₹6-10 LPA)
          if (salaryStr.includes('LPA')) {
            // Extract numbers from LPA format
            const numberMatches = salaryStr.match(/\d+/g);
            if (numberMatches && numberMatches.length >= 2) {
              // Handle range like "₹6-10 LPA"
              const minValue = parseFloat(numberMatches[0]);
              const maxValue = parseFloat(numberMatches[1]);
              const avgValue = (minValue + maxValue) / 2;
              const annualValue = Math.floor(avgValue * 100000); // Convert LPA to annual
              logger.debug('🔍 LPA Range Processing:', {
                original: rawValue,
                extracted: numberMatches,
                range: `${minValue}-${maxValue}`,
                average: avgValue,
                final: annualValue
              });
              return annualValue;
            } else if (numberMatches && numberMatches.length === 1) {
              // Handle single value like "₹50+ LPA"
              const baseValue = parseFloat(numberMatches[0]);
              const annualValue = Math.floor(baseValue * 100000);
              logger.debug('🔍 Single LPA Processing:', {
                original: rawValue,
                extracted: baseValue,
                final: annualValue
              });
              return annualValue;
            }
          }

          // Handle "50+" case (without LPA)
          if (salaryStr.includes('+')) {
            const baseValue = parseFloat(salaryStr.replace(/[^0-9]/g, ''));
            return isNaN(baseValue) ? 500000 : Math.floor(baseValue * 100000); // Convert LPA to annual
          }

          // Handle range cases like "6-10" (without LPA)
          if (salaryStr.includes('-')) {
            const parts = salaryStr.split('-');
            const minValue = parseFloat(parts[0].replace(/[^0-9]/g, ''));
            const maxValue = parseFloat(parts[1].replace(/[^0-9]/g, ''));
            if (!isNaN(minValue) && !isNaN(maxValue)) {
              const avgValue = (minValue + maxValue) / 2;
              const annualValue = Math.floor(avgValue * 100000); // Convert LPA to annual
              logger.debug('🔍 AutoApplyHandler Salary Expectation Range Processing:', {
                original: rawValue,
                range: `${minValue}-${maxValue}`,
                average: avgValue,
                final: annualValue,
                type: typeof annualValue
              });
              return annualValue;
            }
          }

          // Fallback: try to parse as number (for backward compatibility)
          const numericValue = parseFloat(salaryStr.replace(/[^0-9.]/g, ''));
          if (!isNaN(numericValue) && numericValue > 0) {
            // If it's a small number, assume it's in LPA
            const finalValue = numericValue < 100 ? numericValue * 100000 : numericValue;
            return Math.floor(finalValue);
          }

          logger.debug('⚠️ Using default salary expectation');
          return 500000; // Default 5 LPA
        })(),
        availability_date: profile.availability_date || new Date().toISOString().split('T')[0],
        key_strengths: skills.slice(0, 5), // Use up to 5 skills
        motivation_letter: `I am very interested in the ${job.title} position at ${job.company?.name}. With my background in ${skills.slice(0, 2).join(' and ')}, I believe I would be a great fit for this role and contribute significantly to your team.`,

        // Use resume URL from profile - the backend should handle URL-based resumes
        resume_url: profile.resume_url,

        // Add cover letter if available
        cover_letter: profile.cover_letter || '',
      };

      logger.debug('Submitting application with data:', applicationData);

      // Submit the application with enhanced error handling
      let result;
      try {
        logger.debug('=== Starting application submission ===');
        logger.debug('Job ID:', job.id);
        logger.debug('Application data being sent:', applicationData);

        result = await JobApplicationService.submitApplication(applicationData);
        logger.debug('=== Application submission successful ===');
        logger.debug('Result:', result);

        trackMetaSubmitApplication({
          content_name: 'Job Application - ' + (job.title || ''),
          content_category: 'job_application',
          job_id: String(job.id),
          company_name: job.company?.name || 'Unknown'
        });
      } catch (submissionError: any) {
        logger.error('=== Application submission failed ===');
        logger.error('Error object:', submissionError);
        logger.error('Error message:', submissionError.message);
        logger.error('Error response:', submissionError.response?.data);
        logger.error('Error status:', submissionError.response?.status);

        // Handle specific error cases
        if (submissionError.response?.status === 403 && submissionError.response?.data?.error_code === 'PHONE_NOT_VERIFIED') {
          // Apply gate: backend refuses until the candidate's WhatsApp phone is
          // OTP-verified. Do NOT toast a generic failure — surface the OTP modal
          // so the user can verify and re-apply right away.
          logger.warn('📱 Phone not verified by backend on submit, opening OTP modal for job:', job.id);
          profileRef.current = profile;
          setPhoneOtpOpen(true);
          throw new Error('PHONE_NOT_VERIFIED');
        } else if (submissionError.response?.status === 404) {
          throw new Error('The job listing was not found. It may have been removed or expired.');
        } else if (submissionError.response?.status === 422) {
          const validationErrors = submissionError.response?.data?.errors;
          if (validationErrors) {
            const errorMessages = Object.values(validationErrors).flat().join(', ');
            throw new Error(`Application validation failed: ${errorMessages}`);
          } else {
            throw new Error('Application data validation failed. Please check your profile information.');
          }
        } else if (submissionError.response?.status === 409) {
          throw new Error('You have already applied to this job.');
        } else if (submissionError.response?.status === 500) {
          throw new Error('Server error occurred. Please try again later.');
        } else if (submissionError.message) {
          throw new Error(submissionError.message);
        } else {
          throw new Error('Application submission failed. Please try again.');
        }
      }

      // Show success message with better visibility and information
      logger.debug('✅ Application submission successful, marking as completed');

      // Mark application as completed IMMEDIATELY to prevent race conditions
      setApplicationCompleted(true);

      // Emit success event FIRST for instant UI update
      const successEvent = new CustomEvent('jobApplicationSubmitted', {
        detail: { jobId: job.id }
      });
      window.dispatchEvent(successEvent);

      // Mark the job as applied in the local job object
      if (job && typeof job === 'object') {
        job.has_applied = true;
        (job as any).application_status = 'pending';
      }

      // Mark application as successful in global manager (but without toast to avoid duplicates)
      safeJobApplication.success(job.id); // Removed addToast parameter

      // Callback to notify parent component
      onComplete();

    } catch (error: any) {
      logger.error('Direct application submission error:', error);

      // PHONE_NOT_VERIFIED is handled above by opening the OTP modal. Still
      // reset the global manager + emit failure so the wrapper closes, but do
      // NOT show a generic failure toast — the OTP modal IS the message.
      if (error?.message === 'PHONE_NOT_VERIFIED') {
        safeJobApplication.failed(job.id);
        const failEvent = new CustomEvent('jobApplicationFailed', {
          detail: { jobId: job.id, reason: 'phone_not_verified' }
        });
        window.dispatchEvent(failEvent);
        throw error; // Re-throw so the outer catch keeps the component state consistent
      }

      // Mark application as failed in global manager
      safeJobApplication.failed(job.id, addToast);

      // Emit failure event immediately
      const failEvent = new CustomEvent('jobApplicationFailed', {
        detail: { jobId: job.id }
      });
      window.dispatchEvent(failEvent);

      // If the error suggests authentication issues, redirect to login
      if (error.message?.includes('session has expired') || error.message?.includes('log in again')) {
        setTimeout(() => {
          const returnUrl = encodeURIComponent(window.location.pathname + `?apply=true`);
          router.push(`/login?redirect=${returnUrl}&message=Please log in to apply for this job`);
        }, 2000);
        return;
      }

      // Don't call onComplete() here, let the failure event handle it
      throw error; // Re-throw to be caught by the outer catch block
    }
  };

  // Execute the check and apply flow when component mounts
  useEffect(() => {
    logger.debug('🏗️ AutoApplyHandler useEffect triggered:', {
      componentId: componentId.current,
      isApplying,
      hasProcessed,
      applicationCompleted,
      jobId: job.id
    });

    // Only start if not already running and not completed
    if (!isApplying && !hasProcessed && !applicationCompleted) {
      logger.debug('🚀 AutoApplyHandler: Starting application for job:', job.id, 'Component:', componentId.current);
      checkProfileAndApply();
    } else {
      logger.debug('⏭️ AutoApplyHandler: Skipping application start - already processed/applying/completed. Component:', componentId.current);
    }

    // Cleanup function to reset state if job changes
    return () => {
      logger.debug('🧹 AutoApplyHandler: Cleanup for job:', job.id, 'Component:', componentId.current);
      setHasProcessed(false);
      setIsApplying(false);
      setApplicationCompleted(false);
    };
    // Depend on job.id, isLoading (re-run when auth finishes loading) and
    // retryToken (re-run after phone verification). NOTE: do NOT add `user`
    // here — the cleanup resets applicationCompleted, so any user change after
    // a successful application would re-trigger the apply flow. checkProfileAndApply
    // no-ops while auth is loading and reads the fresh closure after retry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.id, isLoading, retryToken]);

  // Called after the phone is WhatsApp-OTP-verified in verify-existing mode.
  // The backend returns the user (with phone_verified_at populated). Refresh
  // the auth user, then re-run the apply flow against the freshly verified profile.
  const handlePhoneVerified = async (data: any) => {
    // Verification already succeeded (verifyPhoneOtp resolved) — mark it
    // synchronously so the modal's onOpenChange(false) is not treated as a
    // user dismissal.
    phoneVerifiedRef.current = true;

    const userData = data?.data?.user ?? data?.data;
    if (userData?.id) {
      login({
        id: userData.id,
        name: userData.name,
        email: userData.email,
        role: userData.role,
        phone: userData.phone ?? null,
        must_change_password: userData.must_change_password ?? false,
        email_verified_at: userData.email_verified_at ?? null,
        phone_verified_at: userData.phone_verified_at ?? null,
      });
    } else {
      // Backend verified the phone but did not echo the user — refresh from
      // /user so phone_verified_at is populated in the context.
      logger.debug('📱 Phone verified, no user payload — refreshing auth user');
      await checkAuth();
    }

    setPhoneOtpOpen(false);
    // Re-run the apply flow; profileRef holds the latest fetched profile so the
    // re-run gate (if phone_verified not yet reflected) re-uses the same profile.
    setHasProcessed(false);
    setRetryToken((t) => t + 1);
  };

  // User dismissed the OTP modal without verifying — abort the apply flow and
  // let the wrapper close normally (phoneOtpRef is cleared via failure event).
  const handlePhoneOtpOpenChange = (open: boolean) => {
    setPhoneOtpOpen(open);
    if (!open && !phoneVerifiedRef.current) {
      const failEvent = new CustomEvent('jobApplicationFailed', {
        detail: { jobId: job.id, reason: 'phone_otp_dismissed' }
      });
      window.dispatchEvent(failEvent);
    }
  };

  // Return the OTP verification modal (verify-existing mode: no create/login).
  return (
    <>
      <PhoneOtpModal
        open={phoneOtpOpen}
        onOpenChange={handlePhoneOtpOpenChange}
        phone={profileRef.current?.phone || user?.phone || ''}
        mode="verify-existing"
        onVerified={handlePhoneVerified}
      />
      {/* This is a logic component, not a UI component */}
    </>
  );
}
