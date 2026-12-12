/**
 * Profile Validation Formatter
 * Utility to format and parse validation errors from backend and frontend
 * Maps field names to user-friendly messages and groups by profile sections
 */

export interface ProfileError {
  field: string;
  message: string;
  section: 'basic-info' | 'skills' | 'education' | 'experience';
  isCritical: boolean;
}

export interface ValidationErrorGroup {
  section: 'basic-info' | 'skills' | 'education' | 'experience';
  sectionTitle: string;
  icon: string;
  errors: ProfileError[];
  redirectHash: string;
}

export interface FormattedValidationResult {
  errorGroups: ValidationErrorGroup[];
  completionPercentage: number;
  totalErrors: number;
  criticalErrors: number;
}

/**
 * Field to section mapping
 */
const FIELD_SECTION_MAP: Record<string, 'basic-info' | 'skills' | 'education' | 'experience'> = {
  // Basic Info fields
  'name': 'basic-info',
  'first_name': 'basic-info',
  'last_name': 'basic-info',
  'email': 'basic-info',
  'phone': 'basic-info',
  'location': 'basic-info',
  'current_location': 'basic-info',
  'resume_url': 'basic-info',
  'resume_file': 'basic-info',
  'resume': 'basic-info',
  'headline': 'basic-info',
  'about': 'basic-info',
  'linkedin_url': 'basic-info',
  'linkedin': 'basic-info',
  'portfolio_url': 'basic-info',
  'website': 'basic-info',
  'desired_salary': 'basic-info',
  'expected_salary': 'basic-info',
  'salary_expectation': 'basic-info',
  'work_type_preference': 'basic-info',
  'preferred_work_type': 'basic-info',
  'willing_to_relocate': 'basic-info',
  'notice_period': 'basic-info',
  'availability_date': 'basic-info',
  
  // Skills
  'skills': 'skills',
  'key_strengths': 'skills',
  
  // Education
  'education': 'education',
  'educations': 'education',
  'degree': 'education',
  'institution': 'education',
  
  // Experience
  'experience': 'experience',
  'experiences': 'experience',
  'current_job_title': 'experience',
  'current_company': 'experience',
  'job_title': 'experience',
  'company': 'experience',
  'total_experience': 'experience',
  'relevant_experience': 'experience',
  'years_of_experience': 'experience',
};

/**
 * User-friendly field name mapping
 */
const FIELD_LABELS: Record<string, string> = {
  'name': 'Full Name',
  'first_name': 'First Name',
  'last_name': 'Last Name',
  'email': 'Email Address',
  'phone': 'Phone Number',
  'location': 'Current Location',
  'current_location': 'Current Location',
  'resume_url': 'Resume',
  'resume_file': 'Resume File',
  'resume': 'Resume',
  'headline': 'Professional Headline',
  'about': 'About/Summary',
  'linkedin_url': 'LinkedIn Profile',
  'linkedin': 'LinkedIn Profile',
  'portfolio_url': 'Portfolio URL',
  'website': 'Website/Portfolio',
  'desired_salary': 'Expected Salary',
  'expected_salary': 'Expected Salary',
  'salary_expectation': 'Expected Salary',
  'work_type_preference': 'Work Type Preference',
  'preferred_work_type': 'Work Type Preference',
  'willing_to_relocate': 'Relocation Preference',
  'notice_period': 'Notice Period',
  'availability_date': 'Availability Date',
  'skills': 'Skills',
  'key_strengths': 'Key Strengths',
  'education': 'Education',
  'educations': 'Education',
  'degree': 'Degree',
  'institution': 'Institution',
  'experience': 'Work Experience',
  'experiences': 'Work Experience',
  'current_job_title': 'Current Job Title',
  'current_company': 'Current Company',
  'job_title': 'Job Title',
  'company': 'Company',
  'total_experience': 'Total Experience',
  'relevant_experience': 'Relevant Experience',
  'years_of_experience': 'Years of Experience',
};

/**
 * Section metadata
 */
const SECTION_METADATA = {
  'basic-info': {
    title: 'Basic Information',
    icon: '📄',
    redirectHash: '#basic-info',
  },
  'skills': {
    title: 'Skills',
    icon: '💼',
    redirectHash: '#skills',
  },
  'education': {
    title: 'Education',
    icon: '🎓',
    redirectHash: '#education',
  },
  'experience': {
    title: 'Work Experience',
    icon: '💡',
    redirectHash: '#experience',
  },
};

/**
 * A single profile field (or logical group of fields) relevant to job
 * applications. This is the canonical config for the apply gate.
 */
