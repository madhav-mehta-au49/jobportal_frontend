import { logger } from '@/app/lib/logger';
/**
 * Candidate Data Formatters
 * Shared utilities for formatting candidate profile data
 * Used by both createCandidate and updateCandidate
 */

// ========== TYPE DEFINITIONS ==========
export interface ExperienceInput {
  job_title?: string;
  title?: string;
  company_name?: string;
  company?: string;
  location?: string;
  description?: string;
  start_date?: any;
  startDate?: any;
  end_date?: any;
  endDate?: any;
  is_current?: boolean;
  current?: boolean;
  total_years?: any;
  id?: number;
}

export interface FormattedExperience {
  title: string;
  company: string;
  location: string;
  description: string;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
  total_years: string;
  id?: number;
}

export interface EducationInput {
  school?: string;
  institution?: string;
  institution_name?: string;
  degree?: string;
  description?: string;
  id?: number;
}

export interface FormattedEducation {
  institution: string;
  degree: string;
  description: string;
  id?: number;
}

export interface SkillInput {
  name?: string;
  skill_name?: string;
  proficiency_level?: string;
  level?: string;
  years_of_experience?: number;
  years?: number;
  id?: number;
}

export interface FormattedSkill {
  name: string;
  proficiency_level?: string;
  years_of_experience?: number;
  id?: number;
}

export interface CertificationInput {
  name?: string;
  issuer?: string;
  issuing_organization?: string;
  issue_date?: string;
  issueDate?: string;
  expiration_date?: string;
  expirationDate?: string;
  credential_id?: string;
  credentialId?: string;
  credential_url?: string;
  credentialURL?: string;
  file?: File | null;
}

export interface FormattedCertification {
  name: string;
  issuing_organization: string;
  issue_date: string;
  expiration_date: string | null;
  credential_id: string;
  credential_url: string;
  file: File | null;
}

// ========== DATE FORMATTING ==========
/**
 * Format date value to YYYY-MM-DD or null
 * Handles: Date objects, ISO strings, YYYY-MM-DD strings
 */
export function formatDate(dateValue: any): string | null {
  if (!dateValue || dateValue === '') return null;
  
  // Already in correct format
  if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
    return dateValue;
  }
  
  // Parse and format
  try {
    const date = new Date(dateValue);
    if (!isNaN(date.getTime())) {
      const dateStr = date.toISOString().split('T')[0];
      return dateStr || null;
    }
  } catch (e) {
    logger.warn('Invalid date format:', dateValue);
  }
  
  return null;
}

/**
 * Format total years to string format
 * Handles: strings, numbers, invalid inputs
 */
export function formatTotalYears(totalYears: any): string {
  if (typeof totalYears === 'string' && totalYears.trim() !== '') {
    return totalYears;
  }
  if (typeof totalYears === 'number') {
    return totalYears.toString();
  }
  return "1"; // Default
}

// ========== EXPERIENCE FORMATTING ==========
/**
 * Format experience array for API submission
 * Normalizes field names and validates data
 */
export function formatExperiences(experiences: ExperienceInput[] | any): FormattedExperience[] {
  if (!Array.isArray(experiences)) return [];
  
  return (experiences as ExperienceInput[]).map((exp): FormattedExperience => {
    const formatted: FormattedExperience = {
      title: exp.job_title || exp.title || '',
      company: exp.company_name || exp.company || '',
      location: exp.location || '',
      description: exp.description || '',
      start_date: formatDate(exp.start_date || exp.startDate),
      end_date: formatDate(exp.end_date || exp.endDate),
      is_current: exp.is_current !== undefined ? exp.is_current : (exp.current || false),
      total_years: formatTotalYears(exp.total_years)
    };
    
    // Only include ID for existing records (update scenario)
    if (exp.id && Number.isInteger(Number(exp.id)) && Number(exp.id) > 0) {
      formatted.id = Number(exp.id);
    }
    
    return formatted;
  });
}

// ========== EDUCATION FORMATTING ==========
/**
 * Format education array for API submission
 * Normalizes field names
 */
export function formatEducations(educations: EducationInput[] | any): FormattedEducation[] {
  if (!Array.isArray(educations)) return [];
  
  return (educations as EducationInput[]).map((edu): FormattedEducation => {
    const formatted: FormattedEducation = {
      institution: edu.school || edu.institution || edu.institution_name || '',
      degree: edu.degree || '',
      description: edu.description || ''
    };
    
    if (edu.id && Number.isInteger(Number(edu.id)) && Number(edu.id) > 0) {
      formatted.id = Number(edu.id);
    }
    
    return formatted;
  });
}

// ========== SKILLS FORMATTING ==========
/**
 * Format skills array for API submission
 * Handles both string and object formats
 */
