'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { ArrowLeft, Copy, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi } from '@/services/lms';
import type {
  AdminCourseInput,
  AdminLesson,
  AdminLmsCourseDetail,
  AdminLmsTeacher,
  ApiError,
  LmsCategory,
  LmsSection,
} from '@/types/lms';
import {
  ErrorNote,
  LoadingBlock,
  StatusBadge,
  btnDanger,
  btnPrimary,
  btnSecondary,
  durationLabel,
  inputClass,
  labelClass,
} from '@/app/teacher/_shared';
import CourseWizard, { emptyCourseWizardValues, type CourseWizardValues } from '../../_CourseWizard';

const rupees = (paise: number | null | undefined) => (paise == null ? '' : (paise / 100).toString());

const emptyLessonForm = {
title: '',
section_id: '',
video_type: 'youtube' as 'youtube' | 'url',
video_url: '',
youtube_video_id: '',
duration_minutes: '',
is_free: false,
};

function normalizeFaqs(faqs: AdminLmsCourseDetail['faqs']): { question: string; answer: string }[] {
  if (!Array.isArray(faqs)) return [];
  return faqs.map((f) => {
    if (typeof f === 'string') return { question: f, answer: '' };
    return { question: f?.question ?? '', answer: f?.answer ?? '' };
  });
}

function toWizardValues(detail: AdminLmsCourseDetail): CourseWizardValues {
  return {
    type: detail.type,
    title: detail.title,
    short_description: detail.short_description ?? '',
    description: detail.description ?? '',
    category_id: String(detail.category?.id ?? detail.category_id ?? ''),
    level: detail.level ?? 'beginner',
    language: detail.language ?? '',
    status: (detail.status as CourseWizardValues['status']) ?? 'draft',
    publish_date: detail.publish_date ?? '',
    enable_drip_content: detail.enable_drip_content ?? false,
    outcomes: Array.isArray(detail.outcomes) ? detail.outcomes : [],
    requirements: Array.isArray(detail.requirements) ? detail.requirements : [],
    faqs: normalizeFaqs(detail.faqs),
    is_free: detail.is_free ?? false,
    price: rupees(detail.price),
    discount_flag: Boolean(detail.discount_flag) || Boolean(detail.discounted_price && detail.discounted_price > 0),
    discounted_price: rupees(detail.discounted_price),
    expiry_days: detail.expiry_days?.toString() ?? '',
    thumbnail_url: detail.thumbnail_url ?? '',
    overview_video_url: detail.overview_video_url ?? '',
    meta_title: detail.meta_title ?? '',
    meta_description: detail.meta_description ?? '',
    meta_keywords: detail.meta_keywords ?? '',
    is_featured: detail.is_featured ?? false,
    is_top_course: detail.is_top_course ?? false,
  };
}

function buildCourseInput(v: CourseWizardValues): AdminCourseInput {
  const pricePaise = Math.round(Number(v.price) || 0) * 100;
  const discountedPaise = Math.round(Number(v.discounted_price) || 0) * 100;
  return {
    type: v.type,
    title: v.title,
    short_description: v.short_description,
    description: v.description,
    category_id: v.category_id ? Number(v.category_id) : null,
    level: v.level,
    language: v.language,
    is_free: v.is_free,
    price: v.is_free ? 0 : pricePaise,
    discount_flag: !v.is_free && v.discount_flag && discountedPaise > 0,
    discounted_price: !v.is_free && v.discount_flag && discountedPaise > 0 ? discountedPaise : null,
    status: v.status,
    publish_date: v.publish_date || null,
    thumbnail_url: v.thumbnail_url || null,
    overview_video_url: v.overview_video_url || null,
    outcomes: v.outcomes,
    requirements: v.requirements,
    faqs: v.faqs,
    enable_drip_content: v.enable_drip_content,
    expiry_days: v.expiry_days ? Number(v.expiry_days) : null,
    meta_title: v.meta_title || null,
    meta_description: v.meta_description || null,
    meta_keywords: v.meta_keywords || null,
    is_featured: v.is_featured,
    is_top_course: v.is_top_course,
  };
}

