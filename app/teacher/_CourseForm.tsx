'use client';

import React from 'react';
import { inputClass, labelClass, flattenCategories } from './_shared';
import type { LmsCategory, LmsCourseType } from '@/types/lms';

export interface CourseFormValues {
  type: LmsCourseType;
  title: string;
  short_description: string;
  description: string;
  category_id: number | null;
  level: string;
  language: string;
  price: string; // rupees, string input
  is_free: boolean;
  discount_flag: boolean;
  discounted_price: string; // rupees, string input
  requested_revenue_percent: string; // 0-100, string input
}

export const emptyCourseForm: CourseFormValues = {
  type: 'recorded',
  title: '',
  short_description: '',
  description: '',
  category_id: null,
  level: 'beginner',
  language: 'english',
  price: '',
  is_free: false,
  discount_flag: false,
  discounted_price: '',
  requested_revenue_percent: '',
};

interface CourseFormProps {
  values: CourseFormValues;
  onChange: (values: CourseFormValues) => void;
  categories: LmsCategory[];
  disabled?: boolean;
  pricingLocked?: boolean;
}

const courseTypes: Array<{ value: LmsCourseType; label: string }> = [
  { value: 'recorded', label: 'Recorded' },
  { value: 'live', label: 'Live (scheduled batches)' },
  { value: 'stream', label: 'Stream (live broadcasts)' },
];

const levels = ['beginner', 'intermediate', 'advanced', 'all'];

export const CourseForm: React.FC<CourseFormProps> = ({
  values,
  onChange,
  categories,
  disabled = false,
  pricingLocked = false,
}) => {
  const set = (patch: Partial<CourseFormValues>) => onChange({ ...values, ...patch });
  const flatCategories = flattenCategories(categories);

  return (
    <div className="space-y-6">
      <fieldset disabled={disabled}>
        <legend className={labelClass}>Course type</legend>
        <div className="space-y-2 rounded-lg border border-gray-200 p-4">
          {courseTypes.map((t) => (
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
          Title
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
            value={values.category_id ?? ''}
            onChange={(e) => set({ category_id: e.target.value ? Number(e.target.value) : null })}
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
            onChange={(e) => set({ level: e.target.value })}
            disabled={disabled}
            className={inputClass}
          >
            {levels.map((l) => (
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
      </div>

      {pricingLocked ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-medium text-amber-800">
            Pricing locked after approval — submit changes for re-review to modify pricing.
          </p>
        </div>
      ) : (
        <fieldset className="space-y-4 rounded-lg border border-gray-200 p-4">
          <legend className="px-1 text-sm font-medium text-gray-700">Pricing</legend>
          <div className="flex items-center gap-3">
            <input
              id="is_free"
              type="checkbox"
              checked={values.is_free}
              onChange={(e) => set({ is_free: e.target.checked })}
              className="h-4 w-4 rounded accent-teal-600"
            />
            <label htmlFor="is_free" className="text-sm text-gray-700">
              Free course
            </label>
          </div>

          {!values.is_free && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="price" className={labelClass}>
                  Price (₹)
                </label>
                <input
                  id="price"
                  type="number"
                  min="0"
                  step="1"
                  value={values.price}
                  onChange={(e) => set({ price: e.target.value })}
                  className={inputClass}
                  placeholder="999"
                />
              </div>
              <div>
                <label htmlFor="discount_flag" className="mb-1 flex items-center gap-2 text-sm font-medium text-gray-700">
                  <input
                    id="discount_flag"
                    type="checkbox"
                    checked={values.discount_flag}
                    onChange={(e) => set({ discount_flag: e.target.checked })}
                    className="h-4 w-4 rounded accent-teal-600"
                  />
                  Offer a discounted price
                </label>
                {values.discount_flag && (
                  <input
                    id="discounted_price"
                    type="number"
                    min="0"
                    step="1"
                    value={values.discounted_price}
                    onChange={(e) => set({ discounted_price: e.target.value })}
                    className={inputClass}
                    placeholder="699"
                  />
                )}
              </div>
            </div>
          )}
        </fieldset>
      )}

      <div>
        <label htmlFor="requested_revenue_percent" className={labelClass}>
          Requested revenue % <span className="text-gray-400">(0–100)</span>
        </label>
        <input
          id="requested_revenue_percent"
          type="number"
          min="0"
          max="100"
          step="1"
          value={values.requested_revenue_percent}
          onChange={(e) => set({ requested_revenue_percent: e.target.value })}
          disabled={disabled}
          className={inputClass}
          placeholder="e.g. 50"
        />
        <p className="mt-1 text-xs text-gray-500">
          The share of course revenue you propose to earn. Admin decides the final % on approval.
        </p>
      </div>
    </div>
  );
};
