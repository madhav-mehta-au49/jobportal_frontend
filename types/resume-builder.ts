/**
 * Resume Builder — Type Definitions
 *
 * All field names follow snake_case convention to match API responses.
 */

export interface PersonalInfo {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string | null;
  website: string | null;
  title: string | null;
}

export interface Experience {
  id?: number;
  title: string;
  company: string;
  location: string;
  start_date: string;
  end_date?: string | null;
  current: boolean;
  description: string; // HTML
}

export interface Education {
  id?: number;
  institution: string;
  degree: string;
  field: string;
  start_year: string;
  end_year: string;
  description: string | null;
}

export interface Skill {
  id?: number;
  name: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
}

export interface Certification {
  id?: number;
  name: string;
  issuer: string;
  date: string;
  url?: string | null;
}

export interface Project {
  id?: number;
  name: string;
  link: string;
  description: string;
}

export interface Language {
  id?: number;
  name: string;
  proficiency: 'native' | 'fluent' | 'intermediate' | 'basic';
}

export interface ResumeSession {
  id?: number;
  session_id: string;
  mode: 'scratch' | 'upload';
  step: number;
  personal_info: PersonalInfo | null;
  professional_summary: string | null;
  experiences: Experience[];
  education: Education[];
  skills: Skill[];
  technologies: string[];
  projects: Project[];
  certifications: Certification[];
  languages: Language[];
  template_id: string | null;
  is_completed: boolean;
}

export interface ResumeAnalysis {
  id?: number;
  session_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  content_score: number | null;
  format_score: number | null;
  ats_score: number | null;
  overall_score: number | null;
  strengths: string[];
  weaknesses: string[];
  recommendations: Recommendation[];
  extracted_data: Record<string, unknown> | null;
  error_message?: string | null;
}

export interface Recommendation {
  section: string;
  message: string;
  priority: 'high' | 'medium' | 'low';
}

export interface ResumeTemplate {
  id: number;
  name: string;
  slug: string;
  description: string;
  thumbnail_url?: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface SavedResume {
  id: number;
  title: string;
  template_id: string;
  is_primary: boolean;
  export_count: number;
  last_exported_at?: string | null;
  pdf_path?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}
