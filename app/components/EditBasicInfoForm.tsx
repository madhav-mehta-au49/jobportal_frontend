'use client';

import React, { useState } from 'react';
import { logger } from '@/app/lib/logger';
import Image from 'next/image';
import { FaUpload, FaTimes, FaFilePdf, FaFileWord, FaFileAlt, FaExclamationTriangle } from 'react-icons/fa';
import { FiMail, FiCheck, FiEdit } from 'react-icons/fi';
import EmailVerification from '@/app/components/EmailVerification';

interface ProfileData {
  name: string;
  headline: string;
  location: string;
  email: string;
  phone: string;
  website: string;
  linkedin_profile: string;
  about: string;
  desired_job_title: string;
  desired_salary: string;
  desired_location: string;
  work_type_preference: string;
  current_job_title: string;
  current_company: string;
  current_salary: string;
  relevant_experience: string;
  notice_period: string;
  willing_to_relocate: string;
  availability_date: string;
  profile_picture?: string;
  resume_url?: string | File;
}

interface EditBasicInfoFormProps {
  profileData: ProfileData;
  setProfileData: React.Dispatch<React.SetStateAction<ProfileData>>;
  profilePicture: string | null;
  setProfilePicture: React.Dispatch<React.SetStateAction<string | null>>;
  resumeFile: File | null;
  setResumeFile: React.Dispatch<React.SetStateAction<File | null>>;
  isEditMode?: boolean;
}

interface ValidationErrors {
  email?: string;
  phone?: string;
  location?: string;
  desired_salary?: string;
  desired_location?: string;
}

interface TouchedFields {
  email?: boolean;
  phone?: boolean;
  location?: boolean;
  desired_salary?: boolean;
  desired_location?: boolean;
}

