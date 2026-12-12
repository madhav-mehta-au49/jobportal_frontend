import { Skill } from '../../../services/admin';

export interface JobListing {
  id: number;
  title: string;
  description: string;
  requirements: string;
  benefits?: string;
  location: string;
  location_type: 'remote' | 'hybrid' | 'onsite';
  job_type: 'full-time' | 'part-time' | 'contract' | 'internship' | 'freelance';
  experience_level: 'entry' | 'mid' | 'senior' | 'lead' | 'executive';
  salary_range?: string;
  salary_min?: number;
  salary_max?: number;
  currency?: string;
  required_skills: string[];
  preferred_skills?: string[];
  skills?: Skill[]; // Skills relationship from backend
  application_deadline?: string;
  start_date?: string;
  is_remote_friendly: boolean;
  status: 'draft' | 'active' | 'published' | 'paused' | 'closed' | 'expired';
  featured: boolean;
  urgent: boolean;
  company_id: number;
  category_id?: number;
  applicants_count: number;
  views_count: number;
  likes_count?: number;
  total_applications_for_job?: number; // Total applications for this specific job position
  is_saved?: boolean;
  is_liked?: boolean;
  has_applied?: boolean;
  match_score?: number;
  company: Company;
  category?: JobCategory;
  questions?: ApplicationQuestion[];
  posted_date?: string; // Actual job posting date (may be backdated)
  created_at: string;
  updated_at: string;
  published_at?: string;
  expires_at?: string;
  featured_start_date?: string | null;
  featured_end_date?: string | null;
  is_featured_request?: boolean;
}

export interface Company {
  id: number;
  name: string;
  slug?: string;
  logo_url?: string;
  description?: string;
  website?: string;
  location?: string;
  industry?: string;
  size?: string;
  founded_year?: number;
  is_verified: boolean;
  rating?: number;
  total_jobs?: number;
  is_following?: boolean;
  is_saved?: boolean;
  total_reviews?: number;
}

export interface JobCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  parent_id?: number | null;
  icon?: string;
  color?: string;
  sort_order?: number;
  is_active?: boolean;
  jobs_count?: number;
  jobs_count_recursive?: number; // Total including all descendants
  parent?: JobCategory | null;
  children?: JobCategory[];
  level?: number; // Depth in hierarchy (0 = root)
  path?: string; // Full path like "Technology > Software > Web"
  has_children?: boolean;
  metadata?: any;
  created_at?: string;
  updated_at?: string;
}

// Helper type for tree display with UI state
export interface JobCategoryTree extends JobCategory {
  children: JobCategoryTree[];
  expanded?: boolean; // For UI state management
}

export interface JobApplication {
  id: number;
  job_listing_id: number;
  candidate_id: number;
  status: 'pending' | 'reviewing' | 'interviewed' | 'offered' | 'hired' | 'rejected';
  cover_letter?: string;
  resume_url?: string;
  resume_filename?: string;
  salary_expectation?: number;
  availability_date?: string;
  notes?: string;
  match_score?: number;
  applied_at: string;
  candidate?: Candidate;
  job_listing?: JobListing;
  answers?: ApplicationAnswer[];
  interviews?: Interview[];
  created_at: string;
  updated_at: string;
  // Additional properties from backend
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  current_location?: string;
  current_job_title?: string;
  current_company?: string;
  total_experience?: number;
  relevant_experience?: string;
  current_salary?: number;
  salary_currency?: string;
  work_type_preference?: string;
  notice_period?: string;
  willing_to_relocate?: boolean | string;
  visa_status?: string;
  linkedin_url?: string;
  portfolio_url?: string;
  key_strengths?: string[] | string;
  motivation_letter?: string;
  career_goals?: string;
  additional_notes?: string;
  referral_source?: string;
  expected_salary?: number;
  status_updated_at?: string;
  cover_letter_file_url?: string;
  additional_files_urls?: string[] | string;
}

export interface Candidate {
  id: number;
  user_id: number;
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  headline?: string;
  about?: string;
  profile_image?: string;
  profile_picture?: string;
  resume_url?: string;
  resume_filename?: string;
  portfolio_url?: string;
  website?: string;
  linkedin_url?: string;
  experience_level?: string;
  
  // Professional Information
  current_job_title?: string;
  current_company?: string;
  current_salary?: number;
  relevant_experience?: string;
  total_experience_years?: number;
  notice_period?: string;
  willing_to_relocate?: string | boolean;
  
