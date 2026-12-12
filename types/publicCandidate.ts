/**
 * TypeScript types for Public Candidate & Contact Unlock Feature
 * Matches Laravel API responses from Phase 2
 */

export interface Skill {
  id: number;
  name: string;
  status: number;
  created_at: string;
  updated_at: string;
  pivot?: {
    candidate_id: number;
    skill_id: number;
    endorsements: number;
    created_at: string;
    updated_at: string;
  };
}

export interface Education {
  id: number;
  candidate_id: number;
  institution: string;
  degree: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Experience {
  id: number;
  candidate_id: number;
  company: string;
  position: string;
  description: string | null;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  created_at: string;
  updated_at: string;
}

export interface UnlockInfo {
  is_unlocked: boolean;
  cost: number;
  can_unlock: boolean;
}

/**
 * Public Candidate (with masked contact info)
 */
export interface PublicCandidate {
  id: number;
  slug: string;
  name: string;
  first_name: string;
  last_name: string;
  headline: string | null;
  location: string | null;
  about: string | null;
  
  // Masked contact information (until unlocked)
  email: string;  // e.g., "v***@joblumin.com"
  phone: string | null;  // e.g., "626***4490"
  is_contact_unlocked: boolean;
  
  // Public profile information
  website: string | null;
  linkedin_profile: string | null;
  portfolio_url: string | null;
  profile_picture: string | null;
  cover_image: string | null;
  
  // Professional information
  current_job_title: string | null;
  current_company: string | null;
  experience_type: string | null;
  relevant_experience: string | null;
  notice_period: string | null;
  
  // Job preferences
  desired_job_title: string | null;
  desired_salary: string | null;
  desired_location: string | null;
  work_type_preference: string | null;
  willing_to_relocate: boolean | null;
  
  // Profile metadata
  profile_completed_percentage: number;
  visibility: string;
  connections: number;
  
  // Unlock information
  unlock_info: UnlockInfo;
  
  // Relationships
  skills?: Skill[];
  educations?: Education[];
  experiences?: Experience[];
  
  created_at: string;
  updated_at: string;
}

/**
 * Private Candidate (with full contact info after unlock)
 */
export interface PrivateCandidate extends Omit<PublicCandidate, 'email' | 'phone' | 'unlock_info'> {
  // Full contact information (revealed after unlock)
  email: string;  // Full email
  phone: string;  // Full phone
  resume_url: string | null;
  resume_filename: string | null;
  
  // Unlock metadata
  unlock_metadata: {
    unlocked_at: string;
    points_spent: number;
  };
}

/**
 * Paginated list response
 */
export interface PaginatedResponse<T> {
  data: T[];
  links: {
    first: string;
    last: string;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    from: number;
    last_page: number;
    path: string;
    per_page: number;
    to: number;
    total: number;
    links: Array<{
      url: string | null;
      label: string;
      active: boolean;
    }>;
  };
}

/**
 * Search and filter params for public candidates
 */
export interface PublicCandidateFilters {
  search?: string;
  location?: string;
  min_experience?: number;
  max_experience?: number;
  skills?: string[];
  work_type?: 'remote' | 'hybrid' | 'onsite';
  willing_to_relocate?: boolean;
  per_page?: number;
  page?: number;
}

/**
 * Quick search result (limited fields for autocomplete)
 */
export interface QuickSearchResult {
  id: number;
  name: string;
  slug: string;
  headline: string | null;
  profile_picture: string | null;
}

/**
 * Unlock status response
 */
export interface UnlockStatusResponse {
  candidate_id: number;
  is_unlocked: boolean;
  unlock_cost: number;
  unlock_data: {
    points_spent: number;
    unlocked_at: string;
  } | null;
}

/**
 * Unlock pricing response
 */
export interface UnlockPricingResponse {
  candidate_id: number;
  unlock_cost: number;
  currency: 'points';
}

/**
 * Unlock operation response
 */
export interface UnlockResponse {
  success: boolean;
  message: string;
  data: {
    candidate: PrivateCandidate;
    points_spent: number;
    remaining_balance: number;
    unlocked_at: string;
  };
}

/**
 * Unlocked candidate record from "My Unlocks"
 */
export interface UnlockedCandidate {
  id: number;
  employer_user_id: number;
  candidate_id: number;
  points_spent: number;
  unlocked_at: string;
  expires_at: string | null;
  is_valid: boolean;
  candidate: PublicCandidate;
}

/**
 * Error response from API
 */
export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
  exception?: string;
}
