/**
 * Resume Builder — API Service
 *
 * All functions use direct fetch with auth headers from localStorage,
 * following the same pattern as campusApi.ts.
 */
import { API_BASE, API_ENDPOINTS } from '@/config/api';
import type {
  ResumeSession,
  ResumeAnalysis,
  ResumeTemplate,
  SavedResume,
} from '@/types/resume-builder';

/**
 * Get auth headers from localStorage. Returns empty object on server-side.
 */
function getAuthHeaders(): HeadersInit {
  if (typeof window === 'undefined') return {};
  const token = localStorage.getItem('auth_token');
  return token
    ? {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }
    : {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
}

/**
 * Create a new resume builder session.
 */
export async function createSession(
  mode: 'scratch' | 'upload'
): Promise<{ session_id: string }> {
  const res = await fetch(`${API_BASE}${API_ENDPOINTS.RESUME_BUILDER.SESSION}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify({ mode }),
  });
  if (!res.ok) throw new Error('Failed to create session');
  const json = await res.json();
  return json.data || json;
}

/**
 * Fetch a resume builder session by ID.
 */
export async function getSession(
  sessionId: string
): Promise<ResumeSession> {
  const res = await fetch(
    `${API_BASE}${API_ENDPOINTS.RESUME_BUILDER.SESSION_BY_ID(sessionId)}`,
    { headers: getAuthHeaders(), credentials: 'include' }
  );
  if (!res.ok) throw new Error('Session not found');
  const json = await res.json();
  return json.data || json;
}

/**
 * Update a resume builder session (partial).
 */
export async function updateSession(
  sessionId: string,
  data: Partial<ResumeSession>
): Promise<ResumeSession> {
  const res = await fetch(
    `${API_BASE}${API_ENDPOINTS.RESUME_BUILDER.SESSION_BY_ID(sessionId)}`,
    {
      method: 'PUT',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify(data),
    }
  );
  if (!res.ok) throw new Error('Failed to update session');
  const json = await res.json();
  return json.data || json;
}

/**
 * Upload a resume file for AI analysis.
 */
export async function uploadAndAnalyze(
  file: File,
  sessionId: string
): Promise<{ analysis_id: number; status: string }> {
  const formData = new FormData();
  formData.append('resume', file);
  formData.append('session_id', sessionId);
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${API_ENDPOINTS.RESUME_BUILDER.ANALYZE}`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: formData,
  });
  if (!res.ok) throw new Error('Analysis failed');
  const json = await res.json();
  return json.data || json;
}

/**
 * Fetch AI analysis results for a session.
 */
export async function getAnalysis(
  sessionId: string
): Promise<ResumeAnalysis> {
  const res = await fetch(
    `${API_BASE}${API_ENDPOINTS.RESUME_BUILDER.ANALYSIS(sessionId)}`,
    { headers: getAuthHeaders(), credentials: 'include' }
  );
  if (!res.ok && res.status !== 404) throw new Error('Failed to fetch analysis');
  const json = await res.json();
  return json.data || json;
}

export interface PreviewOptions {
  data?: Record<string, unknown>;
  fontSize?: number;
  margin?: 'compact' | 'spacious';
  paper?: 'letter' | 'a4';
  accent?: string;
}

/**
 * Generate a preview HTML for the resume in a session. Passes the live form
 * data + rendering options so the preview updates instantly.
 */
