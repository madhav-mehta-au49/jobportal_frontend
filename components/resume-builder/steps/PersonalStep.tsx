'use client';
import React, { useState } from 'react';
import { ResumeRichTextEditor } from '@/components/resume-builder/common/ResumeRichTextEditor';
import type { PersonalInfo } from '@/types/resume-builder';

interface PersonalStepProps {
  personalInfo: PersonalInfo | null;
  professionalSummary: string;
  onPersonalInfoChange: (data: PersonalInfo) => void;
  onSummaryChange: (html: string) => void;
}

export function PersonalStep({
  personalInfo,
  professionalSummary,
  onPersonalInfoChange,
  onSummaryChange,
}: PersonalStepProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateField = (field: keyof PersonalInfo, value: string): string => {
    switch (field) {
      case 'first_name':
        return !value.trim() ? 'First name is required' : '';
      case 'last_name':
        return !value.trim() ? 'Last name is required' : '';
      case 'email':
        return !value.trim()
          ? 'Email is required'
          : !/\S+@\S+\.\S+/.test(value)
            ? 'Invalid email format'
            : '';
      case 'phone':
        return !value.trim()
          ? 'Phone number is required'
          : !/^[+\d][\d\s\-()]{6,19}$/.test(value.trim())
            ? 'Invalid phone number'
            : '';
      case 'title':
        return !value.trim() ? 'Professional title is required' : '';
      default:
        return '';
    }
  };

  const update = (field: keyof PersonalInfo, value: string) => {
    const updated = {
      ...(personalInfo || {
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        location: '',
        linkedin: '',
        website: '',
        title: '',
      }),
      [field]: value,
    } as PersonalInfo;
    onPersonalInfoChange(updated);
    const error = validateField(field, value);
    setErrors((prev) => ({ ...prev, [field]: error }));
  };

  const handleBlur = (field: keyof PersonalInfo) => {
    const value = personalInfo?.[field] || '';
    const error = validateField(field, value as string);
    setErrors((prev) => ({ ...prev, [field]: error }));
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">Personal Information</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="first_name" className="block text-sm font-medium text-gray-700 mb-1">
            First Name *
          </label>
          <input
            id="first_name"
            type="text"
            value={personalInfo?.first_name || ''}
            onChange={(e) => update('first_name', e.target.value)}
            onBlur={() => handleBlur('first_name')}
            aria-required="true"
            aria-describedby={errors.first_name ? 'first_name_error' : undefined}
            className="w-full px-3 py-2 border border-gray-300 rounded-[var(--radius)] focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            placeholder="John"
          />
          {errors.first_name && (
            <p id="first_name_error" role="alert" className="text-sm text-red-500 mt-1">
              {errors.first_name}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="last_name" className="block text-sm font-medium text-gray-700 mb-1">
            Last Name *
          </label>
          <input
            id="last_name"
            type="text"
            value={personalInfo?.last_name || ''}
            onChange={(e) => update('last_name', e.target.value)}
            onBlur={() => handleBlur('last_name')}
            aria-required="true"
            aria-describedby={errors.last_name ? 'last_name_error' : undefined}
            className="w-full px-3 py-2 border border-gray-300 rounded-[var(--radius)] focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            placeholder="Doe"
          />
          {errors.last_name && (
            <p id="last_name_error" role="alert" className="text-sm text-red-500 mt-1">
              {errors.last_name}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
            Email *
          </label>
          <input
            id="email"
            type="email"
            value={personalInfo?.email || ''}
            onChange={(e) => update('email', e.target.value)}
            onBlur={() => handleBlur('email')}
            aria-required="true"
            aria-describedby={errors.email ? 'email_error' : undefined}
            className="w-full px-3 py-2 border border-gray-300 rounded-[var(--radius)] focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            placeholder="john@example.com"
          />
          {errors.email && (
            <p id="email_error" role="alert" className="text-sm text-red-500 mt-1">
              {errors.email}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
            Phone *
          </label>
          <input
            id="phone"
            type="tel"
            value={personalInfo?.phone || ''}
            onChange={(e) => update('phone', e.target.value)}
            onBlur={() => handleBlur('phone')}
            aria-required="true"
            aria-describedby={errors.phone ? 'phone_error' : undefined}
            className="w-full px-3 py-2 border border-gray-300 rounded-[var(--radius)] focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            placeholder="+1-555-0123"
          />
          {errors.phone && (
            <p id="phone_error" role="alert" className="text-sm text-red-500 mt-1">
              {errors.phone}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">
            Location
          </label>
          <input
            id="location"
            type="text"
            value={personalInfo?.location || ''}
            onChange={(e) => update('location', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-[var(--radius)] focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            placeholder="San Francisco, CA"
          />
        </div>
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
            Professional Title *
          </label>
          <input
            id="title"
            type="text"
            value={personalInfo?.title || ''}
            onChange={(e) => update('title', e.target.value)}
            onBlur={() => handleBlur('title')}
            aria-required="true"
            aria-describedby={errors.title ? 'title_error' : undefined}
            className="w-full px-3 py-2 border border-gray-300 rounded-[var(--radius)] focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            placeholder="Senior Software Engineer"
          />
          {errors.title && (
            <p id="title_error" role="alert" className="text-sm text-red-500 mt-1">
              {errors.title}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="linkedin" className="block text-sm font-medium text-gray-700 mb-1">
            LinkedIn URL
          </label>
          <input
            id="linkedin"
            type="url"
            value={personalInfo?.linkedin || ''}
            onChange={(e) => update('linkedin', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-[var(--radius)] focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            placeholder="https://linkedin.com/in/johndoe"
          />
        </div>
        <div>
          <label htmlFor="website" className="block text-sm font-medium text-gray-700 mb-1">
            Website
          </label>
          <input
            id="website"
            type="url"
            value={personalInfo?.website || ''}
            onChange={(e) => update('website', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-[var(--radius)] focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
            placeholder="https://johndoe.com"
          />
        </div>
      </div>

      <div>
        <label htmlFor="professional_summary" className="block text-sm font-medium text-gray-700 mb-1">
          Professional Summary
        </label>
        <p className="text-xs text-gray-500 mb-2">
          Write 2-3 sentences summarizing your background and career goals.
        </p>
        <ResumeRichTextEditor
          value={professionalSummary || ''}
          onChange={onSummaryChange}
          placeholder="Results-driven professional with X years of experience in..."
          height="300px"
          label=""
        />
      </div>
    </div>
  );
}
