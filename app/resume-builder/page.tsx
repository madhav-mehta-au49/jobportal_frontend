'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { ResumeBuilderLanding } from '@/components/resume-builder/landing/Landing';
import { ResumeStudio } from '@/components/resume-builder/studio/ResumeStudio';
import { ResumeFileUploader } from '@/components/resume-builder/export/FileUploader';
import { AnalysisDashboard } from '@/components/resume-builder/analysis/AnalysisDashboard';
import { ErrorBoundary } from '@/components/resume-builder/common/ErrorBoundary';
import { useCreateSession, useResumeAnalysis } from '@/hooks/resume-builder';
import { useAuth } from '@/app/contexts/AuthContext';
import { uploadAndAnalyze, updateSession, getSavedResume } from '@/app/services/resume-builder/resumeBuilderApi';
import type { ResumeAnalysis, ResumeSession } from '@/types/resume-builder';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';

export default function ResumeBuilderPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  // Mode: null = landing, 'scratch' = wizard, 'upload' = upload flow
  const [mode, setMode] = useState<'scratch' | 'upload' | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isPopulating, setIsPopulating] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [storedSessionId, setStoredSessionId] = useState<string | null>(null);

  const createSessionMut = useCreateSession();

  // Restore session from auth redirect
  useEffect(() => {
    if (searchParams?.get('restore') === 'true') {
      const stored = localStorage.getItem('resume_builder_return_data');
      if (stored) {
        try {
          const { sessionId: sid } = JSON.parse(stored);
          if (sid) {
            setSessionId(sid);
            setMode('scratch');
          }
        } catch {
          console.warn('Failed to parse restore data');
        }
        localStorage.removeItem('resume_builder_return_data');
      }
    }
  }, [searchParams]);

  // Restore existing session id from localStorage so the landing can offer a
