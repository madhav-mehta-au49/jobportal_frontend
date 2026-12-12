import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { FaUpload, FaTimes, FaFilePdf, FaFileWord, FaFileAlt, FaExclamationTriangle, FaMagic } from 'react-icons/fa';
import { FiMail, FiCheck, FiEdit } from 'react-icons/fi';
import { ProfileData } from '../type';
import EmailVerification from '@/app/components/EmailVerification';
import { formatResumeUrl } from '@/app/utils/url-helpers';
import { toast } from 'react-hot-toast';
import { logger } from '@/app/lib/logger';

// File validation constants
const MAX_PROFILE_PICTURE_SIZE = 2 * 1024 * 1024; // 2MB
const MAX_RESUME_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
const ALLOWED_RESUME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

// ⚠️ PERFORMANCE FIX: This component had infinite loop issues
// Fixed by removing setProfileData from useEffect dependencies
// and replacing console.log with logger for production readiness

interface BasicInfoFormProps {
  profileData: ProfileData;
  setProfileData: React.Dispatch<React.SetStateAction<ProfileData>>;
  profilePicture: string | null;
  setProfilePicture: React.Dispatch<React.SetStateAction<string | null>>;
  resumeFile: File | null;
  setResumeFile: React.Dispatch<React.SetStateAction<File | null>>;
  builderSessionId?: string | null;
  useBuilderResume?: boolean;
  setUseBuilderResume?: (value: boolean) => void;
  isEditMode?: boolean;
  currentUserEmail?: string;
  onEmailChanged?: (newEmail: string) => void;
  candidateId?: string | number;
}

interface ValidationErrors {
  name?: string;
  headline?: string;
  email?: string;
  phone?: string;
  location?: string;
  desired_salary?: string;
  desired_location?: string;
  desired_job_title?: string;
  work_type_preference?: string;
  about?: string;
  relevant_experience?: string;
  notice_period?: string;
  current_job_title?: string;
  current_company?: string;
}

interface TouchedFields {
  name?: boolean;
  headline?: boolean;
  email?: boolean;
  phone?: boolean;
  location?: boolean;
  desired_salary?: boolean;
  desired_location?: boolean;
  desired_job_title?: boolean;
  work_type_preference?: boolean;
  about?: boolean;
  relevant_experience?: boolean;
  notice_period?: boolean;
  current_job_title?: boolean;
  current_company?: boolean;
}

