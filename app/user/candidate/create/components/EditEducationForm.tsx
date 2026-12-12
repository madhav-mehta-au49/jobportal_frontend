'use client';

import React, { useState } from 'react';
import { FaPlus, FaGraduationCap, FaEdit, FaTrash } from 'react-icons/fa';
import { v4 as uuidv4 } from 'uuid';

interface EditEducationFormProps {
  data: any;
  onChange: (data: any) => void;
}

interface Education {
  id: string;
  institution: string;
  degree: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

const EditEducationForm: React.FC<EditEducationFormProps> = ({
  data,
  onChange
}) => {
  const educations = data?.educations || [];
  const [showEducationModal, setShowEducationModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentEducation, setCurrentEducation] = useState<Education>({
    id: '',
    institution: '',
    degree: '',
    startDate: '',
    endDate: '',
    current: false,
    description: ''
  });
  const [validationErrors, setValidationErrors] = useState<{
    institution?: string;
    degree?: string;
  }>({});
  const [touchedFields, setTouchedFields] = useState<{
    institution?: boolean;
    degree?: boolean;
  }>({});

  // Validation functions
  const validateInstitution = (institution: string): string | null => {
    if (!institution) return 'Institution name is required';
    
    const trimmed = institution.trim();
    if (trimmed.length < 2) {
      return 'Institution name must be at least 2 characters long';
    }
    if (trimmed.length > 100) {
      return 'Institution name cannot exceed 100 characters';
    }
    
    // Only allow letters, spaces, periods, hyphens, apostrophes, and ampersand
    const institutionRegex = /^[A-Za-z\s\-'.\&]+$/;
    if (!institutionRegex.test(trimmed)) {
      return 'Institution name should only contain letters, spaces, periods, hyphens, apostrophes, and ampersand';
    }
    
    return null;
  };

  const validateDegree = (degree: string): string | null => {
    if (!degree) return 'Degree is required';
    
    const trimmed = degree.trim();
    if (trimmed.length < 2) {
      return 'Degree must be at least 2 characters long';
    }
    if (trimmed.length > 80) {
      return 'Degree cannot exceed 80 characters';
    }
    
    // Only allow letters, spaces, periods, hyphens, and apostrophes
    const degreeRegex = /^[A-Za-z\s\-'.]+$/;
    if (!degreeRegex.test(trimmed)) {
      return 'Degree should only contain letters, spaces, periods, hyphens, and apostrophes';
    }
    
    return null;
  };

  const handleEducationChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const finalValue = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    setCurrentEducation(prev => ({ ...prev, [name]: finalValue }));
    
    // Mark field as touched
    if (name === 'institution' || name === 'degree') {
      setTouchedFields(prev => ({ ...prev, [name]: true }));
      
      // Validate and set errors
      let error: string | null = null;
      if (name === 'institution') {
        error = validateInstitution(value as string);
      } else if (name === 'degree') {
        error = validateDegree(value as string);
      }
      
      if (error !== null) {
        setValidationErrors(prev => ({ ...prev, [name]: error || undefined }));
      } else {
        setValidationErrors(prev => {
          const updated = { ...prev };
          delete updated[name as keyof typeof validationErrors];
          return updated;
        });
      }
    }
  };

  const handleInstitutionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    
    // Filter out invalid characters - only allow letters, spaces, periods, hyphens, apostrophes, and ampersand
    value = value.replace(/[^A-Za-z\s\-'.\&]/g, '');
    
    // Remove multiple spaces
    value = value.replace(/\s+/g, ' ');
    
    setCurrentEducation(prev => ({ ...prev, institution: value }));
    
    // Mark field as touched
    setTouchedFields(prev => ({ ...prev, institution: true }));
    
    // Validate and set error
    const error = validateInstitution(value);
    setValidationErrors(prev => ({ ...prev, institution: error || undefined }));
  };

  const handleDegreeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    
    // Filter out invalid characters - only allow letters, spaces, periods, hyphens, and apostrophes
    value = value.replace(/[^A-Za-z\s\-'.]/g, '');
    
    // Remove multiple spaces
    value = value.replace(/\s+/g, ' ');
    
    setCurrentEducation(prev => ({ ...prev, degree: value }));
    
    // Mark field as touched
    setTouchedFields(prev => ({ ...prev, degree: true }));
    
    // Validate and set error
    const error = validateDegree(value);
    setValidationErrors(prev => ({ ...prev, degree: error || undefined }));
  };

  const saveEducation = () => {
    // Validate required fields
    const institutionError = validateInstitution(currentEducation.institution);
    const degreeError = validateDegree(currentEducation.degree);
    
    if (institutionError || degreeError) {
      setValidationErrors({
        institution: institutionError || undefined,
        degree: degreeError || undefined
      });
      setTouchedFields({
        institution: true,
        degree: true
      });
      return;
    }

    let updatedEducations;
    if (isEditMode) {
      updatedEducations = educations.map((edu: Education) => 
        edu.id === currentEducation.id ? currentEducation : edu
      );
    } else {
      updatedEducations = [...educations, { ...currentEducation, id: uuidv4() }];
    }

    const updatedData = { ...data, educations: updatedEducations };
    onChange(updatedData);
    
    // Reset form
    setCurrentEducation({
      id: '',
      institution: '',
      degree: '',
      startDate: '',
      endDate: '',
      current: false,
      description: ''
    });
    setValidationErrors({});
    setTouchedFields({});
    setShowEducationModal(false);
  };

  const editEducation = (id: string) => {
    const eduToEdit = educations.find((edu: Education) => edu.id === id);
    if (eduToEdit) {
      setCurrentEducation(eduToEdit);
      setIsEditMode(true);
      setShowEducationModal(true);
    }
  };

  const deleteEducation = (id: string) => {
    const updatedEducations = educations.filter((edu: Education) => edu.id !== id);
    const updatedData = { ...data, educations: updatedEducations };
    onChange(updatedData);
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight drop-shadow-sm">Education</h2>
        <button
          type="button"
          onClick={() => {
            setCurrentEducation({
              id: '',
              institution: '',
              degree: '',
              startDate: '',
              endDate: '',
              current: false,
              description: ''
            });
            setIsEditMode(false);
            setShowEducationModal(true);
          }}
          className="px-5 py-2 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 text-base font-semibold flex items-center shadow-md"
        >
          <FaPlus className="mr-2" /> Add Education
        </button>
      </div>

      {educations.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-blue-200 dark:border-gray-700 rounded-2xl bg-white/70 dark:bg-gray-800/70 shadow-inner">
          <FaGraduationCap className="mx-auto text-blue-300 dark:text-blue-500 mb-3" size={32} />
          <p className="text-gray-500 dark:text-gray-400 mb-3 text-lg">No education added yet</p>
          <button
            type="button"
            onClick={() => {
              setCurrentEducation({
                id: '',
                institution: '',
                degree: '',
                startDate: '',
                endDate: '',
                current: false,
                description: ''
              });
              setIsEditMode(false);
              setShowEducationModal(true);
            }}
            className="px-5 py-2 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 text-base font-semibold inline-flex items-center shadow-md"
          >
            <FaPlus className="mr-2" /> Add Your First Education
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {educations.map((edu: Education) => (
            <div key={edu.id} className="bg-white/90 dark:bg-gray-800/90 border border-blue-100 dark:border-gray-700 rounded-xl p-6 shadow-md">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1">{edu.degree}</h3>
                  <p className="text-base font-semibold text-blue-600 dark:text-blue-400 mb-1">{edu.institution}</p>
                  <p className="text-sm font-medium text-teal-600 dark:text-teal-400">
                    {edu.startDate} - {edu.current ? 'Present' : edu.endDate}
                  </p>
                  {edu.description && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">{edu.description}</p>
                  )}
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => editEducation(edu.id)}
                    className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                  >
                    <FaEdit />
                  </button>
                  <button
                    onClick={() => deleteEducation(edu.id)}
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

      {/* Education Modal */}
      {showEducationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
              {isEditMode ? 'Edit Education' : 'Add Education'}
            </h3>
            
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Institution <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="institution"
                    value={currentEducation.institution}
                    onChange={handleInstitutionChange}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white ${
                      validationErrors.institution && touchedFields.institution
                        ? 'border-red-500 dark:border-red-500'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                    placeholder="e.g., ABC University"
                    required
                  />
                  {validationErrors.institution && touchedFields.institution && (
                    <div className="flex items-center mt-1 text-red-600 text-sm">
                      <span className="mr-1">⚠️</span>
                      {validationErrors.institution}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Degree <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="degree"
                    value={currentEducation.degree}
                    onChange={handleDegreeChange}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white ${
                      validationErrors.degree && touchedFields.degree
                        ? 'border-red-500 dark:border-red-500'
                        : 'border-gray-300 dark:border-gray-600'
                    }`}
                    placeholder="e.g., Bachelor of Technology"
                    required
                  />
                  {validationErrors.degree && touchedFields.degree && (
                    <div className="flex items-center mt-1 text-red-600 text-sm">
                      <span className="mr-1">⚠️</span>
                      {validationErrors.degree}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Start Date
                  </label>
                  <input
                    type="month"
                    name="startDate"
                    value={currentEducation.startDate}
                    onChange={handleEducationChange}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    End Date
                  </label>
                  <input
                    type="month"
                    name="endDate"
                    value={currentEducation.endDate}
                    onChange={handleEducationChange}
                    disabled={currentEducation.current}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white disabled:bg-gray-100 disabled:dark:bg-gray-600"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    name="current"
                    checked={currentEducation.current}
                    onChange={handleEducationChange}
                    className="rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                  />
                  <label className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                    Currently studying here
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  name="description"
                  value={currentEducation.description}
                  onChange={handleEducationChange}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Additional details about your education..."
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowEducationModal(false)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={saveEducation}
                className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
              >
                {isEditMode ? 'Update' : 'Add'} Education
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EditEducationForm;
