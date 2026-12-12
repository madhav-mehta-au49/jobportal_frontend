import { getCurrentUserCandidateProfile } from '@/app/services/candidate/candidateApi';

interface CandidateProfile {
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
 * Calculate total years of experience from candidate experience array
 */
function calculateExperience(experiences: Array<{
  start_date?: string;
  end_date?: string;
  is_current?: boolean;
}>): number {
  if (!experiences || experiences.length === 0) return 0;

  let totalMonths = 0;
  const now = new Date();

  experiences.forEach(exp => {
    if (exp.start_date) {
      const startDate = new Date(exp.start_date);
      const endDate = exp.is_current ? now : new Date(exp.end_date || exp.start_date);
      
      const months = (endDate.getFullYear() - startDate.getFullYear()) * 12 + 
                     (endDate.getMonth() - startDate.getMonth());
      
      totalMonths += Math.max(0, months);
    }
  });

  return Math.floor(totalMonths / 12);
}

/**
 * Extract years of experience from various profile fields
 */
function extractYearsOfExperience(profile: CandidateProfile): number {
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
    return calculateExperience(profile.experiences);
  }

  return 0;
}

/**
 * Generate a personalized connection message based on candidate profile
 */
export async function generateProfileBasedMessage(): Promise<string> {
  try {
    const response = await getCurrentUserCandidateProfile();
    
    console.log('Profile response:', response); // Debug log
    
    if (!response.candidate) {
      throw new Error('No candidate profile found');
    }

    const profile: CandidateProfile = response.candidate;
    
    console.log('Candidate profile data:', profile); // Debug log
    
    // Extract profile information with fallbacks
    const candidateName = profile.name || profile.user?.name || 'Candidate';
    const jobTitle = profile.current_job_title || 'Professional';
    const headline = profile.headline || '';
    const yearsOfExperience = extractYearsOfExperience(profile);

    console.log('Extracted data:', { candidateName, jobTitle, headline, yearsOfExperience }); // Debug log

    // Generate the personalized message
    let message;
    
    if (candidateName && candidateName !== 'Candidate') {
      message = `Hello, my name is ${candidateName}.`;
    } else {
      message = `Hello, I would like to introduce myself.`;
    }
    
    if (yearsOfExperience > 0) {
      message += `\nI have ${yearsOfExperience} year${yearsOfExperience !== 1 ? 's' : ''} of experience as a ${jobTitle}.`;
    } else if (jobTitle && jobTitle !== 'Professional') {
      message += `\nI work as a ${jobTitle}.`;
    }
    
    if (headline && headline.trim()) {
      message += `\n${headline}.`;
    }
    
    message += `\nI would like to connect with you.`;

    console.log('Generated message:', message); // Debug log

    return message;
  } catch (error) {
    console.error('Error generating profile-based message:', error);
    
    // Fallback message if profile data is unavailable
    return 'Hello, I would like to connect with you and explore potential opportunities.';
  }
}
