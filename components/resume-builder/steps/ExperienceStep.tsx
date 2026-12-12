'use client';
import React, { useState } from 'react';
import { DynamicListForm } from '@/components/resume-builder/common/DynamicListForm';
import { ResumeRichTextEditor } from '@/components/resume-builder/common/ResumeRichTextEditor';
import type { Experience } from '@/types/resume-builder';

interface ExperienceStepProps {
  experiences: Experience[];
  onChange: (experiences: Experience[]) => void;
}

export function ExperienceStep({ experiences, onChange }: ExperienceStepProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateField = (field: string, value: string): string => {
    switch (field) {
      case 'title':
        return !value.trim() ? 'Job title is required' : '';
      case 'company':
        return !value.trim() ? 'Company is required' : '';
      default:
        return '';
    }
  };

  const handleBlur = (field: string, value: string, itemId?: string) => {
    const key = itemId ? `${itemId}_${field}` : field;
    const error = validateField(field, value);
    setErrors((prev) => ({ ...prev, [key]: error }));
  };

  const handleUpdate = (
    item: Experience,
    updatedItem: Experience,
    onUpdate: (item: Experience) => void
  ) => {
    onUpdate(updatedItem);
    // Clear errors on change
    const key = (field: string) => `${item.id}_${field}`;
    setErrors((prev) => ({
      ...prev,
      [key('title')]: '',
      [key('company')]: '',
    }));
  };

  const createExperience = (): Experience => ({
    id: `exp_${Date.now()}`,
    title: '',
    company: '',
    location: '',
    start_date: '',
    end_date: '',
    current: false,
    description: '',
  });

  return (
    <div>
      <h2 className="text-xl font-semibold text-gray-900 mb-1">Work Experience</h2>
      <p className="text-sm text-gray-500 mb-6">
        Add your relevant work history, internships, or projects.
      </p>

      <DynamicListForm
        items={experiences}
        onChange={onChange}
        createItem={createExperience}
        addButtonLabel="Add Experience"
        itemTitle={(item) => `${item.title || 'New Position'} at ${item.company || 'Company'}`}
        emptyState={{
          icon: <span className="text-4xl">💼</span>,
          title: 'No experience yet?',
          description:
            "That's OK. You can add internships, projects, or volunteer work.",
        }}
        renderItem={(item, index, { onUpdate, onRemove }) => (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={`experience_title_${index}`}
                  className="block text-xs font-medium text-gray-600 mb-1"
                >
                  Job Title *
                </label>
                <input
                  id={`experience_title_${index}`}
                  type="text"
                  value={item.title || ''}
                  onChange={(e) =>
                    handleUpdate(item, { ...item, title: e.target.value }, onUpdate)
                  }
                  onBlur={() => handleBlur('title', item.title || '', item.id)}
                  aria-required="true"
                  aria-describedby={
                    errors[`${item.id}_title`] ? `${item.id}_title_error` : undefined
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Senior Developer"
                />
                {errors[`${item.id}_title`] && (
                  <p
                    id={`${item.id}_title_error`}
                    role="alert"
                    className="text-xs text-red-500 mt-1"
                  >
                    {errors[`${item.id}_title`]}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor={`experience_company_${index}`}
                  className="block text-xs font-medium text-gray-600 mb-1"
                >
                  Company *
                </label>
                <input
                  id={`experience_company_${index}`}
                  type="text"
                  value={item.company || ''}
                  onChange={(e) =>
                    handleUpdate(item, { ...item, company: e.target.value }, onUpdate)
                  }
                  onBlur={() => handleBlur('company', item.company || '', item.id)}
                  aria-required="true"
                  aria-describedby={
                    errors[`${item.id}_company`] ? `${item.id}_company_error` : undefined
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Acme Corp"
                />
                {errors[`${item.id}_company`] && (
                  <p
                    id={`${item.id}_company_error`}
                    role="alert"
                    className="text-xs text-red-500 mt-1"
                  >
                    {errors[`${item.id}_company`]}
                  </p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor={`experience_location_${index}`}
                  className="block text-xs font-medium text-gray-600 mb-1"
                >
                  Location
                </label>
                <input
                  id={`experience_location_${index}`}
                  type="text"
                  value={item.location || ''}
                  onChange={(e) =>
                    handleUpdate(item, { ...item, location: e.target.value }, onUpdate)
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Remote / NYC"
                />
              </div>
              <div>
                <label
                  htmlFor={`experience_start_date_${index}`}
                  className="block text-xs font-medium text-gray-600 mb-1"
                >
                  Start Date
                </label>
                <input
                  id={`experience_start_date_${index}`}
                  type="text"
                  value={item.start_date || ''}
                  onChange={(e) =>
                    handleUpdate(item, { ...item, start_date: e.target.value }, onUpdate)
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="2020-01"
                />
              </div>
              <div>
                <label
                  htmlFor={`experience_end_date_${index}`}
                  className="block text-xs font-medium text-gray-600 mb-1"
                >
                  End Date
                </label>
                <input
                  id={`experience_end_date_${index}`}
                  type="text"
                  value={item.current ? '' : item.end_date || ''}
                  onChange={(e) =>
                    handleUpdate(item, { ...item, end_date: e.target.value }, onUpdate)
                  }
                  disabled={!!item.current}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:bg-gray-100"
                  placeholder="2024-12"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!item.current}
                onChange={(e) =>
                  handleUpdate(item, {
                    ...item,
                    current: e.target.checked,
                    end_date: e.target.checked ? '' : item.end_date,
                  }, onUpdate)
                }
                className="rounded border-gray-300 text-teal-600 focus:ring-teal-500"
              />
              <span className="text-gray-600">I currently work here</span>
            </label>
            <div>
              <label
                htmlFor={`experience_description_${index}`}
                className="block text-xs font-medium text-gray-600 mb-1"
              >
                Description
              </label>
              <ResumeRichTextEditor
                value={item.description || ''}
                onChange={(val) =>
                  handleUpdate(item, { ...item, description: val }, onUpdate)
                }
                placeholder="Describe your responsibilities and achievements. Use bullet points for readability."
                height="150px"
              />
            </div>
          </div>
        )}
      />
    </div>
  );
}
