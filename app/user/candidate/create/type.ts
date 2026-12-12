export type ProfileData = {
    name: string;
    headline: string;
    location: string;
    about: string;
    email: string;
    phone: string;
    website: string;
    linkedin_profile?: string; // LinkedIn profile URL
    resume_url?: File | string | null;
    resume_filename?: string; // Original filename of uploaded resume
    desired_job_title?: string;
    desired_salary?: string;
    desired_location?: string;
    work_type_preference?: 'remote' | 'onsite' | 'hybrid' | 'flexible';
    
    // NEW FIELDS for Job Apply Form sync:
    first_name?: string; // Auto-derived from name split
    last_name?: string;  // Auto-derived from name split
    current_job_title?: string; // Current position
    current_company?: string; // Current employer
    current_salary?: string; // Current compensation (now uses salary ranges)
    relevant_experience?: string; // Years relevant to specific role (now supports "fresher" or "X years")
    notice_period?: string; // Notice period preference
    willing_to_relocate?: string; // Relocation preference
    availability_date?: string; // When can start
    
    // NEW EXPERIENCE FIELDS for Hybrid Approach:
    is_fresher?: boolean; // True if candidate is fresher, false if experienced
    experience_years?: number | string; // Exact years of experience (e.g., 4.5)
  };
  
  export type Experience = {
    id: string;
    title: string;
    company: string;
    location: string;
    totalYears: string; // Now supports "fresher" or "X years" format
    experienceYears?: number | string; // Exact years for this role
    startDate?: string; // Made optional for backward compatibility
    endDate?: string;   // Made optional for backward compatibility
    current?: boolean;  // Made optional for backward compatibility
    description?: string; // Made optional for backward compatibility
  };
  
  export type Education = {
    id: string;
    institution: string;
    degree: string;
    startDate: string;
    endDate: string;
    current: boolean;
    description: string;
  };
  
  export type Skill = {
    id: string;
    name: string;
  };
