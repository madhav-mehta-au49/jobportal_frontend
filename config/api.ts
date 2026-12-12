/**
 * API Configuration
 */

import { getApiBaseUrl } from './apiBaseUrl';

export const API_BASE = getApiBaseUrl();

export const API_ENDPOINTS = {
  // Auth
  AUTH: {
    LOGIN: '/login',
    LOGOUT: '/logout',
    REGISTER: '/register',
    USER: '/user',
  },
  
  // Candidates
  CANDIDATES: {
    BASE: '/candidates',
    ME: '/candidates/me',
    BY_SLUG: (slug: string) => `/candidates/slug/${encodeURIComponent(slug)}`,
    PROFILE: (id: string) => `/candidates/${id}`,
    APPLICATIONS: (id: string) => `/candidates/${id}/applications`,
    SAVED_JOBS: (id: string) => `/candidates/${id}/saved-jobs`,
    EXPERIENCES: (id: string) => `/candidates/${id}/experiences`,
    EDUCATIONS: (id: string) => `/candidates/${id}/educations`,
    CERTIFICATIONS: (id: string) => `/candidates/${id}/certifications`,
  },
  
  // Jobs
  JOBS: {
    BASE: '/job-listings',
    SEARCH: '/job-listings/search',
    SAVE: (jobId: number) => `/job-listings/${jobId}/save`,
    APPLICATIONS: '/job-applications',
  },
  
  // Companies
  COMPANIES: {
    BASE: '/companies',
    PROFILE: (id: string) => `/companies/${id}`,
    FOLLOW: (id: string) => `/companies/${id}/follow`,
    SAVE: (id: string) => `/companies/${id}/save`,
  },

  // Campus Recruitment
  CAMPUS: {
    DRIVES: '/campus/drives',
    DRIVE: (id: number) => `/campus/drives/${id}`,
    SUBSCRIBE: (id: number) => `/campus/drives/${id}/subscribe`,
    SUBSCRIPTIONS: '/campus/subscriptions',
    COLLEGES: '/campus/colleges',
    ADMIN_STATS: '/admin/campus/stats',
    ADMIN_DRIVES: '/admin/campus/drives',
    ADMIN_COLLEGES: '/admin/campus/colleges',
  },

  // Resume Builder
  RESUME_BUILDER: {
    SESSION: '/resume-builder/session',
    SESSION_BY_ID: (id: string) => `/resume-builder/session/${id}`,
    ANALYZE: '/resume-builder/analyze',
    ANALYSIS: (id: string) => `/resume-builder/analysis/${id}`,
    PREVIEW: '/resume-builder/preview',
    TEMPLATES: '/resume-builder/templates',
    EXPORT_PDF: '/resume-builder/export/pdf',
    EXPORT_WORD: '/resume-builder/export/word',
    SAVE: '/resume-builder/save',
    SAVED: '/resume-builder/saved',
    SAVED_BY_ID: (id: number) => `/resume-builder/saved/${id}`,
    SAVED_PDF: (id: number) => `/resume-builder/saved/${id}/pdf`,
    PRIMARY: (id: number) => `/resume-builder/saved/${id}/primary`,
  },
} as const;
