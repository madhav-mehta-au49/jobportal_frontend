'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import dynamic from 'next/dynamic';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { ErrorBoundary } from '@/components/resume-builder/common/ErrorBoundary';
import { useResumeSession, useUpdateSession, useExportDownload } from '@/hooks/resume-builder';
import { useAuth } from '@/app/contexts/AuthContext';
import type { ResumeSession, ResumeTemplate } from '@/types/resume-builder';
import { getTemplates, generatePreview, saveResume } from '@/app/services/resume-builder/resumeBuilderApi';
import { cn } from '@/lib/utils';
import {
  User, Briefcase, GraduationCap, Sparkles, Check, ArrowRight, ArrowLeft,
  FileDown, Save, ShieldCheck, Palette,
} from 'lucide-react';

const PersonalStep = dynamic(() => import('@/components/resume-builder/steps/PersonalStep').then((m) => m.PersonalStep), { ssr: false });
const ExperienceStep = dynamic(() => import('@/components/resume-builder/steps/ExperienceStep').then((m) => m.ExperienceStep), { ssr: false });
const EducationStep = dynamic(() => import('@/components/resume-builder/steps/EducationStep').then((m) => m.EducationStep), { ssr: false });
const SkillsStep = dynamic(() => import('@/components/resume-builder/steps/SkillsStep').then((m) => m.SkillsStep), { ssr: false });

interface ResumeStudioProps {
  sessionId: string;
  mode: 'scratch' | 'upload';
  onComplete?: () => void;
}

type SectionKey = 'personal' | 'experience' | 'education' | 'skills';
type View = 'studio' | 'edit';

const TEMPLATE_META: Record<string, { name: string; tag: string; desc: string; meta: string[] }> = {
  modern: {
    name: 'Modern Split',
    tag: 'Default',
    desc: 'Tailored for Staff/Principal roles. Dual-column structural matrix, technical stack badges, and ATS metric prioritization.',
    meta: ['2 Columns', 'Sans-Serif', 'Tech Badges'],
  },
  classic: {
    name: 'Classic Executive',
    tag: 'Ivy / FAANG',
    desc: 'Single-column editorial precision. Serif typography, balanced hairline dividers, dense accomplishment blocks.',
    meta: ['1 Column', 'Serif Elegance', 'High Density'],
  },
  minimal: {
    name: 'Minimal Swiss',
    tag: 'Architect',
    desc: 'Monochrome discipline with an asymmetric left anchor. Expansive whitespace, monospaced metadata, zero ornament.',
    meta: ['Asymmetric', 'Monochrome', 'Airy'],
  },
};

const TAB_LABELS: Record<string, string> = { modern: 'Modern Split', classic: 'Classic Serif', minimal: 'Minimal Swiss' };

const SECTIONS: { key: SectionKey; label: string; icon: React.ElementType }[] = [
  { key: 'personal', label: 'Personal Info', icon: User },
  { key: 'experience', label: 'Experience', icon: Briefcase },
  { key: 'education', label: 'Education', icon: GraduationCap },
  { key: 'skills', label: 'Skills', icon: Sparkles },
];

const ACCENTS = [
  { key: 'teal', hex: '#0D9488', label: 'Primary Teal' },
  { key: 'slate', hex: '#111827', label: 'Dark Slate' },
  { key: 'blue', hex: '#2563EB', label: 'Royal Blue' },
  { key: 'cyan', hex: '#0ea5e9', label: 'Vibrant Cyan' },
  { key: 'indigo', hex: '#4f46e5', label: 'Electric Indigo' },
  { key: 'emerald', hex: '#047857', label: 'Forest Emerald' },
  { key: 'purple', hex: '#7c3aed', label: 'Royal Purple' },
  { key: 'rose', hex: '#e11d48', label: 'Crimson Rose' },
  { key: 'amber', hex: '#d97706', label: 'Amber' },
  { key: 'crimson', hex: '#b91c1c', label: 'Crimson' },
];

