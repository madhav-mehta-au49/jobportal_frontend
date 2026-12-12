import { getCurrentUserCandidateProfile } from '@/app/services/candidate/candidateApi';

export interface CandidateProfileData {
  name?: string;
  current_job_title?: string;
  headline?: string;
  total_experience?: string;
  total_experience_years?: number;
  years_of_experience?: string;
  relevant_experience?: string;
  experiences?: Array<{
    job_title?: string;
    company?: string;
    start_date?: string;
    end_date?: string;
    is_current?: boolean;
  }>;
  user?: {
    name?: string;
  };
}

/**
 * Calculate total years of experience from experience array
 */
export function calculateTotalExperience(experiences: any[]): number {
  if (!experiences || experiences.length === 0) return 0;

  let totalMonths = 0;
  
  experiences.forEach(exp => {
    if (exp.start_date) {
      const startDate = new Date(exp.start_date);
      const endDate = exp.end_date && !exp.is_current ? new Date(exp.end_date) : new Date();
      
      if (startDate && endDate && endDate >= startDate) {
        const diffYears = endDate.getFullYear() - startDate.getFullYear();
        const diffMonths = endDate.getMonth() - startDate.getMonth();
        totalMonths += (diffYears * 12) + diffMonths;
      }
    }
  });
  
  return Math.max(0, Math.floor(totalMonths / 12));
}

/**
 * Extract years of experience from various profile fields
 */
export function extractYearsOfExperience(profile: CandidateProfileData): number {
  // Try direct numeric field first
  if (profile.total_experience_years && !isNaN(profile.total_experience_years)) {
    return profile.total_experience_years;
  }

  // Try string fields with numeric values
  const experienceFields = [
    profile.total_experience,
    profile.years_of_experience,
    profile.relevant_experience
  ];

  for (const field of experienceFields) {
    if (field) {
      // Extract number from string like "5 years", "3", etc.
      const match = field.toString().match(/(\d+)/);
      if (match && match[1]) {
        const years = parseInt(match[1], 10);
        if (!isNaN(years) && years >= 0) {
          return years;
        }
      }
    }
  }

  // Calculate from experiences array
  if (profile.experiences && profile.experiences.length > 0) {
    return calculateTotalExperience(profile.experiences);
  }

  return 0;
}

/**
 * Generate personalized connection request message from candidate profile
 */
export async function generateConnectionMessage(): Promise<string> {
  try {
    // Fetch candidate profile
    const response = await getCurrentUserCandidateProfile();
    const profile: CandidateProfileData = response?.candidate || {};

    // Extract profile information with fallbacks
    const candidateName = profile.name || profile.user?.name || 'Candidate';
    const currentJobTitle = profile.current_job_title || 'Professional';
    const professionalHeadline = profile.headline || 'Seeking new opportunities';
    const yearsOfExperience = extractYearsOfExperience(profile);

    // Generate the personalized message
    const message = `Hello, my name is ${candidateName}.
I have ${yearsOfExperience} year${yearsOfExperience !== 1 ? 's' : ''} of experience as a ${currentJobTitle}.
${professionalHeadline}.
I would like to connect with you.`;

    return message;

  } catch (error) {
    console.error('Error generating connection message:', error);
    
    // Fallback message if profile fetch fails
    return `Hello, I would like to connect with you and explore potential opportunities. I'm interested in learning more about your company and how my skills might contribute to your team.`;
  }
}

/**
 * Format the connection message for display (with proper line breaks for UI)
 */
export function formatConnectionMessageForDisplay(message: string): string {
  return message.replace(/\n/g, '\n');
}
