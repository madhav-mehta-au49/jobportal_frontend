'use client';

import React from 'react';
import { FaUserCheck, FaCheckCircle } from 'react-icons/fa';

interface Skill {
  skill?: {
    name?: string;
  };
  name?: string;
  pivot?: {
    endorsements?: number;
  };
  endorsements?: number;
}

export interface SkillsSectionProps {
  skills: Skill[];
}

export const SkillsSection: React.FC<SkillsSectionProps> = ({
  skills
}) => {
  return (
    <div className="mb-6 sm:mb-8 border-t border-gray-200 dark:border-gray-700 pt-6 sm:pt-8">
      <div className="flex items-center mb-4 sm:mb-6">
        <div className="bg-purple-100 dark:bg-purple-900 p-2 sm:p-3 rounded-lg mr-3 sm:mr-4">
          <FaUserCheck className="text-purple-600 dark:text-purple-400 text-lg sm:text-xl" />
        </div>
        <div>
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white">Skills & Endorsements</h3>
          <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">Technical and professional skills</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.isArray(skills) && skills.length > 0 ? (
          skills.map((skillItem: Skill, idx: number) => {
            const skillName = skillItem.skill?.name || skillItem.name;
            const endorsementCount = skillItem.pivot?.endorsements || skillItem.endorsements || 0;
            
            return (
              <div
                key={`skill-${idx}-${skillName}`}
                className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900 dark:to-blue-900 border border-purple-200 dark:border-purple-700 rounded-lg p-4 hover:shadow-md transition-all"
              >
                <div className="flex justify-between items-center mb-2">
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {skillName}
                  </p>
                  <span className="bg-purple-100 text-purple-800 text-xs font-medium px-3 py-1 rounded-full dark:bg-purple-900 dark:text-purple-300">
                    {endorsementCount}
                  </span>
                </div>
                <div className="flex items-center">
                  <FaCheckCircle className="text-purple-500 text-sm mr-2" />
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {endorsementCount} endorsement{endorsementCount !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full text-center py-8 text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <FaUserCheck className="mx-auto text-4xl mb-2 text-gray-300" />
            <p>No skills listed</p>
          </div>
        )}
      </div>
    </div>
  );
};
