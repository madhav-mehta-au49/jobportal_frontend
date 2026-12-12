'use client';

import React from 'react';
import { FaBriefcase } from 'react-icons/fa';

export interface ProfessionalInformationProps {
  candidateData: {
    current_job_title?: string;
    current_company?: string;
    current_salary?: string;
    relevant_experience?: string;
    notice_period?: string;
    willing_to_relocate?: string;
  };
}

export const ProfessionalInformationSection: React.FC<ProfessionalInformationProps> = ({
  candidateData
}) => {
  // Only render if at least one field has data
  const hasData = candidateData.current_job_title ||
    candidateData.current_company ||
    candidateData.current_salary ||
    candidateData.relevant_experience ||
    candidateData.notice_period ||
    candidateData.willing_to_relocate;

  if (!hasData) {
    return null;
  }

  return (
    <div className="mb-8 border-t border-gray-200 dark:border-gray-700 pt-8">
      <div className="flex items-center mb-6">
        <div className="bg-teal-100 dark:bg-teal-900 p-3 rounded-lg mr-4">
          <FaBriefcase className="text-teal-600 dark:text-teal-400 text-xl" />
        </div>
        <div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Professional Information</h3>
          <p className="text-gray-600 dark:text-gray-400">Current role and experience details</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {candidateData.current_job_title && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">Current Job Title</span>
            <p className="text-lg text-gray-900 dark:text-white font-semibold">{candidateData.current_job_title}</p>
          </div>
        )}

        {candidateData.current_company && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">Current Company</span>
            <p className="text-lg text-gray-900 dark:text-white font-semibold">{candidateData.current_company}</p>
          </div>
        )}

        {candidateData.current_salary && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">Current Salary (Annual)</span>
            <p className="text-lg text-gray-900 dark:text-white font-semibold">{candidateData.current_salary}</p>
          </div>
        )}

        {candidateData.relevant_experience && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">Total Experience</span>
            <p className="text-lg text-gray-900 dark:text-white font-semibold">{candidateData.relevant_experience}</p>
          </div>
        )}

        {candidateData.notice_period && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">Notice Period</span>
            <p className="text-lg text-gray-900 dark:text-white font-semibold">{candidateData.notice_period}</p>
          </div>
        )}

        {candidateData.willing_to_relocate && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <span className="text-sm font-medium text-gray-500 dark:text-gray-400 block mb-1">Willing to Relocate</span>
            <p className="text-lg text-gray-900 dark:text-white font-semibold">{candidateData.willing_to_relocate}</p>
          </div>
        )}
      </div>
    </div>
  );
};