export function ResumeStudio({ sessionId, mode, onComplete }: ResumeStudioProps) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const exportMutation = useExportDownload();
  const [view, setView] = useState<View>('studio');
  const [activeSection, setActiveSection] = useState<SectionKey>('personal');
  const [session, setSession] = useState<ResumeSession>({
    session_id: sessionId,
    mode,
    step: 1,
    personal_info: null,
    professional_summary: '',
    experiences: [],
    education: [],
    skills: [],
    technologies: [],
    projects: [],
    certifications: [],
    languages: [],
    template_id: 'modern',
    is_completed: false,
  });
  const [accent, setAccent] = useState('teal');
  const accentHex = accent.startsWith('custom-')
    ? accent.slice(7)
    : (ACCENTS.find((a) => a.key === accent)?.hex ?? '#0D9488');
  const [fontSize, setFontSize] = useState(10.5);
  const [margins, setMargins] = useState<'compact' | 'spacious'>('compact');
  const [paper, setPaper] = useState<'letter' | 'a4'>('letter');
  const [zoom, setZoom] = useState(100);
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'word' | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const { data: savedSession, isLoading: sessionIsLoading, isError: sessionIsError, refetch: refetchSession } = useResumeSession(sessionId);
  const updateMutation = useUpdateSession(sessionId);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const previewTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const { data: templates = [] } = useQuery<ResumeTemplate[]>({
    queryKey: ['resume-templates'],
    queryFn: getTemplates,
    staleTime: 3600000,
  });

  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error' | null>(null);
  const mergedRef = useRef(false);
  const skipFirstSaveRef = useRef(true);
  const [loadSlow, setLoadSlow] = useState(false);

  // Show a Retry affordance if the session fetch is taking too long (slow
  // backend) — but never fall through to an empty editor, which would let
  // autosave overwrite the real saved data.
  useEffect(() => {
    if (!sessionIsLoading) { setLoadSlow(false); return; }
    const t = setTimeout(() => setLoadSlow(true), 8000);
    return () => clearTimeout(t);
  }, [sessionIsLoading]);

  useEffect(() => {
    if (savedSession && !mergedRef.current) {
      mergedRef.current = true;
      setSession((prev) => ({ ...prev, ...savedSession, template_id: savedSession.template_id ?? prev.template_id ?? 'modern' }));
    }
  }, [savedSession]);

  const sessionForRender: ResumeSession = savedSession
    ? { ...savedSession, ...session, template_id: session.template_id ?? savedSession.template_id ?? 'modern' }
    : session;

  // Live preview: post the current form data + options so it updates instantly
  // (no waiting on the background save).
  const refreshPreview = useCallback(() => {
    if (previewTimeoutRef.current) clearTimeout(previewTimeoutRef.current);
    previewTimeoutRef.current = setTimeout(() => {
      const cur = sessionRef.current;
      generatePreview(sessionId, cur.template_id || 'modern', {
        data: {
          personal_info: cur.personal_info,
          professional_summary: cur.professional_summary,
          experiences: cur.experiences,
          education: cur.education,
          skills: cur.skills,
          technologies: cur.technologies,
          projects: cur.projects,
          certifications: cur.certifications,
          languages: cur.languages,
        },
        fontSize,
        margin: margins,
        paper,
        accent: accentHex,
      })
        .then((r) => setPreviewHtml(r.html))
        .catch(() => setPreviewHtml(null));
    }, 320);
  }, [sessionId, fontSize, margins, paper, accentHex]);

  // Preview renders only once the editor is showing.
  const editorReady = !sessionIsLoading || !!savedSession;

  useEffect(() => {
    if (!editorReady) return;
    refreshPreview();
  }, [session, fontSize, margins, paper, editorReady, refreshPreview]);

  // Autosave ONLY after the server session has been received (mergedRef) so a
  // slow/failed initial load can never overwrite real saved data with blanks.
  useEffect(() => {
    if (!mergedRef.current) return;
    if (skipFirstSaveRef.current) {
      skipFirstSaveRef.current = false;
      return;
    }
    const t = setTimeout(() => {
      setSaveStatus('saving');
      updateMutation.mutate({ ...sessionRef.current } as unknown as Record<string, unknown>, {
        onSuccess: () => setSaveStatus('saved'),
        onError: () => setSaveStatus('error'),
      });
    }, 700);
    return () => clearTimeout(t);
  }, [session, updateMutation]);

  const update = (patch: Partial<ResumeSession>) => {
    setSession((prev) => ({ ...prev, ...patch }));
  };

  const switchTemplate = (slug: string) => {
    setSession((prev) => ({ ...prev, template_id: slug }));
  };

  const handleExport = async (format: 'pdf' | 'word') => {
    setExportError(null);
    setExportingFormat(format);
    if (!isAuthenticated) {
      localStorage.setItem('resume_builder_return_data', JSON.stringify({
        sessionId, action: 'download', format, templateId: sessionForRender.template_id,
      }));
      router.push(`/login?returnUrl=${encodeURIComponent('/resume-builder?restore=true')}`);
      setExportingFormat(null);
      return;
    }
    try {
      await exportMutation.mutateAsync({
        format,
        sessionId,
        templateId: sessionForRender.template_id,
        accent: accentHex,
        fontSize,
        margin: margins,
        paper,
      });
    } catch (err: any) {
      setExportError(err.message || 'Export failed. Please try again.');
    } finally {
      setExportingFormat(null);
    }
  };

  const handleSaveToProfile = useCallback(() => {
    const info = sessionForRender.personal_info ?? {};
    const name = [info.first_name, info.last_name].filter(Boolean).join(' ');
    saveResume({
      session_id: sessionId,
      title: name ? `${name}'s Resume` : 'My Resume',
      template_id: sessionForRender.template_id || 'modern',
      accent: accentHex,
      font_size: fontSize,
      margin: margins,
      paper,
    })
      .then(() => toast.success('Resume saved to your profile!'))
      .catch(() => toast.error('Failed to save resume'));
  }, [sessionId, sessionForRender.personal_info, sessionForRender.template_id, accentHex, fontSize, margins, paper]);

  const copyPlaintext = () => {
    const info = sessionForRender.personal_info ?? {};
    const lines = [
      [info.first_name, info.last_name].filter(Boolean).join(' '),
      info.title,
      [info.email, info.phone, info.location].filter(Boolean).join(' • '),
      '',
      'SUMMARY',
      (sessionForRender.professional_summary || '').replace(/<[^>]+>/g, ''),
      '',
      'EXPERIENCE',
      ...(sessionForRender.experiences || []).flatMap((e) => [
        `${e.title} — ${e.company} (${e.start_date} - ${e.current ? 'Present' : e.end_date})`,
        (e.description || '').replace(/<[^>]+>/g, ''),
        '',
      ]),
      'SKILLS',
      (sessionForRender.skills || []).map((s) => s.name).join(', '),
    ];
    navigator.clipboard?.writeText(lines.filter(Boolean).join('\n'))
      .then(() => toast.success('Copied to clipboard'))
      .catch(() => toast.error('Copy failed'));
  };

  const atsScore = computeAts(sessionForRender);

  const renderSection = () => {
    switch (activeSection) {
      case 'personal':
        return (
          <PersonalStep
            personalInfo={sessionForRender.personal_info}
            professionalSummary={sessionForRender.professional_summary || ''}
            onPersonalInfoChange={(data) => update({ personal_info: data })}
            onSummaryChange={(html) => update({ professional_summary: html })}
          />
        );
      case 'experience':
        return <ExperienceStep experiences={sessionForRender.experiences || []} onChange={(data) => update({ experiences: data })} />;
      case 'education':
        return (
          <EducationStep
            education={sessionForRender.education || []}
            certifications={sessionForRender.certifications || []}
            onEducationChange={(data) => update({ education: data })}
            onCertificationsChange={(data) => update({ certifications: data })}
          />
        );
      case 'skills':
        return (
          <SkillsStep
            skills={sessionForRender.skills || []}
            technologies={sessionForRender.technologies || []}
            projects={sessionForRender.projects || []}
            languages={sessionForRender.languages || []}
            onSkillsChange={(data) => update({ skills: data })}
            onTechnologiesChange={(data) => update({ technologies: data })}
            onProjectsChange={(data) => update({ projects: data })}
            onLanguagesChange={(data) => update({ languages: data })}
          />
        );
      default:
        return null;
    }
  };

  // Don't render an empty editor before the saved session arrives — otherwise
