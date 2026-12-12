'use client';
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { StepWizard } from '@/components/ui/step-wizard';
import { ErrorBoundary } from '@/components/resume-builder/common/ErrorBoundary';
import dynamic from 'next/dynamic';

const PersonalStep = dynamic(() => import('@/components/resume-builder/steps/PersonalStep').then((m) => m.PersonalStep), { ssr: false });
const ExperienceStep = dynamic(() => import('@/components/resume-builder/steps/ExperienceStep').then((m) => m.ExperienceStep), { ssr: false });
const EducationStep = dynamic(() => import('@/components/resume-builder/steps/EducationStep').then((m) => m.EducationStep), { ssr: false });
const SkillsStep = dynamic(() => import('@/components/resume-builder/steps/SkillsStep').then((m) => m.SkillsStep), { ssr: false });
const TemplatePicker = dynamic(() => import('@/components/resume-builder/export/TemplatePicker').then((m) => m.TemplatePicker), { ssr: false });
const PreviewExport = dynamic(() => import('@/components/resume-builder/export/PreviewExport').then((m) => m.PreviewExport), { ssr: false });
import { useResumeSession, useCreateSession, useUpdateSession } from '@/hooks/resume-builder';
import type { ResumeSession, ResumeTemplate } from '@/types/resume-builder';
import { getTemplates, generatePreview, saveResume } from '@/app/services/resume-builder/resumeBuilderApi';
import { useQuery } from '@tanstack/react-query';

interface WizardProps {
  sessionId: string;
  mode: 'scratch' | 'upload';
  initialData?: Partial<ResumeSession>;
  onComplete?: () => void;
}

const STEPS = [
  { label: 'Personal Info' },
  { label: 'Experience' },
  { label: 'Education' },
  { label: 'Skills' },
  { label: 'Template' },
  { label: 'Preview' },
];

