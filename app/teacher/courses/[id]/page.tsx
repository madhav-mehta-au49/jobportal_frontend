'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { ListOrdered, Radio, BarChart3, Users, Send, Archive } from 'lucide-react';
import TeacherLayout from '@/components/lms/TeacherLayout';
import { useParams } from 'next/navigation';
import { useTeacherCourse } from '@/hooks/useTeacherCourses';
import { teacherApi, catalogApi, formatPrice } from '@/services/lms';
import type { ApiError, LmsCategory, LmsTeacherCourse, LmsTeacherCourseInput, LmsCourseLevel } from '@/types/lms';
import { ErrorNote, StatusBadge, btnPrimary, btnSecondary, btnDanger, LoadingBlock } from '../../_shared';
import CourseWizard from '@/app/admin/lms/courses/_CourseWizard';
import type { CourseWizardValues } from '@/app/admin/lms/courses/_CourseWizard';

const rupees = (paise: number | null | undefined) =>
  paise == null || paise <= 0 ? '' : String(Math.round(paise / 100));

const toWizardValues = (course: LmsTeacherCourse): CourseWizardValues => ({
  type: course.type,
  title: course.title,
  short_description: course.short_description ?? '',
  description: course.description ?? '',
  category_id: course.category_id != null ? String(course.category_id) : '',
  level: course.level as LmsCourseLevel,
  language: course.language ?? '',
  status: (course.status as CourseWizardValues['status']) ?? 'draft',
  publish_date: course.publish_date ?? '',
  enable_drip_content: course.enable_drip_content ?? false,
  outcomes: course.outcomes ?? [],
  requirements: course.requirements ?? [],
  faqs: course.faqs ?? [],
  is_free: course.is_free,
  price: rupees(course.price),
  discount_flag: course.discount_flag ?? Boolean(course.discounted_price && course.discounted_price > 0),
  discounted_price: rupees(course.discounted_price),
  expiry_days: course.expiry_days != null ? String(course.expiry_days) : '',
  thumbnail_url: course.thumbnail_url ?? '',
  overview_video_url: course.overview_video_url ?? '',
  meta_title: course.meta_title ?? '',
  meta_description: course.meta_description ?? '',
  meta_keywords: course.meta_keywords ?? '',
  is_featured: course.is_featured,
  is_top_course: course.is_top_course ?? false,
  requested_revenue_percent:
    course.requested_revenue_percent != null ? String(course.requested_revenue_percent) : '',
});

