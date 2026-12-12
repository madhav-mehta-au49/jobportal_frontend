'use client';

import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { FaCheck } from 'react-icons/fa';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import Footer from '@/components/footer';
import { useAuth } from '@/app/contexts/AuthContext';
import api from '@/app/services/api';
import {
  Education,
  Skill,
  ProfileData
} from './type'; // Fixed import path from ./types to ./type
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';
import { toast } from 'react-hot-toast';
import { logger } from '@/app/lib/logger';
import { getUserAuth } from '@/app/utils/auth';

// Lazy load heavy form components - only loaded when step is active
const BasicInfoForm = lazy(() => import('./components/BasicInfoForm'));
const EducationForm = lazy(() => import('./components/EducationForm'));
const SkillsForm = lazy(() => import('./components/SkillsForm'));
const ReviewProfile = lazy(() => import('./components/ReviewProfile'));

// Loading skeleton component for form steps
const FormStepLoader = () => (
  <div className="animate-pulse space-y-4">
    <div className="h-12 bg-gray-200 rounded"></div>
    <div className="h-12 bg-gray-200 rounded"></div>
    <div className="h-12 bg-gray-200 rounded"></div>
    <div className="h-32 bg-gray-200 rounded"></div>
  </div>
);

export default function CreateCandidateProfile() {
  const router = useRouter();
  const { user: authUser, isAuthenticated: isAuthContextAuthenticated, isLoading: isAuthLoading } = useAuth();
  const { trackEvent } = useAnalytics();

  // Use page tracking hook
  usePageTracking();

  // 🔧 FIX: Move all useState hooks to the top before any conditional logic
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ id: string, role: string, name: string } | null>(null);

  // Form validation functions (removed - using direct validation now)

  // Save current step data to database
  const saveCurrentStepToDatabase = async () => {
    const authData = getUserAuth();
    if (!authData?.userId) return;

    try {
      let formData: any = {};
      let currentStepName = '';

      // 📄 STEP 1: Upload resume file if a new file was selected and we're on basic step
      let resumeUrl = profileData.resume_url;
      let resumeFilename = profileData.resume_filename;

      if (currentStep === 1 && resumeFile) {
        logger.debug('📤 STARTING resume file upload during draft save:', {
          fileName: resumeFile.name,
          fileSize: resumeFile.size,
          fileType: resumeFile.type,
          currentResumeUrl: profileData.resume_url
        });

        const resumeFormData = new FormData();
        resumeFormData.append('resume', resumeFile);

        logger.debug('🌐 Making fetch request to /api/user/uploads/resume...');

        try {
          const uploadResponse = await fetch('/api/user/uploads/resume', {
            method: 'POST',
            credentials: 'include', // Include httpOnly cookies
            body: resumeFormData,
          });

          logger.debug('📡 Upload response status:', uploadResponse.status, uploadResponse.statusText);

          if (uploadResponse.ok) {
            const responseText = await uploadResponse.text();
            logger.debug('📄 Raw response text:', responseText);

            try {
              const uploadResult = JSON.parse(responseText) as {
                status: string;
                message?: string;
                data?: { url: string; filename: string };
              };

              logger.debug('📊 Parsed upload result:', uploadResult);

              if (uploadResult.status === 'success' && uploadResult.data?.url) {
                resumeUrl = uploadResult.data.url;
                resumeFilename = uploadResult.data.filename || resumeFile.name;
                logger.debug('✅ Resume uploaded during draft save:', {
                  url: resumeUrl,
                  filename: resumeFilename
                });

                // Update profileData with the new resume URL and filename
                setProfileData(prev => ({
                  ...prev,
                  resume_url: resumeUrl,
                  resume_filename: resumeFilename
                }));

                // Clear the resumeFile state since it's now uploaded and stored
                setResumeFile(null);
              } else {
                logger.error('❌ Upload result missing success status or URL:', uploadResult);
              }
            } catch (parseError) {
              logger.error('❌ Failed to parse JSON response:', parseError, 'Raw text:', responseText);
            }
          } else {
            const errorText = await uploadResponse.text();
            logger.error('❌ Resume upload failed during draft save:', uploadResponse.status, errorText);
          }
        } catch (error) {
          logger.error('❌ Resume upload error during draft save:', error);
          // Don't fail the entire save operation, just log and continue
        }
      }

      // STEP 2: Prepare data based on current step
      if (currentStep === 1) {
        currentStepName = 'basic';
        formData = {
          name: profileData.name,
          headline: profileData.headline, // Designation
          email: profileData.email,
          phone: profileData.phone,
          location: profileData.location,
          about: profileData.about, // About/Summary
          desired_job_title: profileData.desired_job_title, // Preferred Job Title
          desired_location: profileData.desired_location,
          desired_salary: profileData.desired_salary,
          work_type_preference: profileData.work_type_preference, // Work Type
          experience_type: profileData.is_fresher ? 'fresher' : 'experienced',
          current_role: profileData.current_job_title,
          current_company: profileData.current_company,
          total_experience: profileData.relevant_experience,
          notice_period: profileData.notice_period,
          willing_to_relocate: profileData.willing_to_relocate,
          linkedin_profile: profileData.linkedin_profile,
          resume_url: resumeUrl, // Use the uploaded resume URL
          resume_filename: resumeFilename || profileData.resume_filename // Use captured filename
          // Removed availability - column doesn't exist in database
        };

        // Debug: Check if required fields are present
        logger.debug('🔍 Form data validation:', {
          hasName: !!formData.name,
          hasEmail: !!formData.email,
          nameValue: formData.name,
          emailValue: formData.email,
          profileDataName: profileData.name,
          profileDataEmail: profileData.email
        });

        // Debug: Check resume data
        logger.debug('📄 Resume data in form submission:', {
          resumeUrl: formData.resume_url,
          resumeFilename: formData.resume_filename,
          hasResumeFile: !!resumeFile,
          resumeFileName: resumeFile?.name,
          profileDataResumeUrl: profileData.resume_url,
          profileDataResumeFilename: profileData.resume_filename,
          capturedResumeUrl: resumeUrl,
          capturedResumeFilename: resumeFilename
        });

        // Ensure required fields are not empty
        if (!formData.name || !formData.email) {
          logger.error('❌ Missing required fields:', {
            name: formData.name,
            email: formData.email
          });
          logger.error('❌ Current profileData state:', profileData);
          throw new Error('Name and email are required but missing');
        }
      } else if (currentStep === 2) {
        currentStepName = 'education';
        formData = { educations: educations };
        logger.debug('📚 EDUCATION STEP: Preparing education data for save:', {
          educationsCount: educations.length,
          educations: educations,
          currentStepName: currentStepName
        });
      } else if (currentStep === 3) {
        currentStepName = 'skills';
        formData = { skills: skills };
        logger.debug('🛠️ SKILLS STEP: Preparing skills data for save:', {
          skillsCount: skills.length,
          skills: skills,
          currentStepName: currentStepName
        });
      }

      const dataToSave = {
        user_id: authUser.id,
        current_step: currentStepName,
        form_data: formData
      };

      logger.debug('💾 DRAFT SAVE: Data being sent to backend:', {
        currentStep: currentStep,
        currentStepName: currentStepName,
        formDataKeys: Object.keys(formData),
        formData: formData,
        fullDataToSave: dataToSave
      });

      logger.debug('✅ Step data captured locally:', dataToSave);
      
      // Notify header to update progress data in background
      window.dispatchEvent(new CustomEvent('profileDataUpdated', {
        detail: {
          step: currentStepName,
          userId: authUser.id,
          silent: true // Update data without showing loading indicators
        }
      }));

    } catch (error) {
      logger.error('❌ Error saving step data:', error);
      logger.error('❌ Error details:', (error as any)?.response?.data);
      // Don't show error to user, just log it
    }
  };

  // Basic profile information
  const [profileData, setProfileData] = useState<ProfileData>({
    name: '',
    headline: '',
    location: '',
    about: '',
    email: '',
    phone: '',
    website: '',
    resume_url: null,
    resume_filename: undefined,
    desired_job_title: '',
    desired_salary: undefined,
    desired_location: '',
    work_type_preference: undefined,
    // New fields for Job Apply Form sync
    linkedin_profile: '',
    current_job_title: '',
    current_company: '',
    current_salary: undefined,
    relevant_experience: '',
    notice_period: '',
    willing_to_relocate: '',
    // NEW EXPERIENCE FIELDS for Hybrid Approach:
    is_fresher: true, // Default to fresher
    experience_years: 0
  });

  // Profile images and files
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  // Resume-builder draft (built anonymously before registration) used as the
  // profile resume by default; the user can upload a file to replace it.
  const [builderSessionId, setBuilderSessionId] = useState<string | null>(null);
  const [useBuilderResume, setUseBuilderResume] = useState(false);

  // Pick up any resume built in the Resume Builder before/without signing up.
  useEffect(() => {
    const sid = localStorage.getItem('resume_builder_session_id');
    if (sid) {
      setBuilderSessionId(sid);
      setUseBuilderResume(true);
    }
  }, []);

  // Lists of items
  const [educations, setEducations] = useState<Education[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);

  // Consolidated initialization: Auth validation + Profile loading + Email auto-fill (Parallel API calls)
  useEffect(() => {
    const initializeProfile = async () => {
      logger.debug('🚀 Initializing candidate profile page...');

      // Wait for AuthContext to finish loading
      if (isAuthLoading) {
        logger.debug('⏳ Waiting for auth context to load...');
        return;
      }

      // Step 1: Validate authentication using AuthContext (no API call, already done by AuthContext)
      logger.debug('🔍 Profile creation auth check:', {
        userId: authUser?.id,
        userRole: authUser?.role,
        isAuthenticated: isAuthContextAuthenticated
      });

      if (!authUser?.id || !authUser?.role || authUser.role !== 'candidate') {
        logger.debug('❌ Authentication failed for profile creation');
        setErrorMessage('Please login as a candidate to create your profile.');
        setIsAuthenticated(false);
        setAuthChecked(true);
        return;
      }

      logger.debug('✅ Authentication successful for profile creation');
      setIsAuthenticated(true);
      setCurrentUser({
        id: authUser.id,
        role: authUser.role,
        name: authUser.name || 'User'
      });

      // Step 2: Auto-fill from AuthContext and localStorage immediately (synchronous)
      // AuthContext already has user email - no need to fetch from API
      const userEmail = authUser.email || localStorage.getItem('userEmail') || localStorage.getItem('verifiedEmail');
      const storedName = authUser.name || localStorage.getItem('userName');
      const userFirstName = localStorage.getItem('userFirstName');
      const userLastName = localStorage.getItem('userLastName');
      
      const fullName = storedName || `${userFirstName || ''} ${userLastName || ''}`.trim();
      
      if (userEmail || fullName) {
        setProfileData(prev => ({
          ...prev,
          email: userEmail || prev.email,
          name: fullName || prev.name
        }));
        logger.debug('✅ User data auto-filled from AuthContext and localStorage');
      }

      // Step 3: Fetch only profile data using correct endpoint
      try {
        const { getCurrentUserCandidateProfile } = await import('@/app/services/candidate/candidateApi');
        const profileResponse = await getCurrentUserCandidateProfile().catch(err => {
          logger.debug('ℹ️ No existing profile found, starting fresh');
          return null;
        });

        // Process profile data if it exists (from /candidates/me endpoint)
        if (profileResponse?.candidate) {
          const existingProfile = profileResponse.candidate;
          logger.debug('✅ Loading existing profile:', existingProfile);

          // Auto-fill basic info from database fields
          setProfileData(prev => ({
            ...prev,
            name: existingProfile.name || prev.name,
            headline: existingProfile.headline || prev.headline,
            email: existingProfile.email || prev.email,
            phone: existingProfile.phone || prev.phone,
            location: existingProfile.location || prev.location,
            about: existingProfile.about || prev.about,
            desired_job_title: existingProfile.desired_job_title || prev.desired_job_title,
            desired_location: existingProfile.desired_location || prev.desired_location,
            desired_salary: existingProfile.desired_salary || prev.desired_salary,
            work_type_preference: existingProfile.work_type_preference || prev.work_type_preference,
            linkedin_profile: existingProfile.linkedin_profile || prev.linkedin_profile,
            resume_url: existingProfile.resume_url || prev.resume_url,
            resume_filename: existingProfile.resume_filename || prev.resume_filename,
            willing_to_relocate: existingProfile.willing_to_relocate || prev.willing_to_relocate,
            is_fresher: existingProfile.experience_type === 'fresher',
            current_job_title: existingProfile.current_role || prev.current_job_title,
            current_company: existingProfile.current_company || prev.current_company,
            relevant_experience: existingProfile.total_experience || prev.relevant_experience,
            notice_period: existingProfile.notice_period || prev.notice_period
          }));

          // Set the current step based on draft progress
          if (existingProfile.draft_step) {
            const stepMap: { [key: string]: number } = {
              'basic': 1,
              'education': 2,
              'skills': 3
            };
            const stepNumber = stepMap[existingProfile.draft_step] || 1;
            setCurrentStep(stepNumber);
          }

          // Load education data (prefer relational data over JSON draft)
          if (existingProfile.educations && Array.isArray(existingProfile.educations) && existingProfile.educations.length > 0) {
            const educationData = existingProfile.educations.map((edu: any) => ({
              id: edu.id?.toString() || Date.now().toString(),
              institution: edu.institution || '',
              degree: edu.degree || '',
              startDate: edu.start_date || '',
              endDate: edu.end_date || '',
              current: edu.is_current || false,
              description: edu.description || ''
            }));
            setEducations(educationData as Education[]);
            logger.debug('📚 Loaded education data from relational table:', educationData.length, 'entries');
          } else if (existingProfile.education_data) {
            try {
              const educationData = JSON.parse(existingProfile.education_data);
              if (Array.isArray(educationData)) {
                setEducations(educationData as Education[]);
                logger.debug('📚 Loaded education data from draft JSON:', educationData.length, 'entries');
              }
            } catch (error) {
              logger.error('❌ Failed to parse education data:', error);
            }
          }

          // Load skills data (prefer relational data over JSON draft)
          if (existingProfile.skills && Array.isArray(existingProfile.skills) && existingProfile.skills.length > 0) {
            const skillsData = existingProfile.skills.map((skillName: string) => ({
              name: skillName,
              id: Date.now() + Math.random()
            }));
            setSkills(skillsData as Skill[]);
            logger.debug('🛠️ Loaded skills data from relational table:', skillsData.length, 'entries');
          } else if (existingProfile.skills_data) {
            try {
              const skillsData = JSON.parse(existingProfile.skills_data);
              if (Array.isArray(skillsData)) {
                setSkills(skillsData as Skill[]);
                logger.debug('🛠️ Loaded skills data from draft JSON:', skillsData.length, 'entries');
              }
            } catch (error) {
              logger.error('❌ Failed to parse skills data:', error);
            }
          }

          toast.success('Your previous profile data has been loaded!');
        }

        // Cleanup verification data after use
        const verifiedEmail = localStorage.getItem('verifiedEmail');
        if (verifiedEmail) {
          localStorage.removeItem('verifiedEmail');
        }

      } catch (error) {
        logger.error('❌ Error during initialization:', error);
        // Email already set from AuthContext, no fallback needed
      }

      setAuthChecked(true);
    };

    initializeProfile();
  }, [authUser, isAuthContextAuthenticated, isAuthLoading, router]); // Depend on AuthContext values

  // Show loading while checking authentication
  if (!authChecked) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // Show error if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-bold text-red-600 mb-4">Authentication Required</h2>
          <p className="text-gray-600 mb-4">{errorMessage}</p>
          <button
            onClick={() => window.location.href = '/login'}
            className="bg-teal-600 text-white px-4 py-2 rounded hover:bg-teal-700"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  // Navigation between steps
  const nextStep = async () => {
    // Use direct validation like in isCurrentStepValid()
    if (!isCurrentStepValid()) {
      // Show appropriate toast message based on current step
      switch (currentStep) {
        case 1:
          toast.error('Please fill in all required fields to continue');
          break;
        case 2:
          toast.error('Please add at least one education entry to continue');
          break;
        case 3:
          toast.error('Please add at least one skill to continue');
          break;
        default:
          toast.error('Please complete all required fields to continue');
      }
      return;
    }

    // Auto-save current step data to database before moving to next step
    await saveCurrentStepToDatabase();

    // Track profile section completed
    trackEvent('profile_section_completed', {
      section_step: currentStep.toString(),
      next_step: (currentStep + 1).toString(),
      user_id: authUser?.id?.toString() || 'unknown',
      page: 'candidate_profile_create'
    });

    setCurrentStep(currentStep + 1);
    window.scrollTo(0, 0);
  };

  // Check if current step is valid for enabling/disabling Next button
  const isCurrentStepValid = (): boolean => {
    switch (currentStep) {
      case 1:
        // DIRECT BasicInfo validation - no dependency on function
        const basicInfoValid = !!(
          profileData.name &&
          profileData.headline &&
          profileData.email &&
          profileData.phone &&
          profileData.location &&
          profileData.desired_job_title &&
          profileData.desired_salary &&
          profileData.desired_location &&
          profileData.work_type_preference &&
          profileData.about &&
          profileData.relevant_experience &&
          (resumeFile || profileData.resume_url) &&
          // Additional fields for experienced candidates
          (profileData.is_fresher === true || (
            profileData.current_job_title &&
            profileData.current_company &&
            profileData.notice_period
          ))
        );
        return basicInfoValid;
      case 2:
        // DIRECT Education validation - check if at least one education entry exists
        return educations.length > 0;
      case 3:
        // DIRECT Skills validation - check if at least one skill exists
        return skills.length > 0;
      default:
        return true;
    }
  };

  const prevStep = () => {
    // Track navigation back
    trackEvent('profile_creation_started', {
      action: 'step_back',
      from_step: currentStep.toString(),
      to_step: (currentStep - 1).toString(),
      user_id: authUser?.id?.toString() || 'unknown',
      page: 'candidate_profile_create'
    });

    setCurrentStep(currentStep - 1);
    window.scrollTo(0, 0);
  };

  // Final submission
  const handleSubmit = async () => {
    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      // Validate all steps using direct validation
      if (!isCurrentStepValid()) {
        toast.error('Please complete all required fields before submitting');
        setIsSubmitting(false);
        return;
      }

      // Validate that resume is uploaded (required field) — a resume-builder
      // draft counts as the resume.
      if (!resumeFile && !profileData.resume_url && !(useBuilderResume && builderSessionId)) {
        setErrorMessage('Resume is required. Please upload your resume to continue.');
        setIsSubmitting(false);
        return;
      }

      // 🔧 FIX: Get current user ID from AuthContext instead of localStorage
      if (!authUser?.id) {
        throw new Error('User not authenticated. Please login again.');
      }

      logger.debug('🆔 Creating profile for user ID:', authUser.id);

      // Resume is passed directly to createCandidate which handles file upload via FormData with proper auth

      // 📋 STEP 2: Prepare the candidate data for submission
      const candidateData = {
        ...profileData,
        user_id: parseInt(authUser.id.toString()) || 0, // 🔧 FIX: Use AuthContext user ID

        // Auto-derive first_name and last_name from name
        first_name: profileData.name ? profileData.name.split(' ')[0] : '',
        last_name: profileData.name ? profileData.name.split(' ').slice(1).join(' ') : '',

        // Pass resume file directly - createCandidate handles upload via FormData with proper auth.
        // If the user chose their Resume Builder draft, send its session id instead so
        // the backend generates the resume PDF from it.
        resume_url: useBuilderResume && !resumeFile ? undefined : (resumeFile || profileData.resume_url),
        resume_builder_session_id: useBuilderResume && !resumeFile ? builderSessionId : undefined,

        // Format the nested data according to backend expectations
        experiences: [], // Empty array since we removed experience tab
        educations: educations.map(edu => ({
          institution: edu.institution,
          degree: edu.degree,
          description: edu.description || null
        })),
        skills: skills.map(skill => ({
          name: skill.name
        })),
        profile_picture: profilePicture,
      };

      // 🔍 DEBUG: Log resume file state before API call
      logger.debug('📄 Resume File Debug Before API:', {
        resumeFileExists: !!resumeFile,
        resumeFileName: resumeFile?.name,
        resumeFileSize: resumeFile?.size,
        resumeFileType: resumeFile?.type,
        isFileObject: resumeFile instanceof File,
        candidateDataResumeUrl: candidateData.resume_url,
        candidateDataResumeUrlType: typeof candidateData.resume_url,
        candidateDataResumeUrlIsFile: candidateData.resume_url instanceof File
      });

      logger.debug('📊 Candidate data prepared:', { user_id: candidateData.user_id, name: candidateData.name });

      // 🔍 DEBUG: Check if professional information is included in candidate data
      logger.debug('🏢 Professional Information in candidate data:', {
        current_job_title: candidateData.current_job_title,
        current_company: candidateData.current_company,
        current_salary: candidateData.current_salary,
        relevant_experience: candidateData.relevant_experience,
        notice_period: candidateData.notice_period,
        willing_to_relocate: candidateData.willing_to_relocate
      });

      logger.debug('📋 Full profileData being sent:', profileData);

      // 🔍 DEBUG: Log professional information fields specifically
      logger.debug('🏢 Professional Information being sent:', {
        current_job_title: candidateData.current_job_title,
        current_company: candidateData.current_company,
        current_salary: candidateData.current_salary,
        relevant_experience: candidateData.relevant_experience,
        notice_period: candidateData.notice_period,
        willing_to_relocate: candidateData.willing_to_relocate
      });

      // 🔍 DEBUG: Log NEW EXPERIENCE FIELDS specifically
      logger.debug('🆕 NEW Experience Fields being sent:', {
        is_fresher: candidateData.is_fresher,
        experience_years: candidateData.experience_years,
        relevant_experience: candidateData.relevant_experience
      });

      logger.debug('🔍 NEW EXPERIENCE FIELDS being sent to API:', {
        is_fresher: candidateData.is_fresher,
        experience_years: candidateData.experience_years,
        relevant_experience: candidateData.relevant_experience,
        typeof_is_fresher: typeof candidateData.is_fresher,
        typeof_experience_years: typeof candidateData.experience_years
      });

      // Import and call the API - check if we have an existing draft first
      const { createCandidate } = await import('@/app/services/candidate/candidateApi');

      // Check if we have an existing draft candidate using the correct endpoint
      let existingCandidateId = null;
      try {
        const { getCurrentUserCandidateProfile } = await import('@/app/services/candidate/candidateApi');
        const profileResponse = await getCurrentUserCandidateProfile();
        if (profileResponse?.candidate?.id) {
          existingCandidateId = profileResponse.candidate.id;
          logger.debug('📝 Found existing draft candidate, will update instead of create:', existingCandidateId);
        }
      } catch (error) {
        logger.debug('🆕 No existing draft found, will create new candidate');
      }

      let createdCandidate;

      if (existingCandidateId) {
        // Update existing candidate
        logger.debug('📝 Updating existing candidate:', existingCandidateId);

        // Add candidate ID to data for update
        const updateData = {
          ...candidateData,
          id: existingCandidateId
        };

        // Convert to FormData for updating with files
        const formData = new FormData();

        // Add all candidate data except files
        Object.keys(updateData).forEach(key => {
          if (key !== 'profile_picture' && key !== 'resume_url' && key !== 'experiences' && key !== 'educations' && key !== 'skills') {
            const value = updateData[key as keyof typeof updateData];
            if (value !== null && value !== undefined) {
              formData.append(key, String(value));
            }
          }
        });

        // Add arrays as JSON strings
        formData.append('experiences', JSON.stringify(candidateData.experiences || []));
        formData.append('educations', JSON.stringify(candidateData.educations || []));
        formData.append('skills', JSON.stringify(candidateData.skills || []));

        // Mark as completed profile
        formData.append('profile_status', 'active');
        formData.append('draft_step', 'completed');

        logger.debug('📊 Final update data being sent:', {
          candidateId: existingCandidateId,
          profileStatus: 'active',
          educationsCount: candidateData.educations?.length || 0,
          skillsCount: candidateData.skills?.length || 0
        });

        const updateResponse = await api.put(`/candidates/${existingCandidateId}`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          }
        });

        createdCandidate = updateResponse.data.data;
        logger.debug('✅ Updated existing candidate successfully:', createdCandidate);
      } else {
        // Create new candidate
        createdCandidate = await createCandidate(candidateData);
        logger.debug('✅ Created new candidate successfully:', createdCandidate);
      }

      // 🔍 DEBUG: Verify the created candidate has correct user_id
      logger.debug('🔐 Ownership Verification:', {
        sentUserId: candidateData.user_id,
        returnedUserId: createdCandidate?.user_id,
        currentUserId: authUser.id,
        ownershipValid: createdCandidate?.user_id?.toString() === authUser.id.toString()
      });

      setSuccessMessage('Profile created successfully!');

      // Update localStorage with user-specific keys to prevent cross-user contamination
      if (authUser.id) {
        localStorage.setItem(`candidateProfileExists_${authUser.id}`, 'true');
        if (createdCandidate) {
          localStorage.setItem(`candidateProfileData_${authUser.id}`, JSON.stringify(createdCandidate));
        }
        logger.debug(`💾 Updated profile cache for user ${authUser.id}`);
      } else {
        logger.warn('⚠️ No user ID found, cannot update profile cache properly');
      }

      // 🔧 FIX: Redirect to the actual profile page using slug or ID
      // Redirect immediately to avoid stale API calls triggering 401 before navigation
      const profileSlug = createdCandidate?.slug || createdCandidate?.id;
      
      if (profileSlug) {
        logger.debug('✅ Profile created successfully. Redirecting to profile page:', profileSlug);
        toast.success('Profile created successfully!');

        // Refresh header profile state while auth is still valid (before navigation)
        try {
          if (typeof window !== 'undefined' && (window as any).refreshCandidateProfile) {
            await (window as any).refreshCandidateProfile();
          }
        } catch {}

        setTimeout(() => {
          router.push(`/user/candidate/${profileSlug}`);
        }, 200);
      } else {
        // Fallback: redirect to home if slug/ID not available
        logger.debug('⚠️ No slug/ID in created profile, redirecting to home');
        toast.success('Profile created successfully!');
        router.push('/');
      }
      
      return;
    } catch (error: any) {
      logger.error('💥 Error creating candidate profile:', error);

      // Enhanced error handling for better user experience
      let errorMsg = 'Failed to create profile. Please try again.';

      if (error.message === 'User not authenticated. Please login again.') {
        errorMsg = 'Please login again to create your profile.';
        // Centralized error handler will redirect automatically
      } else if (error.message === 'User ID is required for profile creation') {
        errorMsg = 'Authentication error. Please refresh the page and try again.';
      } else if (error.response && error.response.data) {
        if (error.response.status === 422) {
          // Validation errors
          const validationErrors = error.response.data.errors || {};
          const errorMessages = Object.values(validationErrors).flat();
          errorMsg = `Validation error: ${errorMessages.join(', ')}`;
        } else {
          errorMsg = `Server error: ${error.response.data.message || 'Unknown error occurred'}`;
        }
      } else if (error.code === 'ERR_NETWORK') {
        errorMsg = 'Network error. Please check your internet connection and try again.';
      }

      setErrorMessage(errorMsg);
      logger.debug('🚨 User-friendly error message:', errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Enhanced email extraction for candidate profile (same as company profile)
  const getCurrentUserEmail = () => {
    // Priority: verifiedEmail -> userEmail -> profileData.email -> auth context
    const verifiedEmail = typeof window !== 'undefined' ? localStorage.getItem('verifiedEmail') : null;
    const userEmail = typeof window !== 'undefined' ? localStorage.getItem('userEmail') : null;

    if (verifiedEmail) return verifiedEmail;
    if (userEmail) return userEmail;
    if (profileData.email) return profileData.email;
    if (authUser?.email) return authUser.email;

    return undefined;
  };

  // Render different steps based on currentStep
  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <Suspense fallback={<FormStepLoader />}>
            <BasicInfoForm
              profileData={profileData}
              setProfileData={setProfileData}
              profilePicture={profilePicture}
              setProfilePicture={setProfilePicture}
              resumeFile={resumeFile}
              setResumeFile={setResumeFile}
              builderSessionId={builderSessionId}
              useBuilderResume={useBuilderResume}
              setUseBuilderResume={setUseBuilderResume}
              currentUserEmail={getCurrentUserEmail()} // Get email from multiple sources
              isEditMode={false} // Indicate this is create mode, not edit mode
            />
          </Suspense>
        );
      case 2:
        return (
          <Suspense fallback={<FormStepLoader />}>
            <EducationForm
              educations={educations}
              setEducations={setEducations}
            />
          </Suspense>
        );
      case 3:
        return (
          <Suspense fallback={<FormStepLoader />}>
            <SkillsForm
              skills={skills}
              setSkills={setSkills}
            />
          </Suspense>
        );
      case 4:
        return (
          <Suspense fallback={<FormStepLoader />}>
            <ReviewProfile
              profileData={profileData}
              profilePicture={profilePicture}
              educations={educations}
              skills={skills}
              setCurrentStep={setCurrentStep}
              handleSubmit={handleSubmit}
              isSubmitting={isSubmitting}
              successMessage={successMessage}
              errorMessage={errorMessage}
            />
          </Suspense>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-4 sm:py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6 sm:mb-8 text-center">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white mb-2">Create Your Professional Profile</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 px-4">
              Complete the following steps to create your professional profile
            </p>
          </div>

          {/* Progress Steps - Mobile Responsive */}
          <div className="mb-6 sm:mb-8">
            <div className="flex items-center justify-between px-2 sm:px-0">
              {[1, 2, 3, 4].map((step) => (
                <div
                  key={step}
                  className={`flex flex-col items-center ${step < currentStep
                    ? 'text-teal-600'
                    : step === currentStep
                      ? 'text-teal-600'
                      : 'text-gray-400'
                    }`}
                >
                  <div
                    className={`w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center rounded-full text-xs sm:text-sm ${step < currentStep
                      ? 'bg-teal-600 text-white'
                      : step === currentStep
                        ? 'border-2 border-teal-600 text-teal-600 bg-white'
                        : 'border-2 border-gray-300 text-gray-400 bg-white'
                      }`}
                  >
                    {step < currentStep ? <FaCheck size={10} className="sm:w-3 sm:h-3" /> : step}
                  </div>
                  <span className="text-xs sm:text-sm mt-1 text-center leading-tight max-w-[60px] sm:max-w-none">
                    {step === 1 && <span className="hidden sm:inline">Basic Info</span>}
                    {step === 1 && <span className="sm:hidden">Basics</span>}
                    {step === 2 && 'Education'}
                    {step === 3 && 'Skills'}
                    {step === 4 && 'Review'}
                  </span>
                </div>
              ))}
            </div>
            <div className="relative mt-2 mx-2 sm:mx-0">
              <div className="absolute top-0 left-0 h-1 bg-gray-200 dark:bg-gray-700 w-full rounded-full"></div>
              <div
                className="absolute top-0 left-0 h-1 bg-teal-600 transition-all duration-300 rounded-full"
                style={{ width: `${(currentStep - 1) * 33.33}%` }}
              ></div>
            </div>
          </div>

          {/* Form Content - Mobile Responsive */}
          <div className="bg-white dark:bg-gray-800 rounded-lg sm:rounded-xl shadow-md p-4 sm:p-6 lg:p-8 mb-6 sm:mb-8">
            {renderStep()}
          </div>

          {/* Validation Message - Mobile Responsive */}
          {currentStep < 4 && !isCurrentStepValid() && (
            <div className="mb-4 p-3 sm:p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
              <p className="text-amber-800 dark:text-amber-200 text-xs sm:text-sm flex items-start sm:items-center">
                <svg className="w-4 h-4 mr-2 mt-0.5 sm:mt-0 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <span className="leading-relaxed">
                  {currentStep === 1 && 'Please fill in all required fields to continue'}
                  {currentStep === 2 && 'Please add at least one education entry to continue'}
                  {currentStep === 3 && 'Please add at least one skill to continue'}
                </span>
              </p>
            </div>
          )}

          {/* Navigation Buttons - Mobile Responsive */}
          <div className="flex flex-col sm:flex-row justify-between gap-3 sm:gap-0">
            <button
              type="button"
              onClick={prevStep}
              disabled={currentStep === 1}
              className={`order-2 sm:order-1 px-4 sm:px-6 py-2.5 sm:py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 text-sm sm:text-base font-medium transition-all duration-200 ${currentStep === 1 ? 'opacity-50 cursor-not-allowed' : ''
                }`}
            >
              Previous
            </button>

            {currentStep < 4 && (
              <button
                type="button"
                onClick={nextStep}
                disabled={!isCurrentStepValid()}
                className={`order-1 sm:order-2 px-4 sm:px-6 py-2.5 sm:py-2 rounded-md transition-all duration-200 text-sm sm:text-base font-medium ${isCurrentStepValid()
                  ? 'bg-teal-600 text-white hover:bg-teal-700 cursor-pointer shadow-lg hover:shadow-xl'
                  : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed opacity-50'
                  }`}
              >
                Next Step
              </button>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
