'use client';

import React, { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter, useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import {
  FaBriefcase,
  FaBuilding,
  FaMapMarkerAlt,
  FaDollarSign,
  FaClock,
  FaCheck,
  FaTimes,
  FaStar,
  FaExclamationTriangle,
  FaPlus,
  FaTrash,
  FaSearch,
  FaArrowLeft
} from 'react-icons/fa';
import { FiX, FiPlus as FiPlusIcon, FiTrash2 } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

interface Company {
  id: number;
  name: string;
  slug?: string;
  logo_url?: string;
  email?: string;
  phone?: string;
  description?: string;
  industry?: string;
  size?: string;
  founded?: number;
  website?: string;
  headquarters?: string;
  cover_image_url?: string;
  employees?: number;
  verified?: number;
  rating?: number;
}

interface JobCategory {
  id: number;
  name: string;
  slug?: string;
}

interface JobFormData {
  title: string;
  company_id: number;
  description: string;
  benefits?: string[];
  location: string;
  location_type: 'remote' | 'hybrid' | 'onsite';
  job_type: 'full-time' | 'part-time' | 'contract' | 'internship';
  is_fresher: boolean;
  experience_years?: number;
  salary_min?: number;
  salary_max?: number;
  currency?: string;
  required_skills: string[];
  preferred_skills?: string[];
  posted_at?: string;
  application_deadline?: string;
  featured: boolean;
  job_category_id?: number;
  status: 'draft' | 'active' | 'published' | 'paused' | 'closed' | 'expired';
  questions?: Array<{
    question: string;
    required: boolean;
  }>;
}

export default function EditJobPage() {
  const router = useRouter();
  const params = useParams();
  const jobId = params.id as string;
  const { token } = useAdminAuth();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [categories, setCategories] = useState<JobCategory[]>([]);
  const [filteredCompanies, setFilteredCompanies] = useState<Company[]>([]);
  const [companySearchTerm, setCompanySearchTerm] = useState('');
  const [showCompanyDropdown, setShowCompanyDropdown] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const companySearchRef = useRef<HTMLDivElement>(null);

  // Skills Autocomplete States
  const [skillSuggestions, setSkillSuggestions] = useState<string[]>([]);
  const [preferredSkillSuggestions, setPreferredSkillSuggestions] = useState<string[]>([]);
  const [showSkillSuggestions, setShowSkillSuggestions] = useState(false);
  const [showPreferredSkillSuggestions, setShowPreferredSkillSuggestions] = useState(false);
  const skillInputRef = useRef<HTMLDivElement>(null);
  const preferredSkillInputRef = useRef<HTMLDivElement>(null);

  const { register, handleSubmit, formState: { errors }, watch, setValue, getValues, reset } = useForm<JobFormData>({
    defaultValues: {
      location_type: 'onsite',
      job_type: 'full-time',
      is_fresher: false,
      currency: 'INR',
      required_skills: [],
      preferred_skills: [],
      benefits: [],
      featured: false,
      status: 'active',
      questions: [],
    }
  });

  // Form input states for dynamic arrays
  const [skillInput, setSkillInput] = useState('');
  const [preferredSkillInput, setPreferredSkillInput] = useState('');
  const [questionInput, setQuestionInput] = useState('');
  const [benefitInput, setBenefitInput] = useState('');

  const watchIsFresher = watch('is_fresher');

  // Fetch job data, companies and categories
  useEffect(() => {
    if (token) {
      fetchJobData();
      fetchCompanies();
      fetchCategories();
    }
  }, [jobId, token]);

  // Handle click outside to close company dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (companySearchRef.current && !companySearchRef.current.contains(event.target as Node)) {
        setShowCompanyDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter companies based on search term
  useEffect(() => {
    if (companySearchTerm.trim() === '') {
      setFilteredCompanies(companies);
    } else {
      const filtered = companies.filter(company =>
        company.name.toLowerCase().includes(companySearchTerm.toLowerCase()) ||
        (company.slug && company.slug.toLowerCase().includes(companySearchTerm.toLowerCase()))
      );
      setFilteredCompanies(filtered);
    }
  }, [companySearchTerm, companies]);

  const fetchJobData = async () => {
    try {
      setIsLoading(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const response = await fetch(`${API_URL}/admin/jobs/${jobId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        }
      });

      if (response.ok) {
        const result = await response.json();
        const jobData = result.job || result.data || result;

        logger.debug('Fetched job data:', jobData);

        // Map backend data to form structure
        reset({
          title: jobData.title || '',
          company_id: jobData.company_id || 0,
          description: jobData.description || '',
          location: jobData.location || '',
          location_type: (jobData.location_type || 'onsite').toLowerCase() as any,
          job_type: (jobData.job_type || jobData.type || 'full-time').toLowerCase() as any,
          is_fresher: jobData.is_fresher || false,
          experience_years: jobData.experience_years || jobData.min_experience || 0,
          salary_min: jobData.salary_min || undefined,
          salary_max: jobData.salary_max || undefined,
          currency: jobData.currency || 'INR',
          required_skills: Array.isArray(jobData.required_skills) ? jobData.required_skills :
            (jobData.skills ? (Array.isArray(jobData.skills) ? jobData.skills : []) : []),
          preferred_skills: Array.isArray(jobData.preferred_skills) ? jobData.preferred_skills : [],
          benefits: Array.isArray(jobData.benefits) ? jobData.benefits : [],
          posted_at: jobData.posted_at ? jobData.posted_at.split('T')[0] : undefined,
          application_deadline: jobData.application_deadline ? jobData.application_deadline.split('T')[0] : undefined,
          featured: jobData.featured || jobData.is_featured || false,
          job_category_id: jobData.job_category_id || jobData.category_id || undefined,
          status: jobData.status || 'active',
          questions: Array.isArray(jobData.questions) ? jobData.questions : [],
        });

        // Set selected company
        if (jobData.company) {
          setSelectedCompany(jobData.company);
          setCompanySearchTerm(jobData.company.name);
        }

      } else {
        toast.error('Failed to fetch job data');
        logger.error('Failed to fetch job:', response.status);
      }
    } catch (error) {
      logger.error('Error fetching job:', error);
      toast.error('Error loading job data');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCompanies = async () => {
    try {
      if (!token) return;

      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const response = await fetch(`${API_URL}/companies`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const data: any = await response.json();
        let companiesList: Company[] = [];

        if (data.data && data.data.data && Array.isArray(data.data.data)) {
          companiesList = data.data.data;
        } else if (data.data && Array.isArray(data.data)) {
          companiesList = data.data;
        } else if (Array.isArray(data)) {
          companiesList = data;
        }

        setCompanies(companiesList);
        setFilteredCompanies(companiesList);
      }
    } catch (error: any) {
      logger.error('Error fetching companies:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      if (!token) return;

      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const response = await fetch(`${API_URL}/job-categories`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const data: any = await response.json();
        setCategories(data.data || []);
      }
    } catch (error: any) {
      logger.error('Error fetching categories:', error);
    }
  };

  // Handle company selection
  const handleCompanySelect = (company: Company) => {
    setSelectedCompany(company);
    setCompanySearchTerm(company.name);
    setValue('company_id', company.id);
    setShowCompanyDropdown(false);
  };

  // Fetch skill suggestions from backend
  const fetchSkillSuggestions = async (query: string, isPreferred: boolean = false) => {
    logger.debug('fetchSkillSuggestions called with:', { query, isPreferred, tokenExists: !!token });

    if (!query || query.length < 2) {
      logger.debug('Query too short, clearing suggestions');
      if (isPreferred) {
        setPreferredSkillSuggestions([]);
      } else {
        setSkillSuggestions([]);
      }
      return;
    }

    if (!token) {
      logger.error('No admin token available for skills API');
      return;
    }

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const url = `${API_URL}/admin/jobs/suggest-skills?query=${encodeURIComponent(query)}`;
      logger.debug('Fetching skills from:', url);

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        }
      });

      logger.debug('Skills API response status:', response.status);

      if (response.ok) {
        const result = await response.json();
        logger.debug('Skills API result:', result);

        const suggestions = result.suggestions || [];
        logger.debug('Setting suggestions:', suggestions.length, 'items');

        if (isPreferred) {
          setPreferredSkillSuggestions(suggestions);
        } else {
          setSkillSuggestions(suggestions);
        }
      } else {
        const errorText = await response.text();
        logger.error('Skills API error response:', response.status, errorText);
      }
    } catch (error) {
      logger.error('Error fetching skill suggestions:', error);
    }
  };

  // Add skill (comma-separated support)
  const addSkill = () => {
    if (skillInput.trim()) {
      const currentSkills = getValues('required_skills') || [];

      // Split by comma and process each skill
      const skills = skillInput.split(',').map(s => s.trim()).filter(s => s.length > 0);
      const uniqueSkills = skills.filter(skill => !currentSkills.includes(skill));

      if (uniqueSkills.length > 0) {
        setValue('required_skills', [...currentSkills, ...uniqueSkills]);
        setSkillInput('');
        setShowSkillSuggestions(false);
        setSkillSuggestions([]);
      }
    }
  };

  // Add preferred skill (comma-separated support)
  const addPreferredSkill = () => {
    if (preferredSkillInput.trim()) {
      const currentSkills = getValues('preferred_skills') || [];

      // Split by comma and process each skill
      const skills = preferredSkillInput.split(',').map(s => s.trim()).filter(s => s.length > 0);
      const uniqueSkills = skills.filter(skill => !currentSkills.includes(skill));

      if (uniqueSkills.length > 0) {
        setValue('preferred_skills', [...currentSkills, ...uniqueSkills]);
        setPreferredSkillInput('');
        setShowPreferredSkillSuggestions(false);
        setPreferredSkillSuggestions([]);
      }
    }
  };

  // Handle skill suggestion click
  const handleSkillSuggestionClick = (skill: string, isPreferred: boolean = false) => {
    if (isPreferred) {
      const currentSkills = getValues('preferred_skills') || [];
      if (!currentSkills.includes(skill)) {
        setValue('preferred_skills', [...currentSkills, skill]);
      }
      setPreferredSkillInput('');
      setShowPreferredSkillSuggestions(false);
      setPreferredSkillSuggestions([]);
    } else {
      const currentSkills = getValues('required_skills') || [];
      if (!currentSkills.includes(skill)) {
        setValue('required_skills', [...currentSkills, skill]);
      }
      setSkillInput('');
      setShowSkillSuggestions(false);
      setSkillSuggestions([]);
    }
  };

  // Handle click outside to close skill suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (skillInputRef.current && !skillInputRef.current.contains(event.target as Node)) {
        setShowSkillSuggestions(false);
      }
      if (preferredSkillInputRef.current && !preferredSkillInputRef.current.contains(event.target as Node)) {
        setShowPreferredSkillSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const addBenefit = () => {
    if (benefitInput.trim()) {
      const currentBenefits = getValues('benefits') || [];
      setValue('benefits', [...currentBenefits, benefitInput.trim()]);
      setBenefitInput('');
    }
  };

  const removeBenefit = (index: number) => {
    const currentBenefits = getValues('benefits') || [];
    setValue('benefits', currentBenefits.filter((_, i) => i !== index));
  };

  const removeSkill = (index: number) => {
    const currentSkills = getValues('required_skills') || [];
    setValue('required_skills', currentSkills.filter((_, i) => i !== index));
  };

  const removePreferredSkill = (index: number) => {
    const currentSkills = getValues('preferred_skills') || [];
    setValue('preferred_skills', currentSkills.filter((_, i) => i !== index));
  };

  const addQuestion = () => {
    if (questionInput.trim()) {
      const currentQuestions = getValues('questions') || [];
      setValue('questions', [...currentQuestions, { question: questionInput.trim(), required: false }]);
      setQuestionInput('');
    }
  };

  const removeQuestion = (index: number) => {
    const currentQuestions = getValues('questions') || [];
    setValue('questions', currentQuestions.filter((_, i) => i !== index));
  };

  const toggleQuestionRequired = (index: number) => {
    const currentQuestions = getValues('questions') || [];
    const updatedQuestions = [...currentQuestions];
    updatedQuestions[index].required = !updatedQuestions[index].required;
    setValue('questions', updatedQuestions);
  };

  const onSubmit = async (data: JobFormData) => {
    try {
      setIsSubmitting(true);

      if (!selectedCompany) {
        toast.error('Please select a company');
        return;
      }

      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      // Prepare the data
      const jobData = {
        ...data,
        company_id: selectedCompany.id,
      };

      logger.debug('Updating job with data:', jobData);

      const response = await fetch(`${API_URL}/admin/jobs/${jobId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(jobData),
      });

      if (response.ok) {
        toast.success('Job updated successfully!');
        router.push('/admin/jobs');
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to update job');
        logger.error('Failed to update job:', errorData);
      }
    } catch (error: any) {
      logger.error('Error updating job:', error);
      toast.error(error.message || 'Failed to update job');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading job data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/admin/jobs')}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <FaArrowLeft className="mr-2" />
            Back to Jobs
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Edit Job Posting</h1>
          <p className="text-gray-600 mt-2">Update job details and requirements</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-lg shadow-md p-6 space-y-6">

          {/* Basic Information */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <FaBriefcase className="mr-2" />
              Basic Information
            </h2>

            {/* Job Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job Title *
              </label>
              <input
                type="text"
                {...register('title', { required: 'Job title is required' })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., Senior React Developer"
              />
              {errors.title && (
                <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
              )}
            </div>

            {/* Company Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company *
              </label>
              <div ref={companySearchRef} className="relative">
                <div className="relative">
                  <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={companySearchTerm}
                    onChange={(e) => {
                      setCompanySearchTerm(e.target.value);
                      setShowCompanyDropdown(true);
                    }}
                    onFocus={() => setShowCompanyDropdown(true)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Search for a company..."
                  />
                </div>

                {showCompanyDropdown && filteredCompanies.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    {filteredCompanies.map((company) => (
                      <button
                        key={company.id}
                        type="button"
                        onClick={() => handleCompanySelect(company)}
                        className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center space-x-3 border-b border-gray-100 last:border-b-0"
                      >
                        {company.logo_url && (
                          <img
                            src={company.logo_url}
                            alt={company.name}
                            className="w-8 h-8 rounded object-cover"
                          />
                        )}
                        <div>
                          <div className="font-medium text-gray-900">{company.name}</div>
                          {company.industry && (
                            <div className="text-xs text-gray-500">{company.industry}</div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {selectedCompany && (
                  <div className="mt-2 p-3 bg-blue-50 rounded-lg flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {selectedCompany.logo_url && (
                        <img
                          src={selectedCompany.logo_url}
                          alt={selectedCompany.name}
                          className="w-10 h-10 rounded object-cover"
                        />
                      )}
                      <div>
                        <div className="font-medium text-gray-900">{selectedCompany.name}</div>
                        {selectedCompany.industry && (
                          <div className="text-sm text-gray-600">{selectedCompany.industry}</div>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCompany(null);
                        setCompanySearchTerm('');
                        setValue('company_id', 0);
                      }}
                      className="text-gray-400 hover:text-red-500"
                    >
                      <FiX size={20} />
                    </button>
                  </div>
                )}
              </div>
              {errors.company_id && (
                <p className="mt-1 text-sm text-red-600">{errors.company_id.message}</p>
              )}
            </div>

            {/* Job Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job Type *
              </label>
              <select
                {...register('job_type', { required: 'Job type is required' })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select job type</option>
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
              {errors.job_type && (
                <p className="mt-1 text-sm text-red-600">{errors.job_type.message}</p>
              )}
            </div>

            {/* Location Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location Type *
              </label>
              <select
                {...register('location_type', { required: 'Location type is required' })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Select location type</option>
                <option value="onsite">On-site</option>
                <option value="hybrid">Hybrid</option>
                <option value="remote">Remote</option>
              </select>
              {errors.location_type && (
                <p className="mt-1 text-sm text-red-600">{errors.location_type.message}</p>
              )}
            </div>

            {/* Location */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location *
              </label>
              <div className="relative">
                <FaMapMarkerAlt className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  {...register('location', { required: 'Location is required' })}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Mumbai, Maharashtra, India"
                />
              </div>
              {errors.location && (
                <p className="mt-1 text-sm text-red-600">{errors.location.message}</p>
              )}
            </div>
          </div>

          {/* Experience Requirements */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <FaClock className="mr-2" />
              Experience Required *
            </h2>

            <div className="space-y-4">
              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="radio"
                  checked={watchIsFresher === true}
                  onChange={() => {
                    setValue('is_fresher', true);
                    setValue('experience_years', undefined);
                  }}
                  className="w-4 h-4 text-blue-600"
                />
                <div>
                  <div className="font-medium">Entry Level / Fresher</div>
                  <div className="text-sm text-gray-600">For candidates with no prior work experience</div>
                </div>
              </label>

              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="radio"
                  checked={watchIsFresher === false}
                  onChange={() => setValue('is_fresher', false)}
                  className="w-4 h-4 text-blue-600"
                />
                <div>
                  <div className="font-medium">Experienced Candidates</div>
                  <div className="text-sm text-gray-600">Specify minimum years of experience required</div>
                </div>
              </label>

              {!watchIsFresher && (
                <div className="ml-7 mt-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Minimum Experience Required
                  </label>
                  <div className="flex items-center space-x-3">
                    <input
                      type="number"
                      {...register('experience_years', {
                        required: !watchIsFresher ? 'Experience years required' : false,
                        min: { value: 0, message: 'Experience must be at least 0' },
                      })}
                      className="w-32 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="3"
                      step="0.5"
                    />
                    <span className="text-gray-600">years of experience</span>
                  </div>
                  <p className="mt-1 text-sm text-gray-500">Example: Enter "3" for 3 years, "2.5" for 2.5 years</p>
                  {errors.experience_years && (
                    <p className="mt-1 text-sm text-red-600">{errors.experience_years.message}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category
            </label>
            <select
              {...register('job_category_id')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          {/* Salary Range */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <FaDollarSign className="mr-2" />
              Salary Range
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Min salary
                </label>
                <input
                  type="number"
                  {...register('salary_min', { min: 0 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="50000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Max salary
                </label>
                <input
                  type="number"
                  {...register('salary_max', { min: 0 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="80000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Currency
                </label>
                <select
                  {...register('currency')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Required Skills */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Required Skills *
            </label>
            <p className="text-sm text-gray-600 mb-3">
              💡 Type to search or enter comma-separated skills (e.g., "JavaScript, React, Node.js")
            </p>
            <div ref={skillInputRef} className="relative">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => {
                    const value = e.target.value;
                    setSkillInput(value);
                    logger.debug('Skill input changed:', value);

                    // Only fetch suggestions if 2+ chars and no comma
                    if (value.length >= 2 && !value.includes(',')) {
                      fetchSkillSuggestions(value, false);
                      setShowSkillSuggestions(true);
                    } else {
                      setShowSkillSuggestions(false);
                      setSkillSuggestions([]);
                    }
                  }}
                  onFocus={() => {
                    logger.debug('Skill input focused, current value:', skillInput);
                    if (skillInput.length >= 2 && !skillInput.includes(',')) {
                      fetchSkillSuggestions(skillInput, false);
                      setShowSkillSuggestions(true);
                    }
                  }}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Type a skill or comma-separated skills..."
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
                >
                  <FaPlus className="mr-2" />
                  Add
                </button>
              </div>

              {process.env.NODE_ENV === 'development' && (
                <div className="text-xs text-gray-500 mt-1">
                  Debug: showSuggestions={showSkillSuggestions.toString()}, suggestions={skillSuggestions.length}
                </div>
              )}

              {/* Skills Autocomplete Dropdown */}
              {showSkillSuggestions && skillSuggestions.length > 0 && (
                <div className="absolute z-50 w-full bg-white border-2 border-teal-300 rounded-lg shadow-2xl max-h-60 overflow-y-auto mt-1">
                  <div className="px-3 py-2 text-xs text-gray-500 bg-gray-50 border-b">
                    Suggested skills ({skillSuggestions.length})
                  </div>
                  {skillSuggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSkillSuggestionClick(suggestion, false)}
                      className="w-full px-3 py-2 text-left hover:bg-teal-50 text-sm border-b border-gray-100 last:border-b-0"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Display added skills */}
            <div className="flex flex-wrap gap-2 mt-3">
              {(watch('required_skills') || []).map((skill, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => removeSkill(index)}
                    className="ml-2 text-blue-600 hover:text-blue-800"
                  >
                    <FiX size={16} />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Preferred Skills */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Preferred Skills (Nice to Have)
            </label>
            <p className="text-sm text-gray-600 mb-3">
              💡 Type to search or enter comma-separated skills
            </p>
            <div ref={preferredSkillInputRef} className="relative">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={preferredSkillInput}
                  onChange={(e) => {
                    const value = e.target.value;
                    setPreferredSkillInput(value);

                    if (value.length >= 2 && !value.includes(',')) {
                      fetchSkillSuggestions(value, true);
                      setShowPreferredSkillSuggestions(true);
                    } else {
                      setShowPreferredSkillSuggestions(false);
                      setPreferredSkillSuggestions([]);
                    }
                  }}
                  onFocus={() => {
                    if (preferredSkillInput.length >= 2 && !preferredSkillInput.includes(',')) {
                      fetchSkillSuggestions(preferredSkillInput, true);
                      setShowPreferredSkillSuggestions(true);
                    }
                  }}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addPreferredSkill();
                    }
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Type a skill or comma-separated skills..."
                />
                <button
                  type="button"
                  onClick={addPreferredSkill}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center"
                >
                  <FaPlus className="mr-2" />
                  Add
                </button>
              </div>

              {process.env.NODE_ENV === 'development' && (
                <div className="text-xs text-gray-500 mt-1">
                  Debug: showSuggestions={showPreferredSkillSuggestions.toString()}, suggestions={preferredSkillSuggestions.length}
                </div>
              )}

              {/* Preferred Skills Autocomplete Dropdown */}
              {showPreferredSkillSuggestions && preferredSkillSuggestions.length > 0 && (
                <div className="absolute z-50 w-full bg-white border-2 border-blue-300 rounded-lg shadow-2xl max-h-60 overflow-y-auto mt-1">
                  <div className="px-3 py-2 text-xs text-gray-500 bg-gray-50 border-b">
                    Suggested skills ({preferredSkillSuggestions.length})
                  </div>
                  {preferredSkillSuggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSkillSuggestionClick(suggestion, true)}
                      className="w-full px-3 py-2 text-left hover:bg-blue-50 text-sm border-b border-gray-100 last:border-b-0"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Display added preferred skills */}
            <div className="flex flex-wrap gap-2 mt-3">
              {(watch('preferred_skills') || []).map((skill, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-green-100 text-green-800"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => removePreferredSkill(index)}
                    className="ml-2 text-green-600 hover:text-green-800"
                  >
                    <FiX size={16} />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Job Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Job Description *
            </label>
            <textarea
              {...register('description', { required: 'Job description is required' })}
              rows={8}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Provide a detailed description of the role, responsibilities, and requirements..."
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
            )}
          </div>

          {/* Benefits & Perks */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Benefits & Perks
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                value={benefitInput}
                onChange={(e) => setBenefitInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addBenefit();
                  }
                }}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Add a benefit (e.g., Health insurance, Flexible working hours)"
              />
              <button
                type="button"
                onClick={addBenefit}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center"
              >
                <FaPlus className="mr-2" />
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {(watch('benefits') || []).map((benefit, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-purple-100 text-purple-800"
                >
                  {benefit}
                  <button
                    type="button"
                    onClick={() => removeBenefit(index)}
                    className="ml-2 text-purple-600 hover:text-purple-800"
                  >
                    <FiX size={16} />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Job Post Date */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job Post Date
              </label>
              <input
                type="date"
                {...register('posted_at')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="dd-mm-yyyy"
              />
              <p className="mt-1 text-sm text-gray-500">When will this job be posted?</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Application Deadline
              </label>
              <input
                type="date"
                {...register('application_deadline')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="dd-mm-yyyy"
              />
              <p className="mt-1 text-sm text-gray-500">When should applications close?</p>
            </div>
          </div>

          {/* Job Status */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Job Status
            </label>
            <select
              {...register('status')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="published">Published</option>
              <option value="paused">Paused</option>
              <option value="closed">Closed</option>
              <option value="expired">Expired</option>
            </select>
          </div>

          {/* Additional Options */}
          <div className="space-y-3">
            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                {...register('featured')}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">
                Feature this job (additional cost may apply)
              </span>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 pt-6 border-t">
            <button
              type="button"
              onClick={() => router.push('/admin/jobs')}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Updating...
                </>
              ) : (
                <>
                  <FaCheck className="mr-2" />
                  Update Job
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