export interface ApplyRequiredField {
  key: string;
  label: string;
  section: 'basic-info' | 'skills' | 'education' | 'experience';
  fields: string[];
  critical: boolean;
  isComplete: (profile: any) => boolean;
}

/**
 * Canonical configuration of the profile fields required to apply.
 * Single source of truth: the critical items map exactly to the fields
 * AutoApplyHandler's apply gate requires, and the recommended (non-critical)
 * items preserve the gate's advisory checks. CRITICAL_FIELDS and the
 * completion percentage are derived from this config so they can't drift.
 */
export const APPLY_REQUIRED_FIELDS: ApplyRequiredField[] = [
  {
    key: 'name',
    label: FIELD_LABELS['name']!,
    section: 'basic-info',
    fields: ['name'],
    critical: true,
    isComplete: (profile: any) => !!(profile.name || (profile.first_name && profile.last_name)),
  },
  {
    key: 'email',
    label: FIELD_LABELS['email']!,
    section: 'basic-info',
    fields: ['email'],
    // Apply gate: email is STRICTLY required to apply.
    critical: true,
    isComplete: (profile: any) => !!(profile.email && profile.email.trim() !== ''),
  },
  {
    key: 'phone',
    label: FIELD_LABELS['phone']!,
    section: 'basic-info',
    fields: ['phone'],
    critical: true,
    isComplete: (profile: any) => !!profile.phone,
  },
  {
    key: 'location',
    label: FIELD_LABELS['location']!,
    section: 'basic-info',
    fields: ['location'],
    critical: false,
    isComplete: (profile: any) => !!(profile.location || profile.current_location),
  },
  {
    key: 'desired_salary',
    label: FIELD_LABELS['desired_salary']!,
    section: 'basic-info',
    fields: ['desired_salary'],
    critical: false,
    isComplete: (profile: any) => !!(profile.desired_salary || profile.expected_salary),
  },
  {
    key: 'work_type_preference',
    label: FIELD_LABELS['work_type_preference']!,
    section: 'basic-info',
    fields: ['work_type_preference'],
    critical: false,
    isComplete: (profile: any) => !!(profile.work_type_preference || profile.preferred_work_type),
  },
  {
    key: 'resume_url',
    label: FIELD_LABELS['resume_url']!,
    section: 'basic-info',
    fields: ['resume_url'],
    critical: true,
    isComplete: (profile: any) => !!(profile.resume_url || profile.resume_file || profile.resume),
  },
  {
    key: 'education',
    label: FIELD_LABELS['educations']!,
    section: 'education',
    fields: ['educations'],
    critical: false,
    isComplete: (profile: any) => !!(Array.isArray(profile.educations) && profile.educations.length > 0),
  },
  {
    key: 'skills',
    label: FIELD_LABELS['skills']!,
    section: 'skills',
    fields: ['skills'],
    critical: false,
    isComplete: (profile: any) => !!(Array.isArray(profile.skills) && profile.skills.length > 0),
  },
  // Recommended (non-critical) fields — advisory only, not required to apply
  {
    key: 'headline',
    label: FIELD_LABELS['headline']!,
    section: 'basic-info',
    fields: ['headline'],
    critical: false,
    isComplete: (profile: any) => !!profile.headline,
  },
  {
    key: 'about',
    label: FIELD_LABELS['about']!,
    section: 'basic-info',
    fields: ['about'],
    critical: false,
    isComplete: (profile: any) => !!profile.about,
  },
  {
    key: 'notice_period',
    label: FIELD_LABELS['notice_period']!,
    section: 'basic-info',
    fields: ['notice_period'],
    critical: false,
    isComplete: (profile: any) => !!profile.notice_period,
  },
  {
    key: 'willing_to_relocate',
    label: FIELD_LABELS['willing_to_relocate']!,
    section: 'basic-info',
    fields: ['willing_to_relocate'],
    critical: false,
    isComplete: (profile: any) => profile.willing_to_relocate !== null && profile.willing_to_relocate !== undefined,
  },
  {
    key: 'experience',
    label: 'Job Title or Work Experience',
    section: 'experience',
    fields: ['current_job_title', 'experiences'],
    critical: false,
    isComplete: (profile: any) => !!(profile.current_job_title) || (Array.isArray(profile.experiences) && profile.experiences.length > 0),
  },
];

/**
 * Critical fields that must be completed.
 * Derived from APPLY_REQUIRED_FIELDS so they can't drift from the config.
 */
