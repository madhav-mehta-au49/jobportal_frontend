'use client';

import React, { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter, useParams } from 'next/navigation';
import { 
  FaUser, 
  FaEnvelope, 
  FaPhone, 
  FaMapMarkerAlt, 
  FaBriefcase,
  FaGraduationCap,
  FaPlus,
  FaTrash,
  FaUpload,
  FaCheck,
  FaTimes,
  FaSpinner,
  FaArrowLeft,
  FaSave
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { getCandidateBySlug, updateCandidate } from '@/app/services/candidate/candidateApi';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

interface Education {
  id: string;
  institution: string;
  degree: string;
  description: string;
}

interface Skill {
  id: string;
  name: string;
}

export default function EditCandidatePage() {
  const router = useRouter();
  const params = useParams();
  const slug = params?.slug as string;
  const { token } = useAdminAuth();
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [candidate, setCandidate] = useState<any>(null);
  const [submitClicked, setSubmitClicked] = useState(false);
  const resumeInputRef = useRef<HTMLInputElement>(null);
  const profilePictureInputRef = useRef<HTMLInputElement>(null);

  // Basic Information - matching create form structure exactly
  const [profileData, setProfileData] = useState({
    name: '',
    headline: '',
    location: '',
    about: '',
    email: '',
    phone: '',
    website: '',
    resume_url: null as string | null,
    resume_filename: undefined as string | undefined,
    desired_job_title: '',
    desired_salary: undefined as string | undefined,
    desired_location: '',
    work_type_preference: undefined as 'remote' | 'onsite' | 'hybrid' | undefined,
    // New fields for Job Apply Form sync
    linkedin_profile: '',
    current_job_title: '',
    current_company: '',
    current_salary: undefined as string | undefined,
    relevant_experience: '',
    notice_period: '',
    willing_to_relocate: '',
    // NEW EXPERIENCE FIELDS for Hybrid Approach:
    is_fresher: true, // Default to fresher
    experience_years: 0,
    // Additional fields
    first_name: '',
    last_name: '',
  });

  // File uploads
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [profilePicture, setProfilePicture] = useState<string | null>(null);

  // Validation errors state
  const [validationErrors, setValidationErrors] = useState<{
    name?: string;
    headline?: string;
    email?: string;
    phone?: string;
    location?: string;
    about?: string;
    desired_job_title?: string;
    desired_salary?: string;
    desired_location?: string;
    work_type_preference?: string;
    relevant_experience?: string;
    current_job_title?: string;
    current_company?: string;
    notice_period?: string;
  }>({});

  // Enhanced input handlers with validation (same as create form)
  const handlePhoneChange = (value: string) => {
    // Allow only digits during input
    const digitsOnly = value.replace(/\D/g, '');
    
    // Limit to 10 digits
    if (digitsOnly.length <= 10) {
      setProfileData(prev => ({ ...prev, phone: digitsOnly }));
      
      // Real-time validation
      if (!validatePhone(digitsOnly)) {
        if (!digitsOnly) {
          setValidationErrors(prev => ({ ...prev, phone: 'Phone number is required' }));
        } else {
          setValidationErrors(prev => ({ ...prev, phone: 'Phone number must be exactly 10 digits' }));
        }
      } else {
        setValidationErrors(prev => ({ ...prev, phone: undefined }));
      }
    }
  };

  // Arrays (Steps 2 & 3)
  const [educations, setEducations] = useState<Education[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);

  const steps = [
    { number: 1, title: 'Basic Information' },
    { number: 2, title: 'Education' },
    { number: 3, title: 'Skills' }
  ];

  useEffect(() => {
    if (slug) {
      loadCandidate();
    }
  }, [slug]);

  const loadCandidate = async () => {
    try {
      setIsLoading(true);
      const candidateData = await getCandidateBySlug(slug);
      
      setCandidate(candidateData);
      
      // Populate form data - matching create form structure
      setProfileData({
        name: candidateData.name || '',
        headline: candidateData.headline || '',
        location: candidateData.location || '',
        about: candidateData.about || '',
        email: candidateData.email || '',
        phone: candidateData.phone || '',
        website: candidateData.website || '',
        resume_url: candidateData.resume_url || null,
        resume_filename: candidateData.resume_filename || undefined,
        desired_job_title: candidateData.desired_job_title || '',
        desired_salary: candidateData.desired_salary || undefined,
        desired_location: candidateData.desired_location || '',
        work_type_preference: candidateData.work_type_preference || undefined,
        linkedin_profile: candidateData.linkedin_profile || '',
        current_job_title: candidateData.current_job_title || '',
        current_company: candidateData.current_company || '',
        current_salary: candidateData.current_salary || undefined,
        relevant_experience: candidateData.relevant_experience || '',
        notice_period: candidateData.notice_period || '',
        willing_to_relocate: candidateData.willing_to_relocate || '',
        // Determine if fresher based on experience data
        is_fresher: !candidateData.current_job_title && !candidateData.current_company && !candidateData.relevant_experience,
        experience_years: (() => {
          // If experience_years exists, use it
          if (candidateData.experience_years) return candidateData.experience_years;
          // Otherwise, extract from relevant_experience if it's in "X years" format
          const experienceStr = candidateData.relevant_experience || '';
          const match = experienceStr.match(/^(\d+\.?\d*)\s*years?$/i);
          return match ? parseFloat(match[1]) : 0;
        })(),
        first_name: candidateData.first_name || '',
        last_name: candidateData.last_name || '',
      });

      setEducations(candidateData.educations || []);
      setSkills(candidateData.skills || []);
      setProfilePicture(candidateData.profile_picture || null);
      
    } catch (error: any) {
      logger.error('Error loading candidate:', error);
      toast.error('Failed to load candidate data');
      router.push('/admin/candidates');
    } finally {
      setIsLoading(false);
    }
  };

  const handleNext = () => {
    logger.debug('👉 HandleNext called - Current Step:', currentStep, 'Steps Length:', steps.length);
    
    if (!isCurrentStepValid()) {
      logger.debug('❌ Current step validation failed, cannot proceed');
      toast.error('Please fill all required fields before proceeding');
      return;
    }
    
    if (currentStep < steps.length) {
      const nextStep = currentStep + 1;
      logger.debug('✅ Moving to next step:', nextStep);
      setCurrentStep(nextStep);
    } else {
      logger.debug('⚠️ Already at last step');
    }
  };

  const handleSubmitClick = () => {
    logger.debug('🎯 Submit button clicked explicitly');
    setSubmitClicked(true);
    // The form submission will be handled by the form's onSubmit handler
  };

  // Form validation for each step
  const isCurrentStepValid = (): boolean => {
    logger.debug('🔍 Validating step:', currentStep);
    
    switch (currentStep) {
      case 1:
        // Basic Information validation with comprehensive field validation
        const basicValid = validateBasicInfo();
        logger.debug('📝 Basic Info validation result:', basicValid);
        return basicValid;

      case 2:
        // Education validation - at least one education entry
        const eduValid = educations.length > 0 && educations.some(edu => edu.institution && edu.degree);
        logger.debug('🎓 Education validation result:', eduValid, 'Education count:', educations.length);
        return eduValid;

      case 3:
        // Skills validation - at least one skill
        const skillsValid = skills.length > 0 && skills.some(skill => skill.name);
        logger.debug('💼 Skills validation result:', skillsValid, 'Skills count:', skills.length);
        return skillsValid;

      default:
        logger.debug('❓ Unknown step, returning true');
        return true;
    }
  };

  // Comprehensive validation functions
  const validateName = (name: string): boolean => {
    if (!name?.trim()) return false;
    const trimmedName = name.trim();
    if (trimmedName.length === 0 || trimmedName.length > 50) return false;
    const nameRegex = /^[A-Za-z\s\-']+$/;
    return nameRegex.test(trimmedName);
  };

  const validateHeadline = (headline: string): boolean => {
    if (!headline?.trim()) return false;
    const trimmedHeadline = headline.trim();
    if (trimmedHeadline.length < 2 || trimmedHeadline.length > 100) return false;
    const headlineRegex = /^[A-Za-z\s\-'.,]+$/;
    return headlineRegex.test(trimmedHeadline);
  };

  const validateEmail = (email: string): boolean => {
    if (!email) return false;
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) return false;
    if (email.includes('..') || email.startsWith('.') || email.endsWith('.')) return false;
    return true;
  };

  const validatePhone = (phone: string): boolean => {
    if (!phone?.trim()) return false;
    const digitsOnly = phone.replace(/\D/g, '');
    return digitsOnly.length === 10;
  };

  const validateLocation = (location: string): boolean => {
    if (!location?.trim()) return false;
    const trimmed = location.trim();
    if (trimmed.length < 2) return false;
    const locationRegex = /^[A-Za-z0-9\s\-',]+$/;
    return locationRegex.test(trimmed);
  };

  const validateAbout = (about: string): boolean => {
    if (!about?.trim()) return false;
    const trimmed = about.trim();
    return trimmed.length >= 10 && trimmed.length <= 500;
  };

  const validateDesiredJobTitle = (title: string): boolean => {
    if (!title?.trim()) return false;
    const trimmed = title.trim();
    if (trimmed.length < 2 || trimmed.length > 80) return false;
    // Only letters, spaces, hyphens, apostrophes, periods, and commas
    const titleRegex = /^[A-Za-z\s\-'.,]+$/;
    return titleRegex.test(trimmed);
  };

  const validateDesiredSalary = (salary: string): boolean => {
    if (!salary) return false;
    const validRanges = [
      '₹0-3 LPA', '₹3-6 LPA', '₹6-10 LPA', '₹10-15 LPA', 
      '₹15-25 LPA', '₹25-40 LPA', '₹40-50 LPA', '₹50+ LPA'
    ];
    return validRanges.includes(salary);
  };

  const validateDesiredLocation = (location: string): boolean => {
    if (!location?.trim()) return false;
    const trimmed = location.trim();
    if (trimmed.length < 2 || trimmed.length > 50) return false;
    // Only letters, numbers, spaces, hyphens, apostrophes, and commas
    const locationRegex = /^[A-Za-z0-9\s\-',]+$/;
    return locationRegex.test(trimmed);
  };

  const validateWorkTypePreference = (workType: string): boolean => {
    if (!workType) return false;
    const validTypes = ['remote', 'onsite', 'hybrid'];
    return validTypes.includes(workType);
  };

  const validateRelevantExperience = (experience: string): boolean => {
    if (!experience?.trim()) return false;
    const trimmed = experience.trim();
    return trimmed.length >= 1;
  };

  const validateCurrentJobTitle = (title: string): boolean => {
    if (!title?.trim()) return false;
    const trimmed = title.trim();
    return trimmed.length >= 2 && trimmed.length <= 100;
  };

  const validateCurrentCompany = (company: string): boolean => {
    if (!company?.trim()) return false;
    const trimmed = company.trim();
    return trimmed.length >= 2 && trimmed.length <= 100;
  };

  const validateNoticePeriod = (noticePeriod: string): boolean => {
    if (!noticePeriod) return false;
    const validPeriods = ['immediate', '15-days', '1-month', '2-months', '3-months'];
    return validPeriods.includes(noticePeriod);
  };

  const validateBasicInfo = (): boolean => {
    // Validate all mandatory fields
    const basicValidations = [
      validateName(profileData.name),
      validateHeadline(profileData.headline),
      validateEmail(profileData.email),
      validatePhone(profileData.phone),
      validateLocation(profileData.location),
      validateAbout(profileData.about),
      validateDesiredJobTitle(profileData.desired_job_title),
      validateDesiredSalary(profileData.desired_salary || ''),
      validateDesiredLocation(profileData.desired_location),
      validateWorkTypePreference(profileData.work_type_preference || '')
    ];

    // Resume is now required for all candidates (and only if not already uploaded)
    const resumeValid = !!(resumeFile || profileData.resume_url);

    // Experience validation based on fresher/experienced
    let experienceValid = false;
    if (profileData.is_fresher) {
      // For freshers: no additional validation needed (don't check relevant_experience)
      experienceValid = true;
    } else {
      // For experienced: need all professional fields + relevant_experience
      experienceValid = [
        validateRelevantExperience(profileData.relevant_experience),
        validateCurrentJobTitle(profileData.current_job_title),
        validateCurrentCompany(profileData.current_company),
        validateNoticePeriod(profileData.notice_period)
      ].every(Boolean);
    }

    return basicValidations.every(Boolean) && resumeValid && experienceValid;
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'resume' | 'profile_picture') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (type === 'resume') {
      setResumeFile(file);
    } else if (type === 'profile_picture') {
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setProfilePicture(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const addEducation = () => {
    setEducations(prev => [...prev, {
      id: Date.now().toString(),
      institution: '',
      degree: '',
      description: ''
    }]);
  };

  const updateEducation = (id: string, field: keyof Education, value: string | boolean) => {
    setEducations(prev => prev.map(edu => 
      edu.id === id ? { ...edu, [field]: value } : edu
    ));
  };

  const removeEducation = (id: string) => {
    setEducations(prev => prev.filter(edu => edu.id !== id));
  };

  const addSkill = () => {
    setSkills(prev => [...prev, {
      id: Date.now().toString(),
      name: ''
    }]);
  };

  const updateSkill = (id: string, value: string) => {
    setSkills(prev => prev.map(skill => 
      skill.id === id ? { ...skill, name: value } : skill
    ));
  };

  const removeSkill = (id: string) => {
    setSkills(prev => prev.filter(skill => skill.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    logger.debug('🚀 HandleSubmit called - Current Step:', currentStep);
    logger.debug('🔍 Event details:', e.type, e.target);

    // Only submit when on the final step (3) and all validations pass
    if (currentStep !== 3) {
      logger.debug('❌ Not on final step, preventing submission');
      toast.error('Please complete all steps before submitting');
      return;
    }

    // Additional safety check - make sure this is an intentional submission
    if (isSubmitting) {
      logger.debug('❌ Already submitting, preventing duplicate submission');
      return;
    }

    // Require explicit button click - prevent automatic submission
    if (!submitClicked) {
      logger.debug('❌ Submit not clicked, preventing automatic submission');
      return;
    }

    if (!isCurrentStepValid()) {
      logger.debug('❌ Current step validation failed');
      toast.error('Please fill all required fields before updating');
      return;
    }

    logger.debug('✅ Validation passed, starting submission...');
    setIsSubmitting(true);

    try {
      const candidateData = {
        ...profileData,
        educations: educations.filter(edu => edu.institution && edu.degree),
        skills: skills.filter(skill => skill.name),
        resume_url: resumeFile,
        profile_picture: profilePicture
      };

      logger.debug('📤 Submitting candidate data:', candidateData);
      
      // Use candidate ID instead of slug for the API call
      if (!candidate?.id) {
        throw new Error('Candidate ID is required for update');
      }
      
      await updateCandidate(candidate.id, candidateData);
      
      toast.success('Candidate updated successfully!');
      router.push('/admin/candidates');
    } catch (error: any) {
      logger.error('❌ Error updating candidate:', error);
      toast.error(error.message || 'Failed to update candidate');
    } finally {
      setIsSubmitting(false);
      setSubmitClicked(false); // Reset the click state
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Basic Information</h3>
            
            {/* Profile Picture Upload */}
            <div className="flex items-center space-x-6">
              <div className="flex-shrink-0">
                {profilePicture ? (
                  <img
                    className="h-20 w-20 rounded-full object-cover"
                    src={profilePicture}
                    alt="Profile preview"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-full bg-gray-200 flex items-center justify-center">
                    <FaUser className="h-8 w-8 text-gray-400" />
                  </div>
                )}
              </div>
              <div>
                <input
                  type="file"
                  ref={profilePictureInputRef}
                  onChange={(e) => handleFileUpload(e, 'profile_picture')}
                  accept="image/*"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => profilePictureInputRef.current?.click()}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <FaUpload className="mr-2 h-4 w-4" />
                  Upload Photo
                </button>
                <p className="mt-1 text-xs text-gray-500">JPG, PNG up to 2MB</p>
              </div>
            </div>

            {/* Personal Information */}
            <div>
              <h4 className="text-md font-medium text-gray-900 mb-4">Personal Information</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={profileData.name}
                    onChange={(e) => setProfileData(prev => ({ ...prev, name: e.target.value }))}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Professional Headline / Designation *
                  </label>
                  <input
                    type="text"
                    value={profileData.headline}
                    onChange={(e) => setProfileData(prev => ({ ...prev, headline: e.target.value }))}
                    placeholder="e.g., Senior Software Engineer with 5+ years experience"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={profileData.phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="Enter 10-digit phone number"
                    maxLength={10}
                    className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${
                      validationErrors.phone ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {validationErrors.phone && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.phone}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500">Enter exactly 10 digits</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Location *
                  </label>
                  <input
                    type="text"
                    value={profileData.location}
                    onChange={(e) => setProfileData(prev => ({ ...prev, location: e.target.value }))}
                    placeholder="City, State, Country"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    LinkedIn Profile
                  </label>
                  <input
                    type="url"
                    value={profileData.linkedin_profile}
                    onChange={(e) => setProfileData(prev => ({ ...prev, linkedin_profile: e.target.value }))}
                    placeholder="https://linkedin.com/in/yourprofile"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>
              </div>
            </div>

            {/* About Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                About / Professional Summary *
              </label>
              <textarea
                value={profileData.about}
                onChange={(e) => setProfileData(prev => ({ ...prev, about: e.target.value }))}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                placeholder="Tell us about yourself, your experience, and career goals..."
              />
            </div>

            {/* Career Preferences */}
            <div>
              <h4 className="text-md font-medium text-gray-900 mb-4">Career Preferences</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Preferred Job Title *
                  </label>
                  <input
                    type="text"
                    value={profileData.desired_job_title}
                    onChange={(e) => setProfileData(prev => ({ ...prev, desired_job_title: e.target.value }))}
                    placeholder="e.g., Senior Software Engineer"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Expected Salary (Annual) *
                  </label>
                  <select
                    value={profileData.desired_salary || ''}
                    onChange={(e) => setProfileData(prev => ({ ...prev, desired_salary: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                  >
                    <option value="">Select salary range</option>
                    <option value="₹0-3 LPA">₹0-3 LPA</option>
                    <option value="₹3-6 LPA">₹3-6 LPA</option>
                    <option value="₹6-10 LPA">₹6-10 LPA</option>
                    <option value="₹10-15 LPA">₹10-15 LPA</option>
                    <option value="₹15-25 LPA">₹15-25 LPA</option>
                    <option value="₹25-40 LPA">₹25-40 LPA</option>
                    <option value="₹40-50 LPA">₹40-50 LPA</option>
                    <option value="₹50+ LPA">₹50+ LPA</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Preferred Work Location *
                  </label>
                  <input
                    type="text"
                    value={profileData.desired_location}
                    onChange={(e) => setProfileData(prev => ({ ...prev, desired_location: e.target.value }))}
                    placeholder="City, State, Country"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Work Type Preference *
                  </label>
                  <select
                    value={profileData.work_type_preference || ''}
                    onChange={(e) => setProfileData(prev => ({ ...prev, work_type_preference: e.target.value as 'remote' | 'onsite' | 'hybrid' }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                  >
                    <option value="">Select Work Type</option>
                    <option value="remote">Remote</option>
                    <option value="onsite">On-site</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Experience Information */}
            <div>
              <h4 className="text-md font-medium text-gray-900 mb-4">Experience Information</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Experience Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Experience Level *
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="experienceType"
                        checked={profileData.is_fresher === true}
                        onChange={() => setProfileData(prev => ({ 
                          ...prev, 
                          is_fresher: true,
                          experience_years: 0,
                          current_job_title: '',
                          current_company: '',
                          current_salary: undefined,
                          notice_period: '',
                          relevant_experience: 'fresher' // Set this for freshers
                        }))}
                        className="mr-2"
                      />
                      I'm a fresher / Entry level
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="experienceType"
                        checked={profileData.is_fresher === false}
                        onChange={() => setProfileData(prev => ({ 
                          ...prev, 
                          is_fresher: false, 
                          willing_to_relocate: '',
                          relevant_experience: '' // Clear this for experienced candidates to enter manually
                        }))}
                        className="mr-2"
                      />
                      I have work experience
                    </label>
                  </div>
                </div>

                {/* For Freshers: Show Willing to Relocate on the right */}
                {profileData.is_fresher && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Willing to Relocate?
                    </label>
                    <select
                      value={profileData.willing_to_relocate}
                      onChange={(e) => setProfileData(prev => ({ ...prev, willing_to_relocate: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                    >
                      <option value="">Select Option</option>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </div>
                )}

                {/* For Experienced: Show Total Relevant Experience on the right */}
                {!profileData.is_fresher && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Total Relevant Experience *
                    </label>
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <input
                          type="number"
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
                          }}
                          placeholder="e.g., 4.5"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                        />
                      </div>
                      <span className="text-sm text-gray-600 whitespace-nowrap">years of experience</span>
                    </div>
                  </div>
                )}
              </div>

              {/* For Experienced: Show professional fields below */}
              {!profileData.is_fresher && (
                <div className="mt-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Current Job Title *
                      </label>
                      <input
                        type="text"
                        value={profileData.current_job_title}
                        onChange={(e) => setProfileData(prev => ({ ...prev, current_job_title: e.target.value }))}
                        placeholder="e.g., Software Engineer"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Current Company *
                      </label>
                      <input
                        type="text"
                        value={profileData.current_company}
                        onChange={(e) => setProfileData(prev => ({ ...prev, current_company: e.target.value }))}
                        placeholder="e.g., Google Inc."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Notice Period *
                      </label>
                      <select
                        value={profileData.notice_period}
                        onChange={(e) => setProfileData(prev => ({ ...prev, notice_period: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                      >
                        <option value="">Select Notice Period</option>
                        <option value="immediate">Immediate</option>
                        <option value="15-days">15 days</option>
                        <option value="1-month">1 month</option>
                        <option value="2-months">2 months</option>
                        <option value="3-months">3 months</option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Willing to Relocate?
                      </label>
                      <select
                        value={profileData.willing_to_relocate}
                        onChange={(e) => setProfileData(prev => ({ ...prev, willing_to_relocate: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                      >
                        <option value="">Select Option</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Resume Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Resume *
              </label>
              <div className="flex items-center space-x-4">
                <input
                  type="file"
                  ref={resumeInputRef}
                  onChange={(e) => handleFileUpload(e, 'resume')}
                  accept=".pdf,.doc,.docx"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => resumeInputRef.current?.click()}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <FaUpload className="mr-2 h-4 w-4" />
                  Upload Resume
                </button>
                {resumeFile && (
                  <span className="text-sm text-gray-600">
                    {resumeFile.name}
                  </span>
                )}
                {profileData.resume_url && !resumeFile && (
                  <span className="text-sm text-gray-600">
                    Current: {profileData.resume_filename || 'Resume uploaded'}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-gray-500">
                PDF, DOC, DOCX up to 5MB (Required for all candidates)
              </p>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">Education</h3>
              <button
                type="button"
                onClick={addEducation}
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-teal-600 hover:bg-teal-700"
              >
                <FaPlus className="mr-2 h-4 w-4" />
                Add Education
              </button>
            </div>

            {educations.length === 0 ? (
              <div className="text-center py-6 border-2 border-dashed border-gray-300 rounded-lg">
                <FaGraduationCap className="mx-auto h-8 w-8 text-gray-400" />
                <p className="mt-2 text-sm text-gray-600">No education added yet</p>
                <button
                  type="button"
                  onClick={addEducation}
                  className="mt-2 text-teal-600 hover:text-teal-500"
                >
                  Add your first education
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {educations.map((education) => (
                  <div key={education.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-4">
                      <h4 className="text-md font-medium text-gray-900">Education Entry</h4>
                      <button
                        type="button"
                        onClick={() => removeEducation(education.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <FaTrash className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          School/Institution *
                        </label>
                        <input
                          type="text"
                          value={education.institution}
                          onChange={(e) => updateEducation(education.id, 'institution', e.target.value)}
                          placeholder="e.g., Stanford University"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Degree *
                        </label>
                        <input
                          type="text"
                          value={education.degree}
                          onChange={(e) => updateEducation(education.id, 'degree', e.target.value)}
                          placeholder="e.g., Bachelor of Science"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                        />
                      </div>
                    </div>

                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                      </label>
                      <textarea
                        value={education.description}
                        onChange={(e) => updateEducation(education.id, 'description', e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                        placeholder="Describe your achievements, relevant coursework, etc."
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">Skills</h3>
              <button
                type="button"
                onClick={addSkill}
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-teal-600 hover:bg-teal-700"
              >
                <FaPlus className="mr-2 h-4 w-4" />
                Add Skill
              </button>
            </div>

            {skills.length === 0 ? (
              <div className="text-center py-6 border-2 border-dashed border-gray-300 rounded-lg">
                <p className="text-sm text-gray-600">No skills added yet</p>
                <button
                  type="button"
                  onClick={addSkill}
                  className="mt-2 text-teal-600 hover:text-teal-500"
                >
                  Add your first skill
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {skills.map((skill) => (
                  <div key={skill.id} className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={skill.name}
                      onChange={(e) => updateSkill(skill.id, e.target.value)}
                      placeholder="Skill name"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                    />
                    <button
                      type="button"
                      onClick={() => removeSkill(skill.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <FaTrash className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">Education</h3>
              <button
                type="button"
                onClick={addEducation}
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-teal-600 hover:bg-teal-700"
              >
                <FaPlus className="mr-2 h-4 w-4" />
                Add Education
              </button>
            </div>

            {educations.length === 0 ? (
              <div className="text-center py-6 border-2 border-dashed border-gray-300 rounded-lg">
                <FaGraduationCap className="mx-auto h-8 w-8 text-gray-400" />
                <p className="mt-2 text-sm text-gray-600">No education added yet</p>
                <button
                  type="button"
                  onClick={addEducation}
                  className="mt-2 text-teal-600 hover:text-teal-500"
                >
                  Add your first education
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {educations.map((education) => (
                  <div key={education.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-4">
                      <h4 className="text-md font-medium text-gray-900">Education Entry</h4>
                      <button
                        type="button"
                        onClick={() => removeEducation(education.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <FaTrash className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          School/Institution *
                        </label>
                        <input
                          type="text"
                          value={education.institution}
                          onChange={(e) => updateEducation(education.id, 'institution', e.target.value)}
                          placeholder="e.g., Stanford University"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Degree *
                        </label>
                        <input
                          type="text"
                          value={education.degree}
                          onChange={(e) => updateEducation(education.id, 'degree', e.target.value)}
                          placeholder="e.g., Bachelor of Science"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                        />
                      </div>
                    </div>

                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                      </label>
                      <textarea
                        value={education.description}
                        onChange={(e) => updateEducation(education.id, 'description', e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                        placeholder="Describe your achievements, relevant coursework, etc."
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">Skills</h3>
              <button
                type="button"
                onClick={addSkill}
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-teal-600 hover:bg-teal-700"
              >
                <FaPlus className="mr-2 h-4 w-4" />
                Add Skill
              </button>
            </div>

            {skills.length === 0 ? (
              <div className="text-center py-6 border-2 border-dashed border-gray-300 rounded-lg">
                <p className="text-sm text-gray-600">No skills added yet</p>
                <button
                  type="button"
                  onClick={addSkill}
                  className="mt-2 text-teal-600 hover:text-teal-500"
                >
                  Add your first skill
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {skills.map((skill) => (
                  <div key={skill.id} className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={skill.name}
                      onChange={(e) => updateSkill(skill.id, e.target.value)}
                      placeholder="Skill name"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-teal-500 focus:border-teal-500"
                    />
                    <button
                      type="button"
                      onClick={() => removeSkill(skill.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <FaTrash className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <FaSpinner className="animate-spin h-8 w-8 text-teal-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading candidate data...</p>
        </div>
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="text-center py-12">
        <FaUser className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Candidate not found</h3>
        <p className="mt-1 text-sm text-gray-500">The candidate you&apos;re looking for doesn&apos;t exist.</p>
        <div className="mt-6">
          <button
            onClick={() => router.push('/admin/candidates')}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700"
          >
            <FaArrowLeft className="mr-2 h-4 w-4" />
            Back to Candidates
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center space-x-4 mb-4">
          <button
            onClick={() => router.push('/admin/candidates')}
            className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <FaArrowLeft className="mr-2 h-4 w-4" />
            Back
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Edit Candidate</h1>
            <p className="text-gray-600">Update {candidate.name}&apos;s profile information</p>
          </div>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => (
            <div key={step.number} className="flex items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium cursor-pointer transition-colors ${
                  currentStep >= step.number
                    ? 'bg-teal-600 text-white'
                    : 'bg-gray-200 text-gray-600'
                }`}
                onClick={() => setCurrentStep(step.number)}
              >
                {currentStep > step.number ? <FaCheck size={12} /> : step.number}
              </div>
              <span className="ml-2 text-sm font-medium text-gray-900 hidden md:block">
                {step.title}
              </span>
              {index < steps.length - 1 && (
                <div
                  className={`ml-4 h-1 w-16 lg:w-24 ${
                    currentStep > step.number ? 'bg-teal-600' : 'bg-gray-200'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Form Content */}
      <form onSubmit={handleSubmit}>
        <div className="bg-white shadow rounded-lg p-6 mb-6">
          {renderStep()}
        </div>

        {/* Navigation Buttons */}
        <div className="flex justify-between">
          <div>
            {currentStep > 1 && (
              <button
                type="button"
                onClick={handlePrevious}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                Previous
              </button>
            )}
          </div>

          <div className="flex space-x-3">
            <button
              type="button"
              onClick={() => router.push('/admin/candidates')}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              <FaTimes className="mr-2 h-4 w-4" />
              Cancel
            </button>

            {currentStep < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                disabled={!isCurrentStepValid()}
                className={`inline-flex items-center px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white ${
                  isCurrentStepValid() 
                    ? 'bg-teal-600 hover:bg-teal-700' 
                    : 'bg-gray-400 cursor-not-allowed'
                }`}
              >
                Next
              </button>
            ) : (
              <button
                type="submit"
                onClick={handleSubmitClick}
                disabled={isSubmitting || !isCurrentStepValid()}
                className={`inline-flex items-center px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white ${
                  (isSubmitting || !isCurrentStepValid()) 
                    ? 'bg-gray-400 cursor-not-allowed' 
                    : 'bg-teal-600 hover:bg-teal-700'
                }`}
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Updating...
                  </>
                ) : (
                  <>
                    <FaSave className="mr-2 h-4 w-4" />
                    Update Candidate
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
