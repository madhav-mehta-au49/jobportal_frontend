"use client";
import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import Link from 'next/link';
import { CheckCircle, Circle, RefreshCw, Star, TrendingUp, Users, Briefcase } from 'lucide-react';

interface ProfileStep {
  id: string;
  label: string;
  completed: boolean;
  required: boolean;
  description?: string;
}

interface HeaderProfileTimelineProps {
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
    description: 'Personal info, contact details, professional info'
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
    description: 'Educational background and qualifications'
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
    description: 'Company name, description, industry, contact details'
  },
  {
    id: 'specialties',
    label: 'Specialties',
    completed: false,
    required: true,
    description: 'Company specialties and areas of expertise'
  },
  {
    id: 'locations',
    label: 'Locations',
    completed: false,
    required: true,
    description: 'Company locations and offices'
  },
  {
    id: 'social',
    label: 'Social Links',
    completed: false,
    required: true,
    description: 'Social media links and online presence'
  }
];

export const HeaderProfileTimeline: React.FC<HeaderProfileTimelineProps> = ({
  candidateProfile,
  isLoading = false,
  onRefresh,
  userRole = 'candidate'
}) => {
  // State for rotating messages
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);

  // Dynamic messages for completed profiles
  const employerMessages = [
    {
      icon: <Star className="h-4 w-4 text-yellow-400" />,
      text: "🌟 Your profile shines! Ready to attract top talent",
      subtext: "Stand out to quality candidates"
    },
    {
      icon: <TrendingUp className="h-4 w-4 text-blue-400" />,
      text: "📈 Growing your team starts here",
      subtext: "Post jobs and find great hires"
    },
    {
      icon: <Users className="h-4 w-4 text-green-400" />,
      text: "👥 Connect with skilled professionals",
      subtext: "Build your dream team"
    },
    {
      icon: <Briefcase className="h-4 w-4 text-purple-400" />,
      text: "💼 Your company profile is professional",
      subtext: "Making a great first impression"
    }
  ];

  const candidateMessages = [
    {
      icon: <Star className="h-4 w-4 text-yellow-400" />,
      text: "🌟 Your profile is outstanding! Ready for opportunities",
      subtext: "Employers will notice your completeness"
    },
    {
      icon: <TrendingUp className="h-4 w-4 text-blue-400" />,
      text: "🚀 Career growth awaits you",
      subtext: "Explore exciting job opportunities"
    },
    {
      icon: <Users className="h-4 w-4 text-green-400" />,
      text: "🤝 Connect with top employers",
      subtext: "Your profile attracts the best companies"
    },
    {
      icon: <Briefcase className="h-4 w-4 text-purple-400" />,
      text: "💼 Professional profile = Better opportunities",
      subtext: "You're ready to impress recruiters"
    }
  ];

  const messages = userRole === 'employer' ? employerMessages : candidateMessages;

  const currentMessage = messages[currentMessageIndex];
  // Check if profile has completion percentage from database (declare this first)
  const dbCompletionPercentage = candidateProfile?.profile_completed_percentage || candidateProfile?.completion_percentage || 0;

  // Determine completion for candidate profile
  const getCandidateStepCompletion = (step: ProfileStep): boolean => {
    // If no profile exists yet, all steps are incomplete
    if (!candidateProfile) {
      return false;
    }

    // If profile is marked as 100% complete in database, all steps are complete
    if (dbCompletionPercentage >= 100) {
      return true;
    }

    let stepResult = false;

    switch (step.id) {
      case 'basic':
        // Check if basic info is completed (name, email, phone, and any professional info)
        return !!(candidateProfile.name && candidateProfile.email && candidateProfile.phone);
      case 'resume':
        // Check if resume/CV file is uploaded
        return !!(candidateProfile.resume_url || candidateProfile.resume_file || candidateProfile.cv_file);
      case 'education':
        // Check if education information is added
        return !!(candidateProfile.educations && candidateProfile.educations.length > 0);
      case 'skills':
        // Check if skills are added
        return !!(candidateProfile.skills && candidateProfile.skills.length > 0);
      default:
        return false;
    }
  };

  // Determine completion for company profile  
  const getCompanyStepCompletion = (step: ProfileStep): boolean => {
    // If no profile exists yet, all steps are incomplete
    if (!candidateProfile) return false; // candidateProfile here refers to companyProfile

    // If profile is marked as 100% complete in database, all steps are complete
    if (dbCompletionPercentage >= 100) return true;

    logger.debug('🏢 Company Profile Data Structure:', JSON.stringify(candidateProfile, null, 2));
    logger.debug('🏢 Checking company step completion for:', step.id);

    switch (step.id) {
      case 'basic':
        // Check if basic company info is completed (name, description, industry, contact)
        // Database fields: name, description, industry, email, phone
        const basicComplete = !!(candidateProfile.name && candidateProfile.description && candidateProfile.industry && candidateProfile.email && candidateProfile.phone);
        logger.debug('🏢 Basic info complete:', basicComplete, {
          name: !!candidateProfile.name,
          description: !!candidateProfile.description,
          industry: !!candidateProfile.industry,
          email: !!candidateProfile.email,
          phone: !!candidateProfile.phone
        });
        return basicComplete;

      case 'specialties':
        // Check if specialties are added - could be in multiple formats
        // Try: specialties, company_specialties, specialities (British spelling), or tags
        let specialtiesData = candidateProfile.specialties || candidateProfile.company_specialties || candidateProfile.specialities || candidateProfile.tags;

        // Handle JSON string format
        if (typeof specialtiesData === 'string') {
          try {
            specialtiesData = JSON.parse(specialtiesData);
          } catch (e) {
            // If not JSON, split by comma
            specialtiesData = specialtiesData.split(',').map((s: string) => s.trim()).filter((s: string) => s.length > 0);
          }
        }

        const specialtiesComplete = !!(specialtiesData &&
          ((Array.isArray(specialtiesData) && specialtiesData.length > 0) ||
            (typeof specialtiesData === 'object' && Object.keys(specialtiesData).length > 0)));

        logger.debug('🏢 Specialties complete:', specialtiesComplete, {
          specialties: candidateProfile.specialties,
          company_specialties: candidateProfile.company_specialties,
          specialities: candidateProfile.specialities,
          tags: candidateProfile.tags,
          selected: specialtiesData,
          count: Array.isArray(specialtiesData) ? specialtiesData.length : (specialtiesData ? Object.keys(specialtiesData).length : 0)
        });
        return specialtiesComplete;

      case 'locations':
        // Check if locations are added - could be in multiple formats
        // Try: locations, company_locations, offices, or address fields
        let locationsData = candidateProfile.locations || candidateProfile.company_locations || candidateProfile.offices;

        // Handle JSON string format
        if (typeof locationsData === 'string') {
          try {
            locationsData = JSON.parse(locationsData);
          } catch (e) {
            // If not JSON, split by comma or newline
            locationsData = locationsData.split(/[,\n]/).map((s: string) => s.trim()).filter((s: string) => s.length > 0);
          }
        }

        let locationsComplete = !!(locationsData &&
          ((Array.isArray(locationsData) && locationsData.length > 0) ||
            (typeof locationsData === 'object' && Object.keys(locationsData).length > 0)));

        // Alternative check: look for basic address fields
        if (!locationsComplete) {
          const hasBasicAddress = !!(candidateProfile.address || candidateProfile.city || candidateProfile.state || candidateProfile.country);
          locationsComplete = hasBasicAddress;
        }

        logger.debug('🏢 Locations complete:', locationsComplete, {
          locations: candidateProfile.locations,
          company_locations: candidateProfile.company_locations,
          offices: candidateProfile.offices,
          selected: locationsData,
          count: Array.isArray(locationsData) ? locationsData.length : (locationsData ? Object.keys(locationsData).length : 0),
          basicAddress: {
            address: candidateProfile.address,
            city: candidateProfile.city,
            state: candidateProfile.state,
            country: candidateProfile.country
          }
        });
        return locationsComplete;

      case 'social':
        // Check if social media links are added - could be in multiple formats
        const socialLinks = candidateProfile.social_links || candidateProfile.socialLinks || candidateProfile.social_media;
        let socialComplete = false;

        if (Array.isArray(socialLinks)) {
          socialComplete = socialLinks.length > 0 && socialLinks.some((link: any) => link.url && link.url.trim());
        } else if (socialLinks && typeof socialLinks === 'object') {
          socialComplete = Object.values(socialLinks).some((url: any) => url && url.trim());
        } else if (typeof socialLinks === 'string') {
          // Handle case where social links is a JSON string
          try {
            const parsed = JSON.parse(socialLinks);
            if (Array.isArray(parsed)) {
              socialComplete = parsed.length > 0 && parsed.some((link: any) => link.url && link.url.trim());
            } else if (parsed && typeof parsed === 'object') {
              socialComplete = Object.values(parsed).some((url: any) => url && url.trim());
            }
          } catch (e) {
            // If not JSON, treat as single URL
            socialComplete = socialLinks.trim().length > 0;
          }
        }

        // Alternative check: look for individual social media fields
        if (!socialComplete) {
          const individualSocials = [
            candidateProfile.website,
            candidateProfile.linkedin_url,
            candidateProfile.facebook_url,
            candidateProfile.twitter_url,
            candidateProfile.instagram_url
          ].filter(url => url && url.trim());

          socialComplete = individualSocials.length > 0;
        }

        logger.debug('🏢 Social links complete:', socialComplete, {
          social_links: candidateProfile.social_links,
          socialLinks: candidateProfile.socialLinks,
          social_media: candidateProfile.social_media,
          selected: socialLinks,
          socialLinksType: typeof socialLinks,
          isArray: Array.isArray(socialLinks),
          individualSocials: {
            website: candidateProfile.website,
            linkedin_url: candidateProfile.linkedin_url,
            facebook_url: candidateProfile.facebook_url,
            twitter_url: candidateProfile.twitter_url,
            instagram_url: candidateProfile.instagram_url
          }
        });
        return socialComplete;

      default:
        return false;
    }
  };

  const steps = userRole === 'employer' ? COMPANY_STEPS : PROFILE_STEPS;
  const getStepCompletion = userRole === 'employer' ? getCompanyStepCompletion : getCandidateStepCompletion;

  const completedSteps = steps.filter(step => getStepCompletion(step));

  // Use database completion percentage if available and >= 100, otherwise calculate from steps
  // For company profiles, use step calculation to ensure accuracy
  let completionPercentage: number;

  if (dbCompletionPercentage >= 100) {
    completionPercentage = 100;
  } else if (userRole === 'employer') {
    // For employers, calculate based on actual steps completed (more accurate)
    completionPercentage = Math.round((completedSteps.length / steps.length) * 100);
  } else {
    // For candidates, use traditional 25% per step
    completionPercentage = completedSteps.length * 25;
  }

  // Consider profile fully complete if database shows 100% or all steps are completed
  const isProfileComplete = dbCompletionPercentage >= 100 || completionPercentage >= 100;

  // Rotate messages every 12 seconds (same as animation duration)
  useEffect(() => {
    if (isProfileComplete) {
      const interval = setInterval(() => {
        setCurrentMessageIndex((prev) => (prev + 1) % messages.length);
      }, 12000); // Match the marquee animation duration

      return () => clearInterval(interval);
    }
  }, [isProfileComplete, messages.length]);

  // Show dynamic welcome content when profile is 100% complete
  if (isProfileComplete) {
    logger.debug('🎉 Profile is 100% complete, showing scrolling welcome message');

    if (!currentMessage) return null;

    return (
      <div className="hidden sm:block w-full max-w-xs sm:max-w-xl lg:max-w-3xl xl:max-w-4xl">
        <div className="h-8 flex items-center justify-center">
          {/* Static message (infinite marquee animation removed to reduce GPU memory) */}
          <div className="flex items-center space-x-2 text-sm font-medium">
            {currentMessage.icon}
            <span className="text-gray-200">{currentMessage.text}</span>
            <span className="hidden lg:inline text-xs text-gray-400 ml-2">• {currentMessage.subtext}</span>
          </div>
        </div>
      </div>
    );
  }

  // Show loading state while profile is being fetched
  if (isLoading && !candidateProfile) {
    return (
      <div className="hidden sm:flex items-center space-x-2 text-gray-300">
        <RefreshCw className="h-4 w-4 animate-spin" />
        <span className="text-sm">Loading profile...</span>
      </div>
    );
  }

  return (
    <div className="hidden sm:flex items-center space-x-1 sm:space-x-2 lg:space-x-4 max-w-xs sm:max-w-xl lg:max-w-3xl xl:max-w-4xl">
      {/* Always show timeline - whether profile exists or not - HIDDEN ON MOBILE */}
      <>
        {/* Completion Percentage */}
        <div className="flex items-center space-x-1 flex-shrink-0">
          <div className="flex items-center space-x-1">
            <div className="text-xs sm:text-sm font-medium text-green-400">
              {completionPercentage}%
            </div>
            <div className="text-xs text-gray-300 hidden lg:inline">complete</div>
          </div>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="text-gray-400 hover:text-white transition-colors p-0.5 sm:p-1 hover:bg-gray-700 rounded-full"
              title="Refresh profile data"
              disabled={isLoading}
            >
              <RefreshCw className={`h-3 w-3 ${isLoading && candidateProfile ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>

        {/* Desktop: Full timeline steps */}
        <div className="hidden md:flex items-center space-x-2 lg:space-x-4">
          {steps.map((step, index) => {
            const isCompleted = getStepCompletion(step);
            const isLast = index === steps.length - 1;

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
              <div key={step.id} className="flex items-center">
                <div className="flex flex-col items-center space-y-1">
                  <div
                    className="group relative flex items-center cursor-pointer hover:scale-110 transition-transform"
                    title={`${step.label}: ${step.description} - Click to edit`}
                    onClick={handleStepClick}
                  >
                    {isCompleted ? (
                      <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-400 hover:text-green-300 transition-colors" />
                    ) : (
                      <Circle className={`h-4 w-4 sm:h-5 sm:w-5 ${step.required ? 'text-orange-400 hover:text-orange-300' : 'text-gray-500 hover:text-gray-400'} transition-colors`} />
                    )}

                    {/* Tooltip */}
                    <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                      {step.label}: {step.description}
                      <br />
                      <span className="text-blue-200">Click to edit</span>
                    </div>
                  </div>

                  {/* Step Label */}
                  <div
                    className="text-xs text-center whitespace-nowrap text-white cursor-pointer hover:text-blue-200 transition-colors"
                    onClick={handleStepClick}
                  >
                    {step.label}
                  </div>
                </div>

                {/* Connector line */}
                {!isLast && (
                  <div className={`w-6 sm:w-8 lg:w-10 h-0.5 ${isCompleted ? 'bg-green-400' : 'bg-gray-600'} mx-2`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Completion Status - Desktop only */}
        <div className="hidden lg:block text-xs text-gray-300">
          {completedSteps.length} of {steps.length} steps
        </div>
      </>
    </div>
  );
};