const BasicInfoForm: React.FC<BasicInfoFormProps> = ({
  profileData,
  setProfileData,
  profilePicture,
  setProfilePicture,
  resumeFile,
  setResumeFile,
  builderSessionId,
  useBuilderResume = false,
  setUseBuilderResume,
  isEditMode = false,
  currentUserEmail,
  onEmailChanged,
  candidateId
}) => {
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const [touchedFields, setTouchedFields] = useState<TouchedFields>({});

  // Email verification states
  const [isEmailEditable, setIsEmailEditable] = useState(() => {
    // Email is editable only in edit mode, not during profile creation
    return isEditMode || false;
  });
  const [showEmailVerification, setShowEmailVerification] = useState(false);
  const [emailPendingVerification, setEmailPendingVerification] = useState('');

  // ⚠️ FIX: Use ref to track if email was auto-filled to prevent infinite loop
  // This eliminates the need for ESLint suppression and prevents stale closure issues
  const emailAutoFilledRef = useRef(false);
  const defaultsSetRef = useRef(false);

  // Auto-fill email from currentUserEmail if not in edit mode and email is not already set
  useEffect(() => {
    // Only auto-fill once during component lifetime in create mode
    // We intentionally don't depend on profileData.email to avoid loops
    if (!isEditMode && currentUserEmail && !emailAutoFilledRef.current) {
      logger.debug('BasicInfoForm auto-filling email', {
        isEditMode,
        currentUserEmail,
        emailAutoFilled: emailAutoFilledRef.current
      });
      
      setProfileData(prev => {
        // Double-check email isn't already set
        if (prev.email && prev.email !== currentUserEmail) {
          return prev; // Don't overwrite if already has different email
        }
        return {
          ...prev,
          email: currentUserEmail
        };
      });
      emailAutoFilledRef.current = true;
    }
  }, [currentUserEmail, isEditMode, setProfileData]);

  // Validation functions
  const validateName = (name: string): string | null => {
    if (!name) return 'Name is required';
    
    // Remove extra spaces and check length
    const trimmedName = name.trim();
    if (trimmedName.length === 0) {
      return 'Name is required';
    }
    if (trimmedName.length > 50) {
      return 'Name cannot exceed 50 characters';
    }
    
    // Allow letters, spaces, hyphens, and apostrophes only
    const nameRegex = /^[A-Za-z\s\-']+$/;
    if (!nameRegex.test(trimmedName)) {
      return 'Name should only contain letters, spaces, hyphens, and apostrophes';
    }
    
    return null;
  };

  const validateHeadline = (headline: string): string | null => {
    if (!headline) return 'Designation is required';
    
    const trimmedHeadline = headline.trim();
    if (trimmedHeadline.length === 0) {
      return 'Designation is required';
    }
    if (trimmedHeadline.length < 2) {
      return 'Designation must be at least 2 characters long';
    }
    if (trimmedHeadline.length > 100) {
      return 'Designation cannot exceed 100 characters';
    }
    
    // Allow only letters, spaces, hyphens, apostrophes, periods, and commas
    const headlineRegex = /^[A-Za-z\s\-'.,]+$/;
    if (!headlineRegex.test(trimmedHeadline)) {
      return 'Designation should only contain letters, spaces, hyphens, apostrophes, periods, and commas';
    }
    
    return null;
  };

  const validateAbout = (about: string): string | null => {
    if (!about) return 'About section is required'; // Now mandatory
    
    const trimmedAbout = about.trim();
    if (trimmedAbout.length < 10) {
      return 'About section must be at least 10 characters long';
    }
    if (trimmedAbout.length > 500) {
      return 'About section cannot exceed 500 characters';
    }
    
    return null;
  };

  const validateDesiredJobTitle = (title: string): string | null => {
    if (!title) return 'Desired job title is required'; // Now mandatory
    
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      return 'Desired job title must be at least 2 characters long';
    }
    if (trimmedTitle.length > 80) {
      return 'Desired job title cannot exceed 80 characters';
    }
    
    return null;
  };

  const validateDesiredSalary = (salary: string): string | null => {
    if (!salary) return 'Expected salary range is required';
    
    const validRanges = [
      '0-3', '3-6', '6-10', '10-15', '15-20', '20-30', '30-50', '50+',
      '₹0-3 LPA', '₹3-6 LPA', '₹6-10 LPA', '₹10-15 LPA', '₹15-20 LPA', '₹20-30 LPA', '₹30-50 LPA', '₹50+ LPA'
    ];
    
    if (!validRanges.includes(salary)) {
      return 'Please select a valid salary range';
    }
    
    return null;
  };

  const validateDesiredLocation = (location: string): string | null => {
    if (!location) return 'Desired work location is required'; // Now mandatory
    
    const trimmed = location.trim();
    if (trimmed.length < 2) {
      return 'Desired work location must be at least 2 characters long';
    }
    if (trimmed.length > 50) {
      return 'Desired work location cannot exceed 50 characters';
    }
    
    return null;
  };

  const validateWorkTypePreference = (workType: string): string | null => {
    if (!workType) return 'Work type preference is required'; // Now mandatory
    
    const validTypes = ['remote', 'onsite', 'hybrid'];
    if (!validTypes.includes(workType)) {
      return 'Please select a valid work type preference';
    }
    
    return null;
  };

  const validateRelevantExperience = (experience: string): string | null => {
    if (!experience) return 'Total experience is required'; // Now mandatory
    
    const trimmed = experience.trim();
    if (trimmed.length < 1) {
      return 'Total experience is required';
    }
    
    // Allow "fresher" as a valid value for freshers
    if (trimmed.toLowerCase() === 'fresher') {
      return null; // Valid for freshers
    }
    
    // Also allow numeric values for experienced candidates
    if (/^\d+$/.test(trimmed)) {
      return null; // Valid for experienced candidates
    }
    
    return null; // Allow other values for now while debugging
  };

  const validateNoticePeriod = (noticePeriod: string): string | null => {
    if (!noticePeriod) return 'Notice period is required'; // Now mandatory
    
    const trimmed = noticePeriod.trim();
    if (trimmed.length < 1) {
      return 'Notice period is required';
    }
    
    return null;
  };

  const validateCurrentJobTitle = (title: string): string | null => {
    if (!title) return 'Current job title is required for experienced candidates';
    
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      return 'Current job title must be at least 2 characters long';
    }
    if (trimmedTitle.length > 100) {
      return 'Current job title cannot exceed 100 characters';
    }
    
    return null;
  };

  const validateCurrentCompany = (company: string): string | null => {
    if (!company) return 'Current company is required for experienced candidates';
    
    const trimmedCompany = company.trim();
    if (trimmedCompany.length < 2) {
      return 'Current company name must be at least 2 characters long';
    }
    if (trimmedCompany.length > 100) {
      return 'Current company name cannot exceed 100 characters';
    }
    
    return null;
  };

  const validateEmail = (email: string): string | null => {
    if (!email) return 'Email is required';
    
    // Comprehensive email regex pattern
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      return 'Please enter a valid email address (e.g., user@domain.com)';
    }
    
    // Additional checks for common mistakes
    if (email.includes('..')) {
      return 'Email cannot contain consecutive dots';
    }
    if (email.startsWith('.') || email.endsWith('.')) {
      return 'Email cannot start or end with a dot';
    }
    
    return null;
  };

  const validatePhone = (phone: string): string | null => {
    if (!phone.trim()) return 'Phone number is required'; // Now mandatory
    
    // Remove all non-digit characters for validation
    const digitsOnly = phone.replace(/\D/g, '');
    
    // Must be exactly 10 digits (matching company form validation)
    if (digitsOnly.length !== 10) {
      return 'Phone number must be exactly 10 digits';
    }
    return null;
  };

  const validateLocation = (location: string): string | null => {
    if (!location) return 'Location is required'; // Now mandatory
    
    // Updated validation: allow letters, spaces, hyphens, apostrophes, commas, and numbers
    const locationRegex = /^[A-Za-z0-9\s\-',]+$/;
    if (!locationRegex.test(location)) {
      return 'Location should only contain letters, numbers, spaces, hyphens, apostrophes, and commas';
    }
    
    // Check for minimum length
    if (location.trim().length < 2) {
      return 'Location must be at least 2 characters long';
    }
    
    return null;
  };

  // Comprehensive form validation function
  const validateForm = (): boolean => {
    const errors: ValidationErrors = {};
    let isValid = true;
    const missingFields: string[] = [];

    // MANDATORY FIELDS FOR ALL (12 for fresher, 15 for experienced)
    
    // 1. Name*
    const nameError = validateName(profileData.name || '');
    if (nameError) {
      errors.name = nameError;
      missingFields.push('Name');
      isValid = false;
    }

    // 2. Professional Headline*
    const headlineError = validateHeadline(profileData.headline || '');
    if (headlineError) {
      errors.headline = headlineError;
      missingFields.push('Professional Headline');
      isValid = false;
    }

    // 3. Email*
    const emailError = validateEmail(profileData.email || '');
    if (emailError) {
      errors.email = emailError;
      missingFields.push('Email');
      isValid = false;
    }

    // 4. Phone*
    const phoneError = validatePhone(profileData.phone || '');
    if (phoneError) {
      errors.phone = phoneError;
      missingFields.push('Phone');
      isValid = false;
    }

    // 5. Location*
    const locationError = validateLocation(profileData.location || '');
    if (locationError) {
      errors.location = locationError;
      missingFields.push('Location');
      isValid = false;
    }

    // 6. Desired Job Title*
    const desiredJobTitleError = validateDesiredJobTitle(profileData.desired_job_title || '');
    if (desiredJobTitleError) {
      errors.desired_job_title = desiredJobTitleError;
      missingFields.push('Desired Job Title');
      isValid = false;
    }

    // 7. Expected Salary*
    const desiredSalaryError = validateDesiredSalary(profileData.desired_salary || '');
    if (desiredSalaryError) {
      errors.desired_salary = desiredSalaryError;
      missingFields.push('Expected Salary');
      isValid = false;
    }

    // 8. Preferred Work Location*
    const desiredLocationError = validateDesiredLocation(profileData.desired_location || '');
    if (desiredLocationError) {
      errors.desired_location = desiredLocationError;
      missingFields.push('Preferred Work Location');
      isValid = false;
    }

    // 9. Work Type Preference*
    const workTypeError = validateWorkTypePreference(profileData.work_type_preference || '');
    if (workTypeError) {
      errors.work_type_preference = workTypeError;
      missingFields.push('Work Type Preference');
      isValid = false;
    }

    // 10. About/Summary*
    const aboutError = validateAbout(profileData.about || '');
    if (aboutError) {
      errors.about = aboutError;
      missingFields.push('About/Summary');
      isValid = false;
    }

    // 11. Experience Level*
    const experienceError = validateRelevantExperience(profileData.relevant_experience || '');
    if (experienceError) {
      errors.relevant_experience = experienceError;
      missingFields.push('Experience Level');
      isValid = false;
    }

    // 12. Resume* — an existing URL or a Resume Builder draft satisfies this.
    if (!resumeFile && (!profileData.resume_url || typeof profileData.resume_url !== 'string')
      && !(builderSessionId && useBuilderResume)) {
      missingFields.push('Resume Upload');
      isValid = false;
    }

    // ADDITIONAL MANDATORY FIELDS FOR EXPERIENCED CANDIDATES (3 more = 15 total)
    if (profileData.is_fresher === false && profileData.relevant_experience !== 'fresher') {
      // 13. Current Job Title*
      const currentJobTitleError = validateCurrentJobTitle(profileData.current_job_title || '');
      if (currentJobTitleError) {
        errors.current_job_title = currentJobTitleError;
        missingFields.push('Current Job Title');
        isValid = false;
      }

      // 14. Current Company*
      const currentCompanyError = validateCurrentCompany(profileData.current_company || '');
      if (currentCompanyError) {
        errors.current_company = currentCompanyError;
        missingFields.push('Current Company');
        isValid = false;
      }

      // 15. Notice Period*
      const noticePeriodError = validateNoticePeriod(profileData.notice_period || '');
      if (noticePeriodError) {
        errors.notice_period = noticePeriodError;
        missingFields.push('Notice Period');
        isValid = false;
      }
    }

    return isValid;
  };

  // Set default values on component mount if nothing is selected
  // ⚠️ FIX: Use ref to ensure this only runs once, eliminating ESLint suppression
  useEffect(() => {
    if (!defaultsSetRef.current && 
        (profileData.is_fresher === undefined || profileData.is_fresher === null) && 
        (!profileData.relevant_experience || profileData.relevant_experience === '')) {
      setProfileData(prev => ({
        ...prev,
        is_fresher: true,
        relevant_experience: 'fresher'
      }));
      defaultsSetRef.current = true;
    }
  }, [profileData.is_fresher, profileData.relevant_experience, setProfileData]);

  // Enhanced input handlers with validation
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    setProfileData(prev => ({ ...prev, email: value }));
    setTouchedFields(prev => ({ ...prev, email: true }));
    
    const error = validateEmail(value);
    setValidationErrors(prev => ({ ...prev, email: error || undefined }));
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    
    // Allow only digits (matching company form validation)
    value = value.replace(/\D/g, '');
    
    // Limit to 10 digits
    if (value.length > 10) {
      value = value.substring(0, 10);
    }
    
    setProfileData(prev => ({ ...prev, phone: value }));
    
    // Mark field as touched
    setTouchedFields(prev => ({ ...prev, phone: true }));
    
    // Validate and set error
    const error = validatePhone(value);
    setValidationErrors(prev => ({ ...prev, phone: error || undefined }));
  };

  const handleHeadlineChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    
    // Filter out any characters that are not allowed
    // Only allow letters, spaces, hyphens, apostrophes, periods, and commas
    value = value.replace(/[^A-Za-z\s\-'.,]/g, '');
    
    setProfileData(prev => ({ ...prev, headline: value }));

    // Mark field as touched
    setTouchedFields(prev => ({ ...prev, headline: true }));

    // Validate and set error
    const error = validateHeadline(value);
    setValidationErrors(prev => ({ ...prev, headline: error || undefined }));
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    const fieldName = e.target.name;
    
    // Allow letters, numbers, spaces, hyphens, apostrophes, and commas for locations
    value = value.replace(/[^A-Za-z0-9\s\-',]/g, '');
    
    // Remove multiple spaces and trim
    value = value.replace(/\s+/g, ' ').substring(0, 50);
    
    setProfileData(prev => ({ ...prev, [fieldName]: value }));
    
    // Mark field as touched
    setTouchedFields(prev => ({ ...prev, [fieldName]: true }));
    
    // Validate and set error based on field type
    let error: string | null = null;
    if (fieldName === 'location') {
      error = validateLocation(value);
    } else if (fieldName === 'desired_location') {
      error = validateDesiredLocation(value);
    }
    
    setValidationErrors(prev => ({ ...prev, [fieldName]: error || undefined }));
  };

  // Email verification handlers
  const handleEmailVerificationRequest = async () => {
    if (!profileData.email || validateEmail(profileData.email) !== null) {
      toast.error('Please enter a valid email address');
      return;
    }

    if (isEditMode && profileData.email === currentUserEmail) {
      toast.error('You are already using this email address');
      return;
    }

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      const requestBody = { new_email: profileData.email };
      
      const response = await fetch(`${API_URL}/auth/send-email-change-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include', // Include httpOnly cookies
        body: JSON.stringify(requestBody)
      });

      const data = await response.json() as { message?: string; status?: string; otp?: string; errors?: any };

      if (response.ok) {
        setEmailPendingVerification(profileData.email);
        setShowEmailVerification(true);
        
        // Log success for debugging
        logger.debug('Email verification request successful', data);
      } else {
        let errorMessage = 'Failed to send verification email';
        if (data.message) {
          errorMessage = data.message;
        } else if (data.errors) {
          errorMessage = Object.values(data.errors).flat().join(', ');
        }
        errorMessage += ` (${response.status})`;
        
        toast.error(errorMessage);
      }
    } catch (error) {
      toast.error('Failed to send verification email - Please check your connection');
    }
  };

  const handleEmailVerificationSuccess = () => {
    setIsEmailEditable(true);
    setShowEmailVerification(false);
    setEmailPendingVerification('');
    
    // Notify parent component that email was successfully changed
    if (onEmailChanged && emailPendingVerification) {
      onEmailChanged(emailPendingVerification);
    }
  };

  const handleEmailEditToggle = () => {
    // Remove this function as email is always editable in edit mode
    logger.debug('Email Edit Toggle - Email is always editable in edit mode');
  };

  const handleEmailVerifyClick = () => {
    logger.debug('Email verification debug', {
      profileDataEmail: profileData.email,
      currentUserEmail: currentUserEmail,
      isEmailEditable: isEmailEditable,
      isEditMode: isEditMode
    });
    handleEmailVerificationRequest();
  };

  // Validation error display component
  const ValidationError: React.FC<{ error?: string; touched?: boolean }> = ({ error, touched }) => {
    if (!error || !touched) return null;
    return (
      <div className="flex items-center mt-1 text-red-600 text-sm">
        <FaExclamationTriangle className="mr-1 text-xs" />
        {error}
      </div>
    );
  };

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // 🔍 DEBUG: Log professional information field changes
    if (['current_job_title', 'current_company', 'current_salary', 'relevant_experience', 'notice_period', 'willing_to_relocate'].includes(name)) {
      logger.debug(`Professional Info Change - ${name}`, { value });
    }
    
    setProfileData(prev => ({ ...prev, [name]: value }));

    // Mark field as touched
    setTouchedFields(prev => ({ ...prev, [name]: true }));

    // Validate based on field type and set errors
    let error: string | null = null;
    
    switch (name) {
      case 'name':
        error = validateName(value);
        break;
      case 'headline':
        error = validateHeadline(value);
        break;
      case 'about':
        error = validateAbout(value);
        break;
      case 'desired_job_title':
        error = validateDesiredJobTitle(value);
        break;
      case 'work_type_preference':
        error = validateWorkTypePreference(value);
        break;
      case 'relevant_experience':
        error = validateRelevantExperience(value);
        break;
      case 'notice_period':
        // Only validate notice period if user is experienced
        if (profileData.is_fresher === false) {
          error = validateNoticePeriod(value);
        }
        break;
      case 'current_job_title':
        // Only validate if user is experienced
        if (profileData.is_fresher === false) {
          error = validateCurrentJobTitle(value);
        }
        break;
      case 'current_company':
        // Only validate if user is experienced
        if (profileData.is_fresher === false) {
          error = validateCurrentCompany(value);
        }
        break;
      default:
        break;
    }
    
    // Update validation errors
    if (error !== null) {
      setValidationErrors(prev => ({ ...prev, [name]: error || undefined }));
    } else {
      setValidationErrors(prev => {
        const updated = { ...prev };
        delete updated[name as keyof ValidationErrors];
        return updated;
      });
    }
  };

  const handleProfilePictureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        toast.error('Only JPEG and PNG images are allowed');
        e.target.value = ''; // Clear input
        return;
      }
      
      // Validate file size (max 2MB)
      if (file.size > MAX_PROFILE_PICTURE_SIZE) {
        toast.error('Profile picture must be smaller than 2MB');
        e.target.value = ''; // Clear input
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64String = e.target?.result as string;
        logger.debug('Profile picture converted to base64', {
          fileName: file.name,
          fileSize: file.size,
          base64Length: base64String.length
        });
        
        // Set the profile picture in state
        setProfilePicture(base64String);
        
        // Also update profileData to ensure it&apos;s included in form submission
        setProfileData(prev => ({
          ...prev,
          profile_picture: base64String
        }));
      };
      reader.onerror = (errorEvent) => {
        logger.error('Error reading profile picture file', { error: errorEvent });
        toast.error('Error processing the image. Please try another image.');
      };
      reader.readAsDataURL(file);
    }
  };



  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      logger.debug('Resume file selected', {
        name: file.name,
        size: file.size,
        type: file.type,
        lastModified: new Date(file.lastModified).toLocaleString()
      });
      
      // Validate file type - only PDF, DOC, DOCX
      const fileExtension = file.name.split('.').pop()?.toLowerCase();
      const allowedExtensions = ['pdf', 'doc', 'docx'];
      
      if (!ALLOWED_RESUME_TYPES.includes(file.type) && !allowedExtensions.includes(fileExtension || '')) {
        toast.error('Invalid file type. Please upload PDF, DOC, or DOCX files only.');
        e.target.value = ''; // Clear the input
        return;
      }
      
      // Validate file size - maximum 5MB
      if (file.size > MAX_RESUME_SIZE) {
        toast.error('Resume must be smaller than 5MB.');
        e.target.value = ''; // Clear the input
        return;
      }
      
      // Set the file object directly
      setResumeFile(file);
      // A manually uploaded resume replaces any Resume Builder draft.
      setUseBuilderResume?.(false);
    } else {
      // No file selected
    }
  };

  const getResumeIcon = () => {
    if (!resumeFile) return <FaFileAlt />;

    const extension = resumeFile.name.split('.').pop()?.toLowerCase();
    if (extension === 'pdf') return <FaFilePdf />;
    if (extension === 'doc' || extension === 'docx') return <FaFileWord />;
    return <FaFileAlt />;
  };

  return (
    <div className="space-y-6 sm:space-y-8 bg-white/80 dark:bg-gray-900/80 rounded-2xl sm:rounded-3xl shadow-2xl border border-blue-100 dark:border-gray-800 p-4 sm:p-6 md:p-10 max-w-4xl mx-auto backdrop-blur-xl">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-2 drop-shadow-sm">Basic Information</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-4 sm:mb-6 text-sm sm:text-base">Let employers know who you are. Fill in your basic details below.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">{}
        <div>
          <label htmlFor="name" className="block text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">Full Name<span className="text-red-500">*</span></label>
          <input
            type="text"
            id="name"
            name="name"
            value={profileData.name}
            onChange={handleProfileChange}
            required
            className={`w-full px-3 sm:px-5 py-2.5 sm:py-3 border rounded-lg sm:rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm sm:text-base placeholder-gray-400 transition-all ${
              touchedFields.name && validationErrors.name
                ? 'border-red-300 dark:border-red-600' 
                : 'border-blue-100 dark:border-gray-700'
            }`}
            placeholder="e.g., John Doe"
            autoComplete="name"
          />
          {touchedFields.name && validationErrors.name && (
            <div className="flex items-center mt-1 text-red-600 text-xs sm:text-sm">
              <FaExclamationTriangle className="mr-1 text-xs flex-shrink-0" />
              <span className="break-words">{validationErrors.name}</span>
            </div>
          )}
        </div>
        <div>
          <label htmlFor="headline" className="block text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">Designation<span className="text-red-500">*</span></label>
          <input
            type="text"
            id="headline"
            name="headline"
            value={profileData.headline}
            onChange={handleHeadlineChange}
            required
            className={`w-full px-3 sm:px-5 py-2.5 sm:py-3 border rounded-lg sm:rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm sm:text-base placeholder-gray-400 transition-all ${
              touchedFields.headline && validationErrors.headline
                ? 'border-red-300 dark:border-red-600' 
                : 'border-blue-100 dark:border-gray-700'
            }`}
            placeholder="e.g., Senior Software Engineer"
            autoComplete="organization-title"
          />
          {touchedFields.headline && validationErrors.headline && (
            <div className="flex items-center mt-1 text-red-600 text-xs sm:text-sm">
              <FaExclamationTriangle className="mr-1 text-xs flex-shrink-0" />
              <span className="break-words">{validationErrors.headline}</span>
            </div>
          )}
        </div>
        <div>
          <label htmlFor="location" className="block text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">Location<span className="text-red-500">*</span></label>
          <input
            type="text"
            id="location"
            name="location"
            value={profileData.location}
            onChange={handleLocationChange}
            required
            className={`w-full px-3 sm:px-5 py-2.5 sm:py-3 border rounded-lg sm:rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm sm:text-base placeholder-gray-400 transition-all ${
              touchedFields.location && validationErrors.location 
                ? 'border-red-300 dark:border-red-600' 
                : 'border-blue-100 dark:border-gray-700'
            }`}
            placeholder="e.g., San Francisco, CA"
            autoComplete="address-level2"
          />
          <ValidationError error={validationErrors.location} touched={touchedFields.location} />
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">Email Address<span className="text-red-500">*</span></label>
          <div className="relative">
            <input
              type="email"
              id="email"
              name="email"
              value={profileData.email}
              onChange={handleEmailChange}
              required
              disabled={!isEmailEditable || Boolean(currentUserEmail && !isEditMode)}
              readOnly={!isEmailEditable || Boolean(currentUserEmail && !isEditMode)}
              className={`w-full px-5 py-3 border rounded-xl ${
                !isEmailEditable || (currentUserEmail && !isEditMode)
                  ? 'bg-gray-100 dark:bg-gray-700 cursor-not-allowed opacity-70'
                  : 'bg-white/70 dark:bg-gray-800'
              } text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all ${
                touchedFields.email && validationErrors.email 
                  ? 'border-red-300 dark:border-red-600' 
                  : 'border-blue-100 dark:border-gray-700'
              }`}
              placeholder="e.g., john.doe@example.com"
              autoComplete="email"
            />
            {isEditMode && profileData.email && profileData.email.trim() !== '' && profileData.email !== currentUserEmail && (
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <button
                  type="button"
                  onClick={handleEmailVerifyClick}
                  className="px-3 py-1 bg-teal-600 text-white text-xs rounded-md hover:bg-teal-700 transition-colors"
                  title={`Verify new email: ${profileData.email}`}
                >
                  Verify
                </button>
              </div>
            )}
          </div>
          {!isEditMode && profileData.email && (
            <p className="text-xs text-teal-600 dark:text-teal-400 mt-1 flex items-center">
              <FiCheck className="mr-1" />
              Email auto-filled from signup and verified
            </p>
          )}
          {isEditMode && profileData.email === currentUserEmail && (
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
              Enter a new email address and click &quot;Verify&quot; to change
            </p>
          )}
          {isEditMode && profileData.email !== currentUserEmail && profileData.email && (
            <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">
              Click &quot;Verify&quot; to send OTP to {profileData.email}
            </p>
          )}
          <ValidationError error={validationErrors.email} touched={touchedFields.email} />
        </div>
        <div>
          <label htmlFor="phone" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">Phone Number<span className="text-red-500">*</span></label>
          <input
            type="tel"
            id="phone"
            name="phone"
            value={profileData.phone}
            onChange={handlePhoneChange}
            required
            className={`w-full px-5 py-3 border rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all ${
              touchedFields.phone && validationErrors.phone 
                ? 'border-red-300 dark:border-red-600' 
                : 'border-blue-100 dark:border-gray-700'
            }`}
            autoComplete="tel"
          />
          <ValidationError error={validationErrors.phone} touched={touchedFields.phone} />
        </div>

        <div>
          <label htmlFor="linkedin_profile" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">LinkedIn Profile</label>
          <input
            type="url"
            id="linkedin_profile"
            name="linkedin_profile"
            value={profileData.linkedin_profile || ''}
            onChange={handleProfileChange}
            className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all"
            placeholder="e.g., https://linkedin.com/in/yourprofile"
            autoComplete="url"
          />
        </div>
      </div>

      {/* Career Preferences Section */}
      <div className="border-t border-blue-100 dark:border-gray-700 pt-8 mt-4">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 tracking-tight">Career Preferences</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <label htmlFor="desired_job_title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Preferred Job Title<span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="desired_job_title"
              name="desired_job_title"
              value={profileData.desired_job_title || ''}
              onChange={handleProfileChange}
              required
              className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white ${
                touchedFields.desired_job_title && validationErrors.desired_job_title
                  ? 'border-red-300 dark:border-red-600' 
                  : 'border-gray-300 dark:border-gray-600'
              }`}
              placeholder="e.g., Senior Software Engineer"
            />
            {touchedFields.desired_job_title && validationErrors.desired_job_title && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <FaExclamationTriangle className="mr-1 text-xs" />
                {validationErrors.desired_job_title}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="desired_salary" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Expected Salary (Annual)<span className="text-red-500">*</span>
            </label>
            <select
              id="desired_salary"
              name="desired_salary"
              value={profileData.desired_salary || ''}
              onChange={handleProfileChange}
              required
              className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white ${
                touchedFields.desired_salary && validationErrors.desired_salary 
                  ? 'border-red-300 dark:border-red-600' 
                  : 'border-gray-300 dark:border-gray-600'
              }`}
            >
              <option value="">Select salary range</option>
              <option value="₹0-3 LPA">₹0-3 LPA</option>
              <option value="₹3-6 LPA">₹3-6 LPA</option>
              <option value="₹6-10 LPA">₹6-10 LPA</option>
              <option value="₹10-15 LPA">₹10-15 LPA</option>
              <option value="₹15-20 LPA">₹15-20 LPA</option>
              <option value="₹20-30 LPA">₹20-30 LPA</option>
              <option value="₹30-50 LPA">₹30-50 LPA</option>
              <option value="₹50+ LPA">₹50+ LPA</option>
            </select>
            {touchedFields.desired_salary && validationErrors.desired_salary && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <FaExclamationTriangle className="mr-1 text-xs" />
                {validationErrors.desired_salary}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="desired_location" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Preferred Work Location<span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="desired_location"
              name="desired_location"
              value={profileData.desired_location || ''}
              onChange={handleLocationChange}
              required
              className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white ${
                touchedFields.desired_location && validationErrors.desired_location 
                  ? 'border-red-300 dark:border-red-600' 
                  : 'border-gray-300 dark:border-gray-600'
              }`}
              placeholder="e.g., San Francisco, CA or Remote"
            />
            {touchedFields.desired_location && validationErrors.desired_location && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <FaExclamationTriangle className="mr-1 text-xs" />
                {validationErrors.desired_location}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="work_type_preference" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Work Type Preference<span className="text-red-500">*</span>
            </label>
            <select
              id="work_type_preference"
              name="work_type_preference"
              value={profileData.work_type_preference || ''}
              onChange={handleProfileChange}
              required
              className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white ${
                touchedFields.work_type_preference && validationErrors.work_type_preference
                  ? 'border-red-300 dark:border-red-600' 
                  : 'border-gray-300 dark:border-gray-600'
              }`}
            >
              <option value="">Select work type</option>
              <option value="remote">Remote</option>
              <option value="onsite">On-site</option>
              <option value="hybrid">Hybrid</option>
            </select>
            {touchedFields.work_type_preference && validationErrors.work_type_preference && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <FaExclamationTriangle className="mr-1 text-xs" />
                {validationErrors.work_type_preference}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Current Professional Information Section */}
      <div className="border-t border-blue-100 dark:border-gray-700 pt-8 mt-4">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 tracking-tight">Current Professional Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {profileData.is_fresher === false && (
            <>
              <div>
                <label htmlFor="current_job_title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Current Job Title<span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="current_job_title"
                  name="current_job_title"
                  value={profileData.current_job_title || ''}
                  onChange={handleProfileChange}
                  required
                  className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white ${
                    touchedFields.current_job_title && validationErrors.current_job_title
                      ? 'border-red-300 dark:border-red-600' 
                      : 'border-gray-300 dark:border-gray-600'
                  }`}
                  placeholder="e.g., Senior Software Engineer"
                />
                <ValidationError error={validationErrors.current_job_title} touched={touchedFields.current_job_title} />
              </div>

              <div>
                <label htmlFor="current_company" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Current Company<span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="current_company"
                  name="current_company"
                  value={profileData.current_company || ''}
                  onChange={handleProfileChange}
                  required
                  className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white ${
                    touchedFields.current_company && validationErrors.current_company
                      ? 'border-red-300 dark:border-red-600' 
                      : 'border-gray-300 dark:border-gray-600'
                  }`}
                  placeholder="e.g., Tech Company Ltd"
                />
                <ValidationError error={validationErrors.current_company} touched={touchedFields.current_company} />
              </div>

              <div>
                <label htmlFor="current_salary" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Current Salary (Annual)
                </label>
                <select
                  id="current_salary"
                  name="current_salary"
                  value={profileData.current_salary || ''}
                  onChange={handleProfileChange}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Select current salary range</option>
                  <option value="₹0-3 LPA">₹0-3 LPA</option>
                  <option value="₹3-6 LPA">₹3-6 LPA</option>
                  <option value="₹6-10 LPA">₹6-10 LPA</option>
                  <option value="₹10-15 LPA">₹10-15 LPA</option>
                  <option value="₹15-20 LPA">₹15-20 LPA</option>
                  <option value="₹20-30 LPA">₹20-30 LPA</option>
                  <option value="₹30-50 LPA">₹30-50 LPA</option>
                  <option value="₹50+ LPA">₹50+ LPA</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Total Experience<span className="text-red-500">*</span>
            </label>
            
            {/* Radio Button Selection */}
            <div className="flex flex-col sm:flex-row gap-4 mb-4">
              <label className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="experience_type"
                  value="fresher"
                  checked={profileData.is_fresher === true}
                  onChange={(e) => {
                    setProfileData(prev => ({
                      ...prev,
                      is_fresher: true,
                      relevant_experience: 'fresher',
                      experience_years: 0,
                      current_job_title: '',
                      current_company: '',
                      notice_period: ''
                    }));
                    setTouchedFields(prev => ({ ...prev, relevant_experience: true }));
                    setValidationErrors(prev => {
                      const updated = { ...prev };
                      delete updated.relevant_experience;
                      delete updated.current_job_title;
                      delete updated.current_company;
                      delete updated.notice_period;
                      return updated;
                    });
                  }}
                  className="mr-2 text-teal-600 focus:ring-teal-500"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">I'm a Fresher</span>
              </label>
              
              <label className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name="experience_type"
                  value="experienced"
                  checked={profileData.is_fresher === false}
                  onChange={(e) => {
                    setProfileData(prev => ({
                      ...prev,
                      is_fresher: false,
                      relevant_experience: '',
                      experience_years: ''
                    }));
                    setTouchedFields(prev => ({ ...prev, relevant_experience: true }));
                  }}
                  className="mr-2 text-teal-600 focus:ring-teal-500"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">I have work experience</span>
              </label>
            </div>
            
            {/* Experience Input (shown only for experienced) */}
            {profileData.is_fresher === false && (
              <div className="flex items-center gap-3 mt-2">
                <div className="flex-1">
                  <input
                    type="number"
                    name="experience_years"
                    min="0"
                    max="50"
                    step="0.5"
                    value={profileData.experience_years || ''}
                    onChange={(e) => {
                      const years = parseFloat(e.target.value) || 0;
                      setProfileData(prev => ({
                        ...prev,
                        experience_years: e.target.value,
                        relevant_experience: years > 0 ? `${years} years` : ''
                      }));
                      // Mark as touched and validate
                      setTouchedFields(prev => ({ ...prev, relevant_experience: true }));
                      const error = validateRelevantExperience(years > 0 ? `${years} years` : '');
                      setValidationErrors(prev => ({ ...prev, relevant_experience: error || undefined }));
                    }}
                    placeholder="e.g., 4.5"
                    className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white ${
                      touchedFields.relevant_experience && validationErrors.relevant_experience
                        ? 'border-red-300 dark:border-red-600' 
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                    required
                  />
                </div>
                <span className="text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">years of experience</span>
              </div>
            )}
            
            {/* Show validation error */}
            {touchedFields.relevant_experience && validationErrors.relevant_experience && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <FaExclamationTriangle className="mr-1 text-xs" />
                {validationErrors.relevant_experience}
              </div>
            )}
            
            {/* Hidden field to maintain compatibility with backend */}
            <input
              type="hidden"
              name="relevant_experience"
              value={profileData.relevant_experience || ''}
            />
          </div>

          {profileData.is_fresher === false && (
            <div>
              <label htmlFor="notice_period" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Notice Period<span className="text-red-500">*</span>
              </label>
              <select
                id="notice_period"
                name="notice_period"
                value={profileData.notice_period || ''}
                onChange={handleProfileChange}
                required
                className={`w-full px-4 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white ${
                  touchedFields.notice_period && validationErrors.notice_period
                    ? 'border-red-300 dark:border-red-600' 
                    : 'border-gray-300 dark:border-gray-600'
                }`}
              >
                <option value="">Select notice period</option>
                <option value="immediate">Immediate</option>
                <option value="15-days">15 days</option>
                <option value="1-month">1 month</option>
                <option value="2-months">2 months</option>
                <option value="3-months">3 months</option>
                <option value="other">Other</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor="willing_to_relocate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Willing to Relocate?
            </label>
            <select
              id="willing_to_relocate"
              name="willing_to_relocate"
              value={profileData.willing_to_relocate || ''}
              onChange={handleProfileChange}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="">Select option</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="about" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          About/Summary<span className="text-red-500">*</span>
        </label>
        <textarea
          id="about"
          name="about"
          value={profileData.about}
          onChange={handleProfileChange}
          rows={4}
          className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-800 dark:text-white bg-white/80 shadow-inner text-base ${
            touchedFields.about && validationErrors.about
              ? 'border-red-300 dark:border-red-600' 
              : 'border-gray-300 dark:border-gray-600'
          }`}
          placeholder="Write a brief summary about yourself, your experience, and your career goals..."
        />
        {touchedFields.about && validationErrors.about && (
          <div className="flex items-center mt-1 text-red-600 text-sm">
            <FaExclamationTriangle className="mr-1 text-xs" />
            {validationErrors.about}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Profile Picture</label>
          <div className="mt-1 flex items-center space-x-4">
            <div className="w-24 h-24 rounded-full overflow-hidden bg-gradient-to-tr from-teal-100 via-blue-100 to-white dark:from-gray-800 dark:via-gray-700 dark:to-gray-900 flex items-center justify-center shadow-lg border-2 border-teal-200 dark:border-gray-700">
              {profilePicture ? (
                <Image
                  src={profilePicture}
                  alt="Profile"
                  width={96}
                  height={96}
                  className="object-cover w-full h-full"
                />
              ) : (
                <span className="text-gray-400">No image</span>
              )
            }
            </div>
            <div className="flex flex-col space-y-2">
              <label className="px-4 py-2 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 cursor-pointer text-sm text-center shadow-md">
                <FaUpload className="inline-block mr-2" />
                Upload Photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleProfilePictureUpload}
                  aria-label="Upload profile picture"
                />
              </label>
              {profilePicture && (
                <button
                  type="button"
                  onClick={() => {
                    setProfilePicture(null);
                    // Also update profileData to ensure it&apos;s consistent
                    setProfileData(prev => ({
                      ...prev,
                      profile_picture: null
                    }));
                  }}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 text-sm shadow"
                >
                  <FaTimes className="inline-block mr-2" />
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>


      </div>

      {/* Resume Upload Section - Enhanced */}
      <div id="resume" className="mt-8">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Resume / CV <span className="text-red-500">*</span>
        </label>
        <div className="mt-1 border border-blue-100 dark:border-gray-700 rounded-xl p-5 bg-white/80 dark:bg-gray-800 shadow-lg">
          {/* 🔧 FIX: Show existing resume information if available */}
          {profileData.resume_url && typeof profileData.resume_url === 'string' && !resumeFile && (
            <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <FaFilePdf className="text-blue-600 text-xl" />
                  <div>
                    <p className="text-sm font-medium text-blue-900 dark:text-blue-200">
                      Current Resume
                    </p>
                    <p className="text-xs text-blue-600 dark:text-blue-400">
                      Your existing resume will be preserved
                    </p>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      const formattedUrl = formatResumeUrl(profileData.resume_url as string, candidateId);
                      logger.debug('Opening formatted resume URL', { url: formattedUrl });
                      if (candidateId) {
                        // Use secure endpoint with authentication via httpOnly cookies
                        fetch(formattedUrl, {
                          credentials: 'include' // Include httpOnly cookies
                        })
                        .then(response => response.blob())
                        .then(blob => {
                          const url = window.URL.createObjectURL(blob);
                          window.open(url, '_blank');
                          window.URL.revokeObjectURL(url);
                        })
                        .catch(error => {
                          logger.error('Resume view error', error);
                          toast.error('Failed to view resume. Please try again.');
                        });
                      } else {
                        window.open(formattedUrl, '_blank');
                      }
                    }}
                    className="text-xs px-2 py-1 text-blue-600 hover:text-blue-700 border border-blue-300 rounded hover:bg-blue-50"
                    title="View Current Resume"
                  >
                    View
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Resume Builder draft as the profile resume */}
          {!profileData.resume_url && !resumeFile && builderSessionId && useBuilderResume && (
            <div className="mb-4 p-3 bg-teal-50 dark:bg-teal-900/30 border border-teal-200 dark:border-teal-700 rounded-lg">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center space-x-3">
                  <FaMagic className="text-teal-600 text-xl" />
                  <div>
                    <p className="text-sm font-medium text-teal-900 dark:text-teal-200">
                      Using your Resume Builder resume
                    </p>
                    <p className="text-xs text-teal-600 dark:text-teal-400">
                      The resume you created with the AI Resume Builder will be used as your resume.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setUseBuilderResume?.(false)}
                  className="text-xs px-2 py-1 text-teal-700 hover:text-teal-800 border border-teal-300 rounded hover:bg-teal-50 dark:hover:bg-teal-900"
                >
                  Upload your own resume instead
                </button>
              </div>
            </div>
          )}

          {resumeFile ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="text-teal-600 text-2xl">
                  {getResumeIcon()}
                </div>
                <div className="truncate">
                  <p className="text-base font-semibold text-gray-900 dark:text-white truncate">
                    {resumeFile.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {(resumeFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setResumeFile(null);
                  setProfileData(prev => ({ ...prev, resume_url: prev.resume_url })); // 🔧 FIX: Keep existing resume URL
                  // If a Resume Builder draft exists, go back to using it.
                  if (builderSessionId) setUseBuilderResume?.(true);
                }}
                className="text-red-500 hover:text-red-700 bg-white dark:bg-gray-900 rounded-full p-2 shadow-md"
                title="Remove New Resume (Keep Current)"
              >
                <FaTimes />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-6">
              <FaFileAlt className="text-blue-300 dark:text-blue-500 text-4xl mb-2" />
              <p className="text-base text-gray-500 dark:text-gray-400 mb-2">
                {profileData.resume_url && typeof profileData.resume_url === 'string' 
                  ? 'Upload a new resume to replace current one'
                  : 'Upload your resume or CV (PDF, DOC, DOCX)'
                }
              </p>
              <label className="px-5 py-2 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 cursor-pointer text-base font-semibold shadow-md">
                <FaUpload className="inline-block mr-2" />
                {profileData.resume_url && typeof profileData.resume_url === 'string' ? 'Upload New Resume' : 'Browse Files'}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="hidden"
                  onChange={handleResumeUpload}
                />
              </label>
              {!profileData.resume_url && builderSessionId && !useBuilderResume && (
                <button
                  type="button"
                  onClick={() => setUseBuilderResume?.(true)}
                  className="mt-3 text-xs px-3 py-1.5 text-teal-700 dark:text-teal-300 border border-teal-300 dark:border-teal-600 rounded hover:bg-teal-50 dark:hover:bg-teal-900"
                >
                  <FaMagic className="inline-block mr-1" /> Use my Resume Builder resume instead
                </button>
              )}
            </div>
          )}
        </div>
        <p className="mt-2 text-xs text-blue-500 dark:text-blue-300">
          Accepted formats: <span className="font-semibold">PDF, DOC, DOCX</span>. Maximum file size: <span className="font-semibold">5MB</span>.
          {profileData.resume_url && typeof profileData.resume_url === 'string' && (
            <span className="block mt-1 text-green-600 dark:text-green-400">
              ✓ You have an existing resume. Upload a new file only if you want to replace it.
            </span>
          )}
        </p>
      </div>

      {/* Email Verification Modal */}
      {showEmailVerification && (
        <EmailVerification
          email={emailPendingVerification}
          onVerificationSuccess={handleEmailVerificationSuccess}
          onCancel={() => setShowEmailVerification(false)}
          isVisible={showEmailVerification}
        />
      )}
    </div>
  );
};

export default BasicInfoForm;

