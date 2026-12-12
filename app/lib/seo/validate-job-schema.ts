import { logger } from '@/app/lib/logger';
/**
 * Validate JobPosting Schema.org structured data against Google Jobs requirements
 * Reference: https://developers.google.com/search/docs/appearance/structured-data/job-posting
 */

export interface JobSchemaValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  recommendations: string[];
}

/**
 * Validate a JobPosting schema against Google's requirements
 */
export function validateJobSchema(schema: any): JobSchemaValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const recommendations: string[] = [];

  // REQUIRED FIELDS - Will cause indexing failure if missing
  
  // 1. @context and @type
  if (schema['@context'] !== 'https://schema.org/' && schema['@context'] !== 'https://schema.org') {
    errors.push('Missing or incorrect @context. Must be "https://schema.org/" or "https://schema.org"');
  }
  
  if (schema['@type'] !== 'JobPosting') {
    errors.push('Missing or incorrect @type. Must be "JobPosting"');
  }

  // 2. title - REQUIRED
  if (!schema.title || typeof schema.title !== 'string' || schema.title.trim().length === 0) {
    errors.push('Missing required field: title (must be a non-empty string)');
  }

  // 3. description - REQUIRED
  if (!schema.description || typeof schema.description !== 'string' || schema.description.trim().length === 0) {
    errors.push('Missing required field: description (must be a non-empty string)');
  } else {
    // Description should be plain text, no HTML
    if (/<[^>]*>/g.test(schema.description)) {
      errors.push('Description contains HTML tags. Must be plain text only');
    }
  }

  // 4. datePosted - REQUIRED
  if (!schema.datePosted) {
    errors.push('Missing required field: datePosted (must be in ISO 8601 format)');
  } else {
    if (!isValidISO8601(schema.datePosted)) {
      errors.push('Invalid datePosted format. Must be ISO 8601 (e.g., "2024-12-06T10:00:00Z")');
    }
  }

  // 5. hiringOrganization - REQUIRED
  if (!schema.hiringOrganization) {
    errors.push('Missing required field: hiringOrganization');
  } else {
    if (schema.hiringOrganization['@type'] !== 'Organization') {
      errors.push('hiringOrganization @type must be "Organization"');
    }
    if (!schema.hiringOrganization.name || typeof schema.hiringOrganization.name !== 'string') {
      errors.push('hiringOrganization.name is required and must be a string');
    }
    
    // Logo is recommended but not required
    if (!schema.hiringOrganization.logo) {
      warnings.push('hiringOrganization.logo is missing. Recommended for better display in search results');
    } else {
      if (!isValidUrl(schema.hiringOrganization.logo)) {
        warnings.push('hiringOrganization.logo should be a valid absolute URL');
      }
    }
    
    // sameAs is recommended
    if (!schema.hiringOrganization.sameAs) {
      recommendations.push('Add hiringOrganization.sameAs (company website URL) for better company information');
    }
  }

  // 6. jobLocation - REQUIRED (can be TELECOMMUTE)
  if (!schema.jobLocation) {
    errors.push('Missing required field: jobLocation');
  } else {
    if (schema.jobLocation['@type'] !== 'Place') {
      errors.push('jobLocation @type must be "Place"');
    }
    
    if (!schema.jobLocation.address) {
      errors.push('jobLocation.address is required');
    } else {
      if (schema.jobLocation.address['@type'] !== 'PostalAddress') {
        errors.push('jobLocation.address @type must be "PostalAddress"');
      }
      
      // At minimum, addressCountry is required
      if (!schema.jobLocation.address.addressCountry) {
        errors.push('jobLocation.address.addressCountry is required (2-letter ISO country code)');
      } else {
        // Validate country code format
        if (!/^[A-Z]{2}$/.test(schema.jobLocation.address.addressCountry)) {
          errors.push('addressCountry must be a 2-letter ISO country code (e.g., "US", "IN", "GB")');
        }
      }
      
      // Recommend more specific location
      if (!schema.jobLocation.address.addressLocality && !schema.jobLocation.address.addressRegion) {
        warnings.push('Add addressLocality (city) or addressRegion (state) for more specific job location');
      }
    }
  }

  // RECOMMENDED FIELDS - Improve visibility and appearance

  // validThrough - RECOMMENDED
  if (!schema.validThrough) {
    warnings.push('Missing validThrough field. Recommended to indicate when job posting expires');
  } else {
    if (!isValidISO8601(schema.validThrough)) {
      warnings.push('Invalid validThrough format. Must be ISO 8601 format');
    }
    
    // Check if validThrough is in the future
    const validThroughDate = new Date(schema.validThrough);
    if (validThroughDate < new Date()) {
      errors.push('validThrough date is in the past. Job postings with expired dates will not be indexed');
    }
  }

  // identifier - RECOMMENDED
  if (!schema.identifier) {
    warnings.push('Missing identifier field. Recommended for tracking and deduplication');
  } else {
    if (schema.identifier['@type'] !== 'PropertyValue') {
      warnings.push('identifier @type should be "PropertyValue"');
    }
    if (!schema.identifier.name || !schema.identifier.value) {
      warnings.push('identifier should have both name and value properties');
    }
  }

  // employmentType - RECOMMENDED
  if (!schema.employmentType) {
    warnings.push('Missing employmentType. Recommended for job filtering (e.g., "FULL_TIME", "PART_TIME")');
  } else {
    const validTypes = ['FULL_TIME', 'PART_TIME', 'CONTRACTOR', 'TEMPORARY', 'INTERN', 'VOLUNTEER', 'PER_DIEM', 'OTHER'];
    const types = Array.isArray(schema.employmentType) ? schema.employmentType : [schema.employmentType];
    
    for (const type of types) {
      if (!validTypes.includes(type)) {
        warnings.push(`Invalid employmentType: "${type}". Must be one of: ${validTypes.join(', ')}`);
      }
    }
  }

  // baseSalary - RECOMMENDED
  if (!schema.baseSalary) {
    recommendations.push('Add baseSalary for better candidate experience and filtering');
  } else {
    if (schema.baseSalary['@type'] !== 'MonetaryAmount') {
      errors.push('baseSalary @type must be "MonetaryAmount"');
    }
    
    if (!schema.baseSalary.currency) {
      errors.push('baseSalary.currency is required (3-letter ISO currency code, e.g., "USD", "INR")');
    } else {
      if (!/^[A-Z]{3}$/.test(schema.baseSalary.currency)) {
        warnings.push('baseSalary.currency should be a 3-letter ISO currency code');
      }
    }
    
    if (!schema.baseSalary.value) {
      errors.push('baseSalary.value is required');
    } else {
      if (schema.baseSalary.value['@type'] !== 'QuantitativeValue') {
        errors.push('baseSalary.value @type must be "QuantitativeValue"');
      }
      
      if (!schema.baseSalary.value.unitText) {
        warnings.push('baseSalary.value.unitText is recommended (e.g., "HOUR", "DAY", "WEEK", "MONTH", "YEAR")');
      } else {
        const validUnits = ['HOUR', 'DAY', 'WEEK', 'MONTH', 'YEAR'];
        if (!validUnits.includes(schema.baseSalary.value.unitText)) {
          warnings.push(`baseSalary.value.unitText should be one of: ${validUnits.join(', ')}`);
        }
      }
      
      // Check for minValue or maxValue or value
      if (!schema.baseSalary.value.minValue && !schema.baseSalary.value.maxValue && !schema.baseSalary.value.value) {
        errors.push('baseSalary.value must have at least one of: minValue, maxValue, or value');
      }
    }
  }

  // ADDITIONAL RECOMMENDATIONS

  // directApply
  if (schema.directApply === undefined) {
    recommendations.push('Add directApply: true if users can apply directly on your site');
  }

  // applicantLocationRequirements
  if (!schema.applicantLocationRequirements) {
    recommendations.push('Add applicantLocationRequirements to specify eligible countries for remote positions');
  }

  // experienceRequirements
  if (schema.experienceRequirements) {
    if (schema.experienceRequirements['@type'] !== 'OccupationalExperienceRequirements') {
      warnings.push('experienceRequirements @type should be "OccupationalExperienceRequirements"');
    }
    if (schema.experienceRequirements.monthsOfExperience !== undefined) {
      if (typeof schema.experienceRequirements.monthsOfExperience !== 'number') {
        warnings.push('experienceRequirements.monthsOfExperience must be a number');
      }
    }
  } else {
    recommendations.push('Add experienceRequirements to specify required experience level');
  }

  // skills
  if (!schema.skills && !schema.qualifications) {
    recommendations.push('Add skills or qualifications to help with job matching');
  }

  // Check for common mistakes
  
  // URL validation
  if (schema.url && !isValidUrl(schema.url)) {
    errors.push('url field must be a valid absolute URL');
  }

  // Check description length
  if (schema.description && schema.description.length < 100) {
    warnings.push('Description is very short. Consider adding more details (recommended: 200+ characters)');
  }

  // Check title length
  if (schema.title && schema.title.length > 100) {
    warnings.push('Title is very long. Consider keeping it under 100 characters for better display');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    recommendations,
  };
}

