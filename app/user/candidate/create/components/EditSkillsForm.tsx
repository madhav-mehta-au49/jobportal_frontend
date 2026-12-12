'use client';

import React, { useState, useEffect } from 'react';
import { FaPlus, FaUserCheck, FaTimes } from 'react-icons/fa';
import { v4 as uuidv4 } from 'uuid';

interface EditSkillsFormProps {
  data: any;
  onChange: (data: any) => void;
}

interface Skill {
  id: string;
  name: string;
}

const EditSkillsForm: React.FC<EditSkillsFormProps> = ({
  data,
  onChange
}) => {
  const skills = data?.skills || [];
  const [newSkill, setNewSkill] = useState('');

  const handleAddSkill = () => {
    if (newSkill.trim() && !skills.some((skill: Skill) => skill.name.toLowerCase() === newSkill.toLowerCase())) {
      const updatedSkills = [...skills, { id: uuidv4(), name: newSkill.trim() }];
      const updatedData = { ...data, skills: updatedSkills };
      onChange(updatedData);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (id: string) => {
    const updatedSkills = skills.filter((skill: Skill) => skill.id !== id);
    const updatedData = { ...data, skills: updatedSkills };
    onChange(updatedData);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddSkill();
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight drop-shadow-sm mb-4">Skills</h2>
        
        {/* Add New Skill */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Add Skills
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              onKeyPress={handleKeyPress}
              className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white"
              placeholder="e.g., JavaScript, React, Python"
            />
            <button
              type="button"
              onClick={handleAddSkill}
              disabled={!newSkill.trim()}
              className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
            >
              <FaPlus className="mr-1" /> Add
            </button>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Press Enter or click Add to add a skill
          </p>
        </div>

        {/* Skills Display */}
        {skills.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-blue-200 dark:border-gray-700 rounded-2xl bg-white/70 dark:bg-gray-800/70 shadow-inner">
            <FaUserCheck className="mx-auto text-blue-300 dark:text-blue-500 mb-3" size={32} />
            <p className="text-gray-500 dark:text-gray-400 mb-3 text-lg">No skills added yet</p>
            <p className="text-gray-400 dark:text-gray-500 text-sm">
              Add your technical and professional skills to showcase your expertise
            </p>
          </div>
        ) : (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Your Skills ({skills.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {skills.map((skill: Skill) => (
                <div
                  key={skill.id}
                  className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/30 dark:to-blue-900/30 border border-purple-200 dark:border-purple-700/50 rounded-lg p-3 flex items-center justify-between group hover:shadow-md transition-all"
                >
                  <div className="flex items-center">
                    <FaUserCheck className="text-purple-500 text-sm mr-2" />
                    <span className="font-medium text-gray-900 dark:text-white">
                      {skill.name}
                    </span>
                  </div>
                  <button
                    onClick={() => handleRemoveSkill(skill.id)}
                    className="text-red-500 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Remove skill"
                  >
                    <FaTimes className="text-sm" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Popular Skills Suggestions */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Popular Skills to Add
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
          {[
            'JavaScript', 'React', 'Node.js', 'Python', 'Java', 'HTML/CSS',
            'TypeScript', 'SQL', 'MongoDB', 'Git', 'AWS', 'Docker',
            'Angular', 'Vue.js', 'Express.js', 'PHP', 'Laravel', 'MySQL',
            'PostgreSQL', 'Redis', 'Kubernetes', 'GraphQL', 'REST APIs', 'Flutter'
          ].filter(suggestedSkill => 
            !skills.some((skill: Skill) => skill.name.toLowerCase() === suggestedSkill.toLowerCase())
          ).slice(0, 12).map((suggestedSkill) => (
            <button
              key={suggestedSkill}
              onClick={() => {
                const updatedSkills = [...skills, { id: uuidv4(), name: suggestedSkill }];
                const updatedData = { ...data, skills: updatedSkills };
                onChange(updatedData);
              }}
              className="text-left px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-teal-100 dark:hover:bg-teal-900/30 hover:text-teal-700 dark:hover:text-teal-300 transition-colors text-sm"
            >
              + {suggestedSkill}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default EditSkillsForm;
