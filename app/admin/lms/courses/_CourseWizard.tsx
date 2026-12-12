'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import {
  btnDanger,
  btnPrimary,
  btnSecondary,
  ErrorNote,
  flattenCategories,
  inputClass,
  labelClass,
  StatusBadge,
} from '@/app/teacher/_shared';
import type { LmsCategory, LmsCourseLevel, LmsCourseType } from '@/types/lms';

export interface CourseWizardValues {
  type: LmsCourseType;
  title: string;
  short_description: string;
  description: string;
  category_id: string;
  level: LmsCourseLevel;
  language: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected' | 'archived';
  publish_date: string;
  enable_drip_content: boolean;
  outcomes: string[];
  requirements: string[];
  faqs: { question: string; answer: string }[];
  is_free: boolean;
  price: string;
  discount_flag: boolean;
  discounted_price: string;
  expiry_period?: 'lifetime' | 'limited';
  expiry_days: string;
  thumbnail_url: string;
  overview_video_url: string;
  meta_title: string;
  meta_description: string;
  meta_keywords: string;
  is_featured: boolean;
  is_top_course: boolean;
  requested_revenue_percent: string;
}

export const emptyCourseWizardValues: CourseWizardValues = {
  type: 'recorded',
  title: '',
  short_description: '',
  description: '',
  category_id: '',
  level: 'beginner',
  language: 'english',
  status: 'draft',
  publish_date: '',
  enable_drip_content: false,
  outcomes: [],
  requirements: [],
  faqs: [],
  is_free: false,
  price: '',
  discount_flag: false,
  discounted_price: '',
  expiry_period: 'lifetime',
  expiry_days: '',
  thumbnail_url: '',
  overview_video_url: '',
  meta_title: '',
  meta_description: '',
  meta_keywords: '',
  is_featured: false,
  is_top_course: false,
  requested_revenue_percent: '',
};

interface CourseWizardProps {
  values: CourseWizardValues;
  onChange: (values: CourseWizardValues) => void;
  categories: LmsCategory[];
  disabled?: boolean;
  pricingLocked?: boolean;
  statusOptions?: CourseWizardValues['status'][];
  upload?: (file: File) => Promise<string>;
  submitLabel?: string;
  onSubmit: () => void;
  isSubmitting?: boolean;
  error?: string | null;
}

const STEPS = ['Basic', 'Info', 'Pricing', 'Media', 'SEO', 'Finish'] as const;

const COURSE_TYPES: Array<{ value: LmsCourseType; label: string }> = [
  { value: 'recorded', label: 'Recorded' },
  { value: 'live', label: 'Live (scheduled batches)' },
  { value: 'stream', label: 'Stream (live broadcasts)' },
];

const LEVELS: LmsCourseLevel[] = ['beginner', 'intermediate', 'advanced', 'all'];

const STATUSES: CourseWizardValues['status'][] = ['draft', 'pending', 'approved', 'rejected', 'archived'];

