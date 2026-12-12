'use client';
import React, { useState } from 'react';
import { DynamicListForm } from '@/components/resume-builder/common/DynamicListForm';
import type { Education, Certification } from '@/types/resume-builder';

interface EducationStepProps {
  education: Education[];
  certifications: Certification[];
  onEducationChange: (education: Education[]) => void;
  onCertificationsChange: (certifications: Certification[]) => void;
}

export function EducationStep({
  education,
  certifications,
  onEducationChange,
  onCertificationsChange,
}: EducationStepProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateField = (field: string, value: string): string => {
    switch (field) {
      case 'institution':
        return !value.trim() ? 'Institution is required' : '';
      case 'degree':
        return !value.trim() ? 'Degree is required' : '';
      default:
        return '';
    }
  };

  const handleBlur = (field: string, value: string, itemId?: string) => {
    const key = itemId ? `${itemId}_${field}` : field;
    const error = validateField(field, value);
    setErrors((prev) => ({ ...prev, [key]: error }));
  };

  const handleUpdate = <T extends { id?: string }>(
    item: T,
    updatedItem: T,
    onUpdate: (item: T) => void,
    requiredFields: string[] = []
  ) => {
    onUpdate(updatedItem);
    // Clear errors for required fields on change
    if (item.id) {
      const updates: Record<string, string> = {};
      requiredFields.forEach((f) => {
        updates[`${item.id}_${f}`] = '';
      });
      setErrors((prev) => ({ ...prev, ...updates }));
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Education</h2>
        <p className="text-sm text-gray-500 mb-6">
          Add your educational background.
        </p>
        <DynamicListForm
          items={education}
          onChange={onEducationChange}
          createItem={(): Education => ({
            id: `edu_${Date.now()}`,
            institution: '',
            degree: '',
            field: '',
            start_year: '',
            end_year: '',
            description: '',
          })}
          addButtonLabel="Add Education"
          itemTitle={(item) =>
            `${item.degree || 'Degree'} at ${item.institution || 'Institution'}`
          }
          renderItem={(item, index, { onUpdate, onRemove }) => (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={`education_institution_${index}`}
                    className="block text-xs font-medium text-gray-600 mb-1"
                  >
                    Institution *
                  </label>
                  <input
                    id={`education_institution_${index}`}
                    type="text"
                    value={item.institution || ''}
                    onChange={(e) =>
                      handleUpdate(
                        item,
                        { ...item, institution: e.target.value },
                        onUpdate,
                        ['institution', 'degree']
                      )
                    }
                    onBlur={() => handleBlur('institution', item.institution || '', item.id)}
                    aria-required="true"
                    aria-describedby={
                      errors[`${item.id}_institution`]
                        ? `${item.id}_institution_error`
                        : undefined
                    }
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="University of California"
                  />
                  {errors[`${item.id}_institution`] && (
                    <p
                      id={`${item.id}_institution_error`}
                      role="alert"
                      className="text-xs text-red-500 mt-1"
                    >
                      {errors[`${item.id}_institution`]}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor={`education_degree_${index}`}
                    className="block text-xs font-medium text-gray-600 mb-1"
                  >
                    Degree *
                  </label>
                  <input
                    id={`education_degree_${index}`}
                    type="text"
                    value={item.degree || ''}
                    onChange={(e) =>
                      handleUpdate(
                        item,
                        { ...item, degree: e.target.value },
                        onUpdate,
                        ['institution', 'degree']
                      )
                    }
                    onBlur={() => handleBlur('degree', item.degree || '', item.id)}
                    aria-required="true"
                    aria-describedby={
                      errors[`${item.id}_degree`]
                        ? `${item.id}_degree_error`
                        : undefined
                    }
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Bachelor of Science in Computer Science"
                  />
                  {errors[`${item.id}_degree`] && (
                    <p
                      id={`${item.id}_degree_error`}
                      role="alert"
                      className="text-xs text-red-500 mt-1"
                    >
                      {errors[`${item.id}_degree`]}
                    </p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={`education_field_${index}`}
                    className="block text-xs font-medium text-gray-600 mb-1"
                  >
                    Field of Study
                  </label>
                  <input
                    id={`education_field_${index}`}
                    type="text"
                    value={item.field || ''}
                    onChange={(e) =>
                      onUpdate({ ...item, field: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                    placeholder="Computer Science"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor={`education_start_year_${index}`}
                      className="block text-xs font-medium text-gray-600 mb-1"
                    >
                      Start Year
                    </label>
                    <input
                      id={`education_start_year_${index}`}
                      type="text"
                      value={item.start_year || ''}
                      onChange={(e) =>
                        onUpdate({ ...item, start_year: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                      placeholder="2016"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`education_end_year_${index}`}
                      className="block text-xs font-medium text-gray-600 mb-1"
                    >
                      End Year
                    </label>
                    <input
                      id={`education_end_year_${index}`}
                      type="text"
                      value={item.end_year || ''}
                      onChange={(e) =>
                        onUpdate({ ...item, end_year: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                      placeholder="2020"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        />
      </div>

      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">
          Certifications
        </h2>
        <p className="text-sm text-gray-500 mb-6">
          Add relevant certifications (optional).
        </p>
        <DynamicListForm
          items={certifications}
          onChange={onCertificationsChange}
          createItem={(): Certification => ({
            id: `cert_${Date.now()}`,
            name: '',
            issuer: '',
            date: '',
          })}
          addButtonLabel="Add Certification"
          itemTitle={(item) => item.name || 'New Certification'}
          renderItem={(item, index, { onUpdate }) => (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor={`certification_name_${index}`}
                  className="block text-xs font-medium text-gray-600 mb-1"
                >
                  Name
                </label>
                <input
                  id={`certification_name_${index}`}
                  type="text"
                  value={item.name || ''}
                  onChange={(e) =>
                    onUpdate({ ...item, name: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="AWS Solutions Architect"
                />
              </div>
              <div>
                <label
                  htmlFor={`certification_issuer_${index}`}
                  className="block text-xs font-medium text-gray-600 mb-1"
                >
                  Issuer
                </label>
                <input
                  id={`certification_issuer_${index}`}
                  type="text"
                  value={item.issuer || ''}
                  onChange={(e) =>
                    onUpdate({ ...item, issuer: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Amazon Web Services"
                />
              </div>
              <div>
                <label
                  htmlFor={`certification_date_${index}`}
                  className="block text-xs font-medium text-gray-600 mb-1"
                >
                  Date
                </label>
                <input
                  id={`certification_date_${index}`}
                  type="text"
                  value={item.date || ''}
                  onChange={(e) =>
                    onUpdate({ ...item, date: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[var(--radius-sm)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="2023-06"
                />
              </div>
            </div>
          )}
        />
      </div>
    </div>
  );
}
