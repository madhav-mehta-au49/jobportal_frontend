import React, { useState, useEffect } from 'react';
import { FaPlus, FaTimes, FaExclamationTriangle } from 'react-icons/fa';
import { Skill } from '../type';
import { v4 as uuidv4 } from 'uuid';

interface SkillsFormProps {
  skills: Skill[];
  setSkills: React.Dispatch<React.SetStateAction<Skill[]>>;
}

const SkillsForm: React.FC<SkillsFormProps> = ({
  skills,
  setSkills
}) => {
  const [skillName, setSkillName] = useState('');
  const [skillError, setSkillError] = useState<string | null>(null);

  // Validation function for skills
  const validateSkillName = (name: string): string | null => {
    if (!name) return 'Skill name is required';
    
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      return 'Skill name must be at least 2 characters long';
    }
    if (trimmed.length > 50) {
      return 'Skill name cannot exceed 50 characters';
    }
    
    // Only allow letters, spaces, hyphens, plus signs, periods, and hash (for programming languages like C#)
    const skillRegex = /^[A-Za-z\s\-+.#]+$/;
    if (!skillRegex.test(trimmed)) {
      return 'Skill name should only contain letters, spaces, hyphens, plus signs, periods, and # symbol';
    }
    
    // Check for duplicate skills (case-insensitive)
    const isDuplicate = skills.some(skill => 
      skill.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (isDuplicate) {
      return 'This skill has already been added';
    }
    
    return null;
  };

  const addSkill = () => {
    const error = validateSkillName(skillName);
    
    if (error) {
      setSkillError(error);
      return;
    }
    
    if (skillName.trim()) {
      setSkills(prev => [...prev, { id: uuidv4(), name: skillName.trim() }]);
      setSkillName('');
      setSkillError(null);
    }
  };

  const removeSkill = (id: string) => {
    setSkills(prev => prev.filter(skill => skill.id !== id));
  };

  const handleSkillKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addSkill();
    }
  };

  const handleSkillNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    
    // Filter out invalid characters - only allow letters, spaces, hyphens, plus signs, periods, and hash
    value = value.replace(/[^A-Za-z\s\-+.#]/g, '');
    
    // Remove multiple spaces
    value = value.replace(/\s+/g, ' ');
    
    setSkillName(value);
    
    // Clear error when user starts typing
    if (skillError) {
      setSkillError(null);
    }
  };

  // Validation function for the form
  const validateForm = (): boolean => {
    // Skills section is mandatory - at least one skill is required
    return skills.length > 0;
  };

  return (
    <div className="space-y-6 sm:space-y-8 bg-white/80 dark:bg-gray-900/80 rounded-2xl sm:rounded-3xl shadow-2xl border border-blue-100 dark:border-gray-800 p-4 sm:p-6 md:p-10 max-w-4xl mx-auto backdrop-blur-xl">
      <div className="mb-4">
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight drop-shadow-sm">
          Skills <span className="text-red-500">*</span>
        </h2>
        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">At least one skill is required</p>
      </div>

      {/* Skills Section */}
      <div className="space-y-4 sm:space-y-5">
        <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white tracking-tight">Technical & Professional Skills</h3>
        <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3">
          <div className="flex-1">
            <input
              type="text"
              value={skillName}
              onChange={handleSkillNameChange}
              onKeyDown={handleSkillKeyDown}
              className={`w-full px-3 sm:px-5 py-2.5 sm:py-3 border rounded-lg sm:rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm sm:text-base placeholder-gray-400 transition-all ${
                skillError 
                  ? 'border-red-300 dark:border-red-600' 
                  : 'border-blue-100 dark:border-gray-700'
              }`}
              placeholder="Add a skill (e.g., JavaScript, Project Management)"
              autoComplete="off"
            />
            {skillError && (
              <div className="flex items-center mt-1 text-red-600 text-xs sm:text-sm">
                <FaExclamationTriangle className="mr-1 text-xs flex-shrink-0" />
                <span className="break-words">{skillError}</span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={addSkill}
            className="px-4 sm:px-5 py-2.5 sm:py-3 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 text-sm sm:text-base font-semibold flex items-center justify-center shadow-md"
          >
            <FaPlus className="mr-2" /> Add
          </button>
        </div>

        {skills.length > 0 ? (
          <div className="flex flex-wrap gap-2 sm:gap-3 mt-4">
            {skills.map((skill) => (
              <div
                key={skill.id}
                className="flex items-center bg-gradient-to-r from-teal-100/80 to-blue-100/80 dark:from-teal-900/80 dark:to-blue-900/80 text-teal-900 dark:text-teal-200 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full shadow hover:shadow-lg border border-blue-100 dark:border-blue-900 transition-all"
              >
                <span className="font-medium text-xs sm:text-base">{skill.name}</span>
                <button
                  type="button"
                  onClick={() => removeSkill(skill.id)}
                  className="ml-2 sm:ml-3 text-teal-600 dark:text-teal-400 hover:text-white hover:bg-teal-600 dark:hover:text-white dark:hover:bg-teal-700 rounded-full p-1 transition-colors"
                  aria-label="Remove skill"
                >
                  <FaTimes size={14} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 sm:py-10 border-2 border-dashed border-blue-200 dark:border-gray-700 rounded-xl sm:rounded-2xl bg-white/70 dark:bg-gray-800/70 shadow-inner">
            <p className="text-gray-500 dark:text-gray-400 mb-2 text-base sm:text-lg">No skills added yet</p>
            <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 px-4">
              Add skills to showcase your expertise to potential employers
            </p>
          </div>
        )}
      </div>

      <div className="bg-gradient-to-r from-teal-50/80 to-blue-50/80 dark:from-teal-900/80 dark:to-blue-900/80 p-3 sm:p-5 rounded-lg sm:rounded-xl shadow-inner border border-blue-100 dark:border-blue-900">
        <p className="text-sm sm:text-base text-teal-800 dark:text-teal-200">
          <strong>Tip:</strong> Add both technical skills (e.g., programming languages, tools) and soft skills (e.g., leadership, communication) that are relevant to your target roles.
        </p>
      </div>
    </div>
  );
};

export default SkillsForm;