export function ResumeBuilderWizard({ sessionId, mode, initialData, onComplete }: WizardProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [session, setSession] = useState<ResumeSession>({
    session_id: sessionId,
    mode,
    step: 1,
    personal_info: null,
    professional_summary: '',
    experiences: [],
    education: [],
    skills: [],
    certifications: [],
    languages: [],
    template_id: 'modern',
    is_completed: false,
  });

  const { data: savedSession, isLoading: sessionIsLoading } = useResumeSession(sessionId);
  const updateMutation = useUpdateSession(sessionId);

  // Refs for fresh data access in callbacks (avoids stale closures)
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const router = useRouter();

  const { data: templates = [] } = useQuery<ResumeTemplate[]>({
    queryKey: ['resume-templates'],
    queryFn: getTemplates,
    staleTime: 3600000,
  });

  // Bug 2 fix: preview state for auto-generation on step 6
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  // Bug 2 fix: generate preview when reaching step 6 or when template changes
  useEffect(() => {
    if (currentStep === 6 && sessionId) {
      setIsPreviewLoading(true);
      generatePreview(sessionId, session.template_id || 'modern')
        .then((result) => setPreviewHtml(result.html))
        .catch(() => setPreviewHtml(null))
        .finally(() => setIsPreviewLoading(false));
    }
  }, [currentStep, sessionId, session.template_id]);

  // Auto-save feedback state
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error' | null>(null);

  // Auto-save on step change — reads fresh session from ref to avoid stale closures
  const saveStep = useCallback((step: number, data?: Partial<ResumeSession>) => {
    const currentSession = sessionRef.current;
    const payload = { ...currentSession, ...(data || {}), step };
    setSaveStatus('saving');
    updateMutation.mutate(payload as unknown as Record<string, unknown>, {
      onSuccess: () => setSaveStatus('saved'),
      onError: () => setSaveStatus('error'),
    });
  }, [updateMutation]);

  // Debounced save to prevent rapid navigation from causing stale requests
  const debouncedSave = useCallback((step: number) => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      saveStep(step);
    }, 500);
  }, [saveStep]);

  // Bug 3 fix: handle Save to Profile button
  const handleSave = useCallback(() => {
    const info = session.personal_info ?? {};
    const name = [info.first_name, info.last_name].filter(Boolean).join(' ');
    saveResume({
      session_id: sessionId,
      title: name ? `${name}'s Resume` : 'My Resume',
      template_id: session.template_id || 'modern',
    })
      .then(() => toast.success('Resume saved!'))
      .catch(() => toast.error('Failed to save resume'));
  }, [sessionId, session.personal_info, session.template_id]);

  // Load saved session data
  useEffect(() => {
    if (savedSession) {
      setSession((prev) => ({
        ...prev,
        ...savedSession,
        template_id: savedSession.template_id ?? prev.template_id ?? 'modern',
        step: savedSession.step || 1,
      }));
      setCurrentStep(savedSession.step || 1);
    }
  }, [savedSession]);

  // Render from the fetched session immediately (no one-render gap where the
  // form appears empty and triggers validation errors before the merge effect).
  const sessionForRender: ResumeSession = savedSession
    ? { ...savedSession, ...session, template_id: session.template_id ?? savedSession.template_id ?? 'modern' }
    : session;

  // Bug 1 fix: handle Complete button click — save + return to landing
  const handleComplete = useCallback(() => {
    saveStep(currentStep);
    toast.success('Resume saved — you can continue anytime!');
    // Clear the stored session id so the landing page doesn't auto-reopen
    // the finished wizard, then reset to the landing.
    try {
      localStorage.removeItem('resume_builder_session_id');
    } catch {
      // ignore
    }
    onComplete?.();
  }, [currentStep, saveStep, onComplete]);

  const goToStep = (step: number) => {
    debouncedSave(step);
    setCurrentStep(step);
  };

  const updateField = (field: string, value: unknown) => {
    setSession((prev) => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (!isStepValid) {
      toast.error('Please fix the highlighted fields before continuing.');
      return;
    }
    if (currentStep < STEPS.length) goToStep(currentStep + 1);
  };

  const handlePrev = () => {
    if (currentStep > 1) goToStep(currentStep - 1);
  };

  // Per-step validation — drives the Next/Complete button state.
  const stepErrors = useMemo<string[]>(() => {
    const errors: string[] = [];
    switch (currentStep) {
      case 1: {
        const info = sessionForRender.personal_info;
        if (!info?.first_name?.trim()) errors.push('First name is required');
        if (!info?.last_name?.trim()) errors.push('Last name is required');
        if (!info?.email?.trim()) errors.push('Email is required');
        else if (!/\S+@\S+\.\S+/.test(info.email)) errors.push('Enter a valid email address');
        if (!info?.phone?.trim()) errors.push('Phone number is required');
        else if (!/^[+\d][\d\s\-()]{6,19}$/.test(info.phone.trim())) errors.push('Enter a valid phone number');
        if (!info?.title?.trim()) errors.push('Professional title is required');
        break;
      }
      case 2: {
        (sessionForRender.experiences || []).forEach((e, i) => {
          if (!e.title?.trim()) errors.push(`Experience ${i + 1}: job title is required`);
          if (!e.company?.trim()) errors.push(`Experience ${i + 1}: company is required`);
        });
        break;
      }
      case 3: {
        (sessionForRender.education || []).forEach((e, i) => {
          if (!e.institution?.trim()) errors.push(`Education ${i + 1}: institution is required`);
          if (!e.degree?.trim()) errors.push(`Education ${i + 1}: degree is required`);
        });
        (sessionForRender.certifications || []).forEach((c, i) => {
          if (!c.name?.trim()) errors.push(`Certification ${i + 1}: name is required`);
        });
        break;
      }
      case 4: {
        (sessionForRender.skills || []).forEach((s, i) => {
          if (!s.name?.trim()) errors.push(`Skill ${i + 1}: name is required`);
        });
        (sessionForRender.languages || []).forEach((l, i) => {
          if (!l.name?.trim()) errors.push(`Language ${i + 1}: name is required`);
        });
        break;
      }
      default:
        break;
    }
    return errors;
  }, [currentStep, sessionForRender]);

  const isStepValid = stepErrors.length === 0;

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <ErrorBoundary>
            <PersonalStep
              personalInfo={sessionForRender.personal_info}
              professionalSummary={sessionForRender.professional_summary || ''}
              onPersonalInfoChange={(data) => setSession((prev) => ({ ...prev, personal_info: data }))}
              onSummaryChange={(html) => setSession((prev) => ({ ...prev, professional_summary: html }))}
            />
          </ErrorBoundary>
        );
      case 2:
        return (
          <ErrorBoundary>
            <ExperienceStep
              experiences={sessionForRender.experiences || []}
              onChange={(data) => setSession((prev) => ({ ...prev, experiences: data }))}
            />
          </ErrorBoundary>
        );
      case 3:
        return (
          <ErrorBoundary>
            <EducationStep
              education={sessionForRender.education || []}
              certifications={sessionForRender.certifications || []}
              onEducationChange={(data) => setSession((prev) => ({ ...prev, education: data }))}
              onCertificationsChange={(data) => setSession((prev) => ({ ...prev, certifications: data }))}
            />
          </ErrorBoundary>
        );
      case 4:
        return (
          <ErrorBoundary>
            <SkillsStep
              skills={sessionForRender.skills || []}
              technologies={sessionForRender.technologies || []}
              projects={sessionForRender.projects || []}
              languages={sessionForRender.languages || []}
              onSkillsChange={(data) => setSession((prev) => ({ ...prev, skills: data }))}
              onTechnologiesChange={(data) => setSession((prev) => ({ ...prev, technologies: data }))}
              onProjectsChange={(data) => setSession((prev) => ({ ...prev, projects: data }))}
              onLanguagesChange={(data) => setSession((prev) => ({ ...prev, languages: data }))}
            />
          </ErrorBoundary>
        );
      case 5:
        return (
          <ErrorBoundary>
            <TemplatePicker
              templates={templates}
              selectedId={sessionForRender.template_id || 'modern'}
              onSelect={(slug) => setSession((prev) => ({ ...prev, template_id: slug }))}
            />
          </ErrorBoundary>
        );
      case 6:
        return (
          <ErrorBoundary>
            <PreviewExport
              sessionId={sessionId}
              templateId={sessionForRender.template_id || 'modern'}
              templates={templates.map((t) => ({ slug: t.slug, name: t.name }))}
              onTemplateChange={(slug) => setSession((prev) => ({ ...prev, template_id: slug }))}
              previewHtml={previewHtml}
              isPreviewLoading={isPreviewLoading}
              onSave={handleSave}
            />
          </ErrorBoundary>
        );
      default:
        return null;
    }
  };

  // Memoize step content to avoid re-creating elements on unrelated state changes
  const stepContent = useMemo(() => renderStep(), [currentStep, sessionForRender, templates]);

  // Wait for the initial session fetch before showing validation/nav so a
  // resumed session never flashes "required fields" while data is loading.
  if (sessionIsLoading && !savedSession) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 flex flex-col items-center justify-center gap-3 min-h-[50vh]">
        <div className="animate-spin w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full" />
        <p className="text-sm text-gray-500">Loading your resume…</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {stepErrors.length > 0 && (
        <div
          role="alert"
          className="mb-4 rounded-[var(--radius)] border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
        >
          <p className="font-medium mb-1">Please complete the required fields to continue:</p>
          <ul className="list-disc list-inside space-y-0.5">
            {stepErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}
      <StepWizard
        steps={STEPS}
        currentStep={currentStep}
        onNext={handleNext}
        onPrev={handlePrev}
        isNextDisabled={!isStepValid}
        isLastStep={currentStep === STEPS.length}
        onComplete={handleComplete}
      >
        {stepContent}
      </StepWizard>
      {saveStatus && (
        <div className="text-xs text-right mt-1" aria-live="polite">
          {saveStatus === 'saving' && <span className="text-gray-400">Saving...</span>}
          {saveStatus === 'saved' && <span className="text-teal-600">✓ Saved</span>}
          {saveStatus === 'error' && <span className="text-red-500">Save failed</span>}
        </div>
      )}
    </div>
  );
}
