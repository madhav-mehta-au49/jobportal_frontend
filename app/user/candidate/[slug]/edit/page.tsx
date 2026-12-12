'use client';

import React, { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { useParams, useRouter } from 'next/navigation';
import { setLogoutInProgress } from '@/app/lib/authErrorHandler';
import { initCSRF } from '@/app/lib/csrf';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import { getCandidateBySlug, updateCandidate } from '@/app/services/candidate/candidateApi';
import BasicInfoForm from '../../create/components/BasicInfoForm';
import EducationForm from '../../create/components/EducationForm';
import SkillsForm from '../../create/components/SkillsForm';
import EmailVerification from '@/app/components/EmailVerification';
import { FaArrowLeft, FaSave, FaTimes } from 'react-icons/fa';
import { Experience, Education, Skill, ProfileData } from '../../create/type';
import { formatImageUrl } from '@/app/utils/url-helpers';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';
import toast from 'react-hot-toast';

interface CandidateData {
  id?: number;
  name: string;
  email: string;
  phone: string;
  location: string;
  headline: string;
  about: string;
  website: string;
  portfolio_url: string;
  desired_job_title?: string;
  desired_salary?: string;
  desired_location?: string;
  work_type_preference?: string;
  availability?: string;
  visibility?: string;
  profile_picture?: File | string | null;
  resume?: File | string | null;
  resume_url?: File | string | null;
  // 🔧 FIX: Add Professional Information fields
  current_job_title?: string;
  current_company?: string;
  current_salary?: string;
  relevant_experience?: string;
  notice_period?: string;
  willing_to_relocate?: string;
  linkedin_profile?: string;
  // NEW EXPERIENCE FIELDS for Hybrid Approach:
  is_fresher?: boolean;
  experience_years?: number | string;
  experiences: Experience[];
  educations: Education[];
  skills: Skill[];
}

export default function EditCandidateProfile() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Additional state variables for BasicInfoForm compatibility
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  // Email verification states
  const [isEmailEditing, setIsEmailEditing] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [originalEmail, setOriginalEmail] = useState('');
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [showEmailVerification, setShowEmailVerification] = useState(false);

  // ⚠️ FIX: Use ref to track initial data load to prevent circular dependencies
  const dataLoadedRef = useRef(false);

  // Get step from URL parameters and handle scrolling to sections
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const stepParam = urlParams.get('step');
      if (stepParam) {
        const step = parseInt(stepParam, 10);
        if (step >= 1 && step <= 3) {
          setCurrentStep(step);
        }
      }
      
      // Handle fragment scrolling after component mounts and step is set
      setTimeout(() => {
        const hash = window.location.hash;
        if (hash) {
          const element = document.querySelector(hash);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      }, 500); // Small delay to ensure step content is rendered
    }
  }, []);
  const [candidateData, setCandidateData] = useState<CandidateData>({
    name: '',
    email: '',
    phone: '',
    location: '',
    headline: '',
    about: '',
    website: '',
    portfolio_url: '',
    desired_job_title: '',
    desired_salary: '',
    desired_location: '',
    work_type_preference: '',
    availability: '',
    visibility: 'public',
    // NEW EXPERIENCE FIELDS for Hybrid Approach:
    is_fresher: true, // Default to fresher
    experience_years: 0,
    experiences: [],
    educations: [],
    skills: []
  });

  // Profile data for BasicInfoForm
  const [profileData, setProfileData] = useState<ProfileData>({
    name: '',
    email: '',
    phone: '',
    location: '',
    headline: '',
    about: '',
    website: '',
    desired_job_title: '',
    desired_salary: undefined,
    desired_location: '',
    work_type_preference: undefined,
    current_job_title: '',
    current_company: '',
    current_salary: undefined,
    relevant_experience: '',
    notice_period: '',
    willing_to_relocate: '',
    availability_date: '',
    linkedin_profile: ''
  });

  const steps = [
    { number: 1, title: 'Basic Information' },
    { number: 2, title: 'Education' },
    { number: 3, title: 'Skills' }
  ];

  // Pre-initialize CSRF early so session cookie is ready before save
  useEffect(() => {
    initCSRF();
  }, []);

  useEffect(() => {
    const fetchCandidateData = async () => {
      try {
        setIsLoading(true);
        
        // Get current authenticated user's ID for ownership validation
        const currentUserId = localStorage.getItem('userId');
        const currentUserRole = localStorage.getItem('userRole');
        
        if (!currentUserId || currentUserRole !== 'candidate') {
          setError('Authentication required. Please log in as a candidate.');
          setIsLoading(false);
          return;
        }
        
        const data = await getCandidateBySlug(slug);
        logger.debug('Raw API data received:', data);
        if (data) {
          // 🔒 SECURITY: Verify profile ownership before allowing edit
          if (data.user_id && data.user_id.toString() !== currentUserId) {
            logger.warn('🚫 Access denied: User trying to edit another user\'s profile');
            setError('Access denied. You can only edit your own profile.');
            setIsLoading(false);
            return;
          }
          
          // Transform API data to match form component expectations
          const transformedExperiences = (data.experiences || []).map((exp: any) => ({
            id: exp.id?.toString() || '',
            title: exp.position || '',
            company: exp.company_name || '',
            location: exp.location || '',
            startDate: exp.start_date || '',
            endDate: exp.end_date || '',
            current: exp.is_current || false,
            description: exp.description || ''
          }));

          const transformedEducations = (data.educations || []).map((edu: any) => ({
            id: edu.id?.toString() || '',
            institution: edu.institution || '',
            degree: edu.degree || '',
            description: edu.description || '',
            // Add default values for unused fields to satisfy the Education type
            startDate: '',
            endDate: '',
            current: false
          }));

          const transformedSkills = (data.skills || []).map((skill: any) => ({
            id: skill.id?.toString() || '',
            name: skill.name || ''
          }));

          setCandidateData({
            id: data.id,
            name: data.name || '',
            email: data.email || '',
            phone: data.phone || '',
            location: data.location || '',
            headline: data.headline || '',
            about: data.about || '',
            website: data.website || '',
            portfolio_url: data.portfolio_url || '',
            // 🔧 FIX: Ensure Career Preferences are properly mapped
            desired_job_title: data.desired_job_title || '',
            desired_salary: data.desired_salary || '',
            desired_location: data.desired_location || '',
            work_type_preference: data.work_type_preference || '',
            availability: data.availability || '',
            visibility: data.visibility || 'public',
            profile_picture: data.profile_picture,
            resume: data.resume_url,
            resume_url: data.resume_url, // 🔧 FIX: Initialize resume_url properly
            // 🔧 FIX: Add Professional Information fields from API
            current_job_title: data.current_job_title || '',
            current_company: data.current_company || '',
            current_salary: data.current_salary || '',
            relevant_experience: data.relevant_experience || '',
            notice_period: data.notice_period || '',
            willing_to_relocate: data.willing_to_relocate || '',
            linkedin_profile: data.linkedin_profile || '',
            // NEW EXPERIENCE FIELDS for Hybrid Approach:
            is_fresher: data.is_fresher !== undefined ? data.is_fresher : (data.relevant_experience === 'fresher' || !data.relevant_experience),
            experience_years: data.experience_years !== undefined ? data.experience_years : 0,
            experiences: transformedExperiences,
            educations: transformedEducations,
            skills: transformedSkills
          });

          // ⚠️ FIX: Set profileData immediately from fetched data to avoid circular dependency
          setProfileData({
            name: data.name || '',
            email: data.email || '',
            phone: data.phone || '',
            location: data.location || '',
            headline: data.headline || '',
            about: data.about || '',
            website: data.website || '',
            desired_job_title: data.desired_job_title || '',
            desired_salary: data.desired_salary || '',
            desired_location: data.desired_location || '',
            work_type_preference: data.work_type_preference || undefined,
            current_job_title: data.current_job_title || '',
            current_company: data.current_company || '',
            current_salary: data.current_salary || '',
            relevant_experience: data.relevant_experience || '',
            notice_period: data.notice_period || '',
            willing_to_relocate: data.willing_to_relocate || '',
            availability_date: data.availability || '',
            linkedin_profile: data.linkedin_profile || '',
            resume_url: data.resume_url || data.resume
          });

          // Initialize separate state variables for BasicInfoForm compatibility
          setProfilePicture(data.profile_picture ? formatImageUrl(data.profile_picture) : null);
          setOriginalEmail(data.email || '');
          
          logger.debug('🔍 Resume URL from API:', data.resume_url);
          dataLoadedRef.current = true;
        } else {
          setError('Candidate profile not found');
        }
      } catch (err) {
        logger.error('Error fetching candidate data:', err);
        setError('Failed to load candidate profile');
      } finally {
        setIsLoading(false);
      }
    };

    if (slug && !dataLoadedRef.current) {
      fetchCandidateData();
    }
  }, [slug]);

  // ⚠️ FIX: REMOVED circular useEffect that synced candidateData -> profileData
  // Now both states are set together in the fetch effect above to prevent loops

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  }; const handleSave = async () => {
    try {
      setIsSaving(true);
      setError(null);

      if (!candidateData.id) {
        throw new Error('Candidate ID not found');
      }

      // Debug logging
      logger.debug('handleSave - candidateData:', candidateData);
      
      // 🔍 DEBUG: Check resume upload specifically
      logger.debug('🔍 Resume Debug Info:', {
        hasResumeFile: !!resumeFile,
        resumeFileName: resumeFile?.name,
        resumeFileSize: resumeFile?.size,
        candidateDataResume: candidateData.resume,
        candidateDataResumeUrl: candidateData.resume_url,
        resumeIsFile: candidateData.resume instanceof File,
        resumeUrlIsFile: candidateData.resume_url instanceof File,
        resumeType: typeof candidateData.resume_url,
        resumeUrlType: typeof candidateData.resume_url,
        willUseResumeFile: !!resumeFile,
        finalResumeValue: resumeFile || candidateData.resume_url
      });
      
      // Ensure all arrays are safe and filter out incomplete entries
      const safeExperiences = Array.isArray(candidateData.experiences) 
        ? candidateData.experiences.filter(exp => exp && exp.title && exp.title.trim() !== '' && exp.company && exp.company.trim() !== '')
        : [];
      const safeEducations = Array.isArray(candidateData.educations) 
        ? candidateData.educations.filter(edu => edu && edu.institution && edu.institution.trim() !== '' && edu.degree && edu.degree.trim() !== '')
        : [];
      const safeSkills = Array.isArray(candidateData.skills) 
        ? candidateData.skills.filter(skill => skill && skill.name && skill.name.trim() !== '')
        : [];

      // Debug education data
      logger.debug('🎓 Education Debug Info:', {
        originalEducations: candidateData.educations,
        safeEducations: safeEducations,
        educationCount: safeEducations.length
      });

      safeEducations.forEach((edu, index) => {
        logger.debug(`🎓 Education ${index}:`, {
          id: edu.id,
          idType: typeof edu.id,
          institution: edu.institution,
          degree: edu.degree,
          startDate: edu.startDate,
          endDate: edu.endDate,
          current: edu.current
        });
      });      // Transform form data back to API format
      const apiData = {
        id: candidateData.id,
        name: candidateData.name,
        email: candidateData.email,
        phone: candidateData.phone,
        location: candidateData.location,
        headline: candidateData.headline,
        about: candidateData.about,
        website: candidateData.website,
        portfolio_url: candidateData.portfolio_url,
        // 🔧 FIX: Include Career Preferences fields
        desired_job_title: candidateData.desired_job_title,
        desired_salary: candidateData.desired_salary,
        desired_location: candidateData.desired_location,
        work_type_preference: candidateData.work_type_preference,
        availability: candidateData.availability,
        visibility: candidateData.visibility,
        profile_picture: candidateData.profile_picture,
        resume_url: resumeFile || candidateData.resume_url, // 🔧 FIX: Use resumeFile if available, otherwise existing resume URL
        // 🔧 FIX: Include Professional Information fields
        current_job_title: candidateData.current_job_title,
        current_company: candidateData.current_company,
        current_salary: candidateData.current_salary,
        relevant_experience: candidateData.relevant_experience,
        notice_period: candidateData.notice_period,
        willing_to_relocate: candidateData.willing_to_relocate,
        linkedin_profile: candidateData.linkedin_profile, experiences: safeExperiences.map(exp => ({
          id: exp.id && exp.id !== '' ? parseInt(exp.id) : undefined,
          title: exp.title,
          company: exp.company,
          location: exp.location,
          start_date: exp.startDate,
          end_date: exp.endDate,
          is_current: exp.current,
          description: exp.description
        })),
        educations: safeEducations.map(edu => ({
          institution: edu.institution,
          degree: edu.degree,
          description: edu.description || ''
        })),
        skills: safeSkills.map(skill => ({
          name: skill.name
        }))
      };

      logger.debug('API Data being sent:', apiData);
      logger.debug('API Data experiences:', apiData.experiences);
      logger.debug('Raw candidateData.experiences:', candidateData.experiences);
      logger.debug('Filtered safeExperiences:', safeExperiences);
      logger.debug('API Data educations:', apiData.educations);
      logger.debug('API Data skills:', apiData.skills);

      // Suppress 401 redirect during save to prevent being logged out
      setLogoutInProgress(true);
      const response = await updateCandidate(candidateData.id, apiData);

      if (response) {
        logger.debug('🔍 Update response:', response);
        
        // Clear profile cache for fresh data
        const userId = localStorage.getItem('userId');
        if (userId) {
          localStorage.removeItem(`candidateProfileData_${userId}`);
          localStorage.removeItem(`candidateProfileExists_${userId}`);
        }
        
        
        // 🔧 FIX: Check if slug changed and redirect to new slug
        let redirectSlug = slug; // Default to current slug
        
        // Try to get updated slug from response
        if (response?.data?.slug) {
          redirectSlug = response.data.slug;
          logger.debug('✅ Found new slug in response:', redirectSlug);
        } else if (response?.slug) {
          redirectSlug = response.slug;
          logger.debug('✅ Found new slug in root response:', redirectSlug);
        }
        
        logger.debug('🔄 Redirecting to profile:', {
          originalSlug: slug,
          redirectSlug: redirectSlug,
          slugChanged: slug !== redirectSlug,
          redirectUrl: `/user/candidate/${redirectSlug}`
        });

        // Revalidate ISR cache so profile page shows fresh data
        try { await fetch(`/api/revalidate-profile?path=/user/candidate/${redirectSlug}`); } catch {}
        
        // Use window.location.href to bypass client Router Cache and force fresh SSR
        setLogoutInProgress(false);
        window.location.href = `/user/candidate/${redirectSlug}`;
      } else {
        throw new Error('Failed to update profile');
      }
    } catch (err: any) {
      logger.error('Error updating candidate:', err);
      
      // Check if it's a 422 validation error
      if (err.response && err.response.status === 422) {
        const validationErrors = err.response.data?.errors || {};
        const errorMessage = err.response.data?.message || 'Validation failed';
        
        logger.debug('📋 Validation errors detected:', validationErrors);
        logger.debug('📋 Error message:', errorMessage);
        
        // Show specific validation error messages as toast notifications
        if (Object.keys(validationErrors).length > 0) {
          Object.entries(validationErrors).forEach(([field, messages]: [string, any]) => {
            const messageArray = Array.isArray(messages) ? messages : [messages];
            messageArray.forEach((message: string) => {
              const toastMessage = `${field.charAt(0).toUpperCase() + field.slice(1).replace('_', ' ')}: ${message}`;
              logger.debug('🍞 Showing toast message:', toastMessage);
              toast.error(toastMessage);
            });
          });
          
          // Don't set error state for validation errors - toast messages are sufficient
          // This prevents the "Error Loading Profile" box from appearing
        } else {
          // Fallback to general error message for non-validation errors
          logger.debug('🍞 Showing general toast message:', errorMessage);
          toast.error(errorMessage);
          setError(errorMessage);
        }
      } else {
        // Handle other types of errors
        const errorMessage = err.response?.data?.message || err.message || 'Failed to update profile';
        toast.error(errorMessage);
        setError(errorMessage);
      }
    } finally {
      setLogoutInProgress(false);
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    router.push(`/user/candidate/${slug}`);
  };

  if (isLoading) {
    return (
      <div className="bg-gray-50 dark:bg-gray-900 min-h-screen">
        <Header />
        <EmployeeHeader />
        <SubHeader />
        <div className="flex justify-center items-center min-h-[60vh]">
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500"></div>
            <p className="mt-4 text-gray-600">Loading profile for editing...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-gray-50 dark:bg-gray-900 min-h-screen">
        <Header />
        <EmployeeHeader />
        <SubHeader />
        <div className="max-w-7xl mx-auto py-8 px-4">
          <div className="bg-red-50 p-6 rounded-md text-center">
            <h2 className="text-xl font-bold text-red-600 mb-4">Error Loading Profile</h2>
            <p>{error}</p>
            <button
              className="mt-4 px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 transition-colors"
              onClick={() => router.push(`/user/candidate/${slug}`)}
            >
              Back to Profile
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-screen">
      <Header />
      <EmployeeHeader />
      <SubHeader />

      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-4 sm:py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6 sm:mb-8 text-center">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white mb-2">Edit Your Professional Profile</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 px-4">
              Update your professional information
            </p>
          </div>

          {/* Progress Steps - Exact Create Page Style */}
          <div className="mb-6 sm:mb-8">
            <div className="flex items-center justify-between px-2 sm:px-0">
              {steps.map((step, index) => (
                <div
                  key={step.number}
                  className={`flex flex-col items-center ${currentStep > step.number
                    ? 'text-teal-600'
                    : currentStep === step.number
                      ? 'text-teal-600'
                      : 'text-gray-400'
                    }`}
                >
                  <div
                    className={`w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center rounded-full text-xs sm:text-sm cursor-pointer ${currentStep > step.number
                      ? 'bg-teal-600 text-white'
                      : currentStep === step.number
                        ? 'border-2 border-teal-600 text-teal-600 bg-white'
                        : 'border-2 border-gray-300 text-gray-400 bg-white'
                      }`}
                    onClick={() => setCurrentStep(step.number)}
                  >
                    {currentStep > step.number ? '✓' : step.number}
                  </div>
                  <span className="text-xs sm:text-sm mt-1 text-center leading-tight max-w-[60px] sm:max-w-none">
                    {step.number === 1 && <span className="hidden sm:inline">Basic Info</span>}
                    {step.number === 1 && <span className="sm:hidden">Basics</span>}
                    {step.number === 2 && 'Education'}
                    {step.number === 3 && 'Skills'}
                  </span>
                </div>
              ))}
            </div>
            <div className="relative mt-2 mx-2 sm:mx-0">
              <div className="absolute top-0 left-0 h-1 bg-gray-200 dark:bg-gray-700 w-full rounded-full"></div>
              <div
                className="absolute top-0 left-0 h-1 bg-teal-600 transition-all duration-300 rounded-full"
                style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
              ></div>
            </div>
          </div>

          {/* Form Content - Exact Create Page Style */}
          <div className="bg-white dark:bg-gray-800 rounded-lg sm:rounded-xl shadow-md p-4 sm:p-6 lg:p-8 mb-6 sm:mb-8">
            {currentStep === 1 && (
              <div id="basic-info">
                <BasicInfoForm
                  profileData={{
                  name: candidateData.name,
                  headline: candidateData.headline,
                  location: candidateData.location,
                  about: candidateData.about,
                  email: candidateData.email,
                  phone: candidateData.phone,
                  website: candidateData.website,
                  resume_url: candidateData.resume_url || '', // 🔧 FIX: Use resume_url field correctly
                  // 🔧 FIX: Include all Career Preferences fields
                  desired_job_title: candidateData.desired_job_title || '',
                  desired_salary: candidateData.desired_salary || '',
                  desired_location: candidateData.desired_location || '',
                  work_type_preference: candidateData.work_type_preference as 'remote' | 'onsite' | 'hybrid' | 'flexible' | undefined,
                  // 🔧 FIX: Add missing Professional Information fields
                  current_job_title: (candidateData as any).current_job_title || '',
                  current_company: (candidateData as any).current_company || '',
                  current_salary: (candidateData as any).current_salary || '',
                  relevant_experience: (candidateData as any).relevant_experience || '',
                  notice_period: (candidateData as any).notice_period || '',
                  willing_to_relocate: (candidateData as any).willing_to_relocate || '',
                  availability_date: candidateData.availability || '',
                  // 🔧 FIX: Add LinkedIn profile field
                  linkedin_profile: (candidateData as any).linkedin_profile || '',
                  // NEW EXPERIENCE FIELDS for Hybrid Approach:
                  is_fresher: candidateData.is_fresher,
                  experience_years: candidateData.experience_years
                }}
                candidateId={candidateData.id}
                setProfileData={(newProfileData) => {
                  if (typeof newProfileData === 'function') {
                    setCandidateData(prev => {
                      const updated = newProfileData({
                        name: prev.name,
                        headline: prev.headline,
                        location: prev.location,
                        about: prev.about,
                        email: prev.email,
                        phone: prev.phone,
                        website: prev.website,
                        resume_url: prev.resume_url || '', // 🔧 FIX: Use resume_url field consistently
                        desired_job_title: prev.desired_job_title || '',
                        desired_salary: prev.desired_salary || '',
                        desired_location: prev.desired_location || '',
                        work_type_preference: prev.work_type_preference as 'remote' | 'onsite' | 'hybrid' | 'flexible' | undefined,
                        // 🔧 FIX: Include Professional Information fields in function update
                        current_job_title: (prev as any).current_job_title || '',
                        current_company: (prev as any).current_company || '',
                        current_salary: (prev as any).current_salary || '',
                        relevant_experience: (prev as any).relevant_experience || '',
                        notice_period: (prev as any).notice_period || '',
                        willing_to_relocate: (prev as any).willing_to_relocate || '',
                        availability_date: prev.availability || '',
                        linkedin_profile: (prev as any).linkedin_profile || '',
                        // NEW EXPERIENCE FIELDS for Hybrid Approach:
                        is_fresher: prev.is_fresher,
                        experience_years: prev.experience_years
                      });                  return {
                        ...prev,
                        name: updated.name,
                        headline: updated.headline,
                        location: updated.location,
                        about: updated.about,
                        email: updated.email,
                        phone: updated.phone,
                        website: updated.website,
                        resume: updated.resume_url,
                        resume_url: updated.resume_url, // 🔧 FIX: Update both resume fields
                        desired_job_title: updated.desired_job_title || '',
                        desired_salary: updated.desired_salary?.toString() || '',
                        desired_location: updated.desired_location || '',
                        work_type_preference: updated.work_type_preference || '',
                        // 🔧 FIX: Update Professional Information fields in candidate data
                        ...(updated.current_job_title !== undefined && { current_job_title: updated.current_job_title }),
                        ...(updated.current_company !== undefined && { current_company: updated.current_company }),
                        ...(updated.current_salary !== undefined && { current_salary: updated.current_salary?.toString() }),
                        ...(updated.relevant_experience !== undefined && { relevant_experience: updated.relevant_experience }),
                        ...(updated.notice_period !== undefined && { notice_period: updated.notice_period }),
                        ...(updated.willing_to_relocate !== undefined && { willing_to_relocate: updated.willing_to_relocate }),
                        ...(updated.availability_date !== undefined && { availability: updated.availability_date }),
                        ...(updated.linkedin_profile !== undefined && { linkedin_profile: updated.linkedin_profile }),
                        // NEW EXPERIENCE FIELDS for Hybrid Approach:
                        ...(updated.is_fresher !== undefined && { is_fresher: updated.is_fresher }),
                        ...(updated.experience_years !== undefined && { experience_years: updated.experience_years })
                      };
                    });
                  } else {
                    setCandidateData(prev => ({
                      ...prev,
                      name: newProfileData.name,
                      headline: newProfileData.headline,
                      location: newProfileData.location,
                      about: newProfileData.about,
                      email: newProfileData.email,
                      phone: newProfileData.phone,
                      website: newProfileData.website,
                      resume: newProfileData.resume_url,
                      resume_url: newProfileData.resume_url, // 🔧 FIX: Update both resume fields
                      desired_job_title: newProfileData.desired_job_title || '',
                      desired_salary: newProfileData.desired_salary?.toString() || '',
                      desired_location: newProfileData.desired_location || '',
                      work_type_preference: newProfileData.work_type_preference || '',
                      // 🔧 FIX: Update Professional Information fields in direct update
                      ...(newProfileData.current_job_title !== undefined && { current_job_title: newProfileData.current_job_title }),
                      ...(newProfileData.current_company !== undefined && { current_company: newProfileData.current_company }),
                      ...(newProfileData.current_salary !== undefined && { current_salary: newProfileData.current_salary?.toString() }),
                      ...(newProfileData.relevant_experience !== undefined && { relevant_experience: newProfileData.relevant_experience }),
                      ...(newProfileData.notice_period !== undefined && { notice_period: newProfileData.notice_period }),
                      ...(newProfileData.willing_to_relocate !== undefined && { willing_to_relocate: newProfileData.willing_to_relocate }),
                      ...(newProfileData.availability_date !== undefined && { availability: newProfileData.availability_date }),
                      ...(newProfileData.linkedin_profile !== undefined && { linkedin_profile: newProfileData.linkedin_profile }),
                      // NEW EXPERIENCE FIELDS for Hybrid Approach:
                      ...(newProfileData.is_fresher !== undefined && { is_fresher: newProfileData.is_fresher }),
                      ...(newProfileData.experience_years !== undefined && { experience_years: newProfileData.experience_years })
                    }));
                  }
                }}
                profilePicture={profilePicture}
                setProfilePicture={(newPicture) => {
                  const pictureValue = typeof newPicture === 'function' ? newPicture(profilePicture) : newPicture;
                  setProfilePicture(pictureValue);
                  setCandidateData(prev => ({ ...prev, profile_picture: pictureValue }));
                }}
                resumeFile={resumeFile}
                setResumeFile={(newResume) => {
                  const resumeValue = typeof newResume === 'function' ? newResume(resumeFile) : newResume;
                  logger.debug('🔄 setResumeFile called with:', resumeValue);
                  logger.debug('🔄 setResumeFile type:', typeof resumeValue);
                  logger.debug('🔄 setResumeFile isFile:', resumeValue instanceof File);
                  setResumeFile(resumeValue);
                  
                  // 🔧 FIX: Also update candidateData immediately to avoid sync issues
                  setCandidateData(prev => {
                    logger.debug('📁 Updating candidateData with resume:', resumeValue);
                    return { 
                      ...prev, 
                      resume: resumeValue,
                      resume_url: resumeValue
                    };
                  });
                  logger.debug('📁 Resume state updated in candidateData');
                }}
                isEditMode={true}
                currentUserEmail={originalEmail}
                onEmailChanged={(newEmail) => {
                  logger.debug('📧 Email successfully changed to:', newEmail);
                  // Update the original email to reflect the successful change
                  setOriginalEmail(newEmail);
                  // Also update candidateData email
                  setCandidateData(prev => ({ ...prev, email: newEmail }));
                }}
                />
              </div>
            )}

            {currentStep === 2 && (
              <div id="education">
                <EducationForm
                  educations={candidateData.educations}
                  setEducations={(newEducations) => {
                    if (typeof newEducations === 'function') {
                      setCandidateData(prev => ({ ...prev, educations: newEducations(prev.educations) }));
                    } else {
                      setCandidateData(prev => ({ ...prev, educations: newEducations }));
                    }
                  }}
                />
              </div>
            )}

            {currentStep === 3 && (
              <div id="skills">
                <SkillsForm
                  skills={candidateData.skills}
                  setSkills={(newSkills) => {
                    if (typeof newSkills === 'function') {
                      setCandidateData(prev => ({ ...prev, skills: newSkills(prev.skills) }));
                    } else {
                      setCandidateData(prev => ({ ...prev, skills: newSkills }));
                    }
                  }}
                />
              </div>
            )}
          </div>

          {/* Navigation Buttons - Exact Create Page Style */}
          <div className="flex flex-col sm:flex-row justify-between gap-3 sm:gap-0">
            <button
              type="button"
              onClick={handleCancel}
              className="order-2 sm:order-1 px-4 sm:px-6 py-2.5 sm:py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 text-sm sm:text-base font-medium transition-all duration-200"
            >
              Cancel
            </button>

            {currentStep > 1 && (
              <button
                onClick={handlePrevious}
                className="order-2 sm:order-1 px-4 sm:px-6 py-2.5 sm:py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 text-sm sm:text-base font-medium transition-all duration-200"
              >
                Previous
              </button>
            )}

            {currentStep < steps.length ? (
              <button
                type="button"
                onClick={handleNext}
                className="order-1 sm:order-2 px-4 sm:px-6 py-2.5 sm:py-2 rounded-md transition-all duration-200 text-sm sm:text-base font-medium bg-teal-600 text-white hover:bg-teal-700 cursor-pointer shadow-lg hover:shadow-xl"
              >
                Next Step
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className={`order-1 sm:order-2 px-4 sm:px-6 py-2.5 sm:py-2 rounded-md transition-all duration-200 text-sm sm:text-base font-medium ${
                  isSaving
                    ? 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed opacity-50'
                    : 'bg-teal-600 text-white hover:bg-teal-700 cursor-pointer shadow-lg hover:shadow-xl'
                }`}
              >
                {isSaving ? 'Updating...' : 'Save Changes'}
              </button>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}