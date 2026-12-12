"use client";
import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { CheckCircle, Circle, RefreshCw, Star, TrendingUp, Users, Briefcase } from 'lucide-react';

interface ProfileStep {
  id: string;
  label: string;
  completed: boolean;
  required: boolean;
  description?: string;
}

interface MobileProfileTimelineProps {
  candidateProfile: any;
  isLoading?: boolean;
  onRefresh?: () => void;
  userRole?: string;
}

const PROFILE_STEPS: ProfileStep[] = [
  {
    id: 'basic',
    label: 'Basic Info',
    completed: false,
    required: true,
    description: 'Personal info, contact details'
  },
  {
    id: 'resume',
    label: 'Resume',
    completed: false,
    required: true,
    description: 'Upload your CV/Resume file'
  },
  {
    id: 'education',
    label: 'Education',
    completed: false,
    required: true,
    description: 'Educational background'
  },
  {
    id: 'skills',
    label: 'Skills',
    completed: false,
    required: true,
    description: 'Technical and professional skills'
  }
];

const COMPANY_STEPS: ProfileStep[] = [
  {
    id: 'basic',
    label: 'Company Info',
    completed: false,
    required: true,
    description: 'Company details, industry, contact'
  },
  {
    id: 'specialties',
    label: 'Specialties',
    completed: false,
    required: true,
    description: 'Company specialties and services'
  },
  {
    id: 'locations',
    label: 'Locations',
    completed: false,
    required: true,
    description: 'Office locations and addresses'
  },
  {
    id: 'social',
    label: 'Social Links',
    completed: false,
    required: false,
    description: 'Website and social media links'
  }
];