  // Career Preferences
  desired_job_title?: string;
  desired_salary?: string | number;
  desired_location?: string;
  work_type_preference?: string;
  availability?: string;
  availability_date?: string;
  preferred_work_type?: string;
  
  // Profile Data
  profile_completed_percentage?: number;
  completion_percentage?: number;
  visa_status?: string;
  date_of_birth?: string;
  gender?: string;
  nationality?: string;
  languages?: string[];
  marital_status?: string;
  
  // Relationships
  skills?: CandidateSkill[];
  educations?: CandidateEducation[];
  experiences?: CandidateExperience[];
  
  // User relationship
  user?: {
    id: number;
    name: string;
    email: string;
  };
}

export interface CandidateSkill {
  id: number;
  name: string;
  endorsements?: number;
}

export interface CandidateEducation {
  id: number;
  institution: string;
  degree: string;
  field_of_study?: string;
  start_date?: string;
  end_date?: string;
  description?: string;
}

export interface CandidateExperience {
  id: number;
  title: string;
  company: string;
  location?: string;
  start_date?: string;
  end_date?: string;
  is_current?: boolean;
  description?: string;
}

export interface ApplicationQuestion {
  id: number;
  job_listing_id: number;
  question_text: string;
  question_type: 'text' | 'textarea' | 'select' | 'multiselect' | 'boolean' | 'file';
  is_required: boolean;
  options?: string[];
  order: number;
}

export interface ApplicationAnswer {
  id: number;
  job_application_id: number;
  question_id: number;
  question_text?: string;
  question_type?: string;
  answer: string;
}

export interface Interview {
  id: number;
  scheduled_at: string;
  type: string;
  status: string;
  feedback?: string;
  rating?: number;
}

export interface JobSearchFilters {
  search?: string;
  location?: string;
  type?: string[]; // Changed from job_type to match backend
  job_type?: string[]; // Keep for backward compatibility
  experience_level?: string[];
  salary_min?: number;
  salary_max?: number;
  currency?: string;
  skills?: string[];
  company_id?: number;
  category_id?: number;
  location_type?: string | string[]; // Support both string and array
  is_remote_friendly?: boolean;
  featured?: boolean;
  sort_by?: 'relevance' | 'date' | 'salary_high' | 'salary_low' | 'company' | 'title_asc' | 'title_desc';
  per_page?: number;
  page?: number;
}

export interface JobSearchResult {
  data: JobListing[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  filters_applied: JobSearchFilters;
  suggested_searches?: string[];
  location_suggestions?: string[];
  skill_suggestions?: string[];
}

export interface JobRecommendation {
  job: JobListing;
  match_score: number;
  match_reasons: string[];
  similar_skills: string[];
  missing_skills: string[];
}

export interface JobAnalytics {
  total_jobs: number;
  active_jobs: number;
  featured_jobs: number;
  jobs_by_type: Record<string, number>;
  jobs_by_level: Record<string, number>;
  jobs_by_location: Record<string, number>;
  average_salary: number;
  salary_trends: Array<{
    period: string;
    average: number;
    median: number;
  }>;
  top_skills: Array<{
    skill: string;
    count: number;
    trend: 'up' | 'down' | 'stable';
  }>;
  top_companies: Array<{
    company: Company;
    jobs_count: number;
  }>;
}

export interface ApplicationAnalytics {
  total_applications: number;
  applications_by_status: Record<string, number>;
  applications_by_month: Array<{
    month: string;
    count: number;
  }>;
  response_rate: number;
  interview_rate: number;
  success_rate: number;
  average_response_time: number;
  top_applied_companies: Array<{
    company: Company;
    applications_count: number;
  }>;
}

export interface SavedJob {
  id: number;
  user_id: number;
  job_listing_id: number;
  job_listing: JobListing;
  saved_at: string;
}

export interface SavedCompany {
  id: number;
  user_id: number;
  company_id: number;
  company: Company;
  saved_at: string;
  created_at: string;
}

export interface MatchingCandidate {
  candidate: Candidate;
  match_score: number;
  matching_skills: string[];
  missing_skills: string[];
  experience_match: number;
  location_match: boolean;
  salary_match: boolean;
}

// API Response Types for Job Actions
export interface JobLikeResponse {
  liked: boolean;
  likes_count: number;
  message: string;
}

export interface JobSaveResponse {
  saved: boolean;
  message: string;
}

export interface JobActionResponse {
  status: 'success' | 'error';
  message: string;
  data?: any;
}
