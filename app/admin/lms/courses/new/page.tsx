'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { adminLmsApi } from '@/services/lms';
import type { AdminCourseInput, ApiError, LmsCategory, LmsCourseLevel } from '@/types/lms';
import { LoadingBlock } from '@/app/teacher/_shared';
import CourseWizard, { emptyCourseWizardValues } from '../_CourseWizard';
import type { CourseWizardValues } from '../_CourseWizard';

type NewCourseTab = 'details' | 'curriculum' | 'instructors';

export default function AdminLmsNewCoursePage() {
  const router = useRouter();
  const { isAuthenticated } = useAdminAuth();
  const [activeTab, setActiveTab] = useState<NewCourseTab>('details');
  const [values, setValues] = useState<CourseWizardValues>(emptyCourseWizardValues);
  const [categories, setCategories] = useState<LmsCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [saving, setSaving] = useState(false);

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

  const handleSubmit = async () => {
    setError(null);
    setSaving(true);
    try {
      const input: AdminCourseInput = {
        type: values.type,
        title: values.title,
        short_description: values.short_description,
        description: values.description,
        category_id: values.category_id ? Number(values.category_id) : null,
        level: values.level as LmsCourseLevel,
        language: values.language,
        is_free: values.is_free,
        price: Math.round(Number(values.price) || 0) * 100,
        discount_flag: values.discount_flag,
        discounted_price: values.discount_flag
          ? Math.round(Number(values.discounted_price) || 0) * 100
          : null,
        status: values.status as AdminCourseInput['status'],
        publish_date: values.publish_date || null,
        thumbnail_url: values.thumbnail_url || null,
        overview_video_url: values.overview_video_url || null,
        meta_title: values.meta_title || null,
        meta_description: values.meta_description || null,
        meta_keywords: values.meta_keywords || null,
        enable_drip_content: values.enable_drip_content,
        is_featured: values.is_featured,
        is_top_course: values.is_top_course,
        expiry_days: values.expiry_days ? Number(values.expiry_days) : null,
        outcomes: values.outcomes.map((o) => o.trim()).filter((o) => o.length > 0),
        requirements: values.requirements.map((r) => r.trim()).filter((r) => r.length > 0),
        faqs: values.faqs
          .filter((f) => f.question.trim().length > 0)
          .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() })),
      };
      const course = await adminLmsApi.adminStoreCourse(input);
      toast.success('Course created — now add curriculum & instructors');
      router.push(`/admin/lms/courses/${course.id}/edit`);
    } catch (err) {
      setError(err as ApiError);
      setSaving(false);
    }
  };

  const tabClass = (tab: NewCourseTab) =>
    `border-b-2 pb-2 text-sm font-medium transition-colors ${
      activeTab === tab
        ? 'border-teal-600 text-teal-600'
        : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
    }`;

  const placeholder = (label: string) => (
    <div className="max-w-3xl rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center shadow-sm">
      <p className="text-sm font-semibold text-gray-700">{label}</p>
      <p className="mt-1 text-sm text-gray-500">
        Save the course details first — then this tab becomes available on the course edit page.
      </p>
      <button
        type="button"
        onClick={() => setActiveTab('details')}
        className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
      >
        Back to Course Details
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Add Course</h1>
        <p className="mt-1 text-sm text-gray-600">Create a new course for the catalog.</p>
      </div>

      <div className="border-b border-gray-200">
        <div className="flex gap-6" role="tablist" aria-label="Edit course sections">
          <button type="button" role="tab" aria-selected={activeTab === 'details'} onClick={() => setActiveTab('details')} className={tabClass('details')}>
            Course Details
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'curriculum'} onClick={() => setActiveTab('curriculum')} className={tabClass('curriculum')}>
            Curriculum
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'instructors'} onClick={() => setActiveTab('instructors')} className={tabClass('instructors')}>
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
              upload={adminLmsApi.uploadImage}
              submitLabel="Create Course"
              onSubmit={handleSubmit}
              isSubmitting={saving}
              error={error}
            />
          )}
        </div>
      )}

      {activeTab === 'curriculum' && placeholder('Curriculum is added after the course is created')}
      {activeTab === 'instructors' && placeholder('Instructors are assigned after the course is created')}
    </div>
  );
}