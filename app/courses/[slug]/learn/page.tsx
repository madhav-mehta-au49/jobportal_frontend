'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Loader2,
  Lock,
  PlayCircle,
} from 'lucide-react';
import { useAuth } from '@/app/contexts/AuthContext';
import Header from '@/app/web/components/header';
import { EmployeeHeader } from '@/components/EmployeeHeader';
import SubHeader from '@/components/subheader';
import Footer from '@/components/footer';
import Breadcrumb from '@/components/Breadcrumb';
import { catalogApi, studentApi } from '@/services/lms';
import type { ApiError, LmsCourseDetail, LmsLesson, LmsLearnPayload, LmsQuiz } from '@/types/lms';
import { SectionLoading } from '@/components/LoadingStates';
import { logger } from '@/app/lib/logger';

const HEARTBEAT_MS = 15000;

interface FlatLesson extends LmsLesson {
  section_id: number;
}

function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return '';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <EmployeeHeader />
      <SubHeader />
      <div className="min-h-screen bg-gray-50">{children}</div>
      <Footer />
    </>
  );
}

function PageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-teal-600" />
        <p className="text-gray-600">Loading course player...</p>
      </div>
    </div>
  );
}

export default function LearnPage() {
  const params = useParams();
  const rawSlug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;
  const slug = rawSlug ?? '';
  const router = useRouter();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();

  const [course, setCourse] = useState<LmsCourseDetail | null>(null);
  const [payload, setPayload] = useState<LmsLearnPayload | null>(null);
  const [quizzes, setQuizzes] = useState<LmsQuiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<number | null>(null);
  const [progressPercent, setProgressPercent] = useState(0);
  const [completed, setCompleted] = useState<Set<number>>(new Set());
  const [openSections, setOpenSections] = useState<Set<number>>(new Set());
  const [completing, setCompleting] = useState(false);

  const elapsedRef = useRef(0);
  const startedAtRef = useRef(0);
  const selectedRef = useRef<FlatLesson | null>(null);

  const flatLessons = useMemo<FlatLesson[]>(() => {
    if (!payload) return [];
    return payload.curriculum.flatMap((section) =>
      section.lessons.map((lesson) => ({ ...lesson, section_id: section.id }))
    );
  }, [payload]);

  const selectedLesson = useMemo<FlatLesson | null>(
    () => flatLessons.find((lesson) => lesson.id === selectedLessonId) ?? null,
    [flatLessons, selectedLessonId]
  );
  selectedRef.current = selectedLesson;

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!slug || !isAuthenticated) return;
    let active = true;
    setLoading(true);
    catalogApi
      .getCourseDetail(slug)
      .then(async (detail) => {
        if (!active) return;
        setCourse(detail);
        const learn = await studentApi.getLearnPayload(detail.id);
        if (!active) return;
        setPayload(learn);
        setProgressPercent(learn.enrollment.progress_percent);
        const quizzesForCourse = await studentApi.getQuizzes(detail.id).catch(() => []);
        if (!active) return;
        setQuizzes(quizzesForCourse);
        const all = learn.curriculum.flatMap((section) =>
          section.lessons.map((lesson) => ({ ...lesson, section_id: section.id }))
        );
        const target =
          all.find((lesson) => lesson.id === learn.continue_lesson_id) ?? all[0] ?? null;
        if (target) {
          setSelectedLessonId(target.id);
          setOpenSections(new Set([target.section_id]));
        }
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        logger.error('Learn load failed:', err);
        const e = err as { code?: string; status?: number; message?: string };
        if (e.code === 'lms_not_enrolled' || e.status === 403) {
          router.replace(`/courses/${slug}`);
          return;
        }
        setError({
          message: e.message ?? 'Failed to load course.',
          status: e.status,
          code: e.code,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, isAuthenticated, router]);

  const saveProgress = useCallback(async (lesson: FlatLesson, watched: number) => {
    const seconds = Math.max(0, Math.min(watched, lesson.duration_seconds || watched));
    if (seconds <= 0) return;
    try {
      const res = await studentApi.postProgress(lesson.id, {
        watched_seconds: seconds,
        duration_seconds: lesson.duration_seconds || seconds,
      });
      setProgressPercent(res.progress_percent);
    } catch (err) {
      logger.error('Progress save failed:', err);
    }
  }, []);

  const finalize = useCallback(async () => {
    const lesson = selectedRef.current;
    if (!lesson) return;
    const watched = Math.floor((Date.now() - startedAtRef.current) / 1000);
    await saveProgress(lesson, watched);
  }, [saveProgress]);

  // Post on lesson mount + heartbeat every 15s while a lesson is selected.
  useEffect(() => {
    if (!selectedLesson) return;
    elapsedRef.current = 0;
    startedAtRef.current = Date.now();
    void saveProgress(selectedLesson, 1);
    const timer = setInterval(() => {
      elapsedRef.current = Math.floor((Date.now() - startedAtRef.current) / 1000);
      const lesson = selectedRef.current;
      if (lesson) {
        void saveProgress(lesson, elapsedRef.current);
      }
    }, HEARTBEAT_MS);
    return () => clearInterval(timer);
  }, [selectedLessonId, selectedLesson, saveProgress]);

  // Finalize progress when the tab/page unmounts.
  useEffect(() => {
    return () => {
      void finalize();
    };
  }, [finalize]);

  const selectLesson = useCallback(
    (lesson: FlatLesson) => {
      void finalize();
      setSelectedLessonId(lesson.id);
      setOpenSections((prev) => new Set(prev).add(lesson.section_id));
    },
    [finalize]
  );

  const markComplete = useCallback(async () => {
    if (!selectedLesson) return;
    setCompleting(true);
    try {
      const res = await studentApi.postComplete(selectedLesson.id);
      setProgressPercent(res.progress_percent);
      setCompleted((prev) => new Set(prev).add(selectedLesson.id));
      toast.success('Lesson marked complete');
    } catch (err) {
      logger.error('Complete failed:', err);
      toast.error('Could not mark lesson complete.');
    } finally {
      setCompleting(false);
    }
  }, [selectedLesson]);

  const nextLesson = useMemo<FlatLesson | null>(() => {
    if (!selectedLessonId) return null;
    const idx = flatLessons.findIndex((lesson) => lesson.id === selectedLessonId);
    return flatLessons[idx + 1] ?? null;
  }, [flatLessons, selectedLessonId]);

  const lessonQuiz = useMemo(
    () => quizzes.find((q) => q.quiz.lesson_id === selectedLessonId) ?? null,
    [quizzes, selectedLessonId]
  );

  const toggleSection = useCallback((sectionId: number) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  }, []);

  const videoEmbedSrc =
    selectedLesson?.youtube_video_id
      ? `https://www.youtube-nocookie.com/embed/${selectedLesson.youtube_video_id}?rel=0&playsinline=1&origin=${typeof window !== 'undefined' ? window.location.origin : ''}`
      : null;

  if (isAuthLoading || !isAuthenticated) {
    return <PageSpinner />;
  }

  if (loading) {
    return (
      <PageShell>
        <div className="mx-auto max-w-7xl px-4 py-8">
          <SectionLoading message="Loading course player..." />
        </div>
      </PageShell>
    );
  }

  if (error || !payload || !course) {
    return (
      <PageShell>
        <div className="mx-auto max-w-2xl px-4 py-16">
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm text-red-700">{error?.message ?? 'Course unavailable.'}</p>
            <a
              href={`/courses/${slug}`}
              className="mt-3 inline-block text-sm font-semibold text-teal-700 hover:underline"
            >
              Back to course
            </a>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Breadcrumb
          className="mb-4"
          items={[
            { name: 'My Courses', href: '/my-courses' },
            { name: course.title, href: `/courses/${slug}` },
            { name: 'Learn', current: true },
          ]}
        />

        {/* Course header bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold text-[#121C28]">{course.title}</h1>
            <p className="mt-0.5 truncate text-xs text-[#3D4947]">
              {course.teacher?.name ?? 'JobLumin'} · {course.type}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <div
              className="h-1.5 w-40 overflow-hidden rounded bg-gray-200"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              aria-label={`Course progress ${progressPercent}%`}
            >
              <div
                className="h-full rounded bg-[#00685F] transition-all"
                style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-[#3D4947]">{progressPercent}%</span>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          {/* Curriculum */}
          <aside aria-label="Course curriculum" className="lg:sticky lg:top-6 lg:self-start">
            <div className="overflow-hidden rounded-xl border border-[#BCC9C6] bg-white shadow-sm">
              <div className="border-b border-[#BCC9C6] px-4 py-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[#121C28]">
                  <ClipboardList className="h-4 w-4 text-[#00685F]" aria-hidden="true" />
                  Curriculum
                </h2>
              </div>
              <nav className="max-h-[60vh] overflow-y-auto">
                {payload.curriculum.map((section) => {
                  const isOpen = openSections.has(section.id);
                  const lessonCount = section.lessons.length;
                  return (
                    <div key={section.id} className="border-b border-[#BCC9C6] last:border-b-0">
                      <button
                        type="button"
                        onClick={() => toggleSection(section.id)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-semibold text-[#121C28] transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#00685F]"
                      >
                        {isOpen ? (
                          <ChevronDown className="h-4 w-4 shrink-0 text-[#00685F]" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0 text-[#00685F]" aria-hidden="true" />
                        )}
                        <span className="flex-1 truncate">{section.title}</span>
                        <span className="shrink-0 text-xs font-normal text-[#3D4947]">
                          {lessonCount} lesson{lessonCount === 1 ? '' : 's'}
                        </span>
                      </button>
                      {isOpen && (
                        <ul>
                          {section.lessons.map((lesson) => {
                            const isSelected = lesson.id === selectedLessonId;
                            const isComplete = completed.has(lesson.id);
                            return (
                              <li key={lesson.id}>
                                <button
                                  type="button"
                                  onClick={() => selectLesson({ ...lesson, section_id: section.id })}
                                  aria-current={isSelected ? 'true' : undefined}
                                  className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#00685F] ${
                                    isSelected
                                      ? 'bg-[#E6F7F4] text-teal-800'
                                      : 'text-[#3D4947] hover:bg-gray-50'
                                  }`}
                                >
                                  {isComplete ? (
                                    <CheckCircle2
                                      className="h-4 w-4 shrink-0 text-[#16A34A]"
                                      aria-label="Completed"
                                    />
                                  ) : lesson.locked ? (
                                    <Lock
                                      className="h-4 w-4 shrink-0 text-gray-400"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <PlayCircle
                                      className="h-4 w-4 shrink-0 text-[#00685F]"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span className="flex-1 truncate">{lesson.title}</span>
                                  {lesson.duration_seconds > 0 && (
                                    <span className="shrink-0 text-xs text-gray-400">
                                      {formatDuration(lesson.duration_seconds)}
                                    </span>
                                  )}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Player */}
          <main className="min-w-0">
            {selectedLesson ? (
              <div className="flex flex-col gap-4">
                <div>
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
                    {videoEmbedSrc ? (
                      <iframe
                        src={videoEmbedSrc}
                        title={selectedLesson.title}
                        className="absolute inset-0 h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : selectedLesson.video_url ? (
                      <video
                        src={selectedLesson.video_url}
                        controls
                        className="absolute inset-0 h-full w-full"
                      >
                        Your browser does not support the video tag.
                      </video>
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-gray-400">
                        No video for this lesson.
                      </div>
                    )}
                  </div>
                  {selectedLesson.youtube_video_id && (
                    <p className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-700">
                      If the video doesn&apos;t load, refresh the page.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-[#BCC9C6] bg-white p-5">
                  <h1 className="text-xl font-bold text-[#121C28]">{selectedLesson.title}</h1>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {selectedLesson.duration_seconds > 0 && (
                      <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-[#3D4947]">
                        {formatDuration(selectedLesson.duration_seconds)}
                      </span>
                    )}
                    {selectedLesson.is_free && (
                      <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-[#00685F]">
                        Free preview
                      </span>
                    )}
                  </div>
                  {selectedLesson.summary && (
                    <p className="mt-3 whitespace-pre-line text-sm text-[#3D4947]">
                      {selectedLesson.summary}
                    </p>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void markComplete()}
                      disabled={completing || completed.has(selectedLesson.id)}
                      className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2 disabled:opacity-60"
                    >
                      {completing ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : completed.has(selectedLesson.id) ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <PlayCircle className="h-4 w-4" aria-hidden="true" />
                      )}
                      {completed.has(selectedLesson.id) ? 'Completed ✓' : 'Mark as Complete'}
                    </button>

                    <button
                      type="button"
                      onClick={() => nextLesson && selectLesson(nextLesson)}
                      disabled={!nextLesson}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#BCC9C6] px-4 py-2 text-sm font-semibold text-[#00685F] transition-colors hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-[#00685F] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Next Lesson
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {lessonQuiz && (
                  <div className="rounded-xl border border-[#BCC9C6] bg-white p-5">
                    <h2 className="text-base font-bold text-[#121C28]">Knowledge Check</h2>
                    <p className="mt-1 text-sm text-[#3D4947]">{lessonQuiz.quiz.title}</p>
                    <a
                      href={`/courses/${slug}/quiz/${lessonQuiz.quiz.id}`}
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2"
                    >
                      <ClipboardList className="h-4 w-4" aria-hidden="true" />
                      Attempt Quiz
                    </a>
                  </div>
                )}

                {nextLesson && (
                  <div className="rounded-xl border border-[#BCC9C6] bg-white p-5">
                    <div className="flex items-center gap-4">
                      <div
                        className="h-16 w-24 shrink-0 rounded-lg bg-gradient-to-br from-[#0D9488] to-[#2563EB]"
                        style={
                          course.thumbnail_url
                            ? {
                                backgroundImage: `url(${course.thumbnail_url})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                              }
                            : undefined
                        }
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                          Next Up
                        </p>
                        <h3 className="mt-1 truncate text-sm font-semibold text-[#121C28]">
                          {nextLesson.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => selectLesson(nextLesson)}
                        className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2"
                      >
                        <PlayCircle className="h-4 w-4" aria-hidden="true" />
                        Play Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[#BCC9C6] bg-white text-sm text-[#3D4947]">
                Select a lesson from the curriculum to begin.
              </div>
            )}
          </main>
        </div>
      </div>
    </PageShell>
  );
}