export default function CourseWizard({
  values,
  onChange,
  categories,
  disabled = false,
  pricingLocked = false,
  statusOptions = STATUSES,
  upload,
  submitLabel = 'Submit Course',
  onSubmit,
  isSubmitting = false,
  error = null,
}: CourseWizardProps) {
  const [step, setStep] = useState(0);
  const [uploading, setUploading] = useState(false);

  const set = (patch: Partial<CourseWizardValues>) => onChange({ ...values, ...patch });
  const flatCategories = flattenCategories(categories);
  const pricingDisabled = disabled || pricingLocked;

  const categoryName = flatCategories.find((c) => String(c.id) === values.category_id)?.name ?? '';

  const setOutcome = (index: number, value: string) =>
    set({ outcomes: values.outcomes.map((o, i) => (i === index ? value : o)) });
  const addOutcome = () => set({ outcomes: [...values.outcomes, ''] });
  const removeOutcome = (index: number) => set({ outcomes: values.outcomes.filter((_, i) => i !== index) });

  const setRequirement = (index: number, value: string) =>
    set({ requirements: values.requirements.map((r, i) => (i === index ? value : r)) });
  const addRequirement = () => set({ requirements: [...values.requirements, ''] });
  const removeRequirement = (index: number) =>
    set({ requirements: values.requirements.filter((_, i) => i !== index) });

  const setFaqQuestion = (index: number, value: string) =>
    set({ faqs: values.faqs.map((f, i) => (i === index ? { ...f, question: value } : f)) });
  const setFaqAnswer = (index: number, value: string) =>
    set({ faqs: values.faqs.map((f, i) => (i === index ? { ...f, answer: value } : f)) });
  const addFaq = () => set({ faqs: [...values.faqs, { question: '', answer: '' }] });
  const removeFaq = (index: number) => set({ faqs: values.faqs.filter((_, i) => i !== index) });

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Client-side validation with a clear message (backend also enforces these).
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      toast.error(`Unsupported image type "${file.type || 'unknown'}". Use JPG, PNG, WebP or GIF.`);
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image too large. Maximum size is 5 MB.');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      if (!upload) {
        toast.error('Image upload is unavailable');
        return;
      }
      const url = await upload(file);
      set({ thumbnail_url: url });
      toast.success('Thumbnail uploaded');
    } catch (err) {
      const msg = (err as { message?: string })?.message || 'Failed to upload image';
      toast.error(msg);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const goBack = () => setStep((s) => Math.max(0, s - 1));
  const goNext = () => {
    if (step === 0 && !values.title.trim()) {
      toast.error('Title is required');
      return;
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const renderBasic = () => (
    <div className="space-y-6">
      <fieldset disabled={disabled}>
        <legend className={labelClass}>Course type</legend>
        <div className="space-y-2 rounded-lg border border-gray-200 p-4">
          {COURSE_TYPES.map((t) => (
            <label key={t.value} className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="radio"
                name="course-type"
                value={t.value}
                checked={values.type === t.value}
                onChange={(e) => set({ type: e.target.value as LmsCourseType })}
                className="h-4 w-4 accent-teal-600"
              />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="title" className={labelClass}>
          Title <span className="text-red-500">*</span>
        </label>
        <input
          id="title"
          type="text"
          value={values.title}
          onChange={(e) => set({ title: e.target.value })}
          disabled={disabled}
          className={inputClass}
          placeholder="e.g. Advanced React Patterns"
        />
      </div>

      <div>
        <label htmlFor="short_description" className={labelClass}>
          Short description
        </label>
        <input
          id="short_description"
          type="text"
          value={values.short_description}
          onChange={(e) => set({ short_description: e.target.value })}
          disabled={disabled}
          className={inputClass}
          placeholder="One-line summary shown in listings"
        />
      </div>

      <div>
        <label htmlFor="description" className={labelClass}>
          Description
        </label>
        <textarea
          id="description"
          value={values.description}
          onChange={(e) => set({ description: e.target.value })}
          rows={5}
          disabled={disabled}
          className={inputClass}
          placeholder="Full course description"
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="category_id" className={labelClass}>
            Category
          </label>
          <select
            id="category_id"
            value={values.category_id}
            onChange={(e) => set({ category_id: e.target.value })}
            disabled={disabled}
            className={inputClass}
          >
            <option value="">Select category…</option>
            {flatCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="level" className={labelClass}>
            Level
          </label>
          <select
            id="level"
            value={values.level}
            onChange={(e) => set({ level: e.target.value as LmsCourseLevel })}
            disabled={disabled}
            className={inputClass}
          >
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="language" className={labelClass}>
            Language
          </label>
          <input
            id="language"
            type="text"
            value={values.language}
            onChange={(e) => set({ language: e.target.value })}
            disabled={disabled}
            className={inputClass}
            placeholder="e.g. English, Hindi"
          />
        </div>

        <div>
          <label htmlFor="status" className={labelClass}>
            Status
          </label>
          <select
            id="status"
            value={values.status}
            onChange={(e) => set({ status: e.target.value as CourseWizardValues['status'] })}
            disabled={disabled}
            className={inputClass}
          >
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="publish_date" className={labelClass}>
            Publish date
          </label>
          <input
            id="publish_date"
            type="datetime-local"
            value={values.publish_date}
            onChange={(e) => set({ publish_date: e.target.value })}
            disabled={disabled}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="enable_drip_content" className="flex items-center gap-2 text-sm font-medium text-gray-700">
          <input
            id="enable_drip_content"
            type="checkbox"
            checked={values.enable_drip_content}
            onChange={(e) => set({ enable_drip_content: e.target.checked })}
            disabled={disabled}
            className="h-4 w-4 rounded accent-teal-600"
          />
          Enable drip content (release lessons over time)
        </label>
      </div>
    </div>
  );

  const renderListBlock = (
    heading: string,
    items: string[],
    placeholder: string,
    addLabel: string,
    onAdd: () => void,
    onRemove: (index: number) => void,
    onItemChange: (index: number, value: string) => void,
    emptyHint: string,
  ) => (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-gray-900">{heading}</h3>
        <button type="button" onClick={onAdd} disabled={disabled} className={btnSecondary + ' !px-3 !py-1.5 text-xs'}>
          {addLabel}
        </button>
      </div>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-gray-500">{emptyHint}</p>
      ) : (
        <div className="mt-2 space-y-2">
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="text"
                value={item}
                onChange={(e) => onItemChange(i, e.target.value)}
                disabled={disabled}
                className={inputClass}
                placeholder={placeholder}
              />
              <button
                type="button"
                onClick={() => onRemove(i)}
                disabled={disabled}
                className={btnDanger}
                aria-label={`Remove ${heading.toLowerCase()} ${i + 1}`}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderInfo = () => (
    <div className="space-y-8">
      {renderListBlock(
        'Outcomes',
        values.outcomes,
        'e.g. Build production-grade React apps',
        'Add outcome',
        addOutcome,
        removeOutcome,
        setOutcome,
        'No outcomes yet — add what students will learn.',
      )}
      {renderListBlock(
        'Requirements',
        values.requirements,
        'e.g. Basic knowledge of JavaScript',
        'Add requirement',
        addRequirement,
        removeRequirement,
        setRequirement,
        'No requirements yet — add prerequisites students should have.',
      )}

      <div>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-gray-900">FAQs</h3>
          <button type="button" onClick={addFaq} disabled={disabled} className={btnSecondary + ' !px-3 !py-1.5 text-xs'}>
            Add FAQ
          </button>
        </div>
        {values.faqs.length === 0 ? (
          <p className="mt-2 text-sm text-gray-500">No FAQs yet — add common student questions.</p>
        ) : (
          <div className="mt-2 space-y-4">
            {values.faqs.map((faq, i) => (
              <div key={i} className="space-y-3 rounded-lg border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">FAQ {i + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeFaq(i)}
                    disabled={disabled}
                    className={btnDanger}
                    aria-label={`Remove FAQ ${i + 1}`}
                  >
                    Remove
                  </button>
                </div>
                <div>
                  <label htmlFor={`faq-question-${i}`} className={labelClass}>
                    Question
                  </label>
                  <input
                    id={`faq-question-${i}`}
                    type="text"
                    value={faq.question}
                    onChange={(e) => setFaqQuestion(i, e.target.value)}
                    disabled={disabled}
                    className={inputClass}
                    placeholder="e.g. Do I need prior experience?"
                  />
                </div>
                <div>
                  <label htmlFor={`faq-answer-${i}`} className={labelClass}>
                    Answer
                  </label>
                  <textarea
                    id={`faq-answer-${i}`}
                    value={faq.answer}
                    onChange={(e) => setFaqAnswer(i, e.target.value)}
                    rows={3}
                    disabled={disabled}
                    className={inputClass}
                    placeholder="Answer shown to students"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderPricing = () => {
    const priceValue = Number(values.price);
    const discountedValue = Number(values.discounted_price);
    const discountPercent =
      values.discount_flag && priceValue > 0
        ? Math.max(0, Math.round((1 - discountedValue / priceValue) * 100))
        : 0;
    const expiryPeriod = values.expiry_period ?? (values.expiry_days ? 'limited' : 'lifetime');

    return (
      <div className="space-y-4">
        {pricingLocked && (
          <div className="rounded-md border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-medium text-amber-800">
              Pricing locked after approval — submit changes for re-review to modify pricing.
            </p>
          </div>
        )}

        <label
          htmlFor="is_free"
          className="flex items-center gap-2 text-sm font-medium text-gray-700"
        >
          <input
            id="is_free"
            type="checkbox"
            checked={values.is_free}
            onChange={(e) => set({ is_free: e.target.checked })}
            disabled={pricingDisabled}
            className="h-4 w-4 rounded accent-teal-600"
          />
          Check if this is a free course
        </label>

        <div>
          <label htmlFor="price" className={labelClass}>
            Course price (₹)
          </label>
          <input
            id="price"
            type="number"
            min="0"
            step="1"
            value={values.price}
            onChange={(e) => set({ price: e.target.value })}
            disabled={pricingDisabled || values.is_free}
            className={inputClass}
            placeholder="Enter course course price"
          />
        </div>

        <label
          htmlFor="discount_flag"
          className="flex items-center gap-2 text-sm font-medium text-gray-700"
        >
          <input
            id="discount_flag"
            type="checkbox"
            checked={values.discount_flag}
            onChange={(e) => set({ discount_flag: e.target.checked })}
            disabled={pricingDisabled || values.is_free}
            className="h-4 w-4 rounded accent-teal-600"
          />
          Check if this course has discount
        </label>

        <div>
          <label htmlFor="discounted_price" className={labelClass}>
            Discounted price (₹)
          </label>
          <input
            id="discounted_price"
            type="number"
            min="0"
            step="1"
            value={values.discounted_price}
            onChange={(e) => set({ discounted_price: e.target.value })}
            disabled={pricingDisabled || values.is_free || !values.discount_flag}
            className={inputClass}
            placeholder="Enter discounted price"
          />
        </div>

        <p className="text-sm text-gray-700">This course has {discountPercent}% Discount</p>

        <div>
          <label htmlFor="requested_revenue_percent" className={labelClass}>
            Requested revenue % (0–100)
          </label>
          <input
            id="requested_revenue_percent"
            type="number"
            min="0"
            max="100"
            step="1"
            value={values.requested_revenue_percent}
            onChange={(e) => set({ requested_revenue_percent: e.target.value })}
            className={inputClass}
            placeholder="e.g. 50"
          />
          <p className="mt-1 text-xs text-gray-500">
            The share of course revenue you propose to earn. Admin decides the final % on approval.
          </p>
        </div>

        <fieldset className="rounded-lg border border-gray-200 p-4" disabled={pricingDisabled || values.is_free}>
          <legend className={labelClass}>Expiry period</legend>
          <div className="mt-2 flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="radio"
                name="expiry_period"
                value="lifetime"
                checked={expiryPeriod === 'lifetime'}
                onChange={() => set({ expiry_period: 'lifetime', expiry_days: '' })}
                className="h-4 w-4 accent-teal-600"
              />
              Lifetime
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="radio"
                name="expiry_period"
                value="limited"
                checked={expiryPeriod === 'limited'}
                onChange={() => set({ expiry_period: 'limited' })}
                className="h-4 w-4 accent-teal-600"
              />
              Limited time
            </label>
          </div>

          {expiryPeriod === 'limited' && (
            <div className="mt-4 max-w-xs">
              <label htmlFor="expiry_days" className={labelClass}>
                Number of days
              </label>
              <input
                id="expiry_days"
                type="number"
                min="0"
                step="1"
                value={values.expiry_days}
                onChange={(e) => set({ expiry_days: e.target.value })}
                disabled={pricingDisabled || values.is_free}
                className={inputClass}
                placeholder="e.g. 365"
              />
            </div>
          )}
        </fieldset>
      </div>
    );
  };

  const renderMedia = () => (
    <div className="space-y-6">
      <div className="space-y-3">
        <span className={labelClass}>Thumbnail</span>
        {values.thumbnail_url && (
          <div className="relative h-40 w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={values.thumbnail_url}
              alt="Course thumbnail preview"
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
        )}
        <input
          type="file"
          accept="image/*"
          onChange={handleThumbnailUpload}
          disabled={disabled || uploading}
          className="block w-full text-sm text-gray-700 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-teal-600 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <p className="text-xs text-gray-500">
          Recommended: <span className="font-semibold text-gray-700">1280 × 720 px</span> (16:9) · JPG/PNG/WebP · max 5 MB. A 16:9
          landscape image looks best on course cards and the detail page.
        </p>
        {uploading && <p className="text-xs text-gray-500">Uploading thumbnail…</p>}
        {values.thumbnail_url && (
          <button type="button" onClick={() => set({ thumbnail_url: '' })} disabled={disabled} className={btnDanger}>
            Remove thumbnail
          </button>
        )}
      </div>

      <div>
        <label htmlFor="overview_video_url" className={labelClass}>
          Overview video URL
        </label>
        <input
          id="overview_video_url"
          type="url"
          value={values.overview_video_url}
          onChange={(e) => set({ overview_video_url: e.target.value })}
          disabled={disabled}
          className={inputClass}
          placeholder="https://youtube.com/watch?v=… or direct video URL"
        />
      </div>
    </div>
  );

  const renderSeo = () => (
    <div className="space-y-6">
      <div>
        <label htmlFor="meta_title" className={labelClass}>
          Meta title
        </label>
        <input
          id="meta_title"
          type="text"
          value={values.meta_title}
          onChange={(e) => set({ meta_title: e.target.value })}
          disabled={disabled}
          className={inputClass}
          placeholder="SEO title shown in search results"
        />
      </div>

      <div>
        <label htmlFor="meta_description" className={labelClass}>
          Meta description
        </label>
        <textarea
          id="meta_description"
          value={values.meta_description}
          onChange={(e) => set({ meta_description: e.target.value })}
          rows={4}
          disabled={disabled}
          className={inputClass}
          placeholder="Short SEO description for search snippets"
        />
      </div>

      <div>
        <label htmlFor="meta_keywords" className={labelClass}>
          Meta keywords
        </label>
        <input
          id="meta_keywords"
          type="text"
          value={values.meta_keywords}
          onChange={(e) => set({ meta_keywords: e.target.value })}
          disabled={disabled}
          className={inputClass}
          placeholder="Comma-separated keywords, e.g. react, javascript, frontend"
        />
      </div>
    </div>
  );

  const renderFinish = () => (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex items-center gap-3 rounded-lg border border-gray-200 p-4 text-sm font-medium text-gray-700">
          <input
            type="checkbox"
            checked={values.is_featured}
            onChange={(e) => set({ is_featured: e.target.checked })}
            disabled={disabled}
            className="h-4 w-4 rounded accent-teal-600"
          />
          Feature on catalog homepage
        </label>
        <label className="flex items-center gap-3 rounded-lg border border-gray-200 p-4 text-sm font-medium text-gray-700">
          <input
            type="checkbox"
            checked={values.is_top_course}
            onChange={(e) => set({ is_top_course: e.target.checked })}
            disabled={disabled}
            className="h-4 w-4 rounded accent-teal-600"
          />
          Mark as top course
        </label>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-gray-900">Summary</h3>
        <dl className="grid gap-4 rounded-lg border border-gray-200 bg-gray-50 p-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Title</dt>
            <dd className="mt-1 text-sm font-medium text-gray-900">{values.title || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Category</dt>
            <dd className="mt-1 text-sm text-gray-900">{categoryName || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Price</dt>
            <dd className="mt-1 text-sm text-gray-900">
              {values.is_free ? 'Free' : values.price ? `₹${values.price}` : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Status</dt>
            <dd className="mt-1">
              <StatusBadge status={values.status} />
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );

  const renderStep = () => {
    switch (step) {
      case 0:
        return renderBasic();
      case 1:
        return renderInfo();
      case 2:
        return renderPricing();
      case 3:
        return renderMedia();
      case 4:
        return renderSeo();
      default:
        return renderFinish();
    }
  };

  return (
    <div className="space-y-6">
      {/* Step indicator */}
      <ol className="flex flex-wrap items-center gap-y-2" aria-label="Course wizard steps">
        {STEPS.map((label, i) => (
          <li key={label} className="flex items-center">
            <button
              type="button"
              onClick={() => setStep(i)}
              disabled={disabled}
              aria-current={i === step ? 'step' : undefined}
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                i === step
                  ? 'bg-teal-600 text-white'
                  : i < step
                    ? 'bg-teal-50 text-teal-700 hover:bg-teal-100'
                    : 'bg-white text-gray-500 hover:bg-gray-50'
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                  i === step ? 'bg-white/20' : i < step ? 'bg-teal-600 text-white' : 'bg-gray-200 text-gray-600'
                }`}
              >
                {i + 1}
              </span>
              {label}
            </button>
            {i < STEPS.length - 1 && <span className="mx-1 text-gray-300">›</span>}
          </li>
        ))}
      </ol>

      {/* Step content */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">{renderStep()}</div>

      <ErrorNote error={error ? { message: error } : null} />

      {/* Navigation */}
      <div className="flex items-center justify-between border-t border-gray-100 pt-6">
        <button type="button" onClick={goBack} disabled={disabled || step === 0} className={btnSecondary}>
          ← Back
        </button>
        {step < STEPS.length - 1 ? (
          <button type="button" onClick={goNext} disabled={disabled} className={btnPrimary}>
            Next →
          </button>
        ) : (
          <button type="button" onClick={onSubmit} disabled={disabled || isSubmitting} className={btnPrimary}>
            {isSubmitting ? 'Saving…' : submitLabel}
          </button>
        )}
      </div>
    </div>
  );
}