export async function generatePreview(
  sessionId: string,
  templateId?: string,
  opts?: PreviewOptions
): Promise<{ html: string }> {
  const res = await fetch(`${API_BASE}${API_ENDPOINTS.RESUME_BUILDER.PREVIEW}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify({
      session_id: sessionId,
      ...(templateId ? { template_id: templateId } : {}),
      ...(opts?.data ? { data: opts.data } : {}),
      ...(opts?.fontSize ? { font_size: opts.fontSize } : {}),
      ...(opts?.margin ? { margin: opts.margin } : {}),
      ...(opts?.paper ? { paper: opts.paper } : {}),
      ...(opts?.accent ? { accent: opts.accent } : {}),
    }),
  });
  if (!res.ok) throw new Error('Preview failed');
  const json = await res.json();
  return json.data || json;
}

/**
 * Fetch all available resume templates.
 */
export async function getTemplates(): Promise<ResumeTemplate[]> {
  const res = await fetch(`${API_BASE}${API_ENDPOINTS.RESUME_BUILDER.TEMPLATES}`, {
    headers: getAuthHeaders(),
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Failed to fetch templates');
  const json = await res.json();
  return json.data || [];
}

/**
 * Export resume as PDF and return the blob.
 * Rendered through headless Chrome (Next.js route) so it matches the preview.
 */
export async function exportPdf(
  sessionId: string,
  templateId: string,
  opts?: { accent?: string; fontSize?: number; margin?: string; paper?: string }
): Promise<Blob> {
  const res = await fetch('/api/resume-builder/export-pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      sessionId,
      templateId,
      accent: opts?.accent,
      fontSize: opts?.fontSize,
      margin: opts?.margin,
      paper: opts?.paper,
    }),
  });
  if (!res.ok) throw new Error('Export failed');
  return res.blob();
}

/**
 * Export resume as Word document and return the blob.
 */
export async function exportWord(
  sessionId: string,
  templateId: string
): Promise<Blob> {
  const token = localStorage.getItem('auth_token');
  const res = await fetch(`${API_BASE}${API_ENDPOINTS.RESUME_BUILDER.EXPORT_WORD}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: 'include',
    body: JSON.stringify({
      session_id: sessionId,
      template_id: templateId,
    }),
  });
  if (!res.ok) throw new Error('Export failed');
  return res.blob();
}

/**
 * Save a completed resume to the user's profile.
 */
export async function saveResume(data: {
  session_id: string;
  title: string;
  template_id: string;
  accent?: string;
  font_size?: number;
  margin?: 'compact' | 'spacious';
  paper?: 'letter' | 'a4';
}): Promise<SavedResume> {
  const res = await fetch(`${API_BASE}${API_ENDPOINTS.RESUME_BUILDER.SAVE}`, {
    method: 'POST',
    headers: getAuthHeaders(),
    credentials: 'include',
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Save failed');
  const json = await res.json();
  return json.data || json;
}

/**
 * Fetch all saved resumes for the authenticated user.
 */
export async function getSavedResumes(): Promise<SavedResume[]> {
  const res = await fetch(`${API_BASE}${API_ENDPOINTS.RESUME_BUILDER.SAVED}`, {
    headers: getAuthHeaders(),
    credentials: 'include',
  });
  // Throw on failure (e.g. 401) so the query doesn't cache an empty list and
  // keep showing "no resumes" after the user logs in.
  if (!res.ok) throw new Error('Failed to fetch saved resumes');
  const json = await res.json();
  return json.data || [];
}

/**
 * Delete a saved resume by ID.
 */
export async function deleteSavedResume(id: number): Promise<void> {
  const res = await fetch(
    `${API_BASE}${API_ENDPOINTS.RESUME_BUILDER.SAVED_BY_ID(id)}`,
    {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include',
    }
  );
  if (!res.ok) throw new Error('Delete failed');
}

/**
 * Open a saved resume's PDF in a new tab (blob URL), same as viewing the
 * uploaded resume from the candidate profile.
 */
export async function viewSavedResumePdf(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}${API_ENDPOINTS.RESUME_BUILDER.SAVED_PDF(id)}`, {
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Failed to load resume PDF');
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  window.open(url, '_blank');
  setTimeout(() => window.URL.revokeObjectURL(url), 60000);
}

/**
 * Fetch a single saved resume by ID.
 */
export async function getSavedResume(
  id: number
): Promise<SavedResume | null> {
  try {
    const res = await fetch(`${API_BASE}${API_ENDPOINTS.RESUME_BUILDER.SAVED_BY_ID(id)}`, {
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data || json;
  } catch {
    return null;
  }
}

/**
 * Set a saved resume as the user's primary resume.
 */
export async function setPrimaryResume(id: number): Promise<void> {
  const res = await fetch(
    `${API_BASE}${API_ENDPOINTS.RESUME_BUILDER.PRIMARY(id)}`,
    {
      method: 'PUT',
      headers: getAuthHeaders(),
      credentials: 'include',
    }
  );
  if (!res.ok) throw new Error('Failed to set primary');
}
