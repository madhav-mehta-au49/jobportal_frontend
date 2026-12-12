'use client';

import React from 'react';
import {
  FaStar,
  FaBriefcase,
  FaMapMarkerAlt,
  FaClock,
  FaLink,
  FaExternalLinkAlt
} from 'react-icons/fa';

export interface CareerPreferencesProps {
  candidateData: {
    desired_job_title?: string;
    desired_salary?: string;
    desired_location?: string;
    work_type_preference?: string;
    availability?: string;
    portfolio_url?: string;
  };
}

export const CareerPreferencesSection: React.FC<CareerPreferencesProps> = ({
  candidateData
}) => {
  // Only render if at least one field has data
  const hasData = candidateData.desired_job_title ||
    candidateData.desired_salary ||
    candidateData.desired_location ||
    candidateData.work_type_preference ||
    candidateData.availability ||
    candidateData.portfolio_url;

  if (!hasData) {
    return null;
  }

  return (
    <div className="mb-8 border-t border-gray-200 dark:border-gray-700 pt-8">
      <div className="flex items-center mb-6">
        <div className="bg-blue-100 dark:bg-blue-900 p-3 rounded-lg mr-4">
          <FaStar className="text-blue-600 dark:text-blue-400 text-xl" />
        </div>
        <div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Career Preferences</h3>
          <p className="text-gray-600 dark:text-gray-400">Desired role and work preferences</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {candidateData.desired_job_title && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <div className="flex items-start">
              <FaBriefcase className="text-gray-400 mr-3 text-lg mt-1" />
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Preferred Job Title</h4>
                <p className="text-gray-700 dark:text-gray-300">{candidateData.desired_job_title}</p>
              </div>
            </div>
          </div>
        )}

        {candidateData.desired_salary && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <div className="flex items-start">
              <FaStar className="text-gray-400 mr-3 text-lg mt-1" />
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Expected Salary (Annual)</h4>
                <p className="text-gray-700 dark:text-gray-300">{candidateData.desired_salary}</p>
              </div>
            </div>
          </div>
        )}

        {candidateData.desired_location && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <div className="flex items-start">
              <FaMapMarkerAlt className="text-gray-400 mr-3 text-lg mt-1" />
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Preferred Work Location</h4>
                <p className="text-gray-700 dark:text-gray-300">{candidateData.desired_location}</p>
              </div>
            </div>
          </div>
        )}

        {candidateData.work_type_preference && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <div className="flex items-start">
              <FaClock className="text-gray-400 mr-3 text-lg mt-1" />
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Work Type Preference</h4>
                <p className="text-gray-700 dark:text-gray-300 capitalize">{candidateData.work_type_preference}</p>
              </div>
            </div>
          </div>
        )}

        {candidateData.availability && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <div className="flex items-start">
              <FaClock className="text-gray-400 mr-3 text-lg mt-1" />
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Availability</h4>
                <p className="text-gray-700 dark:text-gray-300 capitalize">{candidateData.availability}</p>
              </div>
            </div>
          </div>
        )}

        {candidateData.portfolio_url && (
          <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <div className="flex items-start">
              <FaLink className="text-gray-400 mr-3 text-lg mt-1" />
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Portfolio</h4>
                <a
                  href={candidateData.portfolio_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-teal-600 hover:text-teal-800 flex items-center font-medium"
                >
                  View Portfolio <FaExternalLinkAlt className="ml-2 text-sm" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