/**
 * Validate ISO 8601 date format
 */
function isValidISO8601(dateString: string): boolean {
  try {
    const date = new Date(dateString);
    return !isNaN(date.getTime()) && dateString.includes('T');
  } catch {
    return false;
  }
}

/**
 * Validate URL format
 */
function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Generate a validation report as formatted text
 */
export function generateValidationReport(result: JobSchemaValidationResult): string {
  let report = '';
  
  report += `\n========================================\n`;
  report += `Job Schema Validation Report\n`;
  report += `========================================\n\n`;
  
  report += `Overall Status: ${result.isValid ? '✅ VALID' : '❌ INVALID'}\n\n`;
  
  if (result.errors.length > 0) {
    report += `🚫 ERRORS (${result.errors.length}) - Must be fixed for Google indexing:\n`;
    report += `${'─'.repeat(60)}\n`;
    result.errors.forEach((error, idx) => {
      report += `${idx + 1}. ${error}\n`;
    });
    report += `\n`;
  }
  
  if (result.warnings.length > 0) {
    report += `⚠️  WARNINGS (${result.warnings.length}) - Should be fixed for better results:\n`;
    report += `${'─'.repeat(60)}\n`;
    result.warnings.forEach((warning, idx) => {
      report += `${idx + 1}. ${warning}\n`;
    });
    report += `\n`;
  }
  
  if (result.recommendations.length > 0) {
    report += `💡 RECOMMENDATIONS (${result.recommendations.length}) - Optional improvements:\n`;
    report += `${'─'.repeat(60)}\n`;
    result.recommendations.forEach((rec, idx) => {
      report += `${idx + 1}. ${rec}\n`;
    });
    report += `\n`;
  }
  
  if (result.isValid && result.warnings.length === 0 && result.recommendations.length === 0) {
    report += `🎉 Perfect! Your schema meets all Google Jobs requirements.\n\n`;
  }
  
  report += `========================================\n`;
  
  return report;
}

/**
 * Test the schema with sample data
 */
export function testJobSchema() {
  const sampleJob = {
    id: 1,
    title: "Senior Software Engineer",
    description: "We are seeking an experienced Senior Software Engineer to join our team. You will be responsible for designing and implementing scalable solutions.",
    company: {
      name: "Tech Corp",
      logo_url: "https://example.com/logo.png"
    },
    location: "Bangalore, Karnataka",
    salary_min: 1500000,
    salary_max: 2500000,
    currency: "INR",
    job_type: "full-time",
    experience_level: "senior",
    required_skills: ["JavaScript", "React", "Node.js"],
    posted_date: "2024-12-06T10:00:00Z",
    created_at: "2024-12-06T10:00:00Z",
    updated_at: "2024-12-06T10:00:00Z",
    slug: "senior-software-engineer"
  };

  // Import and generate schema (this would be done in actual implementation)
  logger.debug("Sample job data ready for validation");
  return sampleJob;
}
