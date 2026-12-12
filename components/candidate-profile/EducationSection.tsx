'use client';

import React from 'react';
import { FaSchool, FaCertificate } from 'react-icons/fa';

interface Education {
  institution: string;
  degree: string;
  description?: string;
}

export interface EducationSectionProps {
  educations: Education[];
}

export const EducationSection: React.FC<EducationSectionProps> = ({
  educations
}) => {
  return (
    <div className="mb-6 sm:mb-8 border-t border-gray-200 dark:border-gray-700 pt-6 sm:pt-8">
      <div className="flex items-center mb-4 sm:mb-6">
        <div className="bg-green-100 dark:bg-green-900 p-2 sm:p-3 rounded-lg mr-3 sm:mr-4">
          <FaSchool className="text-green-600 dark:text-green-400 text-lg sm:text-xl" />
        </div>
        <div>
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">Education</h3>
          <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">Academic background and qualifications</p>
        </div>
      </div>

      <div className="space-y-4">
        {Array.isArray(educations) && educations.length > 0 ? (
          educations.map((edu: Education, idx: number) => (
            <div key={`education-${idx}`} className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg border-l-4 border-green-500">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h4 className="text-lg font-semibold text-gray-900 dark:text-white">{edu.institution}</h4>
                  <p className="text-base font-medium text-gray-700 dark:text-gray-300 mt-1">{edu.degree}</p>
                  {edu.description && (
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{edu.description}</p>
                  )}
                </div>
                <FaCertificate className="text-green-500 text-xl ml-4" />
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <FaSchool className="mx-auto text-4xl mb-2 text-gray-300" />
            <p>No education information available</p>
          </div>
        )}
      </div>
    </div>
  );
};