// autosave could overwrite real data with blanks.
  if (!savedSession && sessionIsLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 min-h-[40vh]">
        <div className="animate-spin w-8 h-8 border-2 border-[#0D9488] border-t-transparent rounded-full" />
        <p className="text-sm text-[#4b5563]">Loading your resume…</p>
        {loadSlow && (
          <div className="flex flex-col items-center gap-2 mt-2">
            <p className="text-xs text-[#6b7280]">This is taking longer than usual.</p>
            <button
              type="button"
              onClick={() => refetchSession()}
              className="px-4 py-2 text-sm font-medium text-white rounded-lg"
              style={{ background: '#0D9488' }}
            >
              Retry
            </button>
          </div>
        )}
      </div>
    );
  }

  if (!savedSession && sessionIsError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 min-h-[40vh] text-center px-4">
        <p className="text-[#111827] font-medium">We couldn&apos;t load your resume draft.</p>
        <p className="text-sm text-[#6b7280]">Your saved data is safe. Please retry.</p>
        <div className="flex gap-2 mt-1">
          <button
            type="button"
            onClick={() => refetchSession()}
            className="px-4 py-2 text-sm font-medium text-white rounded-lg"
            style={{ background: '#0D9488' }}
          >
            Retry
          </button>
          {onComplete && (
            <button
              type="button"
              onClick={onComplete}
              className="px-4 py-2 text-sm font-medium text-[#111827] bg-white border border-[#E5E7EB] rounded-lg"
            >
              Back
            </button>
          )}
        </div>
      </div>
    );
  }

  const info = sessionForRender.personal_info ?? {};
  const name = [info.first_name, info.last_name].filter(Boolean).join(' ') || 'Your Name';
  const expCount = (sessionForRender.experiences || []).length;
  const skillCount = (sessionForRender.skills || []).length;
  const paperRatio = paper === 'a4' ? '1 / 1.414' : '1 / 1.294';

  return (
    <div className="w-full flex flex-col xl:flex-row gap-4 p-3 md:p-4 lg:p-6 max-w-[1720px] mx-auto">
      {/* ============ LEFT CONTROL PANEL ============ */}
      <aside className="w-full xl:w-[380px] shrink-0 flex flex-col gap-4">
        {view === 'studio' ? (
          <>
            {/* Layout Archetype */}
            <div className="bg-white p-4 rounded-xl border border-[#E5E7EB] shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-semibold text-[#111827]">Layout Archetype</span>
                <span className="text-[11px] font-semibold text-[#0D9488] bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">3 Presets</span>
              </div>
              <div className="flex flex-col gap-2">
                {Object.entries(TEMPLATE_META).map(([slug, meta]) => {
                  const active = sessionForRender.template_id === slug;
                  return (
                    <button
                      key={slug}
                      type="button"
                      onClick={() => switchTemplate(slug)}
                      className={cn(
                        'cursor-pointer relative flex items-start gap-3 p-3 rounded-xl transition-all duration-200 text-left border',
                        active ? 'bg-teal-50/60 border-2 border-[#0D9488] shadow-sm ring-1 ring-teal-500/20' : 'bg-white border-[#E5E7EB] hover:border-teal-300 hover:bg-teal-50/20'
                      )}
                    >
                      <span className={cn('w-4 h-4 rounded-full mt-0.5 flex items-center justify-center shrink-0 border-2', active ? 'bg-white border-[#0D9488] shadow-sm' : 'bg-[#e5e7eb] border-transparent')}>
                        <span className={cn('w-2 h-2 rounded-full', active ? 'bg-[#0D9488]' : 'bg-transparent')} />
                      </span>
                      <span className="flex flex-col gap-0.5 pr-1 min-w-0">
                        <span className="flex items-center justify-between gap-2">
                          <span className={cn('text-[15px] text-[#111827]', active ? 'font-bold' : 'font-semibold')}>{meta.name}</span>
                          <span className={cn('px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase text-white', active ? 'bg-[#0D9488]' : 'bg-[#111827]')}>{meta.tag}</span>
                        </span>
                        <span className="text-[12px] text-[#4b5563]">{meta.desc}</span>
                        <span className={cn('flex items-center gap-2 mt-1 font-mono text-[11px]', active ? 'text-[#0D9488]' : 'text-[#4b5563]')}>
                          {meta.meta.map((m, i) => (
                            <span key={m} className="flex items-center gap-2">
                              {i > 0 && <span>•</span>}
                              <span>{m}</span>
                            </span>
                          ))}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Joblumin Stylers — functional */}
            <div className="bg-white p-4 rounded-xl border border-[#E5E7EB] shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-semibold text-[#111827]">Joblumin Stylers</span>
                <Palette className="w-4 h-4 text-[#0D9488]" />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-[11px] text-[#4b5563]">Accent Color Matrix</label>
                <div className="grid grid-cols-5 gap-2 bg-[#f9fafb] p-2 rounded-xl border border-[#E5E7EB]">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.key}
                      type="button"
                      title={`${a.label} (${a.hex})`}
                      onClick={() => setAccent(a.key)}
                      className={cn('w-8 h-8 rounded-full flex items-center justify-center transition-transform hover:scale-110 shadow-sm justify-self-center', accent === a.key && 'ring-2 ring-teal-500/40')}
                      style={{ backgroundColor: a.hex }}
                    >
                      {accent === a.key && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  ))}
                  <label
                    title="Custom color"
                    className="w-8 h-8 rounded-full flex items-center justify-center justify-self-center cursor-pointer border border-dashed border-[#cbd5e1] overflow-hidden"
                  >
                    <input
                      type="color"
                      value={accentHex}
                      onChange={(e) => setAccent(`custom-${e.target.value}`)}
                      className="w-10 h-10 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] text-[#4b5563]">Document Base Scale</label>
                  <span className="font-mono text-[12px] text-[#0D9488] font-bold">{fontSize} pt</span>
                </div>
                <input type="range" min={9} max={12} step={0.5} value={fontSize} onChange={(e) => setFontSize(parseFloat(e.target.value))} className="w-full accent-[#0D9488] cursor-pointer h-1.5 bg-teal-100 rounded-lg appearance-none" />
                <div className="flex justify-between text-[11px] text-[#6b7280] font-mono">
                  <span>9pt</span><span>10.5pt</span><span>12pt</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] text-[#4b5563]">Page Margins</span>
                  <div className="flex p-1 bg-[#f9fafb] rounded-lg gap-1 border border-[#E5E7EB]">
                    <button type="button" onClick={() => setMargins('compact')} className={cn('flex-1 py-1 text-[11px] font-semibold rounded-md', margins === 'compact' ? 'bg-white shadow text-[#0D9488]' : 'text-[#4b5563]')}>Compact</button>
                    <button type="button" onClick={() => setMargins('spacious')} className={cn('flex-1 py-1 text-[11px] font-semibold rounded-md', margins === 'spacious' ? 'bg-white shadow text-[#0D9488]' : 'text-[#4b5563]')}>Spacious</button>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] text-[#4b5563]">Paper Standard</span>
                  <div className="flex p-1 bg-[#f9fafb] rounded-lg gap-1 border border-[#E5E7EB]">
                    <button type="button" onClick={() => setPaper('letter')} className={cn('flex-1 py-1 text-[11px] font-semibold rounded-md', paper === 'letter' ? 'bg-white shadow text-[#0D9488]' : 'text-[#4b5563]')}>US Letter</button>
                    <button type="button" onClick={() => setPaper('a4')} className={cn('flex-1 py-1 text-[11px] font-semibold rounded-md', paper === 'a4' ? 'bg-white shadow text-[#0D9488]' : 'text-[#4b5563]')}>ISO A4</button>
                  </div>
                </div>
              </div>
            </div>

            {/* ATS Readiness — real computed score */}
            <div id="ats" className="bg-white p-4 rounded-xl border border-[#E5E7EB] shadow-sm flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-teal-50 text-[#0D9488] flex items-center justify-center border border-teal-200">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span className="text-[15px] font-semibold text-[#111827]">ATS Readiness</span>
                </div>
                <span className="font-mono text-sm font-bold text-[#0D9488]">{atsScore} / 100</span>
              </div>
              <div className="w-full bg-teal-50 h-2 rounded-full overflow-hidden border border-teal-100">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${atsScore}%`, background: 'linear-gradient(90deg, #2dd4bf, #0D9488)' }} />
              </div>
              <p className="text-[12px] text-[#4b5563]">Score based on completed sections. Complete Personal Info, Summary, Experience, Education, and Skills to reach 100.</p>
            </div>

            {/* Candidate Profile */}
            <div className="bg-white p-4 rounded-xl border border-[#E5E7EB] shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-bold text-[#111827]">Candidate Profile</span>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={handleSaveToProfile} className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0D9488] hover:underline">
                    <Save className="w-3.5 h-3.5" /> Save to Profile
                  </button>
                  <button type="button" onClick={() => setView('edit')} className="text-[11px] font-semibold text-[#2563EB] hover:underline flex items-center gap-0.5">
                    Edit Data <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="space-y-2.5 text-[12px] text-[#4b5563]">
                <div className="p-2.5 rounded-lg bg-[#f9fafb] border border-[#E5E7EB] flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#111827]">{name}</span>
                    {info.location && <span className="font-mono text-[11px] text-[#0D9488] bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">{info.location}</span>}
                  </div>
                  {info.title && <p className="text-[12px] font-medium text-[#111827] line-clamp-1">{info.title}</p>}
                  <p className="text-[11px] font-mono text-[#4b5563] truncate">{[info.email, info.phone].filter(Boolean).join(' • ') || 'Add contact details'}</p>
                </div>
                <div className="p-2.5 rounded-lg bg-[#f9fafb] border border-[#E5E7EB] flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-[#111827]">Experience Loaded ({expCount})</span>
                  <div className="space-y-1 font-mono text-[11px]">
                    {(sessionForRender.experiences || []).slice(0, 3).map((e, i) => (
                      <div key={i} className="flex justify-between">
                        <span className="font-medium text-[#111827] truncate pr-2">{e.company || 'Untitled'}</span>
                        <span className={i === 0 ? 'text-[#0D9488] font-semibold' : ''}>{e.start_date || ''} – {e.current ? 'Pres' : (e.end_date || '')}</span>
                      </div>
                    ))}
                    {expCount === 0 && <span className="text-[#4b5563]">No experience added yet</span>}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#f9fafb] border border-[#E5E7EB] flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold text-[#111827]">Core Competencies</span>
                  <div className="flex flex-wrap gap-1">
                    {(sessionForRender.skills || []).slice(0, 6).map((s, i) => (
                      <span key={i} className={cn('px-1.5 py-0.5 rounded text-[11px] font-medium font-mono border', i === 2 ? 'bg-blue-50 border-blue-200 text-[#2563EB]' : 'bg-teal-50 border-teal-200 text-[#0D9488]')}>{s.name}</span>
                    ))}
                    {skillCount === 0 && <span className="text-[#4b5563] text-[12px]">No skills added yet</span>}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* ===== EDITOR VIEW ===== */
          <div className="bg-white rounded-xl border border-[#E5E7EB] shadow-sm">
            <div className="flex items-center justify-between p-3 border-b border-[#E5E7EB]">
              <button type="button" onClick={() => setView('studio')} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#111827] hover:text-[#0D9488] transition-colors">
                <ArrowLeft className="w-4 h-4" /> Back to Templates
              </button>
              {saveStatus === 'saving' && <span className="text-[11px] text-[#6b7280]">Saving…</span>}
              {saveStatus === 'saved' && <span className="text-[11px] text-[#0D9488] font-semibold">✓ Saved</span>}
              {saveStatus === 'error' && <span className="text-[11px] text-red-500">Save failed</span>}
            </div>
            <div className="flex flex-wrap gap-1 p-2 border-b border-[#E5E7EB]">
              {SECTIONS.map((s) => {
                const Icon = s.icon;
                const isActive = activeSection === s.key;
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setActiveSection(s.key)}
                    className={cn('inline-flex items-center gap-2 px-3 py-2 text-[13px] font-medium rounded-md transition-colors', isActive ? 'bg-teal-50 text-[#0D9488]' : 'text-[#4b5563] hover:bg-[#f9fafb]')}
                  >
                    <Icon className="w-4 h-4" /> {s.label}
                  </button>
                );
              })}
            </div>
            <div className="p-4 max-h-[68vh] overflow-y-auto">
              <ErrorBoundary>{renderSection()}</ErrorBoundary>
            </div>
          </div>
        )}
      </aside>

      {/* ============ RIGHT PREVIEW WORKSPACE ============ */}
      <section className="flex-1 flex flex-col gap-3 min-w-0">
        {/* Toolbar: template switcher + nav + save + export */}
        <div className="bg-white px-3 py-2 rounded-xl border border-[#E5E7EB] shadow-sm flex flex-wrap items-center justify-between gap-2 sticky top-20 z-30">
          <div className="flex items-center flex-wrap gap-2">
            <div className="flex items-center p-1 bg-[#f9fafb] rounded-lg border border-[#E5E7EB]">
              {Object.entries(TEMPLATE_META).map(([slug]) => {
                const active = sessionForRender.template_id === slug;
                return (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => switchTemplate(slug)}
                    className={cn(
                      'px-3 py-1 text-center text-[11px] font-semibold rounded-md transition-all flex items-center gap-1.5 border',
                      active ? 'bg-white text-[#0D9488] font-bold shadow border-teal-100' : 'text-[#4b5563] hover:text-[#111827] border-transparent'
                    )}
                  >
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-[#0D9488]" />}
                    {TAB_LABELS[slug]}
                  </button>
                );
              })}
            </div>
            <div className="h-4 w-px bg-[#E5E7EB] hidden sm:block" />
            <nav className="flex items-center gap-0.5">
              <button
                onClick={() => setView('studio')}
                className={cn('px-2.5 py-1 text-[12px] rounded-md transition-colors', view === 'studio' ? 'text-[#0D9488] font-semibold' : 'text-[#6b7280] hover:text-[#111827]')}
              >
                Templates
              </button>
              <button
                onClick={() => setView('edit')}
                className={cn('px-2.5 py-1 text-[12px] rounded-md transition-colors', view === 'edit' ? 'text-[#0D9488] font-semibold' : 'text-[#6b7280] hover:text-[#111827]')}
              >
                Editor
              </button>
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#f9fafb] px-2 py-1 rounded-lg gap-1.5 text-[11px] text-[#111827] border border-[#E5E7EB]">
              <span>Page</span>
              <span className="font-mono font-bold text-[#0D9488]">1</span>
              <span className="text-[#4b5563]">/ 1</span>
            </div>
            <div className="flex items-center bg-[#f9fafb] rounded-lg p-0.5 border border-[#E5E7EB]">
              <button type="button" onClick={() => setZoom((z) => Math.max(60, z - 10))} className="w-7 h-7 flex items-center justify-center text-[#6b7280] hover:text-[#0D9488] rounded transition-colors text-[16px]" title="Zoom Out">−</button>
              <span className="font-mono text-[12px] text-[#0D9488] font-bold px-2 min-w-[48px] text-center">{zoom}%</span>
              <button type="button" onClick={() => setZoom((z) => Math.min(140, z + 10))} className="w-7 h-7 flex items-center justify-center text-[#6b7280] hover:text-[#0D9488] rounded transition-colors text-[16px]" title="Zoom In">+</button>
            </div>
            <button type="button" onClick={() => setZoom(100)} className="p-1.5 rounded-lg bg-[#f9fafb] text-[#6b7280] hover:text-[#0D9488] border border-[#E5E7EB] transition-colors text-[14px]" title="Fit to Width">⤢</button>
            {saveStatus === 'saving' && <span className="text-[11px] text-[#6b7280]">Saving…</span>}
            {saveStatus === 'saved' && <span className="text-[11px] text-[#0D9488] font-semibold">✓ Saved</span>}
            {saveStatus === 'error' && <span className="text-[11px] text-red-500">Save failed</span>}
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              disabled={exportingFormat !== null}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[12px] font-semibold text-white transition-all active:scale-[0.99] shadow-md shadow-teal-700/25 disabled:opacity-50"
              style={{ background: '#0D9488' }}
            >
              <FileDown className="w-3.5 h-3.5" />
              {exportingFormat === 'pdf' ? 'Exporting…' : 'Export PDF'}
            </button>
          </div>
        </div>

        {/* Paper canvas workspace */}
        <div className="w-full flex justify-center items-start overflow-x-auto p-3 sm:p-5 bg-slate-100/70 rounded-xl min-h-[70vh] border border-[#E5E7EB]">
          <div
            className="w-full max-w-[850px] bg-white rounded-[2px] transition-all duration-300 relative text-[#111827]"
            style={{
              boxShadow: '0 4px 20px rgba(13,148,136,0.08), 0 1px 3px rgba(0,0,0,0.05)',
              transformOrigin: 'top center',
              transform: `scale(${zoom / 100})`,
            }}
          >
            {previewHtml ? (
              <iframe
                srcDoc={previewHtml}
                className="w-full rounded-[2px] bg-white border-0"
                style={{ aspectRatio: paperRatio, minHeight: 700 }}
                title="Resume Preview"
                sandbox="allow-same-origin allow-scripts"
              />
            ) : (
              <div className="flex items-center justify-center" style={{ aspectRatio: paperRatio, minHeight: 700 }}>
                <p className="text-sm text-[#4b5563]">Preview will appear here</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function computeAts(s: ResumeSession): number {
  let score = 0;
  const info = s.personal_info ?? {};
  if (info.first_name && info.last_name) score += 10;
  if (info.email) score += 8;
  if (info.phone) score += 7;
  if (info.title) score += 8;
  if (s.professional_summary) score += 12;
  if ((s.experiences || []).length > 0) score += 25;
  if ((s.education || []).length > 0) score += 15;
  if ((s.skills || []).length > 0) score += 10;
  if ((s.technologies || []).length > 0) score += 5;
  return Math.min(100, score);
}