export const MobileProfileTimeline: React.FC<MobileProfileTimelineProps> = ({
  candidateProfile,
  isLoading = false,
  onRefresh,
  userRole = 'candidate'
}) => {
  // State for rotating messages
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);

  // Dynamic messages for completed profiles (same as desktop)
  const employerMessages = [
    { icon: <Star className="h-4 w-4 text-yellow-600" />, text: "🌟 Profile shines! Ready to attract top talent" },
    { icon: <TrendingUp className="h-4 w-4 text-blue-600" />, text: "📈 Growing your team starts here" },
    { icon: <Users className="h-4 w-4 text-green-600" />, text: "👥 Connect with skilled professionals" },
    { icon: <Briefcase className="h-4 w-4 text-purple-600" />, text: "💼 Professional company profile ready" }
  ];

  const candidateMessages = [
    { icon: <Star className="h-4 w-4 text-yellow-600" />, text: "🌟 Outstanding profile! Ready for opportunities" },
    { icon: <TrendingUp className="h-4 w-4 text-blue-600" />, text: "🚀 Career growth awaits you" },
    { icon: <Users className="h-4 w-4 text-green-600" />, text: "🤝 Connect with top employers" },
    { icon: <Briefcase className="h-4 w-4 text-purple-600" />, text: "💼 Professional profile complete" }
  ];

  const messages = userRole === 'employer' ? employerMessages : candidateMessages;

  const currentMessage = messages[currentMessageIndex];
  const steps = userRole === 'employer' ? COMPANY_STEPS : PROFILE_STEPS;

  // Calculate completion percentage
  const dbCompletionPercentage = candidateProfile?.completion_percentage || candidateProfile?.profile_completed_percentage || 0;

  // Determine completion for candidate profile
  const getCandidateStepCompletion = (step: ProfileStep): boolean => {
    if (!candidateProfile) return false;

    if (dbCompletionPercentage >= 100) {
      return true;
    }

    switch (step.id) {
      case 'basic':
        return !!(candidateProfile.name && candidateProfile.email && candidateProfile.phone);
      case 'resume':
        return !!(candidateProfile.resume_url || candidateProfile.resume_file || candidateProfile.cv_file);
      case 'education':
        return !!(candidateProfile.educations && candidateProfile.educations.length > 0);
      case 'skills':
        return !!(candidateProfile.skills && candidateProfile.skills.length > 0);
      default:
        return false;
    }
  };

  // Determine completion for company profile  
  const getCompanyStepCompletion = (step: ProfileStep): boolean => {
    if (!candidateProfile) return false;

    if (dbCompletionPercentage >= 100) return true;

    switch (step.id) {
      case 'basic':
        return !!(candidateProfile.name && candidateProfile.description && candidateProfile.industry && candidateProfile.email && candidateProfile.phone);
      case 'specialties':
        const specialties = candidateProfile.specialties || candidateProfile.company_specialties || candidateProfile.specialities;
        return !!(specialties && (Array.isArray(specialties) ? specialties.length > 0 : specialties));
      case 'locations':
        const locations = candidateProfile.locations || candidateProfile.company_locations || candidateProfile.offices;
        return !!(locations && (Array.isArray(locations) ? locations.length > 0 : locations)) ||
          !!(candidateProfile.address && candidateProfile.city && candidateProfile.country);
      case 'social':
        const socialLinks = candidateProfile.social_links || candidateProfile.socialLinks || candidateProfile.social_media;
        return !!(socialLinks && (Array.isArray(socialLinks) ? socialLinks.length > 0 : socialLinks)) ||
          !!(candidateProfile.website || candidateProfile.linkedin_url);
      default:
        return false;
    }
  };

  const getStepCompletion = (step: ProfileStep): boolean => {
    return userRole === 'employer' ? getCompanyStepCompletion(step) : getCandidateStepCompletion(step);
  };

  const completedSteps = steps.filter(step => getStepCompletion(step));

  // Use database completion percentage if available and >= 100, otherwise calculate from steps
  let completionPercentage: number;

  if (dbCompletionPercentage >= 100) {
    completionPercentage = 100;
  } else {
    completionPercentage = Math.round((completedSteps.length / steps.length) * 100);
  }

  // Consider profile fully complete if database shows 100% or all steps are completed
  const isProfileComplete = dbCompletionPercentage >= 100 || completionPercentage >= 100;

  // Rotate messages every 10 seconds (same as animation duration)
  useEffect(() => {
    if (isProfileComplete) {
      const interval = setInterval(() => {
        setCurrentMessageIndex((prev) => (prev + 1) % messages.length);
      }, 10000); // Match the marquee animation duration

      return () => clearInterval(interval);
    }
  }, [isProfileComplete, messages.length]);

  // Show dynamic welcome content when profile is 100% complete
  if (isProfileComplete) {
    logger.debug('🎉 Profile is 100% complete, showing scrolling mobile welcome message');

    if (!currentMessage) return null;

    return (
      <div className="bg-gray-50 rounded-lg p-3 mb-3">
        <div className="h-8 flex items-center justify-center">
          {/* Static message (infinite marquee animation removed to reduce GPU memory) */}
          <div className="flex items-center space-x-2 text-sm font-medium">
            {currentMessage.icon}
            <span className="text-gray-700">{currentMessage.text}</span>
          </div>
        </div>
      </div>
    );
  }

  // Don't show any loading state - let profile load silently in background
  // if (isLoading) {
  //   return (
  //     <div className="flex items-center space-x-2 text-gray-700 py-2">
  //       <RefreshCw className="h-4 w-4 animate-spin" />
  //       <span className="text-sm">Loading profile...</span>
  //     </div>
  //   );
  // }

  return (
    <div className="bg-gray-50 rounded-lg p-3 mb-3">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-medium text-gray-700">Profile Progress</h4>
        <div className="flex items-center space-x-2">
          <div className="text-sm font-medium text-green-600">
            {completionPercentage}%
          </div>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-200 rounded-full"
              title="Refresh profile data"
              disabled={isLoading}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
        <div
          className="bg-green-500 h-2 rounded-full transition-all duration-300"
          style={{ width: `${completionPercentage}%` }}
        />
      </div>

      {/* Steps List */}
      <div className="space-y-2">
        {steps.map((step) => {
          const isCompleted = getStepCompletion(step);

          // Generate redirect URL based on user role and step
          const getStepRedirectUrl = () => {
            if (userRole === 'employer') {
              // For employers, check if they have an existing company profile
              const hasCompanyProfile = candidateProfile && candidateProfile.id && candidateProfile.slug;
              const baseUrl = hasCompanyProfile
                ? `/companies/${candidateProfile.slug || candidateProfile.id}/edit`
                : '/companies/create';

              // Redirect to company edit or create page with section anchor
              switch (step.id) {
                case 'basic':
                  return `${baseUrl}#basic-info`;
                case 'specialties':
                  return `${baseUrl}#specialties`;
                case 'locations':
                  return `${baseUrl}#locations`;
                case 'social':
                  return `${baseUrl}#social-links`;
                default:
                  return baseUrl;
              }
            } else {
              // For candidates, redirect to edit page with step and section
              const candidateSlug = candidateProfile?.slug || candidateProfile?.name?.toLowerCase().replace(/\s+/g, '-') || 'profile';
              switch (step.id) {
                case 'basic':
                  return `/user/candidate/${candidateSlug}/edit?step=1#basic-info`;
                case 'resume':
                  return `/user/candidate/${candidateSlug}/edit?step=1#resume`;
                case 'education':
                  return `/user/candidate/${candidateSlug}/edit?step=2#education`;
                case 'skills':
                  return `/user/candidate/${candidateSlug}/edit?step=3#skills`;
                default:
                  return `/user/candidate/${candidateSlug}/edit`;
              }
            }
          };

          const handleStepClick = () => {
            const redirectUrl = getStepRedirectUrl();
            window.location.href = redirectUrl;
          };

          return (
            <div
              key={step.id}
              className="flex items-center space-x-3 cursor-pointer hover:bg-gray-100 rounded-lg p-2 transition-colors"
              onClick={handleStepClick}
              title={`${step.label}: ${step.description} - Click to edit`}
            >
              <div className="flex-shrink-0">
                {isCompleted ? (
                  <CheckCircle className="h-5 w-5 text-green-500 hover:text-green-600 transition-colors" />
                ) : (
                  <Circle className={`h-5 w-5 ${step.required ? 'text-orange-400 hover:text-orange-500' : 'text-gray-400 hover:text-gray-500'} transition-colors`} />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className={`text-sm ${isCompleted ? 'text-green-700 font-medium' : 'text-gray-700 hover:text-blue-600'} transition-colors`}>
                    {step.label}
                  </span>
                  {isCompleted && <span className="text-green-500 text-sm">✓</span>}
                </div>
                <p className="text-xs text-gray-500 truncate">{step.description}</p>
                <p className="text-xs text-blue-500 mt-1">Click to edit</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Completion Status */}
      <div className="mt-3 pt-2 border-t border-gray-200">
        <div className="text-xs text-gray-600 text-center">
          {completedSteps.length} of {steps.length} steps completed
        </div>
      </div>
    </div>
  );
};
