'use client';

import React, { useState } from 'react';
import { FaPlus, FaBriefcase, FaEdit, FaTrash } from 'react-icons/fa';
import { v4 as uuidv4 } from 'uuid';

interface EditExperienceFormProps {
  data: any;
  onChange: (data: any) => void;
}

interface Experience {
  id: string;
  title: string;
  company: string;
  location: string;
  totalYears: string;
  experienceYears?: number | string; // Exact years for this role
  startDate?: string;
  endDate?: string;
  current?: boolean;
  description?: string;
}

const EditExperienceForm: React.FC<EditExperienceFormProps> = ({
  data,
  onChange
}) => {
  const experiences = data?.experiences || [];
  const [showExperienceModal, setShowExperienceModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentExperience, setCurrentExperience] = useState<Experience>({
    id: '',
    title: '',
    company: '',
    location: '',
    totalYears: '',
    experienceYears: ''
  });

  const handleExperienceChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setCurrentExperience(prev => ({ ...prev, [name]: value }));
  };

  const saveExperience = () => {
    // Validate required fields
    if (!currentExperience.title || !currentExperience.company) {
      alert('Please fill in all required fields (Title and Company)');
      return;
    }

    // Validate experience duration
    if (!currentExperience.totalYears || currentExperience.totalYears.trim() === '') {
      alert('Please specify the experience duration');
      return;
    }

    // If not fresher, ensure experience years is specified
    if (currentExperience.totalYears !== 'fresher' && currentExperience.totalYears !== '0' && !currentExperience.experienceYears) {
      alert('Please specify the number of years of experience');
      return;
    }

    let updatedExperiences;
    if (isEditMode) {
      updatedExperiences = experiences.map((exp: Experience) => 
        exp.id === currentExperience.id ? currentExperience : exp
      );
    } else {
      updatedExperiences = [...experiences, { ...currentExperience, id: uuidv4() }];
    }

    const updatedData = { ...data, experiences: updatedExperiences };
    onChange(updatedData);
    setShowExperienceModal(false);
  };

  const editExperience = (id: string) => {
    const expToEdit = experiences.find((exp: Experience) => exp.id === id);
    if (expToEdit) {
      setCurrentExperience(expToEdit);
      setIsEditMode(true);
      setShowExperienceModal(true);
    }
  };

  const deleteExperience = (id: string) => {
    const updatedExperiences = experiences.filter((exp: Experience) => exp.id !== id);
    const updatedData = { ...data, experiences: updatedExperiences };
    onChange(updatedData);
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight drop-shadow-sm">Work Experience</h2>
        <button
          type="button"
          onClick={() => {
            setCurrentExperience({
              id: '',
              title: '',
              company: '',
              location: '',
              totalYears: ''
            });
            setIsEditMode(false);
            setShowExperienceModal(true);
          }}
          className="px-5 py-2 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 text-base font-semibold flex items-center shadow-md"
        >
          <FaPlus className="mr-2" /> Add Experience
        </button>
      </div>

      {experiences.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-blue-200 dark:border-gray-700 rounded-2xl bg-white/70 dark:bg-gray-800/70 shadow-inner">
          <FaBriefcase className="mx-auto text-blue-300 dark:text-blue-500 mb-3" size={32} />
          <p className="text-gray-500 dark:text-gray-400 mb-3 text-lg">No work experience added yet</p>
          <button
            type="button"
            onClick={() => {
              setCurrentExperience({
                id: '',
                title: '',
                company: '',
                location: '',
                totalYears: ''
              });
              setIsEditMode(false);
              setShowExperienceModal(true);
            }}
            className="px-5 py-2 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 text-base font-semibold inline-flex items-center shadow-md"
          >
            <FaPlus className="mr-2" /> Add Your First Experience
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {experiences.map((exp: Experience) => (
            <div key={exp.id} className="bg-white/90 dark:bg-gray-800/90 border border-blue-100 dark:border-gray-700 rounded-xl p-6 shadow-md">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{exp.title}</h3>
                  <p className="text-base font-semibold text-blue-600 dark:text-blue-400 mb-1">{exp.company}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{exp.location}</p>
                  <p className="text-sm font-medium text-teal-600 dark:text-teal-400">
                    Experience: {exp.totalYears}
                  </p>
                  {exp.description && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">{exp.description}</p>
                  )}
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => editExperience(exp.id)}
                    className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                  >
                    <FaEdit />
                  </button>
                  <button
                    onClick={() => deleteExperience(exp.id)}
                    className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Experience Modal */}
      {showExperienceModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
              {isEditMode ? 'Edit Experience' : 'Add Experience'}
            </h3>
            
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Job Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={currentExperience.title}
                    onChange={handleExperienceChange}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white"
                    placeholder="e.g., Software Engineer"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Company <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="company"
                    value={currentExperience.company}
                    onChange={handleExperienceChange}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white"
                    placeholder="e.g., ABC Technologies"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Location
                  </label>
                  <input
                    type="text"
                    name="location"
                    value={currentExperience.location}
                    onChange={handleExperienceChange}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white"
                    placeholder="e.g., Mumbai, India"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                    Experience Duration <span className="text-red-500">*</span>
                  </label>
                  
                  {/* Radio Button Selection */}
                  <div className="flex flex-col sm:flex-row gap-4 mb-4">
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="radio"
                        name={`exp_edit_type_${currentExperience.id}`}
                        value="fresher"
                        checked={currentExperience.totalYears === 'fresher' || currentExperience.totalYears === '0'}
                        onChange={(e) => {
                          setCurrentExperience(prev => ({ 
                            ...prev, 
                            totalYears: 'fresher',
                            experienceYears: 0 
                          }));
                        }}
                        className="mr-2 text-teal-600 focus:ring-teal-500"
                      />
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">This was my first job (Fresher)</span>
                    </label>
                    
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="radio"
                        name={`exp_edit_type_${currentExperience.id}`}
                        value="experienced"
                        checked={currentExperience.totalYears !== 'fresher' && currentExperience.totalYears !== '0'}
                        onChange={(e) => {
                          setCurrentExperience(prev => ({ 
                            ...prev, 
                            totalYears: prev.experienceYears ? `${prev.experienceYears} years` : '',
                            experienceYears: prev.experienceYears || ''
                          }));
                        }}
                        className="mr-2 text-teal-600 focus:ring-teal-500"
                      />
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">I had prior experience</span>
                    </label>
                  </div>
                  
                  {/* Experience Input (shown only for experienced) */}
                  {(currentExperience.totalYears !== 'fresher' && currentExperience.totalYears !== '0') && (
                    <div className="flex items-center gap-3 mt-2">
                      <div className="flex-1">
                        <input
                          type="number"
                          name="experienceYears"
                          min="0"
                          max="50"
                          step="0.5"
                          value={currentExperience.experienceYears || ''}
                          onChange={(e) => {
                            const years = parseFloat(e.target.value);
                            setCurrentExperience(prev => ({
                              ...prev,
                              experienceYears: e.target.value,
                              totalYears: years ? `${years} years` : ''
                            }));
                          }}
                          placeholder="e.g., 2.5"
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                      <span className="text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">years in this role</span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Job Description
                </label>
                <textarea
                  name="description"
                  value={currentExperience.description || ''}
                  onChange={handleExperienceChange}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Describe your responsibilities and achievements..."
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowExperienceModal(false)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={saveExperience}
                className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
              >
                {isEditMode ? 'Update' : 'Add'} Experience
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EditExperienceForm;
