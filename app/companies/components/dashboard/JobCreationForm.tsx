'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useForm } from 'react-hook-form';
import { JobService } from '@/app/services/jobs';
import { JobCategoryService } from '@/app/services/jobs';
import { JobListing, JobCategory } from '@/app/user/types/jobs';
import { FiX, FiPlus, FiTrash2 } from 'react-icons/fi';
import CategoryTreeSelect from '@/app/components/categories/CategoryTreeSelect';

interface JobCreationFormProps {
  onJobCreated: (job: JobListing) => void;
  onClose: () => void;
  editJob?: JobListing;
  companyId?: number | null;
}

interface JobFormData {
  title: string;
  description: string;
  benefits?: string[];
  location?: string;
  location_type: 'remote' | 'hybrid' | 'onsite';
  job_type: 'full-time' | 'part-time' | 'contract' | 'internship';
  is_fresher: boolean;
  experience_years?: number;
  salary_min?: number;
  salary_max?: number;
  currency?: string;
  required_skills: string[];
  preferred_skills?: string[];
  posted_date?: string;
  application_deadline?: string;
  is_remote_friendly: boolean;
  featured: boolean;
  urgent: boolean;
  category_id?: number;
  status: 'draft' | 'active' | 'published' | 'paused' | 'closed' | 'expired';
}

