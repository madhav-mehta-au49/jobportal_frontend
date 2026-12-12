'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import TeacherLayout from '@/components/lms/TeacherLayout';
import { teacherApi, catalogApi } from '@/services/lms';
import type { ApiError, LmsCategory, LmsTeacherCourseInput } from '@/types/lms';
import { LoadingBlock } from '../../_shared';
import CourseWizard, { emptyCourseWizardValues } from '@/app/admin/lms/courses/_CourseWizard';
import type { CourseWizardValues } from '@/app/admin/lms/courses/_CourseWizard';

type NewCourseTab = 'details' | 'curriculum';

export default function NewCoursePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<NewCourseTab>('details');
  const [values, setValues] = useState<CourseWizardValues>(emptyCourseWizardValues);
  const [categories, setCategories] = useState<LmsCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    catalogApi
      .getCategories()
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
  }, []);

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
      discounted_price:
        !values.is_free && values.discount_flag && discountedPaise > 0 ? discountedPaise : undefined,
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

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const course = await teacherApi.createCourse(toInput());
      if (values.status === 'pending') {
        await teacherApi.updateCourse(course.id, { status: 'pending' });
        toast.success('Course created and submitted for review');
      } else {
        toast.success('Course created — now build the curriculum');
      }
      router.push(`/teacher/courses/${course.id}/curriculum`);
    } catch (err) {
      setError(err as ApiError);
      setSubmitting(false);
    }
  };

  const tabClass = (tab: NewCourseTab) =>
    `border-b-2 pb-2 text-sm font-medium transition-colors ${
      activeTab === tab
        ? 'border-teal-600 text-teal-600'
        : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
    }`;

  return (
    <TeacherLayout title="New Course" subtitle="Create a draft course, then build its curriculum">
      <div className="max-w-3xl">
        <div className="mb-6 border-b border-gray-200">
          <div className="flex gap-6" role="tablist" aria-label="Course sections">
            <button type="button" role="tab" aria-selected={activeTab === 'details'} onClick={() => setActiveTab('details')} className={tabClass('details')}>
              Course Details
            </button>
            <button type="button" role="tab" aria-selected={activeTab === 'curriculum'} onClick={() => setActiveTab('curriculum')} className={tabClass('curriculum')}>
              Curriculum
            </button>
          </div>
        </div>

        {activeTab === 'details' && (
          <div>
            {categoriesLoading ? (
              <LoadingBlock label="Loading categories…" />
            ) : (
              <CourseWizard
                values={values}
                onChange={setValues}
                categories={categories}
                upload={teacherApi.uploadImage}
                statusOptions={['draft', 'pending']}
                submitLabel="Create Course"
                onSubmit={handleSubmit}
                isSubmitting={submitting}
                error={error}
              />
            )}
          </div>
        )}

        {activeTab === 'curriculum' && (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center shadow-sm">
            <p className="text-sm font-semibold text-gray-700">Curriculum is added after the course is created</p>
            <p className="mt-1 text-sm text-gray-500">
              Fill in the course details first — you&apos;ll be taken to the curriculum builder after creating it.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('details')}
              className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Back to Course Details
            </button>
          </div>
        )}
      </div>
    </TeacherLayout>
  );
}