const CRITICAL_FIELDS = new Set<string>(
  APPLY_REQUIRED_FIELDS.filter((field) => field.critical).flatMap((field) => field.fields)
);

/**
 * Parse backend validation errors (Laravel 422 response)
 */
export function parseBackendValidationErrors(
  backendErrors: Record<string, string[]>
): ProfileError[] {
  const errors: ProfileError[] = [];

  Object.entries(backendErrors).forEach(([field, messages]) => {
    const section = FIELD_SECTION_MAP[field] || 'basic-info';
    const isCritical = CRITICAL_FIELDS.has(field);
    const fieldLabel = FIELD_LABELS[field] || field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

    messages.forEach((message) => {
      errors.push({
        field,
        message: message || `${fieldLabel} is required`,
        section,
        isCritical,
      });
    });
  });

  return errors;
}

/**
 * Parse frontend validation errors (from checkProfileCompleteness)
 */
export function parseFrontendValidationErrors(
  frontendErrors: Array<{ field: string; message: string; section: string }>
): ProfileError[] {
  return frontendErrors.map((error) => ({
    field: error.field,
    message: error.message,
    section: error.section as 'basic-info' | 'skills' | 'education' | 'experience',
    isCritical: CRITICAL_FIELDS.has(error.field),
  }));
}

/**
 * Group errors by section
 */
export function groupErrorsBySection(errors: ProfileError[]): ValidationErrorGroup[] {
  const groups: Record<string, ProfileError[]> = {
    'basic-info': [],
    'skills': [],
    'education': [],
    'experience': [],
  };

  // Group errors
  errors.forEach((error) => {
    const section = error.section;
    if (groups[section]) {
      groups[section]!.push(error);
    }
  });

  // Convert to array and add metadata
  const result: ValidationErrorGroup[] = [];
  
  (Object.keys(groups) as Array<'basic-info' | 'skills' | 'education' | 'experience'>).forEach((section) => {
    const sectionErrors = groups[section] || [];
    if (sectionErrors.length > 0) {
      const metadata = SECTION_METADATA[section];
      result.push({
        section,
        sectionTitle: metadata.title,
        icon: metadata.icon,
        errors: sectionErrors,
        redirectHash: metadata.redirectHash,
      });
    }
  });

  // Sort by priority (basic-info first, then others)
  const sectionOrder = ['basic-info', 'skills', 'education', 'experience'];
  result.sort((a, b) => sectionOrder.indexOf(a.section) - sectionOrder.indexOf(b.section));

  return result;
}

/**
 * Calculate profile completion percentage
 */
export function calculateCompletionPercentage(profile: any): number {
  if (!profile) return 0;

  const criticalItems = APPLY_REQUIRED_FIELDS.filter((field) => field.critical);
  const totalFields = criticalItems.length; // 8 items, matching the backend metric
  let completedFields = 0;

  criticalItems.forEach((item) => {
    if (item.isComplete(profile)) completedFields++;
  });

  return Math.round((completedFields / totalFields) * 100);
}

/**
 * Format all validation errors with grouping and metadata
 */
export function formatValidationErrors(
  errors: ProfileError[],
  profile?: any
): FormattedValidationResult {
  const errorGroups = groupErrorsBySection(errors);
  const totalErrors = errors.length;
  const criticalErrors = errors.filter(e => e.isCritical).length;
  const completionPercentage = profile ? calculateCompletionPercentage(profile) : 0;

  return {
    errorGroups,
    completionPercentage,
    totalErrors,
    criticalErrors,
  };
}

/**
 * Deduplicate errors (remove duplicate field errors)
 */
export function deduplicateErrors(errors: ProfileError[]): ProfileError[] {
  const seen = new Set<string>();
  return errors.filter((error) => {
    const key = `${error.field}-${error.section}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Main utility function to process validation errors
 */
export function processValidationErrors(
  frontendErrors?: Array<{ field: string; message: string; section: string }>,
  backendErrors?: Record<string, string[]>,
  profile?: any
): FormattedValidationResult {
  let allErrors: ProfileError[] = [];

  // Parse frontend errors
  if (frontendErrors && frontendErrors.length > 0) {
    allErrors = [...allErrors, ...parseFrontendValidationErrors(frontendErrors)];
  }

  // Parse backend errors
  if (backendErrors && Object.keys(backendErrors).length > 0) {
    allErrors = [...allErrors, ...parseBackendValidationErrors(backendErrors)];
  }

  // Deduplicate
  allErrors = deduplicateErrors(allErrors);

  // Format and return
  return formatValidationErrors(allErrors, profile);
}