const JobCreationForm: React.FC<JobCreationFormProps> = ({
  onJobCreated,
  onClose,
  editJob,
  companyId
}) => {const { register, handleSubmit, formState: { errors }, watch, setValue, getValues } = useForm<JobFormData>({
    defaultValues: editJob ? {
      title: editJob.title,
      description: editJob.description,
      benefits: (() => {
        if (Array.isArray(editJob.benefits)) return editJob.benefits as string[];
        if (typeof editJob.benefits === 'string') {
          try { return JSON.parse(editJob.benefits); } catch { return []; }
        }
        return [];
      })() as string[],
      location: editJob.location,
      location_type: editJob.location_type,
      job_type: editJob.job_type === 'freelance' ? 'contract' : editJob.job_type,
      is_fresher: editJob.experience_level === 'entry' || (editJob as any).experience_level === 'fresher',
      experience_years: ((editJob as any).experience_level !== 'fresher' && editJob.experience_level !== 'entry') ? 
        (editJob.experience_level === 'mid' ? 3 : 
         editJob.experience_level === 'senior' ? 7 : 
         editJob.experience_level === 'lead' ? 10 : 15) : undefined,
      salary_min: editJob.salary_min,
      salary_max: editJob.salary_max,
      currency: editJob.currency || 'INR',
      required_skills: editJob.required_skills || [],
      preferred_skills: editJob.preferred_skills || [],
      posted_date: editJob.posted_date,
      application_deadline: editJob.application_deadline,
      is_remote_friendly: editJob.is_remote_friendly || false,
      urgent: editJob.urgent || false,
      featured: editJob.featured || false,
      category_id: editJob.category_id,
      status: editJob.status || 'active'
    } : {
      location: '',
      location_type: 'onsite',
      job_type: 'full-time',
      is_fresher: false,      currency: 'INR',
      required_skills: [],
      preferred_skills: [],
      benefits: [],
      is_remote_friendly: false,
      urgent: false,
      featured: false,
      status: 'active'
    }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [categories, setCategories] = useState<JobCategory[]>([]);  const [skillInput, setSkillInput] = useState('');
  const [preferredSkillInput, setPreferredSkillInput] = useState('');
  const [benefitInput, setBenefitInput] = useState('');

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      // Load hierarchical tree structure
      const categoriesData = await JobCategoryService.getCategoryTree();
      setCategories(categoriesData);
    } catch (error) {
      logger.error('Error loading categories:', error);
    }
  };  const addSkill = () => {
    const trimmedSkill = skillInput.trim();
    if (trimmedSkill) {
      // Check if skill exceeds character limit
      if (trimmedSkill.length > 50) {
        alert('Each skill must be 50 characters or less');
        return;
      }
      
      const currentSkills = getValues('required_skills') || [];
      
      // Check if skill already exists
      if (currentSkills.includes(trimmedSkill)) {
        alert('This skill has already been added');
        return;
      }
      
      // Check total number of skills
      if (currentSkills.length >= 20) {
        alert('Maximum 20 skills allowed');
        return;
      }
      
      setValue('required_skills', [...currentSkills, trimmedSkill]);
      setSkillInput('');
    }
  };

  const removeSkill = (index: number) => {
    const currentSkills = getValues('required_skills') || [];
    setValue('required_skills', currentSkills.filter((_, i) => i !== index));
  };

  const addPreferredSkill = () => {
    const trimmedSkill = preferredSkillInput.trim();
    if (trimmedSkill) {
      // Check if skill exceeds character limit
      if (trimmedSkill.length > 50) {
        alert('Each skill must be 50 characters or less');
        return;
      }
      
      const currentSkills = getValues('preferred_skills') || [];
      
      // Check if skill already exists
      if (currentSkills.includes(trimmedSkill)) {
        alert('This skill has already been added');
        return;
      }
      
      // Check total number of skills
      if (currentSkills.length >= 15) {
        alert('Maximum 15 preferred skills allowed');
        return;
      }
      
      setValue('preferred_skills', [...currentSkills, trimmedSkill]);
      setPreferredSkillInput('');
    }
  };
  const removePreferredSkill = (index: number) => {
    const currentSkills = getValues('preferred_skills') || [];
    setValue('preferred_skills', currentSkills.filter((_, i) => i !== index));
  };

  const addBenefit = () => {
    const trimmedBenefit = benefitInput.trim();
    if (trimmedBenefit) {
      // Check if benefit exceeds character limit
      if (trimmedBenefit.length > 150) {
        alert('Each benefit must be 150 characters or less');
        return;
      }
      
      const currentBenefits = getValues('benefits') || [];
      
      // Check if benefit already exists
      if (currentBenefits.includes(trimmedBenefit)) {
        alert('This benefit has already been added');
        return;
      }
      
      // Check total number of benefits
      if (currentBenefits.length >= 15) {
        alert('Maximum 15 benefits allowed');
        return;
      }
      
      setValue('benefits', [...currentBenefits, trimmedBenefit]);
      setBenefitInput('');
    }
  };

  const removeBenefit = (index: number) => {
    const currentBenefits = getValues('benefits') || [];
    setValue('benefits', currentBenefits.filter((_, i) => i !== index));
  };

  const watchedSkills = watch('required_skills') || [];
  const watchedPreferredSkills = watch('preferred_skills') || [];
  const watchedBenefits = watch('benefits') || [];

  const onSubmit = async (data: JobFormData) => {
    try {
      setIsSubmitting(true);

      // Debug logging to see what data we're sending
      logger.debug('JobCreationForm - Form data before processing:', data);      // Validate skills length before processing
      const requiredSkills = Array.isArray(data.required_skills) ? data.required_skills : [];
      const preferredSkills = Array.isArray(data.preferred_skills) ? data.preferred_skills : [];
      
      // Check individual skill character limits
      const invalidRequiredSkills = requiredSkills.filter(skill => skill.length > 50);
      const invalidPreferredSkills = preferredSkills.filter(skill => skill.length > 50);
      
      if (invalidRequiredSkills.length > 0) {
        alert('Some required skills exceed 50 character limit. Please shorten them.');
        return;
      }
      
      if (invalidPreferredSkills.length > 0) {
        alert('Some preferred skills exceed 50 character limit. Please shorten them.');
        return;
      }

      // Explicitly map all fields to ensure they're all included and in the correct format
      const jobData = {
        title: data.title,
        description: data.description,
        benefits: Array.isArray(data.benefits) ? JSON.stringify(data.benefits) : '[]',
        location: data.location,
        location_type: data.location_type, 
        job_type: data.job_type,
        experience_level: (data.is_fresher ? 'entry' : `${data.experience_years || 1} years`) as any, 
        salary_min: data.salary_min ? Number(data.salary_min) : undefined,
        salary_max: data.salary_max ? Number(data.salary_max) : undefined,
        currency: data.currency,
        required_skills: requiredSkills.filter(skill => skill.trim().length > 0),
        preferred_skills: preferredSkills.filter(skill => skill.trim().length > 0),
        posted_date: data.posted_date,
        application_deadline: data.application_deadline,
        is_remote_friendly: Boolean(data.is_remote_friendly),
        featured: Boolean(data.featured),
        urgent: Boolean(data.urgent),
        category_id: data.category_id ? Number(data.category_id) : undefined,
        status: data.status || 'active',
        company_id: companyId ? Number(companyId) : undefined
      };

      // Debug logging to see what data we're sending to backend
      logger.debug('JobCreationForm - Processed job data being sent to backend:', jobData);

      let result: JobListing;
      if (editJob) {
        result = await JobService.updateJob(editJob.id, jobData);
      } else {
        result = await JobService.createJob(jobData);
      }

      logger.debug('JobCreationForm - Backend response:', result);
      onJobCreated(result);
    } catch (error: any) {
      logger.error('Error saving job:', error);
      
      let errorMessage = 'Failed to save job. Please try again.';
      
      // Extract and display validation errors if available
      if (error.response && error.response.data) {
        logger.error('Error response data:', error.response.data);
        
        if (error.response.data.message) {
          errorMessage = error.response.data.message;
        }
        
        // Display validation errors if available
        if (error.response.data.errors) {
          const errorDetails = Object.entries(error.response.data.errors)
            .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
            .join('\n');
          
          errorMessage += '\n\nValidation errors:\n' + errorDetails;
        }
      }
      
      alert(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-2 sm:p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg sm:max-w-2xl lg:max-w-4xl max-h-[95vh] sm:max-h-[90vh] overflow-y-auto flex flex-col">
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
          <h2 className="text-xl font-semibold text-gray-900">
            {editJob ? 'Edit Job' : 'Create New Job'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <FiX className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit as any)} className="p-4 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Job Title */}
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job Title *
              </label>
              <input
                {...register('title', { required: 'Job title is required' })}
                type="text"
                className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                placeholder="e.g. Senior Frontend Developer"
              />
              {errors.title && (
                <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
              )}
            </div>

            {/* Job Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job Type *
              </label>
              <select
                {...register('job_type', { required: 'Job type is required' })}
                className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
              >
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
            </div>

            {/* Location */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location *
              </label>
              <input
                {...register('location', { required: 'Location is required' })}
                type="text"
                placeholder="e.g., Mumbai, Delhi, Bangalore"
                className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
              />
              {errors.location && (
                <p className="mt-1 text-sm text-red-600">{errors.location.message}</p>
              )}
            </div>

            {/* Location Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location Type *
              </label>
              <select
                {...register('location_type', { required: 'Location type is required' })}
                className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
              >
                <option value="onsite">On-site</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>

            {/* Experience Level */}
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Experience Required *
              </label>
              
              {/* Radio Button Selection */}
              <div className="space-y-3">
                <label className="flex items-center cursor-pointer p-3 border border-gray-200 rounded-lg hover:border-teal-300 hover:bg-teal-50 transition-colors">
                  <input
                    type="radio"
                    name="experience_type"
                    value="fresher"
                    checked={watch('is_fresher') === true}
                    onChange={() => {
                      setValue('is_fresher', true);
                      setValue('experience_years', 0);
                    }}
                    className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300"
                  />
                  <div className="ml-3">
                    <span className="text-sm font-medium text-gray-900">Entry Level / Fresher</span>
                    <p className="text-xs text-gray-500 mt-1">For candidates with no prior work experience</p>
                  </div>
                </label>
                
                <label className="flex items-center cursor-pointer p-3 border border-gray-200 rounded-lg hover:border-teal-300 hover:bg-teal-50 transition-colors">
                  <input
                    type="radio"
                    name="experience_type"
                    value="experienced"
                    checked={watch('is_fresher') === false}
                    onChange={() => {
                      setValue('is_fresher', false);
                      setValue('experience_years', undefined);
                    }}
                    className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300"
                  />
                  <div className="ml-3 flex-1">
                    <span className="text-sm font-medium text-gray-900">Experienced Candidates</span>
                    <p className="text-xs text-gray-500 mt-1">Specify minimum years of experience required</p>
                  </div>
                </label>
              </div>
              
              {/* Experience Input (shown only for experienced) */}
              {watch('is_fresher') === false && (
                <div className="mt-4 p-3 bg-gray-50 rounded-lg border">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Minimum Experience Required
                  </label>
                  <div className="flex items-center gap-3">
                    <div className="w-24">
                      <input
                        type="number"
                        min="0"
                        max="50"
                        step="0.5"
                        value={watch('experience_years') || ''}
                        onChange={(e) => {
                          const value = e.target.value;
                          setValue('experience_years', value ? parseFloat(value) : undefined);
                        }}
                        placeholder="3"
                        className="w-full h-10 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-center text-sm"
                        required
                      />
                    </div>
                    <span className="text-sm text-gray-600">years of experience</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Example: Enter "3" for 3 years, "2.5" for 2.5 years</p>
                </div>
              )}
            </div>

            {/* Category */}
            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category (Parent/Subcategory)
              </label>
              <CategoryTreeSelect
                value={watch('category_id') || null}
                onChange={(categoryId, category) => {
                  setValue('category_id', categoryId || undefined);
                }}
                placeholder="Select Category or Subcategory"
                showJobCounts={false}
                allowParentSelection={true}
                categories={categories}
                className="w-full"
              />
              {errors.category_id && (
                <p className="mt-1 text-sm text-red-600">{errors.category_id.message}</p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                You can select either a parent category or a subcategory
              </p>
            </div>
          </div>

          {/* Salary Range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Salary Range
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <input
                  {...register('salary_min')}
                  type="number"
                  className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                  placeholder="Min salary"
                />
              </div>
              <div>
                <input
                  {...register('salary_max')}
                  type="number"
                  className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                  placeholder="Max salary"
                />
              </div>              <div>                <select
                  {...register('currency')}
                  className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>                  <option value="CAD">CAD (C$)</option>
                  <option value="AUD">AUD (A$)</option>
                  <option value="SGD">SGD (S$)</option>
                </select>
              </div>
            </div>
          </div>          {/* Skills */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Required Skills ({watchedSkills.length}/20)
            </label>
            <div className="flex flex-row gap-2 mb-2">
              <div className="flex-1">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  maxLength={50}
                  className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                  placeholder="Add a skill (max 50 characters)"
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                />
                <div className="text-xs text-gray-500 mt-1">
                  {skillInput.length}/50 characters
                </div>
              </div>
              <button
                type="button"
                onClick={addSkill}
                disabled={watchedSkills.length >= 20 || skillInput.trim().length === 0}
                className="h-10 w-10 flex items-center justify-center bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FiPlus className="w-4 h-4" />
              </button>
            </div>
            {watchedSkills.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {watchedSkills.map((skill, index) => (
                  <span
                    key={`skill-${skill}-${index}`}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-teal-100 text-teal-800"
                  >
                    <span className="max-w-xs truncate" title={skill}>{skill}</span>
                    <button
                      type="button"
                      onClick={() => removeSkill(index)}
                      className="ml-2 text-teal-600 hover:text-teal-800"
                    >
                      <FiX className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="text-xs text-gray-500 mt-2">
              💡 Tip: Keep skills concise (e.g., "React", "Node.js", "Python"). Each skill should be 50 characters or less.
            </div>
          </div>

          {/* Preferred Skills */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Preferred Skills (Nice to Have) ({watchedPreferredSkills.length}/15)
            </label>
            <div className="flex flex-row gap-2 mb-2">
              <div className="flex-1">
                <input
                  type="text"
                  value={preferredSkillInput}
                  onChange={(e) => setPreferredSkillInput(e.target.value)}
                  maxLength={50}
                  className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                  placeholder="Add a preferred skill (max 50 characters)"
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addPreferredSkill())}
                />
                <div className="text-xs text-gray-500 mt-1">
                  {preferredSkillInput.length}/50 characters
                </div>
              </div>
              <button
                type="button"
                onClick={addPreferredSkill}
                disabled={watchedPreferredSkills.length >= 15 || preferredSkillInput.trim().length === 0}
                className="h-10 w-10 flex items-center justify-center bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FiPlus className="w-4 h-4" />
              </button>
            </div>
            {watchedPreferredSkills.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {watchedPreferredSkills.map((skill, index) => (
                  <span
                    key={`preferred-skill-${skill}-${index}`}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
                  >
                    <span className="max-w-xs truncate" title={skill}>{skill}</span>
                    <button
                      type="button"
                      onClick={() => removePreferredSkill(index)}
                      className="ml-2 text-blue-600 hover:text-blue-800"
                    >
                      <FiX className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="text-xs text-gray-500 mt-2">
              💡 Tip: Add skills that would be nice to have but aren't strictly required for the role.
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Job Description *
            </label>
            <textarea
              {...register('description', { required: 'Job description is required' })}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
              placeholder="Describe the role, responsibilities, and what makes this opportunity exciting..."
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
            )}
          </div>

          {/* Benefits */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Benefits & Perks ({watchedBenefits.length}/15)
            </label>
            <div className="flex flex-col sm:flex-row gap-2 mb-2">
              <div className="flex-1">
                <input
                  type="text"
                  value={benefitInput}
                  onChange={(e) => setBenefitInput(e.target.value)}
                  maxLength={150}
                  className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
                  placeholder="Add a benefit (e.g., Health insurance, Flexible working hours)"
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addBenefit())}
                />
                <div className="text-xs text-gray-500 mt-1">
                  {benefitInput.length}/150 characters
                </div>
              </div>
              <button
                type="button"
                onClick={addBenefit}
                disabled={watchedBenefits.length >= 15 || benefitInput.trim().length === 0}
                className="h-10 w-10 flex items-center justify-center bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed self-start"
              >
                <FiPlus className="w-4 h-4" />
              </button>
            </div>
            {watchedBenefits.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                {watchedBenefits.map((benefit, index) => (
                  <div key={`benefit-${benefit}-${index}`} className="flex items-center gap-3 p-3 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
                    <div className="flex-1">
                      <span className="text-sm text-gray-800">{benefit}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeBenefit(index)}
                      className="text-red-500 hover:text-red-700 p-1"
                      title="Remove benefit"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="text-xs text-gray-500 mt-2">
              💡 Tip: Highlight attractive benefits like insurance, remote work, learning opportunities, or company culture perks.
            </div>
          </div>

          {/* Date Fields */}
          <div className="grid grid-cols-2 gap-4">
            {/* Job Post Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job Post Date
              </label>
              <input
                {...register('posted_date')}
                type="date"
                min={new Date().toISOString().split('T')[0]}
                className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
              />
              <p className="text-xs text-gray-500 mt-1">When will this job be posted?</p>
            </div>

            {/* Application Deadline */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Application Deadline
              </label>
              <input
                {...register('application_deadline')}
                type="date"
                min={new Date().toISOString().split('T')[0]}
                className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
              />
              <p className="text-xs text-gray-500 mt-1">When should applications close?</p>
            </div>
          </div>          {/* Job Status */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Job Status
            </label>
            <select
              {...register('status', { required: 'Status is required' })}
              className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm"
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="published">Published</option>
              <option value="paused">Paused</option>
              <option value="closed">Closed</option>
              <option value="expired">Expired</option>
            </select>
            {errors.status && (
              <p className="mt-1 text-sm text-red-600">{errors.status.message}</p>
            )}
          </div>



          {/* Submit Buttons */}
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 sm:space-x-4 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Saving...' : editJob ? 'Update Job' : 'Create Job'}
              </button>
            </div>
        </form>
      </div>
    </div>
  );
};

export default JobCreationForm;
