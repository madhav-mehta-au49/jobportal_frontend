import React, { useState, useEffect } from 'react';
import { FaPlus, FaSchool, FaExclamationTriangle } from 'react-icons/fa';
import { Education } from '../type';
import { v4 as uuidv4 } from 'uuid';

interface EducationFormProps {
  educations: Education[];
  setEducations: React.Dispatch<React.SetStateAction<Education[]>>;
}

const EducationForm: React.FC<EducationFormProps> = ({
  educations,
  setEducations
}) => {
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
    
    // Only allow letters, spaces, periods, hyphens, and apostrophes
    const institutionRegex = /^[A-Za-z\s\-'.\&]+$/;
    if (!institutionRegex.test(trimmed)) {
      return 'Institution name should only contain letters, spaces, periods, hyphens, and apostrophes';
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

  const handleEducationChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setCurrentEducation(prev => ({ ...prev, [name]: value }));
    
    // Mark field as touched
    setTouchedFields(prev => ({ ...prev, [name]: true }));
    
    // Validate and set errors
    let error: string | null = null;
    if (name === 'institution') {
      error = validateInstitution(value);
    } else if (name === 'degree') {
      error = validateDegree(value);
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

    if (isEditMode) {
      setEducations(prev => 
        prev.map(edu => edu.id === currentEducation.id ? currentEducation : edu)
      );
    } else {
      setEducations(prev => [...prev, { ...currentEducation, id: uuidv4() }]);
    }
    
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
    const eduToEdit = educations.find(edu => edu.id === id);
    if (eduToEdit) {
      setCurrentEducation(eduToEdit);
      setIsEditMode(true);
      setShowEducationModal(true);
    }
  };

  const deleteEducation = (id: string) => {
    setEducations(prev => prev.filter(edu => edu.id !== id));
  };

  // Validation function for the form
  const validateForm = (): boolean => {
    // Education section is mandatory - at least one education entry is required
    return educations.length > 0;
  };

  return (
    <div className="space-y-6 sm:space-y-8 bg-white/80 dark:bg-gray-900/80 rounded-2xl sm:rounded-3xl shadow-2xl border border-blue-100 dark:border-gray-800 p-4 sm:p-6 md:p-10 max-w-4xl mx-auto backdrop-blur-xl">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4 sm:gap-0">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight drop-shadow-sm">
            Education <span className="text-red-500">*</span>
          </h2>
          <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1">At least one education entry is required</p>
        </div>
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
          className="w-full sm:w-auto px-4 sm:px-5 py-2.5 sm:py-2 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 text-sm sm:text-base font-semibold flex items-center justify-center shadow-md"
        >
          <FaPlus className="mr-2" /> Add Education
        </button>
      </div>

      {educations.length === 0 ? (
        <div className="text-center py-8 sm:py-12 border-2 border-dashed border-blue-200 dark:border-gray-700 rounded-xl sm:rounded-2xl bg-white/70 dark:bg-gray-800/70 shadow-inner">
          <FaSchool className="mx-auto text-blue-300 dark:text-blue-500 mb-3" size={24} />
          <p className="text-gray-500 dark:text-gray-400 mb-3 text-base sm:text-lg px-4">No education added yet</p>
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
            className="px-4 sm:px-5 py-2.5 sm:py-2 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 text-sm sm:text-base font-semibold inline-flex items-center shadow-md"
          >
            <FaPlus className="mr-2" /> Add Education
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {educations.map((edu) => (
            <div
              key={edu.id}
              className="p-6 border border-blue-100 dark:border-gray-700 rounded-2xl bg-white/80 dark:bg-gray-800/80 shadow-md hover:border-teal-400 transition-all"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-1">{edu.institution}</h3>
                  <p className="text-base text-gray-700 dark:text-gray-300 font-medium">
                    {edu.degree}
                  </p>
                </div>
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => editEducation(edu.id)}
                    className="px-3 py-1 text-teal-700 hover:text-white hover:bg-teal-600 rounded-lg font-semibold transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteEducation(edu.id)}
                    className="px-3 py-1 text-red-600 hover:text-white hover:bg-red-600 rounded-lg font-semibold transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
              {edu.description && (
                <p className="mt-3 text-base text-gray-700 dark:text-gray-300">{edu.description}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Education Modal */}
      {showEducationModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 sm:p-6">
          <div className="bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl rounded-2xl sm:rounded-3xl w-full max-w-md sm:max-w-lg p-6 sm:p-8 shadow-2xl border border-blue-200/50 dark:border-gray-700/50 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                {isEditMode ? 'Edit Education' : 'Add Education'}
              </h3>
              <button
                type="button"
                onClick={() => setShowEducationModal(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
              >
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-5 sm:space-y-6">
              <div>
                <label htmlFor="institution" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
                  School/Institution<span className="text-red-500 ml-1">*</span>
                </label>
                <input
                  type="text"
                  id="institution"
                  name="institution"
                  value={currentEducation.institution}
                  onChange={handleInstitutionChange}
                  required
                  className={`w-full px-4 sm:px-5 py-2.5 sm:py-3 border rounded-lg sm:rounded-xl bg-white/70 dark:bg-gray-800/70 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm sm:text-base placeholder-gray-400 transition-all ${
                    touchedFields.institution && validationErrors.institution
                      ? 'border-red-300 dark:border-red-600' 
                      : 'border-blue-200 dark:border-gray-600'
                  }`}
                  placeholder="e.g., Stanford University"
                  autoComplete="organization"
                />
                {touchedFields.institution && validationErrors.institution && (
                  <div className="flex items-center mt-2 text-red-600 text-xs sm:text-sm">
                    <FaExclamationTriangle className="mr-2 text-xs flex-shrink-0" />
                    <span>{validationErrors.institution}</span>
                  </div>
                )}
              </div>
              
              <div>
                <label htmlFor="degree" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
                  Degree<span className="text-red-500 ml-1">*</span>
                </label>
                <input
                  type="text"
                  id="degree"
                  name="degree"
                  value={currentEducation.degree}
                  onChange={handleDegreeChange}
                  required
                  className={`w-full px-4 sm:px-5 py-2.5 sm:py-3 border rounded-lg sm:rounded-xl bg-white/70 dark:bg-gray-800/70 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm sm:text-base placeholder-gray-400 transition-all ${
                    touchedFields.degree && validationErrors.degree
                      ? 'border-red-300 dark:border-red-600' 
                      : 'border-blue-200 dark:border-gray-600'
                  }`}
                  placeholder="e.g., Bachelor of Science in Computer Science"
                  autoComplete="education-level"
                />
                {touchedFields.degree && validationErrors.degree && (
                  <div className="flex items-center mt-2 text-red-600 text-xs sm:text-sm">
                    <FaExclamationTriangle className="mr-2 text-xs flex-shrink-0" />
                    <span>{validationErrors.degree}</span>
                  </div>
                )}
              </div>
              
              <div>
                <label htmlFor="eduDescription" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
                  Description <span className="text-gray-400 text-xs">(Optional)</span>
                </label>
                <textarea
                  id="eduDescription"
                  name="description"
                  value={currentEducation.description}
                  onChange={handleEducationChange}
                  rows={3}
                  className="w-full px-4 sm:px-5 py-2.5 sm:py-3 border border-blue-200 dark:border-gray-600 rounded-lg sm:rounded-xl bg-white/70 dark:bg-gray-800/70 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm sm:text-base placeholder-gray-400 transition-all resize-none"
                  placeholder="Describe your studies, achievements, relevant coursework, honors..."
                />
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 pt-4 sm:pt-6">
                <button
                  type="button"
                  onClick={() => setShowEducationModal(false)}
                  className="flex-1 sm:flex-none px-6 py-2.5 sm:py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 text-sm sm:text-base font-semibold shadow-sm transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveEducation}
                  className="flex-1 sm:flex-none px-6 py-2.5 sm:py-3 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 text-sm sm:text-base font-semibold shadow-lg transition-all transform hover:scale-105"
                >
                  {isEditMode ? 'Update Education' : 'Add Education'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EducationForm;
