'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, CheckCircle2, X, PlayCircle } from 'lucide-react';
import TeacherLayout from '@/components/lms/TeacherLayout';
import Breadcrumb from '@/components/Breadcrumb';
import { teacherApi } from '@/services/lms';
import type { ApiError, LmsLesson, LmsSection } from '@/types/lms';
import {
  ErrorNote,
  StatusBadge,
  btnPrimary,
  btnSecondary,
  btnDanger,
  inputClass,
  labelClass,
  durationLabel,
  LoadingBlock,
} from '../../../_shared';

export default function CurriculumPage() {
  const params = useParams();
  const courseId = Number(Array.isArray(params.id) ? params.id[0] : params.id);

  const [sections, setSections] = useState<LmsSection[]>([]);
  // ponytail: LmsLesson (frozen) omits section_id — extend locally for grouping.
  const [lessons, setLessons] = useState<Array<LmsLesson & { section_id?: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const [selectedSectionId, setSelectedSectionId] = useState<number | null>(null);
  const [sectionTitle, setSectionTitle] = useState('');
  const [editingSection, setEditingSection] = useState<LmsSection | null>(null);

  const [editingLesson, setEditingLesson] = useState<LmsLesson | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [secs, less] = await Promise.all([
        teacherApi.getSections(courseId),
        teacherApi.getLessons(courseId),
      ]);
      setSections(secs);
      setLessons((less ?? []) as Array<LmsLesson & { section_id?: number }>);
      setSelectedSectionId((prev) => prev ?? secs[0]?.id ?? null);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    load();
  }, [load]);

  const selectedSection = sections.find((s) => s.id === selectedSectionId);
  const sectionLessons = lessons.filter((l) => l.section_id === selectedSectionId);

  const saveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sectionTitle.trim()) return;
    try {
      if (editingSection) {
        await teacherApi.updateSection(courseId, editingSection.id, { title: sectionTitle });
        toast.success('Section updated');
      } else {
        await teacherApi.createSection(courseId, { title: sectionTitle });
        toast.success('Section created');
      }
      setSectionTitle('');
      setEditingSection(null);
      await load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to save section');
    }
  };

  const deleteSection = async (section: LmsSection) => {
    if (!window.confirm(`Delete section "${section.title}" and its lessons?`)) return;
    try {
      await teacherApi.deleteSection(courseId, section.id);
      toast.success('Section deleted');
      if (selectedSectionId === section.id) setSelectedSectionId(null);
      await load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to delete section');
    }
  };

  const saveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSectionId) {
      toast.error('Select a section first');
      return;
    }
    try {
      const form = lessonForm;
      const body = {
        section_id: selectedSectionId,
        title: form.title,
        video_type: form.video_type,
        youtube_video_id: form.video_type === 'youtube' ? form.youtube_video_id : undefined,
        video_url: form.video_type === 'url' ? form.video_url : undefined,
        is_free: form.is_free,
        summary: form.summary || undefined,
      };
      if (editingLesson) {
        await teacherApi.updateLesson(courseId, editingLesson.id, body);
        toast.success('Lesson updated');
      } else {
        await teacherApi.createLesson(courseId, body);
        toast.success('Lesson added');
      }
      setEditingLesson(null);
      resetLessonForm();
      await load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to save lesson');
    }
  };

  const deleteLesson = async (lesson: LmsLesson) => {
    if (!window.confirm(`Delete lesson "${lesson.title}"?`)) return;
    try {
      await teacherApi.deleteLesson(courseId, lesson.id);
      toast.success('Lesson deleted');
      await load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to delete lesson');
    }
  };

  const validateVideo = async (lesson: LmsLesson) => {
    toast.loading('Validating video…', { id: 'video-validate' });
    try {
      const result = await teacherApi.validateVideo(courseId, lesson.id);
      const status = (result as Record<string, unknown>).status;
      const duration = (result as Record<string, unknown>).duration_seconds;
      toast.success(
        `Validation ${status ?? 'done'}${typeof duration === 'number' ? ` · ${durationLabel(duration)}` : ''}`,
        { id: 'video-validate' }
      );
      await load();
    } catch (err) {
      toast.error((err as ApiError).message || 'Video validation failed', { id: 'video-validate' });
    }
  };

  const startEditSection = (section: LmsSection) => {
    setEditingSection(section);
    setSectionTitle(section.title);
  };

  const startEditLesson = (lesson: LmsLesson) => {
    setEditingLesson(lesson);
    setLessonForm({
      title: lesson.title ?? '',
      video_type: lesson.video_type ?? 'youtube',
      youtube_video_id: lesson.youtube_video_id ?? '',
      video_url: lesson.video_url ?? '',
      is_free: lesson.is_free,
      summary: lesson.summary ?? '',
    });
  };

  // --- lesson form state ---
  const [lessonForm, setLessonForm] = useState({
    title: '',
    video_type: 'youtube' as 'youtube' | 'url',
    youtube_video_id: '',
    video_url: '',
    is_free: false,
    summary: '',
  });
  const resetLessonForm = () =>
    setLessonForm({ title: '', video_type: 'youtube', youtube_video_id: '', video_url: '', is_free: false, summary: '' });
  const setLF = (patch: Partial<typeof lessonForm>) => setLessonForm((f) => ({ ...f, ...patch }));

  if (loading && !sections.length) {
    return (
      <TeacherLayout title="Curriculum">
        <Breadcrumb
          items={[
            { name: 'Courses', href: '/teacher/courses' },
            { name: `Course ${courseId}`, href: `/teacher/courses/${courseId}` },
            { name: 'Curriculum', current: true },
          ]}
        />
        <div className="mt-6">
          <LoadingBlock label="Loading curriculum…" />
        </div>
      </TeacherLayout>
    );
  }

  return (
    <TeacherLayout title="Curriculum" subtitle="Organise your course into sections and lessons">
      <Breadcrumb
        className="mb-6"
        items={[
          { name: 'Courses', href: '/teacher/courses' },
          { name: `Course ${courseId}`, href: `/teacher/courses/${courseId}` },
          { name: 'Curriculum', current: true },
        ]}
      />

      <ErrorNote error={error} />

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Left panel — sections */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 flex items-center justify-between text-sm font-semibold text-gray-900">
            Sections
            <Link href={`/teacher/courses/${courseId}`} className="text-xs font-normal text-teal-600 hover:underline">
              Back to course
            </Link>
          </h3>

          <form onSubmit={saveSection} className="space-y-2">
            <label htmlFor="section-title" className={labelClass}>
              {editingSection ? 'Edit section' : 'New section'}
            </label>
            <input
              id="section-title"
              type="text"
              value={sectionTitle}
              onChange={(e) => setSectionTitle(e.target.value)}
              className={inputClass}
              placeholder="e.g. Introduction"
            />
            <div className="flex gap-2">
              <button type="submit" className={btnPrimary} disabled={!sectionTitle.trim()}>
                {editingSection ? 'Update' : 'Add'}
              </button>
              {editingSection && (
                <button
                  type="button"
                  className={btnSecondary}
                  onClick={() => {
                    setEditingSection(null);
                    setSectionTitle('');
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <nav aria-label="Course sections" className="mt-4 space-y-2">
            {sections.length === 0 && (
              <p className="text-sm text-gray-500">No sections yet. Add one to start building your curriculum.</p>
            )}
            {sections.map((section) => (
              <div
                key={section.id}
                className={`group rounded-md border p-3 transition-colors ${
                  selectedSectionId === section.id ? 'border-teal-500 bg-teal-50' : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <button
                  type="button"
                  className="w-full text-left text-sm font-medium text-gray-900"
                  onClick={() => setSelectedSectionId(section.id)}
                >
                  {section.title}
                </button>
                <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                  <span>{lessons.filter((l) => l.section_id === section.id).length} lessons</span>
                  <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                      type="button"
                      aria-label={`Edit section ${section.title}`}
                      onClick={() => startEditSection(section)}
                      className="rounded p-1 text-gray-500 hover:bg-gray-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete section ${section.title}`}
                      onClick={() => deleteSection(section)}
                      className="rounded p-1 text-red-500 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Right panel — lessons */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-gray-900">
            {selectedSection ? `Lessons — ${selectedSection.title}` : 'Select a section'}
          </h3>

          {selectedSection && (
            <>
              {sectionLessons.length === 0 && (
                <p className="mb-4 text-sm text-gray-500">No lessons yet. Add your first lesson below.</p>
              )}
              <ul className="space-y-2">
                {sectionLessons.map((lesson) => (
                  <li key={lesson.id} className="rounded-md border border-gray-200 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <PlayCircle className="h-4 w-4 shrink-0 text-gray-400" />
                        <span className="truncate text-sm font-medium text-gray-900">{lesson.title}</span>
                        {lesson.is_free && (
                          <span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-700">Free</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <span>{durationLabel(lesson.duration_seconds)}</span>
                        <StatusBadge status={lesson.status ?? 'pending'} />
                        <button
                          type="button"
                          onClick={() => validateVideo(lesson)}
                          className="rounded-md bg-indigo-50 px-2 py-1 font-medium text-indigo-600 hover:bg-indigo-100"
                          title="Fetch video duration/status from YouTube"
                        >
                          Validate Video
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit lesson ${lesson.title}`}
                          onClick={() => startEditLesson(lesson)}
                          className="rounded p-1 text-gray-500 hover:bg-gray-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete lesson ${lesson.title}`}
                          onClick={() => deleteLesson(lesson)}
                          className="rounded p-1 text-red-500 hover:bg-red-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {lesson.summary && <p className="mt-1 text-xs text-gray-500">{lesson.summary}</p>}
                  </li>
                ))}
              </ul>

              {/* Add/edit lesson form */}
              <form onSubmit={saveLesson} className="mt-6 space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                  {editingLesson ? 'Edit lesson' : 'Add lesson'}
                  {editingLesson && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingLesson(null);
                        resetLessonForm();
                      }}
                      className="ml-auto flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"
                    >
                      <X className="h-3.5 w-3.5" />
                      Cancel edit
                    </button>
                  )}
                </h4>

                <div>
                  <label htmlFor="lesson-title" className={labelClass}>
                    Title
                  </label>
                  <input
                    id="lesson-title"
                    type="text"
                    value={lessonForm.title}
                    onChange={(e) => setLF({ title: e.target.value })}
                    className={inputClass}
                    required
                  />
                </div>

                <fieldset>
                  <legend className={labelClass}>Video type</legend>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="radio"
                        name="video-type"
                        value="youtube"
                        checked={lessonForm.video_type === 'youtube'}
                        onChange={() => setLF({ video_type: 'youtube' })}
                        className="h-4 w-4 accent-teal-600"
                      />
                      YouTube
                    </label>
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="radio"
                        name="video-type"
                        value="url"
                        checked={lessonForm.video_type === 'url'}
                        onChange={() => setLF({ video_type: 'url' })}
                        className="h-4 w-4 accent-teal-600"
                      />
                      Direct URL
                    </label>
                  </div>
                </fieldset>

                {lessonForm.video_type === 'youtube' ? (
                  <div>
                    <label htmlFor="youtube-id" className={labelClass}>
                      YouTube video ID
                    </label>
                    <input
                      id="youtube-id"
                      type="text"
                      value={lessonForm.youtube_video_id}
                      onChange={(e) => setLF({ youtube_video_id: e.target.value })}
                      className={inputClass}
                      placeholder="dQw4w9WgXcQ"
                    />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="video-url" className={labelClass}>
                      Video URL
                    </label>
                    <input
                      id="video-url"
                      type="url"
                      value={lessonForm.video_url}
                      onChange={(e) => setLF({ video_url: e.target.value })}
                      className={inputClass}
                      placeholder="https://…"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="lesson-summary" className={labelClass}>
                    Summary <span className="text-gray-400">(optional)</span>
                  </label>
                  <textarea
                    id="lesson-summary"
                    value={lessonForm.summary}
                    onChange={(e) => setLF({ summary: e.target.value })}
                    rows={2}
                    className={inputClass}
                  />
                </div>

                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={lessonForm.is_free}
                    onChange={(e) => setLF({ is_free: e.target.checked })}
                    className="h-4 w-4 rounded accent-teal-600"
                  />
                  Preview lesson (free for all)
                </label>

                <div className="flex justify-end">
                  <button type="submit" disabled={!lessonForm.title.trim()} className={btnPrimary}>
                    {editingLesson ? 'Save lesson' : 'Add lesson'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </TeacherLayout>
  );
}