export function formatSkills(skills: (SkillInput | string)[] | any): FormattedSkill[] {
  if (!Array.isArray(skills)) return [];
  
  return (skills as (SkillInput | string)[]).map((skill): FormattedSkill => {
    const formatted: FormattedSkill = {
      name: typeof skill === 'string' ? skill : (skill.name || skill.skill_name || '')
    };
    
    // Optional fields - only process if skill is an object
    if (typeof skill !== 'string') {
      if (skill.proficiency_level || skill.level) {
        formatted.proficiency_level = skill.proficiency_level || skill.level || 'beginner';
      }
      if (skill.years_of_experience || skill.years) {
        formatted.years_of_experience = skill.years_of_experience || skill.years || 0;
      }
      
      if (skill.id && Number.isInteger(Number(skill.id)) && Number(skill.id) > 0) {
        formatted.id = Number(skill.id);
      }
    }
    
    return formatted;
  });
}

// ========== CERTIFICATIONS FORMATTING ==========
/**
 * Format certifications array for API submission
 * Handles file objects and normalizes field names
 */
export function formatCertifications(certifications: CertificationInput[] | any): FormattedCertification[] {
  if (!Array.isArray(certifications)) return [];
  
  return (certifications as CertificationInput[]).map((cert): FormattedCertification => {
    const formatted: FormattedCertification = {
      name: cert.name || '',
      issuing_organization: cert.issuer || cert.issuing_organization || '',
      issue_date: cert.issue_date || cert.issueDate || '',
      expiration_date: (cert.expiration_date || cert.expirationDate) ?? null,
      credential_id: cert.credential_id || cert.credentialId || '',
      credential_url: cert.credential_url || cert.credentialURL || '',
      file: cert.file instanceof File ? cert.file : null
    };
    
    // Remove empty file objects
    if (formatted.file && typeof formatted.file === 'object' && 
        !(formatted.file instanceof File) && Object.keys(formatted.file).length === 0) {
      formatted.file = null;
    }
    
    return formatted;
  });
}

// ========== FILE DETECTION ==========
/**
 * Check if data contains file uploads requiring FormData
 */
export function hasFileUploads(data: any): boolean {
  return data.resume_url instanceof File || 
         data.profile_picture instanceof File || 
         data.cover_image instanceof File ||
         (Array.isArray(data.certifications) && 
          data.certifications.some((cert: any) => cert.file instanceof File));
}

// ========== FORMDATA BUILDER ==========
/**
 * Build FormData for multipart upload
 * Handles files, JSON arrays, and basic fields
 */
export function buildFormData(
  data: any, 
  formattedData: {
    experiences: FormattedExperience[];
    educations: FormattedEducation[];
    skills: FormattedSkill[];
    certifications: FormattedCertification[];
  },
  isUpdate: boolean = false
): FormData {
  const formData = new FormData();
  
  // Add basic fields (exclude arrays and files)
  Object.entries(data).forEach(([key, value]) => {
    if (['experiences', 'educations', 'skills', 'certifications', 
         'resume_url', 'profile_picture', 'cover_image'].includes(key)) {
      return; // Skip these - handled separately
    }
    
    if (value !== null && value !== undefined) {
      formData.append(key, String(value));
    }
  });
  
  // Add files
  if (data.resume_url instanceof File) {
    formData.append('resume_url', data.resume_url, data.resume_url.name);
  }
  if (data.profile_picture instanceof File) {
    formData.append('profile_picture', data.profile_picture);
  }
  if (data.cover_image instanceof File) {
    formData.append('cover_image', data.cover_image);
  }
  
  // Handle certification files separately
  const certificationsWithoutFiles = formattedData.certifications.map((cert, index) => {
    if (cert.file instanceof File) {
      formData.append(`certification_files[${index}]`, cert.file);
      return { ...cert, file: null };
    }
    return cert;
  });
  
  // Add JSON arrays
  formData.append('experiences', JSON.stringify(formattedData.experiences));
  formData.append('educations', JSON.stringify(formattedData.educations));
  formData.append('skills', JSON.stringify(formattedData.skills));
  formData.append('certifications', JSON.stringify(certificationsWithoutFiles));
  
  // Add method override for PUT requests (updates)
  if (isUpdate) {
    formData.append('_method', 'PUT');
  }
  
  return formData;
}

// ========== DATA CLEANING ==========
/**
 * Clean empty objects and null values from data
 * Preserves File objects
 */
export function cleanData(data: any): any {
  const cleaned = { ...data };
  
  // Clean file fields
  ['resume_url', 'profile_picture', 'cover_image'].forEach(field => {
    if (cleaned[field] && (
      (typeof cleaned[field] === 'object' && 
       !(cleaned[field] instanceof File) && 
       Object.keys(cleaned[field]).length === 0) ||
      cleaned[field] === null ||
      cleaned[field] === undefined ||
      cleaned[field] === ''
    )) {
      cleaned[field] = null;
    }
  });
  
  return cleaned;
}