export default function EditCoursePage() {
  const params = useParams();
  const id = Number(Array.isArray(params.id) ? params.id[0] : params.id);
  const { course, loading, error, refetch } = useTeacherCourse(id);

  const [values, setValues] = useState<CourseWizardValues>(() =>
    course ? toWizardValues(course) : ({} as CourseWizardValues),
  );
  const [categories, setCategories] = useState<LmsCategory[]>([]);
  const [saveError, setSaveError] = useState<ApiError | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (course) setValues(toWizardValues(course));
  }, [course]);

  useEffect(() => {
    let active = true;
    catalogApi
      .getCategories()
      .then((res) => {
        if (active) setCategories(res);
      })
      .catch(() => {
        /* categories are optional in the form */
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading && !course) {
    return (
      <TeacherLayout title="Edit Course">
        <LoadingBlock label="Loading course…" />
      </TeacherLayout>
    );
  }

  if (!course) {
    return (
      <TeacherLayout title="Edit Course">
        <ErrorNote error={error ?? { message: 'Course not found' }} />
      </TeacherLayout>
    );
  }

  const pricingLocked = course.status === 'approved';
  const effective =
    course.is_free ? 0 : course.discounted_price && course.discounted_price > 0 ? course.discounted_price : course.price;

  const toInput = (): LmsTeacherCourseInput => {
    const pricePaise = Math.round(Number(values.price) || 0) * 100;
    const discountedPaise = Math.round(Number(values.discounted_price) || 0) * 100;
    return {
      type: values.type,
      title: values.title,
      short_description: values.short_description,
      description: values.description,
      category_id: values.category_id ? Number(values.category_id) : null,
      level: values.level,
      language: values.language,
      is_free: values.is_free,
      price: values.is_free ? 0 : pricePaise,
      discount_flag: !values.is_free && values.discount_flag && discountedPaise > 0,
      discounted_price: !values.is_free && values.discount_flag && discountedPaise > 0 ? discountedPaise : undefined,
      requested_revenue_percent:
        values.requested_revenue_percent.trim() === ''
          ? undefined
          : Math.min(100, Math.max(0, Number(values.requested_revenue_percent))),
      thumbnail_url: values.thumbnail_url.trim() || undefined,
      overview_video_url: values.overview_video_url.trim() || undefined,
      expiry_days: values.expiry_days ? Number(values.expiry_days) : undefined,
      publish_date: values.publish_date || undefined,
      enable_drip_content: values.enable_drip_content,
      outcomes: values.outcomes.map((o) => o.trim()).filter((o) => o.length > 0),
      requirements: values.requirements.map((r) => r.trim()).filter((r) => r.length > 0),
      faqs: values.faqs
        .filter((f) => f.question.trim().length > 0)
        .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() })),
      meta_title: values.meta_title.trim() || undefined,
      meta_description: values.meta_description.trim() || undefined,
      meta_keywords: values.meta_keywords.trim() || undefined,
    };
  };

  const handleSave = async () => {
    setSaveError(null);
    setSaving(true);
    try {
      await teacherApi.updateCourse(id, toInput());
      toast.success('Course saved');
      refetch();
    } catch (err) {
      const apiError = err as ApiError;
      setSaveError(apiError);
      toast.error(apiError?.message || 'Failed to save course');
    } finally {
      setSaving(false);
    }
  };

  const submitForReview = async () => {
    if (!window.confirm('Submit this course for review?')) return;
    try {
      await teacherApi.updateCourse(id, { status: 'pending' });
      toast.success('Submitted for review');
      refetch();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to submit course');
    }
  };

  const archiveCourse = async () => {
    if (!window.confirm('Archive this course? It will no longer be available to students.')) return;
    try {
      await teacherApi.updateCourse(id, { status: 'archived' } as unknown as LmsTeacherCourseInput);
      toast.success('Course archived');
      refetch();
    } catch (err) {
      toast.error((err as ApiError).message || 'Failed to archive course');
    }
  };

  return (
    <TeacherLayout title={course.title} subtitle="Course details, pricing and moderation status">
      <div className="space-y-8">
        {/* Status + moderation */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-gray-700">Status</span>
              <StatusBadge status={course.status} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(course.status === 'draft' || course.status === 'rejected') && (
                <button type="button" onClick={submitForReview} className={btnPrimary}>
                  <Send className="h-4 w-4" />
                  Submit for Review
                </button>
              )}
              {course.status === 'approved' && (
                <button type="button" onClick={archiveCourse} className={btnDanger}>
                  <Archive className="h-4 w-4" />
                  Archive
                </button>
              )}
            </div>
          </div>

          {course.status === 'rejected' && course.rejection_reason && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-medium text-red-700">Rejection reason</p>
              <p className="mt-1 text-sm text-red-600">{course.rejection_reason}</p>
            </div>
          )}

          <dl className="mt-5 grid gap-4 border-t border-gray-100 pt-5 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Price</dt>
              <dd className="mt-1 text-sm text-gray-900">{formatPrice(course.price)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Discounted</dt>
              <dd className="mt-1 text-sm text-gray-900">{formatPrice(course.discounted_price)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Effective</dt>
              <dd className="mt-1 text-sm font-semibold text-gray-900">{formatPrice(effective)}</dd>
            </div>
          </dl>
        </div>

        {/* Quick links */}
        <div className="flex flex-wrap gap-3">
          <Link href={`/teacher/courses/${id}/curriculum`} className={btnSecondary}>
            <ListOrdered className="h-4 w-4" />
            Curriculum
          </Link>
          <Link href={`/teacher/courses/${id}/live`} className={btnSecondary}>
            <Radio className="h-4 w-4" />
            Live / Batches
          </Link>
          <Link href={`/teacher/courses/${id}/analytics`} className={btnSecondary}>
            <BarChart3 className="h-4 w-4" />
            Analytics
          </Link>
          <Link href={`/teacher/courses/${id}/students`} className={btnSecondary}>
            <Users className="h-4 w-4" />
            Students
          </Link>
          <Link href={`/teacher/courses/${id}/quizzes`} className={btnSecondary}>
            Quizzes
          </Link>
        </div>

        {/* Course details (wizard) */}
        <div className="max-w-3xl">
          <CourseWizard
            values={values}
            onChange={setValues}
            categories={categories}
            pricingLocked={pricingLocked}
            disabled={pricingLocked}
            statusOptions={['draft', 'pending']}
            upload={teacherApi.uploadImage}
            submitLabel="Save Changes"
            onSubmit={handleSave}
            isSubmitting={saving}
            error={saveError}
          />
        </div>
      </div>
    </TeacherLayout>
  );
}