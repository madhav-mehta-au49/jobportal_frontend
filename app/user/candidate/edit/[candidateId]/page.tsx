'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { FaExclamationTriangle } from 'react-icons/fa';
import { setLogoutInProgress } from '@/app/lib/authErrorHandler';
import { initCSRF } from '@/app/lib/csrf';
import Header from '@/app/web/components/header';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import { getCandidate, updateCandidate } from '@/app/services/candidate/candidateApi';
import EditBasicInfoForm from '@/app/user/candidate/create/components/EditBasicInfoForm';
import EditExperienceForm from '@/app/user/candidate/create/components/EditExperienceForm';
import EditEducationForm from '@/app/user/candidate/create/components/EditEducationForm';
import EditSkillsForm from '@/app/user/candidate/create/components/EditSkillsForm';
import { useAnalytics, usePageTracking } from '@/app/lib/analytics';

export default function EditCandidate() {
  logger.debug('🔧 EditCandidate page loaded');
  const params = useParams();
  const router = useRouter();
  const candidateId = params.id as string;
  const { trackEvent } = useAnalytics();
  
  // Use page tracking hook
  usePageTracking();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [candidateData, setCandidateData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  
  // Form validation functions
  const [validateBasicInfo, setValidateBasicInfo] = useState<(() => boolean) | null>(null);

  const steps = [
    { id: 'basic', label: 'Basic Information', component: EditBasicInfoForm },
    { id: 'experience', label: 'Experience', component: EditExperienceForm },
    { id: 'education', label: 'Education', component: EditEducationForm },
    { id: 'skills', label: 'Skills', component: EditSkillsForm },
  ];

  // Pre-initialize CSRF early so session cookie is ready before save
  useEffect(() => {
    initCSRF();
  }, []);

  useEffect(() => {
    const fetchCandidate = async () => {
      if (!candidateId) {
        setError('Invalid candidate ID');
        setIsLoading(false);
        return;
      }

      // Get current authenticated user's ID for ownership validation
      const currentUserId = localStorage.getItem('userId');
      const currentUserRole = localStorage.getItem('userRole');
      
      if (!currentUserId || currentUserRole !== 'candidate') {
        setError('Authentication required. Please log in as a candidate.');
        setIsLoading(false);
        return;
      }

      try {
        const data = await getCandidate(candidateId);
        logger.debug('Loaded candidate data for editing:', data);
        
        // 🔒 SECURITY: Verify profile ownership before allowing edit
        if (data.user_id && data.user_id.toString() !== currentUserId) {
          logger.warn('🚫 Access denied: User trying to edit another user\'s profile');
          setError('Access denied. You can only edit your own profile.');
          setIsLoading(false);
          return;
        }
        
        setCandidateData(data);
      } catch (err: any) {
        logger.error('Error loading candidate:', err);
        setError('Failed to load candidate data');
        toast.error('Failed to load candidate data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchCandidate();
  }, [candidateId]);

  const handleDataChange = (stepId: string, data: any) => {
    logger.debug('🔄 Edit form data change:', {
      stepId,
      hasResumeFile: data?.resume_url instanceof File,
      resumeFileName: data?.resume_url instanceof File ? data.resume_url.name : null,
      linkedinProfile: data?.linkedin_profile,
      dataKeys: Object.keys(data || {})
    });
    
    setCandidateData((prev: any) => {
      const updatedData = {
        ...prev,
        ...data
      };
      
      // 🔧 FIX: Ensure resume file is properly handled
      if (data?.resume_url instanceof File) {
        logger.debug('📄 Setting resume file in candidate data:', data.resume_url.name);
        updatedData.resume_url = data.resume_url;
      }
      
      return updatedData;
    });
  };

  const handleSave = async () => {
    if (!candidateData) return;

    // Validate form fields first (only for basic info step)
    if (activeStep === 0 && validateBasicInfo && !validateBasicInfo()) {
      return; // Toast messages are handled by the validation function
    }

    logger.debug('💾 About to save candidate data:', {
      hasResumeFile: candidateData?.resume_url instanceof File,
      resumeFileName: candidateData?.resume_url instanceof File ? candidateData.resume_url.name : null,
      resumeUrlType: typeof candidateData?.resume_url,
      resumeUrlValue: candidateData?.resume_url instanceof File ? 'File Object' : candidateData?.resume_url,
      linkedinProfile: candidateData?.linkedin_profile,
      dataKeys: Object.keys(candidateData || {})
    });

    setIsSaving(true);
    try {
      logger.debug('Saving candidate data:', candidateData);
      
      // 🔧 FIX: Ensure proper data formatting for API with detailed resume handling
      const dataToSave = {
        ...candidateData
      };
      
      // Debug the resume data specifically
      logger.debug('🔍 Resume data debug before API call:', {
        resumeUrl: dataToSave.resume_url,
        resumeUrlType: typeof dataToSave.resume_url,
        isFile: dataToSave.resume_url instanceof File,
        fileName: dataToSave.resume_url instanceof File ? dataToSave.resume_url.name : null,
        fileSize: dataToSave.resume_url instanceof File ? dataToSave.resume_url.size : null
      });

      // 🔧 FIX: Special handling for File objects to ensure they're preserved through the API call
      if (dataToSave.resume_url instanceof File) {
        logger.debug('📄 Preserving File object for resume upload:', {
          name: dataToSave.resume_url.name,
          size: dataToSave.resume_url.size,
          type: dataToSave.resume_url.type
        });
      }
      
      setLogoutInProgress(true);
      const updatedData = await updateCandidate(candidateId, dataToSave);
      toast.success('Profile updated successfully!');
      
      logger.debug('🔍 Detailed API Response Debug:', {
        fullResponse: updatedData,
        responseType: typeof updatedData,
        responseKeys: updatedData ? Object.keys(updatedData) : 'No keys',
        hasData: !!updatedData?.data,
        dataKeys: updatedData?.data ? Object.keys(updatedData.data) : 'No data keys',
        dataSlug: updatedData?.data?.slug,
        dataName: updatedData?.data?.name,
        directSlug: updatedData?.slug,
        candidateInData: updatedData?.data?.candidate,
        candidateSlug: updatedData?.data?.candidate?.slug,
        status: updatedData?.status,
        message: updatedData?.message
      });
      
      // Refresh the header's candidate profile state
      if (typeof window !== 'undefined' && (window as any).refreshCandidateProfile) {
        (window as any).refreshCandidateProfile();
      }
      
      // Try multiple ways to get the updated slug from the Laravel API response
      let updatedSlug = null;
      
      // Laravel API returns: { status: 'success', data: CandidateResource, ... }
      // So the updated candidate data is in response.data
      if (updatedData?.data?.slug) {
        updatedSlug = updatedData.data.slug;
        logger.debug('✅ Found slug in data.slug:', updatedSlug);
      } else if (updatedData?.slug) {
        updatedSlug = updatedData.slug;
        logger.debug('✅ Found slug in root:', updatedSlug);
      } else {
        logger.warn('⚠️ No slug found in API response, will fetch fresh profile');
      }
      
      // If we still don't have a slug, try to fetch the updated profile
      if (!updatedSlug && candidateId) {
        logger.debug('🔍 No slug found in update response, fetching updated profile...');
        try {
          const freshProfile = await getCandidate(candidateId);
          if (freshProfile?.slug) {
            updatedSlug = freshProfile.slug;
            logger.debug('✅ Got slug from fresh profile fetch:', updatedSlug);
          }
        } catch (fetchError) {
          logger.warn('⚠️ Could not fetch fresh profile for slug:', fetchError);
        }
      }
      
      // Final fallback to original slug
      const finalSlug = updatedSlug || candidateData.slug;
      
      logger.debug('🔄 Redirecting to updated profile:', {
        originalSlug: candidateData.slug,
        updatedSlug: updatedSlug,
        finalSlug: finalSlug,
        redirectUrl: `/user/candidate/${finalSlug}`,
        apiResponse: updatedData,
        willRedirect: true
      });
      
      // Show success message with redirect info
      if (updatedSlug && updatedSlug !== candidateData.slug) {
        toast.success(`Profile updated! Redirecting to your updated profile...`);
        logger.debug(`🎯 Name/slug changed: ${candidateData.slug} → ${finalSlug}`);
      } else {
        toast.success(`Profile updated successfully!`);
        logger.debug(`📝 Profile updated, slug unchanged: ${finalSlug}`);
      }
      
      // Force redirect to the updated profile - use window.location for reliability
      logger.debug(`🚀 Performing redirect to: /user/candidate/${finalSlug}`);
      
      // Use both router and window.location to ensure redirect works
      setTimeout(() => {
        logger.debug(`📍 Executing redirect now...`);
        window.location.href = `/user/candidate/${finalSlug}`;
      }, 1500); // Slightly longer delay to show the success message
    } catch (error: any) {
      logger.error('Error updating candidate:', error);
      logger.error('Error details:', {
        response: error.response?.data,
        status: error.response?.status,
        message: error.message
      });
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setLogoutInProgress(false);
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  if (isLoading) {
    return (
      <div className="bg-gray-50 dark:bg-gray-900 min-h-screen">
        <Header />
        <SubHeader />
        <div className="flex justify-center items-center min-h-[60vh] px-4">
          <div className="flex flex-col items-center text-center">
            <div className="animate-spin rounded-full h-12 w-12 sm:h-16 sm:w-16 border-t-2 border-b-2 border-teal-500"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400 text-sm sm:text-base">Loading candidate data...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !candidateData) {
    return (
      <div className="bg-gray-50 dark:bg-gray-900 min-h-screen">
        <Header />
        <SubHeader />
        <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg sm:rounded-xl p-4 sm:p-6 text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900/40 mb-4">
              <FaExclamationTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-red-600 dark:text-red-400 mb-2 sm:mb-4">Error Loading Profile</h2>
            <p className="text-red-700 dark:text-red-300 mb-4 sm:mb-6 text-sm sm:text-base">{error || 'Candidate not found'}</p>
            <button
              onClick={() => router.back()}
              className="w-full sm:w-auto px-4 sm:px-6 py-2.5 sm:py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors text-sm sm:text-base font-medium"
            >
              Go Back
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const CurrentStepComponent = steps[activeStep]?.component;

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-screen">
      <Header />
      <SubHeader />

      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-4 sm:py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6 sm:mb-8 text-center">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-red-600 mb-2">🔥 EDIT PAGE UPDATED 🔥</h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 px-4">
              Update your professional information - NEW DESIGN
            </p>
          </div>

          {/* Progress Steps - Exact Create Page Style */}
          <div className="mb-6 sm:mb-8">
            <div className="flex items-center justify-between px-2 sm:px-0">
              {steps.map((step, index) => (
                <div
                  key={step.id}
                  className={`flex flex-col items-center ${index < activeStep
                    ? 'text-teal-600'
                    : index === activeStep
                      ? 'text-teal-600'
                      : 'text-gray-400'
                    }`}
                >
                  <div
                    className={`w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center rounded-full text-xs sm:text-sm cursor-pointer ${index < activeStep
                      ? 'bg-teal-600 text-white'
                      : index === activeStep
                        ? 'border-2 border-teal-600 text-teal-600 bg-white'
                        : 'border-2 border-gray-300 text-gray-400 bg-white'
                      }`}
                    onClick={() => setActiveStep(index)}
                  >
                    {index < activeStep ? '✓' : index + 1}
                  </div>
                  <span className="text-xs sm:text-sm mt-1 text-center leading-tight max-w-[60px] sm:max-w-none">
                    {index === 0 && <span className="hidden sm:inline">Basic Info</span>}
                    {index === 0 && <span className="sm:hidden">Basics</span>}
                    {index === 1 && 'Experience'}
                    {index === 2 && 'Education'}
                    {index === 3 && 'Skills'}
                  </span>
                </div>
              ))}
            </div>
            <div className="relative mt-2 mx-2 sm:mx-0">
              <div className="absolute top-0 left-0 h-1 bg-gray-200 dark:bg-gray-700 w-full rounded-full"></div>
              <div
                className="absolute top-0 left-0 h-1 bg-teal-600 transition-all duration-300 rounded-full"
                style={{ width: `${(activeStep) * 33.33}%` }}
              ></div>
            </div>
          </div>

          {/* Form Content - Exact Create Page Style */}
          <div className="bg-white dark:bg-gray-800 rounded-lg sm:rounded-xl shadow-md p-4 sm:p-6 lg:p-8 mb-6 sm:mb-8">
            {CurrentStepComponent && (
              <CurrentStepComponent
                data={candidateData}
                onChange={(data: any) => handleDataChange(steps[activeStep]?.id || '', data)}
                candidateId={candidateId}
                onValidateForm={activeStep === 0 ? setValidateBasicInfo : undefined}
              />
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

            {activeStep > 0 && (
              <button
                onClick={() => setActiveStep(activeStep - 1)}
                className="order-2 sm:order-1 px-4 sm:px-6 py-2.5 sm:py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 text-sm sm:text-base font-medium transition-all duration-200"
              >
                Previous
              </button>
            )}

            {activeStep < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => {
                  // Validate current step before proceeding
                  if (activeStep === 0 && validateBasicInfo && !validateBasicInfo()) {
                    return; // Toast messages are handled by the validation function
                  }
                  setActiveStep(activeStep + 1);
                }}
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
                {isSaving ? 'Updating...' : 'Update Profile'}
              </button>
            )}
          </div>
        </div>
      </div>      <Footer />
    </div>
  );
}