// "Continue" option (without auto-opening the wizard).
useEffect(() => {
  const storedSession = localStorage.getItem('resume_builder_session_id');
  if (storedSession && !searchParams?.get('restore') && !searchParams?.get('saved')) {
    setStoredSessionId(storedSession);
  }
  setIsInitializing(false);
}, [searchParams]);

  // Reopen a saved resume: ?saved={id}
  const reopenedRef = React.useRef<string | null>(null);
  useEffect(() => {
    const savedId = searchParams?.get('saved');
    if (savedId && /^\d+$/.test(savedId)) {
      // Guard against re-runs caused by createSessionMut identity changes.
      if (reopenedRef.current === savedId) return;
      reopenedRef.current = savedId;
      const id = Number(savedId);
      (async () => {
        try {
          const saved = await getSavedResume(id);
          if (!saved) return;
          const session = await createSessionMut.mutateAsync('scratch');
          await updateSession(session.session_id, {
            personal_info: saved.personal_info ?? null,
            professional_summary: saved.professional_summary ?? '',
            experiences: saved.experiences ?? [],
            education: saved.education ?? [],
            skills: saved.skills ?? [],
            technologies: saved.technologies ?? [],
            certifications: saved.certifications ?? [],
            languages: saved.languages ?? [],
            template_id: saved.template_id ?? 'modern',
            step: 1,
          } as Partial<ResumeSession>);
          setSessionId(session.session_id);
          setMode('scratch');
        } catch (err) {
          console.error('Failed to reopen saved resume:', err);
        }
      })();
    }
  }, [searchParams, createSessionMut]);

  const handleModeSelect = async (selectedMode: 'scratch' | 'upload') => {
    setMode(selectedMode);

    if (selectedMode === 'scratch') {
      try {
        const result = await createSessionMut.mutateAsync('scratch');
        setSessionId(result.session_id);
      } catch (err) {
        console.error('Failed to create session:', err);
      }
    } else if (selectedMode === 'upload') {
      // Always show the uploader for the upload flow. A fresh upload
      // session is created when a file is selected. The restored
      // localStorage session may be a scratch session with no analysis.
      setSessionId(null);
      setAnalysis(null);
      setAnalysisError(null);
    }
  };

  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    setUploadError(null);

    try {
      // Create session first if not exists
      let sid = sessionId;
      if (!sid) {
        const result = await createSessionMut.mutateAsync('upload');
        sid = result.session_id;
        setSessionId(sid);
      }

      // Upload and queue analysis
      await uploadAndAnalyze(file, sid);
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handlePopulateEditor = async () => {
    setIsPopulating(true);
    try {
      if (!analysis) return;

      // Ensure a scratch session exists.
      let sid = sessionId;
      if (!sid) {
        const result = await createSessionMut.mutateAsync('scratch');
        sid = result.session_id;
        setSessionId(sid);
      }

      // Map AI-extracted data into the session's form fields.
      const extracted = analysis.extracted_data as any;
      if (extracted && sid) {
        const payload: Partial<ResumeSession> = { step: 1 };
        const nameParts = String(extracted.name ?? '').trim().split(/\s+/);
        payload.personal_info = {
          first_name: nameParts[0] ?? '',
          last_name: nameParts.slice(1).join(' '),
          email: extracted.email ?? '',
          phone: extracted.phone ?? '',
          location: extracted.location ?? '',
          linkedin: null,
          website: null,
          title: null,
        };
        payload.experiences = Array.isArray(extracted.experience)
          ? extracted.experience.map((e: any) => ({
              title: e.title ?? e.role ?? '',
              company: e.company ?? '',
              location: e.location ?? '',
              start_date: e.start_date ?? e.start ?? '',
              end_date: e.end_date ?? e.end ?? null,
              current: !!e.current,
              description: e.description ?? '',
            }))
          : [];
        payload.education = Array.isArray(extracted.education)
          ? extracted.education.map((e: any) => ({
              institution: e.institution ?? e.school ?? '',
              degree: e.degree ?? '',
              field: e.field ?? '',
              start_year: e.start_year ?? String(e.start ?? ''),
              end_year: e.end_year ?? String(e.end ?? ''),
              description: null,
            }))
          : [];
        payload.skills = Array.isArray(extracted.skills)
          ? extracted.skills.map((s: any) => ({
              name: typeof s === 'string' ? s : (s.name ?? s.skill ?? ''),
              level: 'intermediate' as const,
            }))
          : [];

        await updateSession(sid, payload);
      }

      setMode('scratch');
    } catch (err) {
      console.error('Failed to populate editor:', err);
    } finally {
      setIsPopulating(false);
    }
  };

  // Avoid flashing the landing while deciding whether to auto-resume a session.
  if (isInitializing) {
    return (
      <PageShell>
        <div className="flex flex-col items-center justify-center gap-3 min-h-[50vh]">
          <div className="animate-spin w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full" />
          <p className="text-sm text-gray-500">Loading resume builder…</p>
        </div>
      </PageShell>
    );
  }

  // Upload mode: render uploader + analysis dashboard
  if (mode === 'upload') {
    return (
      <PageShell>
        <div className="max-w-4xl mx-auto px-4 py-8">
        <button onClick={() => setMode(null)}
          className="text-sm text-teal-600 hover:text-teal-800 mb-4 transition-colors">
          ← Back to Resume Builder
        </button>

        {!sessionId && (
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Upload Your Resume</h1>
            <p className="text-gray-500 mb-6">Upload your existing resume for AI-powered analysis and suggestions.</p>
            <ResumeFileUploader onFileSelected={handleFileUpload} isUploading={isUploading} error={uploadError} />
          </div>
        )}

        {sessionId && <AnalysisFetcher sessionId={sessionId} onAnalysisReady={setAnalysis} onAnalysisError={setAnalysisError} />}

        {analysis && analysis.status === 'completed' && (
          <>
            <ErrorBoundary>
              <AnalysisDashboard
                analysis={analysis}
                onPopulateEditor={handlePopulateEditor}
                isPopulating={isPopulating}
              />
            </ErrorBoundary>
            {analysis.extracted_data && (
              <div className="mt-6">
                <p className="text-sm text-gray-500 text-center">
                  Data extracted. You can now edit and export your resume.
                </p>
              </div>
            )}
          </>
        )}

        {analysisError && (
          <div className="text-center py-8">
            <p className="text-red-600 mb-4">{analysisError}</p>
            <button onClick={() => { setAnalysisError(null); setAnalysis(null); setSessionId(null); }}
              className="px-4 py-2 text-sm font-medium text-white bg-teal-600 rounded-[var(--radius)] hover:bg-teal-700">
              Try Again
            </button>
          </div>
        )}

        {sessionId && analysis?.status === 'processing' && (
          <div className="text-center py-12">
            <div className="animate-spin w-10 h-10 border-3 border-teal-600 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-gray-600">Analyzing your resume...</p>
            <p className="text-sm text-gray-400 mt-1">This usually takes 10-30 seconds</p>
          </div>
        )}
        </div>
      </PageShell>
    );
  }

  // Scratch mode: render split-screen studio inside the main site shell
  if (mode === 'scratch' && sessionId) {
    return (
      <PageShell>
        <ErrorBoundary>
          <ResumeStudio
            sessionId={sessionId}
            mode="scratch"
            onComplete={() => {
              setSessionId(null);
              setMode(null);
            }}
          />
        </ErrorBoundary>
      </PageShell>
    );
  }

  // Default: landing page
  return (
    <PageShell>
      <ResumeBuilderLanding
        onSelectMode={handleModeSelect}
        hasDraft={!!storedSessionId}
        onContinue={() => {
          if (storedSessionId) {
            setSessionId(storedSessionId);
            setMode('scratch');
          }
        }}
      />
    </PageShell>
  );
}

/** Site chrome wrapper for the resume builder (header/nav/footer). */
function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      <main id="main-content" className="min-h-screen bg-gray-50">{children}</main>
      <Footer />
    </>
  );
}

// Helper component to hook into TanStack Query polling
function AnalysisFetcher({
  sessionId,
  onAnalysisReady,
  onAnalysisError,
}: {
  sessionId: string;
  onAnalysisReady: (a: ResumeAnalysis) => void;
  onAnalysisError?: (error: string) => void;
}) {
  const { data } = useResumeAnalysis(sessionId);

  React.useEffect(() => {
    if (data) {
      if (data.status === 'completed') {
        onAnalysisReady(data);
      } else if (data.status === 'failed') {
        onAnalysisError?.(data.error_message || 'Analysis failed. Please try again.');
      }
    }
  }, [data, onAnalysisReady, onAnalysisError]);

  return null;
}
