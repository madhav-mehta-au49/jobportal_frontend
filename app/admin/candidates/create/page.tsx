'use client';

import React, { useState, useRef, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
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
  FaArrowLeft
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { createCandidate } from '@/app/services/candidate/candidateApi';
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

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

export default function CreateCandidatePage() {
  const router = useRouter();
  const { token } = useAdminAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const resumeInputRef = useRef<HTMLInputElement>(null);
  const profilePictureInputRef = useRef<HTMLInputElement>(null);

  // Load users without candidate profiles
  useEffect(() => {
    fetchAvailableUsers();
  }, []);

  const fetchAvailableUsers = async () => {
    if (!token) return;

    try {
      setLoadingUsers(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      // First, get all users with candidate role
      const response = await fetch(`${API_URL}/admin/users?role=candidate&per_page=100`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const data: any = await response.json();
        const users = data.users || [];

        // Get all existing candidates to check which user_ids are already used
        const candidatesResponse = await fetch(`${API_URL}/admin/candidates?per_page=1000`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
        });

        if (candidatesResponse.ok) {
          const candidatesData: any = await candidatesResponse.json();
          const existingCandidates = candidatesData.candidates || [];
          const usedUserIds = new Set(existingCandidates.map((candidate: any) => candidate.user_id));

          // Filter out users who already have candidate profiles
          const usersWithoutProfiles = users.filter((user: any) => !usedUserIds.has(user.id));

          logger.debug('🔍 Users filtering debug:', {
            totalUsers: users.length,
            existingCandidates: existingCandidates.length,
            usedUserIds: Array.from(usedUserIds),
            usersWithoutProfiles: usersWithoutProfiles.length,
            exampleCandidate: existingCandidates[0] || null
          });

          setAvailableUsers(usersWithoutProfiles);
        } else {
          logger.error('Failed to fetch candidates for filtering');
          setAvailableUsers(users); // Fallback: show all users if we can't filter
        }
      } else {
        toast.error('Failed to fetch users');
      }
    } catch (error) {
      logger.error('Error fetching users:', error);
      toast.error('Failed to fetch users');
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleUserSelect = (user: User) => {
    setSelectedUser(user);
    // Auto-fill name and email from selected user
    setProfileData(prev => ({
      ...prev,
      name: user.name,
      email: user.email,
      // Auto-derive first_name and last_name from name
      first_name: user.name ? user.name.split(' ')[0] || '' : '',
      last_name: user.name ? user.name.split(' ').slice(1).join(' ') || '' : '',
    }));
  };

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

  // Enhanced input handlers with validation
  const handleNameChange = (value: string) => {
    setProfileData(prev => ({ ...prev, name: value }));

    // Real-time validation
    if (!validateName(value)) {
      if (!value?.trim()) {
        setValidationErrors(prev => ({ ...prev, name: 'Name is required' }));
      } else if (value.trim().length > 50) {
        setValidationErrors(prev => ({ ...prev, name: 'Name cannot exceed 50 characters' }));
      } else {
        setValidationErrors(prev => ({ ...prev, name: 'Name should only contain letters, spaces, hyphens, and apostrophes' }));
      }
    } else {
      setValidationErrors(prev => ({ ...prev, name: undefined }));
    }
  };

  const handleHeadlineChange = (value: string) => {
    setProfileData(prev => ({ ...prev, headline: value }));

    // Real-time validation
    if (!validateHeadline(value)) {
      if (!value?.trim()) {
        setValidationErrors(prev => ({ ...prev, headline: 'Professional headline is required' }));
      } else if (value.trim().length < 2) {
        setValidationErrors(prev => ({ ...prev, headline: 'Professional headline must be at least 2 characters long' }));
      } else if (value.trim().length > 100) {
        setValidationErrors(prev => ({ ...prev, headline: 'Professional headline cannot exceed 100 characters' }));
      } else {
        setValidationErrors(prev => ({ ...prev, headline: 'Professional headline should only contain letters, spaces, hyphens, apostrophes, periods, and commas' }));
      }
    } else {
      setValidationErrors(prev => ({ ...prev, headline: undefined }));
    }
  };

  const handleEmailChange = (value: string) => {
    setProfileData(prev => ({ ...prev, email: value }));

    // Real-time validation
    if (!validateEmail(value)) {
      if (!value) {
        setValidationErrors(prev => ({ ...prev, email: 'Email is required' }));
      } else {
        setValidationErrors(prev => ({ ...prev, email: 'Please enter a valid email address' }));
      }
    } else {
      setValidationErrors(prev => ({ ...prev, email: undefined }));
    }
  };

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

  const handleLocationChange = (value: string) => {
    setProfileData(prev => ({ ...prev, location: value }));

    // Real-time validation
    if (!validateLocation(value)) {
      if (!value?.trim()) {
        setValidationErrors(prev => ({ ...prev, location: 'Location is required' }));
      } else if (value.trim().length < 2) {
        setValidationErrors(prev => ({ ...prev, location: 'Location must be at least 2 characters long' }));
      } else {
        setValidationErrors(prev => ({ ...prev, location: 'Location should only contain letters, numbers, spaces, hyphens, apostrophes, and commas' }));
      }
    } else {
      setValidationErrors(prev => ({ ...prev, location: undefined }));
    }
  };

  const handleAboutChange = (value: string) => {
    setProfileData(prev => ({ ...prev, about: value }));

    // Real-time validation
    if (!validateAbout(value)) {
      if (!value?.trim()) {
        setValidationErrors(prev => ({ ...prev, about: 'About section is required' }));
      } else if (value.trim().length < 10) {
        setValidationErrors(prev => ({ ...prev, about: 'About section must be at least 10 characters long' }));
      } else if (value.trim().length > 500) {
        setValidationErrors(prev => ({ ...prev, about: 'About section cannot exceed 500 characters' }));
      }
    } else {
      setValidationErrors(prev => ({ ...prev, about: undefined }));
    }
  };

  // File uploads
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [profilePicture, setProfilePicture] = useState<string | null>(null);

  // Arrays (Steps 2 & 3)
  const [educations, setEducations] = useState<Education[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);

  const steps = [
    { number: 1, title: 'Basic Information' },
    { number: 2, title: 'Education' },
    { number: 3, title: 'Skills' }
  ];

  const handleNext = () => {
    if (!isCurrentStepValid()) {
      toast.error('Please fill all required fields before proceeding');
      return;
    }

    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  // Form validation for each step
  const isCurrentStepValid = (): boolean => {
    switch (currentStep) {
      case 1:
        // Basic Information validation with comprehensive field validation
        return validateBasicInfo();

      case 2:
        // Education validation - at least one education entry
        return educations.length > 0 && educations.some(edu => edu.institution && edu.degree);

      case 3:
        // Skills validation - at least one skill
        return skills.length > 0 && skills.some(skill => skill.name);

      default:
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
    // Check if user is selected and basic fields are valid
    if (!selectedUser) {
      logger.debug('❌ No user selected');
      return false;
    }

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

    // Debug validation results
    logger.debug('🔍 Basic validation results:', {
      name: validateName(profileData.name),
      headline: validateHeadline(profileData.headline),
      email: validateEmail(profileData.email),
      phone: validatePhone(profileData.phone),
      location: validateLocation(profileData.location),
      about: validateAbout(profileData.about),
      desired_job_title: validateDesiredJobTitle(profileData.desired_job_title),
      desired_salary: validateDesiredSalary(profileData.desired_salary || ''),
      desired_location: validateDesiredLocation(profileData.desired_location),
      work_type_preference: validateWorkTypePreference(profileData.work_type_preference || ''),
      is_fresher: profileData.is_fresher,
      relevant_experience: profileData.relevant_experience
    });

    // Resume is now required for all candidates (freshers and experienced)
    const resumeValid = !!resumeFile;
    logger.debug('📄 Resume validation:', { resumeValid, is_fresher: profileData.is_fresher, hasResumeFile: !!resumeFile });

    // Experience validation based on fresher/experienced
    let experienceValid = false;
    if (profileData.is_fresher) {
      // For freshers: no additional validation needed (don't check relevant_experience)
      experienceValid = true;
      logger.debug('👶 Fresher validation: passed');
    } else {
      // For experienced: need all professional fields + relevant_experience
      experienceValid = [
        validateRelevantExperience(profileData.relevant_experience),
        validateCurrentJobTitle(profileData.current_job_title),
        validateCurrentCompany(profileData.current_company),
        validateNoticePeriod(profileData.notice_period)
      ].every(Boolean);
      logger.debug('💼 Experienced validation:', {
        relevant_experience: validateRelevantExperience(profileData.relevant_experience),
        current_job_title: validateCurrentJobTitle(profileData.current_job_title),
        current_company: validateCurrentCompany(profileData.current_company),
        notice_period: validateNoticePeriod(profileData.notice_period),
        experienceValid
      });
    }

    const result = basicValidations.every(Boolean) && resumeValid && experienceValid;
    logger.debug('✅ Final validation result:', result);

    return result;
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

    if (!selectedUser) {
      toast.error('Please select a user first');
      return;
    }

    if (!profileData.name || !profileData.email) {
      toast.error('Name and email are required');
      return;
    }

    setIsSubmitting(true);

    try {
      const candidateData = {
        ...profileData,
        user_id: selectedUser.id,
        educations: educations.filter(edu => edu.institution && edu.degree),
        skills: skills.filter(skill => skill.name),
        resume_url: resumeFile,
        profile_picture: profilePicture
      };

      await createCandidate(candidateData);

      toast.success('Candidate created successfully!');
      router.push('/admin/candidates');
    } catch (error: any) {
      logger.error('Error creating candidate:', error);
      toast.error(error.message || 'Failed to create candidate');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Basic Information</h3>

            {/* User Selection Dropdown - Admin Only */}
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h4 className="text-md font-medium text-gray-900 mb-4">Select User</h4>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Select Job Seeker (without existing profile) *
                </label>
                {loadingUsers ? (
                  <div className="flex items-center text-sm text-gray-500">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                    Loading users...
                  </div>
                ) : (
                  <select
                    value={selectedUser?.id || ''}
                    onChange={(e) => {
                      const userId = e.target.value;
                      const user = availableUsers.find(u => u.id.toString() === userId);
                      if (user) {
                        handleUserSelect(user);
                      } else {
                        setSelectedUser(null);
                        setProfileData(prev => ({ ...prev, name: '', email: '', first_name: '', last_name: '' }));
                      }
                    }}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Select a user...</option>
                    {availableUsers.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.email})
                      </option>
                    ))}
                  </select>
                )}
                <p className="mt-1 text-xs text-gray-500">
                  Only showing users with 'candidate' role who don't have existing profiles
                </p>
              </div>
            </div>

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
                    onChange={(e) => handleNameChange(e.target.value)}
                    required
                    disabled={!selectedUser}
                    className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 disabled:bg-gray-100 ${validationErrors.name ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {validationErrors.name && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.name}</p>
                  )}
                  {!selectedUser && (
                    <p className="mt-1 text-xs text-gray-500">Select a user first to enable this field</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Professional Headline / Designation *
                  </label>
                  <input
                    type="text"
                    value={profileData.headline}
                    onChange={(e) => handleHeadlineChange(e.target.value)}
                    placeholder="e.g., Senior Software Engineer with 5+ years experience"
                    className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.headline ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {validationErrors.headline && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.headline}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    value={profileData.email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    required
                    disabled={!selectedUser}
                    className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 disabled:bg-gray-100 ${validationErrors.email ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {validationErrors.email && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.email}</p>
                  )}
                  {!selectedUser && (
                    <p className="mt-1 text-xs text-gray-500">Select a user first to enable this field</p>
                  )}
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
                    className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.phone ? 'border-red-500' : 'border-gray-300'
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
                    onChange={(e) => handleLocationChange(e.target.value)}
                    placeholder="City, State, Country"
                    className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.location ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {validationErrors.location && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.location}</p>
                  )}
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
                onChange={(e) => handleAboutChange(e.target.value)}
                rows={4}
                className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.about ? 'border-red-500' : 'border-gray-300'
                  }`}
                placeholder="Tell us about yourself, your experience, and career goals... (minimum 10 characters)"
              />
              {validationErrors.about && (
                <p className="mt-1 text-sm text-red-600">{validationErrors.about}</p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                {profileData.about?.length || 0}/500 characters (minimum 10 required)
              </p>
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
                    onChange={(e) => {
                      const value = e.target.value;
                      setProfileData(prev => ({ ...prev, desired_job_title: value }));

                      if (!validateDesiredJobTitle(value)) {
                        if (!value?.trim()) {
                          setValidationErrors(prev => ({ ...prev, desired_job_title: 'Preferred job title is required' }));
                        } else if (value.trim().length < 2) {
                          setValidationErrors(prev => ({ ...prev, desired_job_title: 'Preferred job title must be at least 2 characters long' }));
                        } else if (value.trim().length > 80) {
                          setValidationErrors(prev => ({ ...prev, desired_job_title: 'Preferred job title cannot exceed 80 characters' }));
                        } else {
                          setValidationErrors(prev => ({ ...prev, desired_job_title: 'Preferred job title should only contain letters, spaces, hyphens, apostrophes, periods, and commas' }));
                        }
                      } else {
                        setValidationErrors(prev => ({ ...prev, desired_job_title: undefined }));
                      }
                    }}
                    placeholder="e.g., Senior Software Engineer"
                    className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.desired_job_title ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {validationErrors.desired_job_title && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.desired_job_title}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Expected Salary (Annual) *
                  </label>
                  <select
                    value={profileData.desired_salary || ''}
                    onChange={(e) => {
                      const value = e.target.value;
                      setProfileData(prev => ({ ...prev, desired_salary: value }));

                      if (!validateDesiredSalary(value)) {
                        setValidationErrors(prev => ({ ...prev, desired_salary: 'Please select a valid salary range' }));
                      } else {
                        setValidationErrors(prev => ({ ...prev, desired_salary: undefined }));
                      }
                    }}
                    className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.desired_salary ? 'border-red-500' : 'border-gray-300'
                      }`}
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
                  {validationErrors.desired_salary && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.desired_salary}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Preferred Work Location *
                  </label>
                  <input
                    type="text"
                    value={profileData.desired_location}
                    onChange={(e) => {
                      const value = e.target.value;
                      setProfileData(prev => ({ ...prev, desired_location: value }));

                      if (!validateDesiredLocation(value)) {
                        if (!value?.trim()) {
                          setValidationErrors(prev => ({ ...prev, desired_location: 'Preferred work location is required' }));
                        } else if (value.trim().length < 2) {
                          setValidationErrors(prev => ({ ...prev, desired_location: 'Preferred work location must be at least 2 characters long' }));
                        } else if (value.trim().length > 50) {
                          setValidationErrors(prev => ({ ...prev, desired_location: 'Preferred work location cannot exceed 50 characters' }));
                        } else {
                          setValidationErrors(prev => ({ ...prev, desired_location: 'Preferred work location should only contain letters, numbers, spaces, hyphens, apostrophes, and commas' }));
                        }
                      } else {
                        setValidationErrors(prev => ({ ...prev, desired_location: undefined }));
                      }
                    }}
                    placeholder="City, State, Country"
                    className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.desired_location ? 'border-red-500' : 'border-gray-300'
                      }`}
                  />
                  {validationErrors.desired_location && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.desired_location}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Work Type Preference *
                  </label>
                  <select
                    value={profileData.work_type_preference || ''}
                    onChange={(e) => {
                      const value = e.target.value as 'remote' | 'onsite' | 'hybrid';
                      setProfileData(prev => ({ ...prev, work_type_preference: value }));

                      if (!validateWorkTypePreference(value)) {
                        setValidationErrors(prev => ({ ...prev, work_type_preference: 'Please select a valid work type preference' }));
                      } else {
                        setValidationErrors(prev => ({ ...prev, work_type_preference: undefined }));
                      }
                    }}
                    className={`w-full px-3 py-2 border rounded-md focus:ring-teal-500 focus:border-teal-500 ${validationErrors.work_type_preference ? 'border-red-500' : 'border-gray-300'
                      }`}
                  >
                    <option value="">Select Work Type</option>
                    <option value="remote">Remote</option>
                    <option value="onsite">On-site</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                  {validationErrors.work_type_preference && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.work_type_preference}</p>
                  )}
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

      default:
        return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center mb-4">
          <button
            onClick={() => router.push('/admin/candidates')}
            className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors mr-4"
          >
            <FaArrowLeft className="mr-2 h-4 w-4" />
            Back to Candidates
          </button>
        </div>
        <h1 className="text-2xl font-bold text-gray-900">Create New Candidate</h1>
        <p className="text-gray-600">Add a new candidate profile to the system</p>
      </div>

      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => (
            <div key={step.number} className="flex items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium cursor-pointer transition-colors ${currentStep >= step.number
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
                  className={`ml-4 h-1 w-16 lg:w-24 ${currentStep > step.number ? 'bg-teal-600' : 'bg-gray-200'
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
                className={`inline-flex items-center px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white ${isCurrentStepValid()
                    ? 'bg-teal-600 hover:bg-teal-700'
                    : 'bg-gray-400 cursor-not-allowed'
                  }`}
              >
                Next
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting || !isCurrentStepValid()}
                className={`inline-flex items-center px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white ${(isSubmitting || !isCurrentStepValid())
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-teal-600 hover:bg-teal-700'
                  }`}
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Creating...
                  </>
                ) : (
                  <>
                    <FaCheck className="mr-2 h-4 w-4" />
                    Create Candidate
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
