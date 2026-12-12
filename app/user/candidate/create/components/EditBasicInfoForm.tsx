'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import Image from 'next/image';
import { FaUpload, FaTimes, FaFilePdf, FaFileWord, FaFileAlt, FaExclamationTriangle } from 'react-icons/fa';
import { formatResumeUrl } from '@/app/utils/url-helpers';
import { toast } from 'react-hot-toast';

logger.debug('📁 EditBasicInfoForm.tsx file loaded');

interface EditBasicInfoFormProps {
  data: any;
  onChange: (data: any) => void;
  candidateId?: string | number;
  onValidateForm?: (validator: () => boolean) => void;
}

interface ValidationErrors {
  name?: string;
  headline?: string;
  email?: string;
  phone?: string;
  location?: string;
  desired_salary?: string;
  desired_location?: string;
  about?: string;
  desired_job_title?: string;
}

interface TouchedFields {
  name?: boolean;
  headline?: boolean;
  email?: boolean;
  phone?: boolean;
  location?: boolean;
  desired_salary?: boolean;
  desired_location?: boolean;
  about?: boolean;
  desired_job_title?: boolean;
}

const EditBasicInfoForm: React.FC<EditBasicInfoFormProps> = ({
  data,
  onChange,
  candidateId,
  onValidateForm
}) => {
  logger.debug('🔄 EditBasicInfoForm loaded with data:', {
    hasData: !!data,
    resumeUrl: data?.resume_url,
    resumeUrlType: typeof data?.resume_url,
    linkedinProfile: data?.linkedin_profile,
    dataKeys: Object.keys(data || {})
  });

  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const [touchedFields, setTouchedFields] = useState<TouchedFields>({});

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
    if (!headline) return 'Designation is required'; // Now mandatory
    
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
    if (!about) return null; // About is optional
    
    const trimmedAbout = about.trim();
    if (trimmedAbout.length > 500) {
      return 'About section cannot exceed 500 characters';
    }
    if (trimmedAbout.length < 10 && trimmedAbout.length > 0) {
      return 'About section should be at least 10 characters if provided';
    }
    
    return null;
  };

  const validateDesiredJobTitle = (title: string): string | null => {
    if (!title) return null; // Desired job title is optional
    
    const trimmedTitle = title.trim();
    if (trimmedTitle.length > 80) {
      return 'Desired job title cannot exceed 80 characters';
    }
    if (trimmedTitle.length < 2 && trimmedTitle.length > 0) {
      return 'Desired job title should be at least 2 characters if provided';
    }
    
    return null;
  };

  const validateEmail = (email: string): string | null => {
    if (!email) return 'Email is required';
    
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      return 'Please enter a valid email address (e.g., user@domain.com)';
    }
    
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
    
    const digitsOnly = phone.replace(/\D/g, '');
    
    if (digitsOnly.length !== 10) {
      return 'Phone number must be exactly 10 digits';
    }
    return null;
  };

  const validateLocation = (location: string): string | null => {
    if (!location) return null;
    
    // Updated validation: allow letters, numbers, spaces, hyphens, apostrophes, and commas
    const locationRegex = /^[A-Za-z0-9\s\-',]+$/;
    if (!locationRegex.test(location)) {
      return 'Location should only contain letters, numbers, spaces, hyphens, apostrophes, and commas (e.g., Koduru, Andhra Pradesh, 521328)';
    }
    
    if (location.trim().length < 2) {
      return 'Location must be at least 2 characters long';
    }
    
    return null;
  };

  const validateSalary = (salary: string): string | null => {
    if (!salary) return 'Expected salary range is required'; // Now mandatory
    
    const validRanges = [
      '0-3', '3-6', '6-10', '10-15', '15-20', '20-30', '30-50', '50+'
    ];
    
    if (!validRanges.includes(salary)) {
      return 'Please select a valid salary range';
    }
    
    return null;
  };

  // Comprehensive form validation function
  const validateForm = (): boolean => {
    const errors: ValidationErrors = {};
    let isValid = true;

    // Validate required basic fields
    const nameError = validateName(data?.name || '');
    if (nameError) {
      errors.name = nameError;
      isValid = false;
    }

    const headlineError = validateHeadline(data?.headline || '');
    if (headlineError) {
      errors.headline = headlineError;
      isValid = false;
    }

    const emailError = validateEmail(data?.email || '');
    if (emailError) {
      errors.email = emailError;
      isValid = false;
    }

    const phoneError = validatePhone(data?.phone || '');
    if (phoneError) {
      errors.phone = phoneError;
      isValid = false;
    }

    const locationError = validateLocation(data?.location || '');
    if (locationError) {
      errors.location = locationError;
      isValid = false;
    }

    const salaryError = validateSalary(data?.desired_salary || '');
    if (salaryError) {
      errors.desired_salary = salaryError;
      isValid = false;
    }

    // Work type preference validation
    if (!data?.work_type_preference) {
      isValid = false;
    } else {
      const validTypes = ['remote', 'onsite', 'hybrid'];
      if (!validTypes.includes(data.work_type_preference)) {
        isValid = false;
      }
    }

    // Update validation errors state
    setValidationErrors(errors);
    return isValid;
  };

  // Pass validation function to parent component (silent validation only)
  useEffect(() => {
    if (onValidateForm) {
      onValidateForm(() => {
        const isValid = validateForm();
        return isValid;
      });
    }
  }, [onValidateForm]); // Silent validation for parent component use

  // Enhanced input handlers with validation
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    const updatedData = { ...data, email: value };
    onChange(updatedData);
    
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
    
    const updatedData = { ...data, phone: value };
    onChange(updatedData);
    
    setTouchedFields(prev => ({ ...prev, phone: true }));
    
    const error = validatePhone(value);
    setValidationErrors(prev => ({ ...prev, phone: error || undefined }));
  };

  const handleHeadlineChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    
    // Filter out any characters that are not allowed
    // Only allow letters, spaces, hyphens, apostrophes, periods, and commas
    value = value.replace(/[^A-Za-z\s\-'.,]/g, '');
    
    const updatedData = { ...data, headline: value };
    onChange(updatedData);

    setTouchedFields(prev => ({ ...prev, headline: true }));

    const error = validateHeadline(value);
    setValidationErrors(prev => ({ ...prev, headline: error || undefined }));
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    
    value = value.replace(/[^A-Za-z\s]/g, '');
    value = value.replace(/\s+/g, ' ').substring(0, 50);
    
    const updatedData = { ...data, [e.target.name]: value };
    onChange(updatedData);
    
    const fieldName = e.target.name as keyof TouchedFields;
    setTouchedFields(prev => ({ ...prev, [fieldName]: true }));
    
    const error = validateLocation(value);
    const errorFieldName = e.target.name as keyof ValidationErrors;
    setValidationErrors(prev => ({ ...prev, [errorFieldName]: error || undefined }));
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

  const [resumeFile, setResumeFile] = useState<File | null>(null);

  // Debug effect to track data changes
  useEffect(() => {
    logger.debug('🔄 EditBasicInfoForm data changed:', {
      hasData: !!data,
      resumeUrl: data?.resume_url,
      resumeUrlType: typeof data?.resume_url,
      linkedinProfile: data?.linkedin_profile,
      hasResumeFile: !!resumeFile,
      resumeFileName: resumeFile?.name,
      dataKeys: Object.keys(data || {})
    });
  }, [data, resumeFile]);

  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    logger.debug('🔧 Resume upload event triggered');
    const file = e.target.files?.[0];
    
    if (!file) {
      logger.debug('❌ No file selected');
      return;
    }
    
    logger.debug('🔍 File Upload Debug:', {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      lastModified: file.lastModified,
      fileObj: file
    });
    
    // Validate file type
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    const allowedExtensions = ['pdf', 'doc', 'docx'];
    const fileExtension = file.name.split('.').pop()?.toLowerCase() || '';
    
    if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(fileExtension)) {
      logger.debug('❌ Invalid file type:', { type: file.type, extension: fileExtension });
      alert('Please select a valid resume file (PDF, DOC, DOCX)');
      return;
    }
    
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      logger.debug('❌ File too large:', file.size);
      alert('Resume file should be less than 5MB');
      return;
    }
    
    logger.debug('✅ File validation passed');
    setResumeFile(file);
    logger.debug('📄 Resume file set in state:', file.name);
    
    // 🔧 FIX: Update the data with the resume file and trigger change immediately
    const updatedData = { ...data, resume_url: file };
    logger.debug('📤 Updating parent data with resume file:', {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      isFile: file instanceof File,
      updatedDataResumeType: typeof updatedData.resume_url,
      updatedDataResumeIsFile: updatedData.resume_url instanceof File
    });
    onChange(updatedData);
    
    logger.debug('🎯 Resume upload complete');
    
    // 🔧 FIX: Clear the input to allow selecting the same file again if needed
    e.target.value = '';
  };

  const getResumeIcon = () => {
    if (!resumeFile) return <FaFileAlt />;

    const extension = resumeFile.name.split('.').pop()?.toLowerCase();
    if (extension === 'pdf') return <FaFilePdf />;
    if (extension === 'doc' || extension === 'docx') return <FaFileWord />;
    return <FaFileAlt />;
  };

  const handleFieldChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    logger.debug('🔄 Field changed:', { name, value });
    
    // Log professional information field changes
    if (['current_job_title', 'current_company', 'current_salary', 'relevant_experience', 'notice_period', 'willing_to_relocate'].includes(name)) {
      logger.debug(`🏢 Professional Info Change - ${name}:`, value);
    }
    
    // Log LinkedIn profile changes specifically
    if (name === 'linkedin_profile') {
      logger.debug('🔗 LinkedIn Profile Change:', value);
    }
    
    // Mark field as touched
    setTouchedFields(prev => ({ ...prev, [name]: true }));

    // Validate based on field type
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
      case 'desired_salary':
        error = validateSalary(value);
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
    
    const updatedData = { ...data, [name]: value };
    logger.debug('📤 Calling onChange with updated data:', { [name]: value });
    logger.debug('📋 Full updated data object:', updatedData);
    onChange(updatedData);
  };

  return (
    <div className="space-y-8">
      {/* Personal Information Section */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Personal Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Full Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={data?.name || ''}
              onChange={handleFieldChange}
              className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all"
              placeholder="Enter your full name"
              required
            />
          </div>

          {/* Headline */}
          <div>
            <label htmlFor="headline" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Designation<span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="headline"
              name="headline"
              value={data?.headline || ''}
              onChange={handleHeadlineChange}
              className={`w-full px-5 py-3 border rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all ${
                validationErrors.headline && touchedFields.headline 
                  ? 'border-red-300 dark:border-red-700' 
                  : 'border-blue-100 dark:border-gray-700'
              }`}
              placeholder="e.g., Senior Frontend Developer"
            />
            {validationErrors.headline && touchedFields.headline && (
              <div className="flex items-center mt-1 text-red-600 text-sm">
                <FaExclamationTriangle className="mr-1 text-xs" />
                {validationErrors.headline}
              </div>
            )}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Email Address <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={data?.email || ''}
              onChange={handleEmailChange}
              className={`w-full px-5 py-3 border rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all ${
                validationErrors.email && touchedFields.email 
                  ? 'border-red-300 dark:border-red-700' 
                  : 'border-blue-100 dark:border-gray-700'
              }`}
              placeholder="your.email@example.com"
              required
              autoComplete="email"
            />
            <ValidationError error={validationErrors.email} touched={touchedFields.email} />
          </div>

          {/* Phone */}
          <div>
            <label htmlFor="phone" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Phone Number<span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={data?.phone || ''}
              onChange={handlePhoneChange}
              required
              className={`w-full px-5 py-3 border rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all ${
                validationErrors.phone && touchedFields.phone 
                  ? 'border-red-300 dark:border-red-700' 
                  : 'border-blue-100 dark:border-gray-700'
              }`}
              autoComplete="tel"
            />
            <ValidationError error={validationErrors.phone} touched={touchedFields.phone} />
          </div>

          {/* Location */}
          <div>
            <label htmlFor="location" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Current Location <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="location"
              name="location"
              value={data?.location || ''}
              onChange={handleLocationChange}
              className={`w-full px-5 py-3 border rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all ${
                validationErrors.location && touchedFields.location 
                  ? 'border-red-300 dark:border-red-700' 
                  : 'border-blue-100 dark:border-gray-700'
              }`}
              placeholder="e.g., Mumbai, Delhi, Bangalore"
              required
              autoComplete="address-level2"
            />
            <ValidationError error={validationErrors.location} touched={touchedFields.location} />
          </div>

          {/* LinkedIn Profile */}
          <div>
            <label htmlFor="linkedin_profile" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              LinkedIn Profile
            </label>
            <input
              type="url"
              id="linkedin_profile"
              name="linkedin_profile"
              value={data?.linkedin_profile || ''}
              onChange={handleFieldChange}
              className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all"
              placeholder="e.g., https://linkedin.com/in/yourprofile"
              autoComplete="url"
            />
          </div>
        </div>
      </div>

      {/* About Section */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">About</h3>
        <div>
          <label htmlFor="about" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
            Professional Summary <span className="text-red-500">*</span>
          </label>
          <textarea
            id="about"
            name="about"
            value={data?.about || ''}
            onChange={handleFieldChange}
            rows={5}
            className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all resize-none"
            placeholder="Write a brief summary about your professional background, key skills, and career objectives..."
            required
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            This summary will be visible to employers on your profile
          </p>
        </div>
      </div>

      {/* Current Professional Information */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Current Professional Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Current Job Title */}
          <div>
            <label htmlFor="current_job_title" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Current Job Title
            </label>
            <input
              type="text"
              id="current_job_title"
              name="current_job_title"
              value={data?.current_job_title || ''}
              onChange={handleFieldChange}
              className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all"
              placeholder="e.g., Senior Software Engineer"
              autoComplete="organization-title"
            />
          </div>

          {/* Current Company */}
          <div>
            <label htmlFor="current_company" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Current Company
            </label>
            <input
              type="text"
              id="current_company"
              name="current_company"
              value={data?.current_company || ''}
              onChange={handleFieldChange}
              className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all"
              placeholder="e.g., ABC Technologies Pvt Ltd"
              autoComplete="organization"
            />
          </div>

          {/* Current Salary */}
          <div>
            <label htmlFor="current_salary" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Current Salary (Annual)
            </label>
            <select
              id="current_salary"
              name="current_salary"
              value={data?.current_salary || ''}
              onChange={handleFieldChange}
              className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base transition-all"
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

          {/* Total Experience */}
          <div>
            <label htmlFor="relevant_experience" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Total Experience
            </label>
            <input
              type="text"
              id="relevant_experience"
              name="relevant_experience"
              value={data?.relevant_experience || ''}
              onChange={handleFieldChange}
              className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all"
              placeholder="e.g., 3 years, 5+ years"
              autoComplete="off"
            />
          </div>

          {/* Notice Period */}
          <div>
            <label htmlFor="notice_period" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Notice Period
            </label>
            <select
              id="notice_period"
              name="notice_period"
              value={data?.notice_period || ''}
              onChange={handleFieldChange}
              className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base transition-all"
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

          {/* Willing to Relocate */}
          <div>
            <label htmlFor="willing_to_relocate" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Willing to Relocate
            </label>
            <select
              id="willing_to_relocate"
              name="willing_to_relocate"
              value={data?.willing_to_relocate || ''}
              onChange={handleFieldChange}
              className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base transition-all"
            >
              <option value="">Select preference</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
              <option value="Maybe">Maybe</option>
            </select>
          </div>
        </div>
      </div>

      {/* Career Preferences */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Career Preferences</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Desired Job Title */}
          <div>
            <label htmlFor="desired_job_title" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Preferred Job Title
            </label>
            <input
              type="text"
              id="desired_job_title"
              name="desired_job_title"
              value={data?.desired_job_title || ''}
              onChange={handleFieldChange}
              className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all"
              placeholder="e.g., Lead Frontend Developer"
              autoComplete="off"
            />
          </div>

          {/* Desired Salary */}
          <div>
            <label htmlFor="desired_salary" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Expected Salary (Annual)
            </label>
            <select
              id="desired_salary"
              name="desired_salary"
              value={data?.desired_salary || ''}
              onChange={handleFieldChange}
              className={`w-full px-5 py-3 border rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base transition-all ${
                validationErrors.desired_salary && touchedFields.desired_salary 
                  ? 'border-red-300 dark:border-red-700' 
                  : 'border-blue-100 dark:border-gray-700'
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
            <ValidationError error={validationErrors.desired_salary} touched={touchedFields.desired_salary} />
          </div>

          {/* Desired Location */}
          <div>
            <label htmlFor="desired_location" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Preferred Work Location
            </label>
            <input
              type="text"
              id="desired_location"
              name="desired_location"
              value={data?.desired_location || ''}
              onChange={handleLocationChange}
              className={`w-full px-5 py-3 border rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all ${
                validationErrors.desired_location && touchedFields.desired_location 
                  ? 'border-red-300 dark:border-red-700' 
                  : 'border-blue-100 dark:border-gray-700'
              }`}
              placeholder="e.g., Bangalore, Remote, Mumbai"
              autoComplete="address-level2"
            />
            <ValidationError error={validationErrors.desired_location} touched={touchedFields.desired_location} />
          </div>

          {/* Work Type Preference */}
          <div>
            <label htmlFor="work_type_preference" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
              Work Type Preference<span className="text-red-500">*</span>
            </label>
            <select
              id="work_type_preference"
              name="work_type_preference"
              value={data?.work_type_preference || ''}
              onChange={handleFieldChange}
              className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base transition-all"
            >
              <option value="">Select work type</option>
              <option value="remote">Remote</option>
              <option value="onsite">On-site</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
        </div>
      </div>

      {/* Resume Upload Section */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Resume / CV <span className="text-red-500">*</span></h3>
        <div className="border border-blue-100 dark:border-gray-700 rounded-xl p-5 bg-white/80 dark:bg-gray-800 shadow-lg">
          {/* Debug info for resume state */}
          {process.env.NODE_ENV === 'development' && (
            <div className="mb-2 p-2 bg-yellow-100 text-xs text-gray-700 rounded">
              Debug: resumeFile={resumeFile?.name || 'null'}, data.resume_url={typeof data?.resume_url === 'string' ? 'string' : typeof data?.resume_url}
            </div>
          )}
          
          {logger.debug('🖼️ Resume section render check:', {
            hasResumeUrl: !!data?.resume_url,
            resumeUrlType: typeof data?.resume_url,
            isString: typeof data.resume_url === 'string',
            hasResumeFile: !!resumeFile,
            resumeFileType: typeof resumeFile
          })}
          
          {/* Show existing resume information if available */}
          {data?.resume_url && typeof data.resume_url === 'string' && !resumeFile && (
            <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <FaFilePdf className="text-blue-600 text-xl" />
                  <div>
                    <p className="text-sm font-medium text-blue-900 dark:text-blue-200">
                      Current Resume
                    </p>
                    <p className="text-xs text-blue-600 dark:text-blue-400">
                      Click &quot;View&quot; to see your current resume or upload a new one to replace it
                    </p>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      logger.debug('👁️ View resume clicked:', data.resume_url);
                      const formattedUrl = formatResumeUrl(data.resume_url as string, candidateId);
                      logger.debug('📄 Opening formatted resume URL:', formattedUrl);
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
                          logger.error('Resume view error:', error);
                          alert('Failed to view resume. Please try again.');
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
                  logger.debug('🗑️ Remove resume clicked');
                  setResumeFile(null);
                  
                  // Keep existing resume URL if removing new upload
                  const updatedData = { ...data };
                  if (typeof data?.resume_url === 'string') {
                    logger.debug('📋 Keeping existing resume URL:', data.resume_url);
                    updatedData.resume_url = data.resume_url;
                  } else {
                    logger.debug('🚫 Removing resume_url from data');
                    delete updatedData.resume_url;
                  }
                  logger.debug('📤 Calling onChange after resume removal');
                  onChange(updatedData);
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
                {data?.resume_url && typeof data.resume_url === 'string' 
                  ? 'Upload a new resume to replace current one'
                  : 'Upload your resume or CV (PDF, DOC, DOCX)'
                }
              </p>
              <label className="px-5 py-2 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 cursor-pointer text-base font-semibold shadow-md">
                <FaUpload className="inline-block mr-2" />
                {data?.resume_url && typeof data.resume_url === 'string' ? 'Upload New Resume' : 'Browse Files'}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="hidden"
                  onChange={handleResumeUpload}
                  onClick={(e) => {
                    logger.debug('📁 File input clicked');
                    // Clear the input value to allow selecting the same file again
                    e.currentTarget.value = '';
                  }}
                />
              </label>
            </div>
          )}
        </div>
        <p className="mt-2 text-xs text-blue-500 dark:text-blue-300">
          Accepted formats: <span className="font-semibold">PDF, DOC, DOCX</span>. Maximum file size: <span className="font-semibold">5MB</span>.
          {data?.resume_url && typeof data.resume_url === 'string' && (
            <span className="block mt-1 text-green-600 dark:text-green-400">
              ✓ You have an existing resume. Upload a new file only if you want to replace it.
            </span>
          )}
        </p>
      </div>
    </div>
  );
};

export default EditBasicInfoForm;
