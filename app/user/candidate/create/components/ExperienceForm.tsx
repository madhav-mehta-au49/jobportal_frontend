import React, { useState } from 'react';
import { FaPlus, FaBriefcase, FaExclamationTriangle } from 'react-icons/fa';
import { Experience } from '../type';
import { v4 as uuidv4 } from 'uuid';

interface ExperienceFormProps {
  experiences: Experience[];
  setExperiences: React.Dispatch<React.SetStateAction<Experience[]>>;
}

const ExperienceForm: React.FC<ExperienceFormProps> = ({
  experiences,
  setExperiences
}) => {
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
  const [validationErrors, setValidationErrors] = useState<{
    title?: string;
    company?: string;
    location?: string;
    totalYears?: string;
  }>({});
  const [touchedFields, setTouchedFields] = useState<{
    title?: boolean;
    company?: boolean;
    location?: boolean;
    totalYears?: boolean;
  }>({});

  // Validation functions
  const validateTitle = (title: string): string | null => {
    if (!title) return 'Job title is required';
    
    const trimmed = title.trim();
    if (trimmed.length < 2) {
      return 'Job title must be at least 2 characters long';
    }
    if (trimmed.length > 100) {
      return 'Job title cannot exceed 100 characters';
    }
    
    return null;
  };

  const validateCompany = (company: string): string | null => {
    if (!company) return 'Company name is required';
    
    const trimmed = company.trim();
    if (trimmed.length < 2) {
      return 'Company name must be at least 2 characters long';
    }
    if (trimmed.length > 100) {
      return 'Company name cannot exceed 100 characters';
    }
    
    return null;
  };

  const validateLocation = (location: string): string | null => {
    if (!location) return null; // Location is optional
    
    const trimmed = location.trim();
    if (trimmed.length > 0 && trimmed.length < 2) {
      return 'Location must be at least 2 characters long if provided';
    }
    if (trimmed.length > 50) {
      return 'Location cannot exceed 50 characters';
    }
    
    // Updated validation: allow letters, numbers, spaces, hyphens, apostrophes, and commas
    const locationRegex = /^[A-Za-z0-9\s\-',]+$/;
    if (trimmed.length > 0 && !locationRegex.test(trimmed)) {
      return 'Location should only contain letters, numbers, spaces, hyphens, apostrophes, and commas';
    }
    
    return null;
  };

  const validateTotalYears = (totalYears: string): string | null => {
    if (!totalYears) return 'Experience duration is required';
    return null;
  };

  const handleExperienceChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setCurrentExperience(prev => ({ ...prev, [name]: value }));
    
    // Mark field as touched
    setTouchedFields(prev => ({ ...prev, [name]: true }));
    
    // Validate based on field type and set errors
    let error: string | null = null;
    
    switch (name) {
      case 'title':
        error = validateTitle(value);
        break;
      case 'company':
        error = validateCompany(value);
        break;
      case 'location':
        error = validateLocation(value);
        break;
      case 'totalYears':
        error = validateTotalYears(value);
        break;
      default:
        break;
    }
    
    // Update validation errors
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

  const saveExperience = () => {
    // Validate all required fields
    const titleError = validateTitle(currentExperience.title);
    const companyError = validateCompany(currentExperience.company);
    const locationError = validateLocation(currentExperience.location);
    const totalYearsError = validateTotalYears(currentExperience.totalYears);
    
    if (titleError || companyError || locationError || totalYearsError) {
      setValidationErrors({
        title: titleError || undefined,
        company: companyError || undefined,
        location: locationError || undefined,
        totalYears: totalYearsError || undefined
      });
      setTouchedFields({
        title: true,
        company: true,
        location: true,
        totalYears: true
      });
      return;
    }

    if (isEditMode) {
      setExperiences(prev => 
        prev.map(exp => exp.id === currentExperience.id ? currentExperience : exp)
      );
    } else {
      setExperiences(prev => [...prev, { ...currentExperience, id: uuidv4() }]);
    }
    
    // Reset form
    setCurrentExperience({
      id: '',
      title: '',
      company: '',
      location: '',
      totalYears: '',
      experienceYears: ''
    });
    setValidationErrors({});
    setTouchedFields({});
    setShowExperienceModal(false);
  };

  const editExperience = (id: string) => {
    const expToEdit = experiences.find(exp => exp.id === id);
    if (expToEdit) {
      setCurrentExperience(expToEdit);
      setIsEditMode(true);
      setShowExperienceModal(true);
    }
  };

  const deleteExperience = (id: string) => {
    setExperiences(prev => prev.filter(exp => exp.id !== id));
  };

  return (
    <div className="space-y-8 bg-white/80 dark:bg-gray-900/80 rounded-3xl shadow-2xl border border-blue-100 dark:border-gray-800 p-6 md:p-10 max-w-4xl mx-auto backdrop-blur-xl">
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
              totalYears: '',
              experienceYears: ''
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
                totalYears: '',
                experienceYears: ''
              });
              setIsEditMode(false);
              setShowExperienceModal(true);
            }}
            className="px-5 py-2 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 text-base font-semibold inline-flex items-center shadow-md"
          >
            <FaPlus className="mr-2" /> Add Experience
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {experiences.map((exp) => (
            <div
              key={exp.id}
              className="p-6 border border-blue-100 dark:border-gray-700 rounded-2xl bg-white/80 dark:bg-gray-800/80 shadow-md hover:border-teal-400 transition-all"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-1">{exp.title}</h3>
                  <p className="text-base text-gray-700 dark:text-gray-300 font-medium">{exp.company}</p>
                  <p className="text-sm text-blue-700 dark:text-blue-400 font-semibold">
                    {exp.totalYears} experience
                  </p>
                  {exp.location && (
                    <p className="text-sm text-gray-500 dark:text-gray-400">{exp.location}</p>
                  )}
                </div>
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => editExperience(exp.id)}
                    className="px-3 py-1 text-teal-700 hover:text-white hover:bg-teal-600 rounded-lg font-semibold transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteExperience(exp.id)}
                    className="px-3 py-1 text-red-600 hover:text-white hover:bg-red-600 rounded-lg font-semibold transition-colors"
                  >
                    Delete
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
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-lg p-8 shadow-2xl border border-blue-100 dark:border-gray-800">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 tracking-tight">
              {isEditMode ? 'Edit Experience' : 'Add Experience'}
            </h3>
            <div className="space-y-5">
              <div>
                <label htmlFor="title" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">Job Title<span className="text-red-500">*</span></label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  value={currentExperience.title}
                  onChange={handleExperienceChange}
                  required
                  className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all"
                  placeholder="e.g., Software Engineer"
                  autoComplete="organization-title"
                />
              </div>
              <div>
                <label htmlFor="company" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">Company<span className="text-red-500">*</span></label>
                <input
                  type="text"
                  id="company"
                  name="company"
                  value={currentExperience.company}
                  onChange={handleExperienceChange}
                  required
                  className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all"
                  placeholder="e.g., Tech Company Inc."
                  autoComplete="organization"
                />
              </div>
              <div>
                <label htmlFor="location" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">Location</label>
                <input
                  type="text"
                  id="location"
                  name="location"
                  value={currentExperience.location}
                  onChange={handleExperienceChange}
                  className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all"
                  placeholder="e.g., San Francisco, CA"
                  autoComplete="address-level2"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">Experience Duration<span className="text-red-500">*</span></label>
                
                {/* Radio Button Selection */}
                <div className="flex flex-col sm:flex-row gap-4 mb-4">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name={`exp_type_${currentExperience.id}`}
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
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">This is my first job (Fresher)</span>
                  </label>
                  
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name={`exp_type_${currentExperience.id}`}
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
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">I have prior experience</span>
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
                        className="w-full px-5 py-3 border border-blue-100 dark:border-gray-700 rounded-xl bg-white/70 dark:bg-gray-800 text-gray-900 dark:text-white shadow-inner focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-base placeholder-gray-400 transition-all"
                      />
                    </div>
                    <span className="text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">years in this role</span>
                  </div>
                )}
              </div>
              <div className="mt-8 flex justify-end space-x-4">
                <button
                  type="button"
                  onClick={() => setShowExperienceModal(false)}
                  className="px-5 py-2 border border-blue-100 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-blue-50 dark:hover:bg-gray-800 text-base font-semibold shadow"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveExperience}
                  className="px-5 py-2 bg-gradient-to-r from-teal-600 to-blue-500 text-white rounded-lg hover:from-teal-700 hover:to-blue-700 text-base font-semibold shadow-md"
                >
                  {isEditMode ? 'Update' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExperienceForm;
  