const EditBasicInfoForm: React.FC<EditBasicInfoFormProps> = ({
  profileData,
  setProfileData,
  profilePicture,
  setProfilePicture,
  resumeFile,
  setResumeFile,
  isEditMode = false
}) => {
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const [touchedFields, setTouchedFields] = useState<TouchedFields>({});
  
  // Email verification states
  const [isEmailEditing, setIsEmailEditing] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [originalEmail] = useState(profileData.email);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [showEmailVerification, setShowEmailVerification] = useState(false);

  // Validation functions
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
    if (!phone) return null;
    
    const digitsOnly = phone.replace(/\D/g, '');
    
    if (digitsOnly.length < 10) {
      return 'Phone number must be at least 10 digits';
    }
    if (digitsOnly.length > 12) {
      return 'Phone number cannot exceed 12 digits';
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
    if (!salary) return null;
    
    const validRanges = [
      '0 - 3 LPA', '3 - 6 LPA', '6 - 10 LPA', '10 - 15 LPA', 
      '15 - 25 LPA', '25 - 40 LPA', '40 - 50 LPA', '50 LPA+'
    ];
    
    if (!validRanges.includes(salary)) {
      return 'Please select a valid salary range';
    }
    return null;
  };

  // Handle field changes with validation
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    if (isEditMode && !isEmailEditing) {
      return; // Don't allow editing in edit mode unless explicitly enabled
    }
    
    setNewEmail(value);
    if (!isEditMode) {
      setProfileData(prev => ({ ...prev, email: value }));
    }
    
    setTouchedFields(prev => ({ ...prev, email: true }));
    const error = validateEmail(value);
    setValidationErrors(prev => ({ ...prev, email: error || undefined }));
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setProfileData(prev => ({ ...prev, phone: value }));
    
    setTouchedFields(prev => ({ ...prev, phone: true }));
    const error = validatePhone(value);
    setValidationErrors(prev => ({ ...prev, phone: error || undefined }));
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setProfileData(prev => ({ ...prev, location: value }));
    
    setTouchedFields(prev => ({ ...prev, location: true }));
    const error = validateLocation(value);
    setValidationErrors(prev => ({ ...prev, location: error || undefined }));
  };

  const handleSalaryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { value } = e.target;
    setProfileData(prev => ({ ...prev, desired_salary: value }));
    
    setTouchedFields(prev => ({ ...prev, desired_salary: true }));
    const error = validateSalary(value);
    setValidationErrors(prev => ({ ...prev, desired_salary: error || undefined }));
  };

  // Email editing functions
  const startEmailEdit = () => {
    setIsEmailEditing(true);
    setNewEmail(profileData.email);
    setIsEmailVerified(false);
  };

  const cancelEmailEdit = () => {
    setIsEmailEditing(false);
    setNewEmail('');
    setIsEmailVerified(false);
    setShowEmailVerification(false);
  };

  const requestEmailVerification = () => {
    const error = validateEmail(newEmail);
    if (error) {
      setValidationErrors(prev => ({ ...prev, email: error }));
      return;
    }
    
    if (newEmail === originalEmail) {
      setValidationErrors(prev => ({ ...prev, email: 'This is already your current email address' }));
      return;
    }
    
    setValidationErrors(prev => ({ ...prev, email: undefined }));
    setShowEmailVerification(true);
  };

  const handleEmailVerificationSuccess = () => {
    setIsEmailVerified(true);
    setShowEmailVerification(false);
    setProfileData(prev => ({ ...prev, email: newEmail }));
    setIsEmailEditing(false);
  };

  const handleEmailVerificationCancel = () => {
    setShowEmailVerification(false);
  };

  const ValidationError = ({ error, touched }: { error?: string; touched?: boolean }) => {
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
    setProfileData(prev => ({ ...prev, [name]: value }));
  };

  const handleProfilePictureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.match('image.*')) {
        alert('Please select an image file (JPEG, PNG, etc.)');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        alert('Profile picture should be less than 5MB');
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64String = e.target?.result as string;
        setProfilePicture(base64String);
        setProfileData(prev => ({
          ...prev,
          profile_picture: base64String
        }));
      };
      reader.onerror = () => {
        logger.error('Error reading profile picture file');
        alert('Error processing the image. Please try another image.');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setResumeFile(file);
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
    <div className="space-y-8 bg-white/80 dark:bg-gray-900/80 rounded-3xl shadow-2xl border border-blue-100 dark:border-gray-800 p-6 md:p-10 max-w-4xl mx-auto backdrop-blur-xl">
      <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-2 drop-shadow-sm">Basic Information</h2>
      <p className="text-gray-500 dark:text-gray-400 mb-6 text-base">
        {isEditMode ? 'Update your basic details below.' : 'Let employers know who you are. Fill in your basic details below.'}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <label htmlFor="name" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">Full Name<span className="text-red-500">*</span></label>
          <input
            type="text"
            id="name"
            name="name"
            value={profileData.name}
            onChange={handleProfileChange}
            required
            className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all"
            placeholder="e.g., John Doe"
            autoComplete="name"
          />
        </div>
        
        <div>
          <label htmlFor="headline" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">Professional Headline<span className="text-red-500">*</span></label>
          <input
            type="text"
            id="headline"
            name="headline"
            value={profileData.headline}
            onChange={handleProfileChange}
            required
            className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all"
            placeholder="e.g., Senior Software Engineer at Tech Company"
            autoComplete="organization-title"
          />
        </div>
        
        <div>
          <label htmlFor="location" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">Location<span className="text-red-500">*</span></label>
          <input
            type="text"
            id="location"
            name="location"
            value={profileData.location}
            onChange={handleLocationChange}
            required
            className={`w-full px-5 py-3 border rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all ${
              touchedFields.location && validationErrors.location 
                ? 'border-red-300 dark:border-red-600' 
                : 'border-blue-100 dark:border-gray-700'
            }`}
            placeholder="e.g., San Francisco, CA"
            autoComplete="address-level2"
          />
          <ValidationError error={validationErrors.location} touched={touchedFields.location} />
        </div>
        
        {/* Enhanced Email Field with Verification */}
        <div>
          <label htmlFor="email" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">
            Email Address<span className="text-red-500">*</span>
          </label>
          
          {!isEditMode ? (
            // Creation mode - simple input
            <input
              type="email"
              id="email"
              name="email"
              value={profileData.email}
              onChange={handleEmailChange}
              required
              readOnly={!!profileData.email} 
              className={`w-full px-5 py-3 border rounded-xl ${profileData.email ? 'bg-gray-100 dark:bg-gray-700 cursor-not-allowed' : 'bg-white/70 dark:bg-gray-800'} text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all ${
                touchedFields.email && validationErrors.email 
                  ? 'border-red-300 dark:border-red-600' 
                  : 'border-blue-100 dark:border-gray-700'
              }`}
              placeholder="e.g., john.doe@example.com"
              autoComplete="email"
            />
          ) : (
            // Edit mode - enhanced with verification
            <div className="space-y-2">
              {!isEmailEditing ? (
                <div className="flex items-center space-x-2">
                  <input
                    type="email"
                    value={profileData.email}
                    readOnly
                    className="flex-1 px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white cursor-not-allowed"
                  />
                  <button
                    type="button"
                    onClick={startEmailEdit}
                    className="px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 flex items-center space-x-2"
                  >
                    <FiEdit className="w-4 h-4" />
                    <span>Change</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <input
                      type="email"
                      value={newEmail}
                      onChange={handleEmailChange}
                      className={`flex-1 px-5 py-3 border rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all ${
                        validationErrors.email 
                          ? 'border-red-300 dark:border-red-600' 
                          : 'border-blue-100 dark:border-gray-700'
                      }`}
                      placeholder="Enter new email address"
                    />
                    <button
                      type="button"
                      onClick={requestEmailVerification}
                      disabled={!newEmail || !!validationErrors.email || newEmail === originalEmail}
                      className="px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                    >
                      <FiMail className="w-4 h-4" />
                      <span>Verify</span>
                    </button>
                    <button
                      type="button"
                      onClick={cancelEmailEdit}
                      className="px-4 py-3 bg-gray-500 text-white rounded-xl hover:bg-gray-600 focus:ring-2 focus:ring-gray-500"
                    >
                      Cancel
                    </button>
                  </div>
                  
                  {isEmailVerified && (
                    <div className="flex items-center text-green-600 text-sm">
                      <FiCheck className="w-4 h-4 mr-2" />
                      Email verified! Changes will be saved when you update your profile.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          
          {!isEditMode && profileData.email && (
            <p className="text-xs text-teal-600 dark:text-teal-400 mt-1">Email verified during signup</p>
          )}
          <ValidationError error={validationErrors.email} touched={touchedFields.email} />
        </div>
        
        <div>
          <label htmlFor="phone" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">Phone Number</label>
          <input
            type="tel"
            id="phone"
            name="phone"
            value={profileData.phone}
            onChange={handlePhoneChange}
            className={`w-full px-5 py-3 border rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all ${
              touchedFields.phone && validationErrors.phone 
                ? 'border-red-300 dark:border-red-600' 
                : 'border-blue-100 dark:border-gray-700'
            }`}
            placeholder="e.g., (123) 456-7890"
            autoComplete="tel"
          />
          <ValidationError error={validationErrors.phone} touched={touchedFields.phone} />
        </div>
        
        <div>
          <label htmlFor="website" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">Website</label>
          <input
            type="url"
            id="website"
            name="website"
            value={profileData.website}
            onChange={handleProfileChange}
            className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all"
            placeholder="e.g., https://yourwebsite.com"
            autoComplete="url"
          />
        </div>
      </div>

      {/* About Section */}
      <div>
        <label htmlFor="about" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">About Me</label>
        <textarea
          id="about"
          name="about"
          value={profileData.about}
          onChange={handleProfileChange}
          rows={4}
          className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all resize-none"
          placeholder="Tell us about yourself, your experience, and what makes you unique..."
        />
      </div>

      {/* Profile Picture Upload */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">Profile Picture</label>
        <div className="flex items-center space-x-6">
          <div className="relative group">
            {profilePicture ? (
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white dark:border-gray-800 shadow-lg">
                <Image
                  src={profilePicture}
                  alt="Profile"
                  width={96}
                  height={96}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-teal-100 to-blue-100 dark:from-teal-900 dark:to-blue-900 border-4 border-white dark:border-gray-800 shadow-lg flex items-center justify-center">
                <FaUpload className="text-teal-600 dark:text-teal-400 text-xl" />
              </div>
            )}
            {profilePicture && (
              <button
                type="button"
                onClick={() => {
                  setProfilePicture(null);
                  setProfileData(prev => ({ ...prev, profile_picture: undefined }));
                }}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600 transition-colors"
              >
                <FaTimes />
              </button>
            )}
          </div>
          <div className="flex-1">
            <input
              type="file"
              id="profile-picture"
              onChange={handleProfilePictureUpload}
              accept="image/*"
              className="hidden"
            />
            <label
              htmlFor="profile-picture"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-xl text-white bg-gradient-to-r from-teal-500 to-blue-600 hover:from-teal-600 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 cursor-pointer transition-all"
            >
              <FaUpload className="mr-2" />
              {profilePicture ? 'Change Picture' : 'Upload Picture'}
            </label>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">JPG, PNG up to 5MB</p>
          </div>
        </div>
      </div>

      {/* Resume Upload */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 tracking-tight">Resume<span className="text-red-500">*</span></label>
        <div className="flex items-center space-x-4">
          {resumeFile && (
            <div className="flex items-center space-x-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
              {getResumeIcon()}
              <span className="text-sm text-blue-700 dark:text-blue-300 truncate max-w-xs">
                {resumeFile.name}
              </span>
              <button
                type="button"
                onClick={() => setResumeFile(null)}
                className="text-red-500 hover:text-red-700"
              >
                <FaTimes />
              </button>
            </div>
          )}
          <div className="flex-1">
            <input
              type="file"
              id="resume"
              onChange={handleResumeUpload}
              accept=".pdf,.doc,.docx"
              className="hidden"
            />
            <label
              htmlFor="resume"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-xl text-white bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 cursor-pointer transition-all"
            >
              <FaUpload className="mr-2" />
              {resumeFile ? 'Change Resume' : 'Upload Resume'}
            </label>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">PDF, DOC, DOCX up to 10MB</p>
          </div>
        </div>
      </div>

      {/* Email Verification Modal */}
      <EmailVerification
        email={newEmail}
        onVerificationSuccess={handleEmailVerificationSuccess}
        onCancel={handleEmailVerificationCancel}
        isVisible={showEmailVerification}
      />
    </div>
  );
};

export default EditBasicInfoForm;