interface InstructorRow {
  teacher_id: number;
  name: string;
  revenue_share_percent: string;
}

function initInstructors(detail: AdminLmsCourseDetail): InstructorRow[] {
  return (detail.instructors ?? []).map((i) => ({
    teacher_id: i.teacher_id,
    name: i.name ?? 'Instructor',
    revenue_share_percent: i.revenue_share_percent != null ? String(i.revenue_share_percent) : '',
  }));
}

export default function AdminLmsEditCoursePage() {
  const router = useRouter();
  const params = useParams();
  const id = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const { isAuthenticated } = useAdminAuth();

  const [course, setCourse] = useState<AdminLmsCourseDetail | null>(null);
  const [values, setValues] = useState<CourseWizardValues>(emptyCourseWizardValues);
  const [categories, setCategories] = useState<LmsCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'curriculum' | 'instructors'>('details');

  const [sections, setSections] = useState<LmsSection[]>([]);
  const [lessons, setLessons] = useState<AdminLesson[]>([]);
  const [curriculumLoading, setCurriculumLoading] = useState(true);
  const [curriculumError, setCurriculumError] = useState<ApiError | null>(null);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [savingSection, setSavingSection] = useState(false);
  const [editingSectionId, setEditingSectionId] = useState<number | null>(null);
  const [editingSectionTitle, setEditingSectionTitle] = useState('');
  const [lessonFormOpen, setLessonFormOpen] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<number | null>(null);
  const [savingLesson, setSavingLesson] = useState(false);
  const [lessonForm, setLessonForm] = useState(emptyLessonForm);

  const [instructors, setInstructors] = useState<InstructorRow[]>([]);
  const [approvedTeachers, setApprovedTeachers] = useState<AdminLmsTeacher[]>([]);
  const [instructorsLoading, setInstructorsLoading] = useState(true);
  const [instructorError, setInstructorError] = useState<ApiError | null>(null);
  const [instructorSaving, setInstructorSaving] = useState(false);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) return;
    adminLmsApi
      .adminGetCourse(id)
      .then((detail) => {
        if (!active) return;
        setCourse(detail);
        setValues(toWizardValues(detail));
        setInstructors(initInstructors(detail));
      })
      .catch((err) => {
        if (active) {
          setError(err as ApiError);
          toast.error((err as ApiError).message || 'Failed to load course');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated, id]);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) return;
    adminLmsApi
      .adminCategories()
      .then((res) => {
        if (active) setCategories(res);
      })
      .catch(() => {
        if (active) toast.error('Failed to load categories');
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) return;
    adminLmsApi
      .adminTeachers({ status: 'approved' })
      .then((res) => {
        if (active) setApprovedTeachers(res.data);
      })
      .catch(() => {
        if (active) toast.error('Failed to load instructors');
      })
      .finally(() => {
        if (active) setInstructorsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const loadCurriculum = useCallback(async () => {
    if (!id) return;
    setCurriculumLoading(true);
    setCurriculumError(null);
    try {
      const [secs, less] = await Promise.all([
        adminLmsApi.adminCourseSections(id),
        adminLmsApi.adminCourseLessons(id),
      ]);
      setSections(secs ?? []);
      setLessons(less ?? []);
    } catch (err) {
      setCurriculumError(err as ApiError);
    } finally {
      setCurriculumLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!isAuthenticated || !course) return;
    void loadCurriculum();
  }, [isAuthenticated, course, loadCurriculum]);

  if (loading && !course) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Edit Course</h1>
          <p className="mt-1 text-sm text-gray-600">Loading course details…</p>
        </div>
        <LoadingBlock label="Loading course…" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Edit Course</h1>
          <p className="mt-1 text-sm text-gray-600">Could not load this course.</p>
        </div>
        <ErrorNote error={error ?? { message: 'Course not found' }} />
        <Link href="/admin/lms/courses" className={btnSecondary}>
          <ArrowLeft className="h-4 w-4" /> Back to courses
        </Link>
      </div>
    );
  }

  const handleSubmit = async () => {
    setSaveError(null);
    setSaving(true);
    try {
      await adminLmsApi.adminUpdateCourse(id, buildCourseInput(values));
      toast.success('Course updated');
      router.push('/admin/lms/courses');
    } catch (err) {
      const apiError = err as ApiError;
      setSaveError(apiError?.message || 'Failed to update course');
      toast.error(apiError?.message || 'Failed to update course');
    } finally {
      setSaving(false);
    }
  };

  const toggleInstructor = (teacher: AdminLmsTeacher) => {
    setInstructors((prev) => {
      if (prev.some((i) => i.teacher_id === teacher.id)) {
        return prev.filter((i) => i.teacher_id !== teacher.id);
      }
      return [
        ...prev,
        {
          teacher_id: teacher.id,
          name: teacher.user?.name ?? 'Instructor',
          revenue_share_percent: '',
        },
      ];
    });
  };

  const updateInstructorShare = (teacherId: number, value: string) => {
    setInstructors((prev) =>
      prev.map((i) => (i.teacher_id === teacherId ? { ...i, revenue_share_percent: value } : i))
    );
  };

  const saveInstructors = async () => {
    setInstructorError(null);
    setInstructorSaving(true);
    try {
      const input = buildCourseInput(values);
      input.instructor_ids = instructors.map((i) => i.teacher_id);
      const shares: Record<number, number> = {};
      instructors.forEach((i) => {
        const share = Number(i.revenue_share_percent);
        if (!Number.isNaN(share)) shares[i.teacher_id] = share;
      });
      input.instructor_shares = shares;
      await adminLmsApi.adminUpdateCourse(id, input);
      const detail = await adminLmsApi.adminGetCourse(id);
      setCourse(detail);
      setValues(toWizardValues(detail));
      setInstructors(initInstructors(detail));
      toast.success('Instructors updated');
    } catch (err) {
      const apiError = err as ApiError;
      setInstructorError(apiError);
      toast.error(apiError?.message || 'Failed to update instructors');
    } finally {
      setInstructorSaving(false);
    }
  };

  const duplicateCourse = async () => {
    if (!window.confirm(`Duplicate "${course.title}"? A new draft copy will be created.`)) return;
    setDuplicating(true);
    try {
      const copy = await adminLmsApi.adminDuplicateCourse(id);
      toast.success('Course duplicated');
      router.push(`/admin/lms/courses/${copy.id}/edit`);
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to duplicate course');
    } finally {
      setDuplicating(false);
    }
  };

  // --- Curriculum handlers ---

  const addSection = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newSectionTitle.trim();
    if (!title) return;
    setSavingSection(true);
    try {
      await adminLmsApi.adminStoreSection(id, { title });
      setNewSectionTitle('');
      toast.success('Section added');
      await loadCurriculum();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to add section');
    } finally {
      setSavingSection(false);
    }
  };

  const saveSectionTitle = async (sectionId: number) => {
    const title = editingSectionTitle.trim();
    if (!title) return;
    setSavingSection(true);
    try {
      await adminLmsApi.adminUpdateSection(id, sectionId, { title });
      setEditingSectionId(null);
      setEditingSectionTitle('');
      toast.success('Section updated');
      await loadCurriculum();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to update section');
    } finally {
      setSavingSection(false);
    }
  };

  const deleteSection = async (section: LmsSection) => {
    if (!window.confirm(`Delete section "${section.title}" and its lessons?`)) return;
    try {
      await adminLmsApi.adminDestroySection(id, section.id);
      toast.success('Section deleted');
      await loadCurriculum();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to delete section');
    }
  };

  const setSectionInstructor = async (section: LmsSection, teacherId: string) => {
    try {
      await adminLmsApi.adminUpdateSection(id, section.id, {
        title: section.title,
        instructor_id: teacherId ? Number(teacherId) : null,
      });
      await loadCurriculum();
      toast.success('Section instructor updated');
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to update section instructor');
    }
  };

  const openAddLesson = (sectionId?: number) => {
    setEditingLessonId(null);
    setLessonForm({
      ...emptyLessonForm,
      section_id: String(sectionId ?? sections[0]?.id ?? ''),
    });
    setLessonFormOpen(true);
  };

  const startEditLesson = (lesson: AdminLesson) => {
    setEditingLessonId(lesson.id);
    setLessonForm({
      title: lesson.title ?? '',
      section_id: String(lesson.section_id ?? ''),
      video_type: lesson.video_type ?? 'youtube',
      video_url: lesson.video_url ?? '',
youtube_video_id: lesson.youtube_video_id ?? '',
duration_minutes: lesson.duration_seconds ? String(Math.round(lesson.duration_seconds / 60)) : '',
is_free: lesson.is_free,
    });
    setLessonFormOpen(true);
  };

  const closeLessonForm = () => {
    setLessonFormOpen(false);
    setEditingLessonId(null);
    setLessonForm({ ...emptyLessonForm });
  };

  const saveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = lessonForm.title.trim();
    const sectionId = Number(lessonForm.section_id);
    if (!title) return;
    if (!sectionId) {
      toast.error('Select a section first');
      return;
    }
    setSavingLesson(true);
    try {
      const payload = {
        title,
        section_id: sectionId,
        video_type: lessonForm.video_type,
        youtube_video_id: lessonForm.video_type === 'youtube' ? lessonForm.youtube_video_id : undefined,
        video_url: lessonForm.video_type === 'url' ? lessonForm.video_url : undefined,
        duration_seconds: lessonForm.duration_minutes
          ? Math.round(Number(lessonForm.duration_minutes) * 60)
          : undefined,
        is_free: lessonForm.is_free,
      };
      if (editingLessonId) {
        await adminLmsApi.adminUpdateLesson(id, editingLessonId, payload);
        toast.success('Lesson updated');
      } else {
        await adminLmsApi.adminStoreLesson(id, payload);
        toast.success('Lesson added');
      }
      closeLessonForm();
      await loadCurriculum();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to save lesson');
    } finally {
      setSavingLesson(false);
    }
  };

  const deleteLesson = async (lesson: AdminLesson) => {
    if (!window.confirm(`Delete lesson "${lesson.title}"?`)) return;
    try {
      await adminLmsApi.adminDestroyLesson(id, lesson.id);
      toast.success('Lesson deleted');
      closeLessonForm();
      await loadCurriculum();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to delete lesson');
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/admin/lms/courses"
          className="inline-flex items-center gap-1 text-sm font-medium text-teal-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" /> Back to courses
        </Link>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Edit Course</h1>
          <p className="mt-1 text-sm text-gray-600">{course.title}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={course.status ?? 'draft'} />
          <button type="button" onClick={duplicateCourse} disabled={duplicating} className={btnSecondary}>
            <Copy className="h-4 w-4" /> {duplicating ? 'Duplicating…' : 'Duplicate'}
          </button>
        </div>
      </div>

      <div className="border-b border-gray-200">
        <div className="flex gap-6" role="tablist" aria-label="Edit course sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'details'}
            onClick={() => setActiveTab('details')}
            className={`border-b-2 pb-2 text-sm font-medium transition-colors ${
              activeTab === 'details'
                ? 'border-teal-600 text-teal-600'
                : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
            }`}
          >
            Course Details
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'curriculum'}
            onClick={() => setActiveTab('curriculum')}
            className={`border-b-2 pb-2 text-sm font-medium transition-colors ${
              activeTab === 'curriculum'
                ? 'border-teal-600 text-teal-600'
                : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
            }`}
          >
            Curriculum
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'instructors'}
            onClick={() => setActiveTab('instructors')}
            className={`border-b-2 pb-2 text-sm font-medium transition-colors ${
              activeTab === 'instructors'
                ? 'border-teal-600 text-teal-600'
                : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
            }`}
          >
            Instructors
          </button>
        </div>
      </div>

      {activeTab === 'details' && (
        <div className="max-w-3xl">
          {categoriesLoading ? (
            <LoadingBlock label="Loading categories…" />
          ) : (
            <CourseWizard
              values={values}
              onChange={setValues}
              categories={categories}
              pricingLocked={false}
              upload={adminLmsApi.uploadImage}
              submitLabel="Update Course"
              onSubmit={handleSubmit}
              isSubmitting={saving}
              error={saveError}
            />
          )}
        </div>
      )}

      {activeTab === 'curriculum' && (
        <div className="max-w-3xl">
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-gray-900">Curriculum</h2>
              <p className="mt-0.5 text-sm text-gray-600">Organise this course into sections and lessons.</p>
            </div>
            <button
              type="button"
              className={btnSecondary}
              onClick={() => openAddLesson()}
              disabled={sections.length === 0}
            >
              <Plus className="h-4 w-4" /> Add lesson
            </button>
          </div>

          <ErrorNote error={curriculumError} />

          <form onSubmit={addSection} className="mb-4 flex flex-wrap items-end gap-2">
            <div className="min-w-[220px] flex-1">
              <label htmlFor="new-section" className={labelClass}>
                New section
              </label>
              <input
                id="new-section"
                type="text"
                value={newSectionTitle}
                onChange={(e) => setNewSectionTitle(e.target.value)}
                className={inputClass}
                placeholder="e.g. Introduction"
              />
            </div>
            <button type="submit" className={btnPrimary} disabled={!newSectionTitle.trim() || savingSection}>
              <Plus className="h-4 w-4" /> Add section
            </button>
          </form>

          {curriculumLoading ? (
            <LoadingBlock label="Loading curriculum…" />
          ) : sections.length === 0 ? (
            <p className="text-sm text-gray-500">No sections yet. Add one to start building the curriculum.</p>
          ) : (
            <div className="space-y-4">
              {sections.map((section) => {
                const sectionLessons = lessons.filter((l) => l.section_id === section.id);
                return (
                  <div key={section.id} className="rounded-lg border border-gray-200">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-gray-50 px-3 py-2">
                      {editingSectionId === section.id ? (
                        <div className="flex flex-1 flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={editingSectionTitle}
                            onChange={(e) => setEditingSectionTitle(e.target.value)}
                            className={`${inputClass} flex-1`}
                            aria-label="Section title"
                          />
                          <button
                            type="button"
                            className={btnPrimary}
                            onClick={() => saveSectionTitle(section.id)}
                            disabled={!editingSectionTitle.trim() || savingSection}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className={btnSecondary}
                            onClick={() => {
                              setEditingSectionId(null);
                              setEditingSectionTitle('');
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <h3 className="text-sm font-semibold text-gray-900">{section.title}</h3>
                          <div className="flex flex-wrap items-center gap-2">
                            {instructors.length > 0 && (
                              <select
                                value={section.instructor_id != null ? String(section.instructor_id) : ''}
                                onChange={(e) => setSectionInstructor(section, e.target.value)}
                                className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs text-gray-700 focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                                aria-label={`Instructor for section ${section.title}`}
                              >
                                <option value="">No specific instructor</option>
                                {instructors.map((inst) => (
                                  <option key={inst.teacher_id} value={String(inst.teacher_id)}>
                                    {inst.name}
                                  </option>
                                ))}
                              </select>
                            )}
                            <span className="mr-1 text-xs text-gray-500">
                              {sectionLessons.length} {sectionLessons.length === 1 ? 'lesson' : 'lessons'}
                            </span>
                            <button
                              type="button"
                              aria-label={`Rename section ${section.title}`}
                              onClick={() => {
                                setEditingSectionId(section.id);
                                setEditingSectionTitle(section.title);
                              }}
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
                            <button
                              type="button"
                              aria-label={`Add lesson to ${section.title}`}
                              onClick={() => openAddLesson(section.id)}
                              className="rounded p-1 text-teal-600 hover:bg-teal-50"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    {sectionLessons.length === 0 ? (
                      <p className="px-3 py-3 text-sm text-gray-500">No lessons in this section yet.</p>
                    ) : (
                      <ul className="divide-y divide-gray-100">
                        {sectionLessons.map((lesson) => (
                          <li key={lesson.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                            <div className="flex min-w-0 flex-wrap items-center gap-2">
                              <span className="truncate text-sm font-medium text-gray-900">{lesson.title}</span>
                              {lesson.is_free && (
                                <span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-700">
                                  Free
                                </span>
                              )}
                              <span className="truncate text-xs text-gray-500">
                                {lesson.video_type === 'youtube' ? 'YouTube' : 'URL'}
                                {lesson.video_type === 'youtube' && lesson.youtube_video_id
                                  ? ` · ${lesson.youtube_video_id}`
                                  : ''}
                                {lesson.video_type === 'url' && lesson.video_url ? ` · ${lesson.video_url}` : ''}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <span>{durationLabel(lesson.duration_seconds)}</span>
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
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
      )}

      {activeTab === 'instructors' && (
        <div className="max-w-3xl">
          <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-gray-900">Instructors & revenue split</h2>
              <p className="mt-0.5 text-sm text-gray-600">
                Assign approved instructors to this course and set each one&apos;s revenue share.
              </p>
            </div>

            <div className="mb-4 grid gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Requested revenue % (teacher proposal)
                </p>
                <p className="mt-1 text-lg font-semibold text-gray-900">
                  {course.requested_revenue_percent != null ? `${course.requested_revenue_percent}%` : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Approved revenue % (final)
                </p>
                <p className="mt-1 text-lg font-semibold text-gray-900">
                  {course.revenue_percent != null ? `${course.revenue_percent}%` : '—'}
                </p>
              </div>
              <p className="text-xs text-gray-500 sm:col-span-2">
                The teacher proposes a revenue % when submitting a course. Admin decides the final % on approval.
                Additional instructors each get their own revenue share below.
              </p>
            </div>

            {instructorsLoading ? (
              <LoadingBlock label="Loading instructors…" />
            ) : (
              <>
                <ErrorNote error={instructorError} />
                <h3 className="mb-2 text-sm font-semibold text-gray-900">Approved instructors</h3>
                {approvedTeachers.length === 0 ? (
                  <p className="text-sm text-gray-500">No approved instructors available.</p>
                ) : (
                  <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
                    {approvedTeachers.map((teacher) => {
                      const assigned = instructors.some((i) => i.teacher_id === teacher.id);
                      const row = instructors.find((i) => i.teacher_id === teacher.id);
                      return (
                        <li key={teacher.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2">
                          <label className="flex min-w-0 items-center gap-2 text-sm text-gray-700">
                            <input
                              type="checkbox"
                              checked={assigned}
                              onChange={() => toggleInstructor(teacher)}
                              className="h-4 w-4 rounded accent-teal-600"
                            />
                            <span className="truncate font-medium text-gray-900">
                              {teacher.user?.name ?? 'Instructor'}
                            </span>
                          </label>
                          {assigned && (
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="1"
                                value={row?.revenue_share_percent ?? ''}
                                onChange={(e) => updateInstructorShare(teacher.id, e.target.value)}
                                className="w-24 rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                                placeholder="Share %"
                                aria-label={`Revenue share % for ${teacher.user?.name ?? 'instructor'}`}
                              />
                              <span className="text-sm text-gray-500">%</span>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                <div className="mt-4 flex justify-end">
                  <button type="button" onClick={saveInstructors} disabled={instructorSaving} className={btnPrimary}>
                    {instructorSaving ? 'Saving…' : 'Save instructors'}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {lessonFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-gray-200 bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900">
                {editingLessonId ? 'Edit lesson' : 'Add lesson'}
              </h2>
              <button
                type="button"
                onClick={closeLessonForm}
                aria-label="Close"
                className="rounded p-1 text-gray-500 hover:bg-gray-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={saveLesson} className="space-y-4">
              <div>
                <label htmlFor="lesson-title" className={labelClass}>
                  Title
                </label>
                <input
                  id="lesson-title"
                  type="text"
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm((f) => ({ ...f, title: e.target.value }))}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label htmlFor="lesson-section" className={labelClass}>
                  Section
                </label>
                <select
                  id="lesson-section"
                  value={lessonForm.section_id}
                  onChange={(e) => setLessonForm((f) => ({ ...f, section_id: e.target.value }))}
                  className={inputClass}
                  required
                >
                  <option value="">Select a section</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="lesson-video-type" className={labelClass}>
                  Video type
                </label>
                <select
                  id="lesson-video-type"
                  value={lessonForm.video_type}
                  onChange={(e) =>
                    setLessonForm((f) => ({ ...f, video_type: e.target.value as 'youtube' | 'url' }))
                  }
                  className={inputClass}
                >
                  <option value="youtube">YouTube</option>
                  <option value="url">Direct URL</option>
                </select>
              </div>

              {lessonForm.video_type === 'youtube' ? (
                <div>
                  <label htmlFor="lesson-youtube-id" className={labelClass}>
                    YouTube video ID
                  </label>
                  <input
                    id="lesson-youtube-id"
                    type="text"
                    value={lessonForm.youtube_video_id}
                    onChange={(e) => setLessonForm((f) => ({ ...f, youtube_video_id: e.target.value }))}
                    className={inputClass}
                    placeholder="dQw4w9WgXcQ"
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="lesson-video-url" className={labelClass}>
                    Video URL
                  </label>
                  <input
                    id="lesson-video-url"
                    type="url"
                    value={lessonForm.video_url}
                    onChange={(e) => setLessonForm((f) => ({ ...f, video_url: e.target.value }))}
                    className={inputClass}
                    placeholder="https://…"
                  />
                </div>
              )}

              <div>
                <label htmlFor="lesson-duration" className={labelClass}>
                  Duration (minutes)
                </label>
                <input
                  id="lesson-duration"
                  type="number"
                  min={0}
                  step={0.5}
                  value={lessonForm.duration_minutes}
                  onChange={(e) => setLessonForm((f) => ({ ...f, duration_minutes: e.target.value }))}
                  className={inputClass}
                  placeholder="e.g. 12.5"
                />
                <p className="mt-1 text-xs text-gray-500">Optional. e.g. 12.5 = 12 minutes 30 seconds.</p>
              </div>

              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={lessonForm.is_free}
                  onChange={(e) => setLessonForm((f) => ({ ...f, is_free: e.target.checked }))}
                  className="h-4 w-4 rounded accent-teal-600"
                />
                Free preview lesson
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  {editingLessonId && (
                    <button
                      type="button"
                      className={btnDanger}
                      disabled={savingLesson}
                      onClick={() => {
                        const lesson = lessons.find((l) => l.id === editingLessonId);
                        if (lesson) void deleteLesson(lesson);
                      }}
                    >
                      <Trash2 className="h-4 w-4" /> Delete
                    </button>
                  )}
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" className={btnSecondary} onClick={closeLessonForm}>
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={btnPrimary}
                    disabled={savingLesson || !lessonForm.title.trim() || !lessonForm.section_id}
                  >
                    {editingLessonId ? 'Save lesson' : 'Add lesson'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
