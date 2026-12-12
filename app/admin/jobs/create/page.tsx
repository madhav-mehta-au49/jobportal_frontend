'use client';

import React, { useState, useEffect, useRef } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter } from 'next/navigation';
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
  posted_date?: string;
  application_deadline?: string;
  is_remote_friendly: boolean;
  featured: boolean;
  urgent: boolean;
  category_id?: number;
  status: 'draft' | 'active' | 'published' | 'paused' | 'closed' | 'expired';
  questions?: Array<{
    question: string;
    required: boolean;
  }>;
}

export default function CreateJobPage() {
  const router = useRouter();
  const { token } = useAdminAuth(); // Use admin token from context
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [categories, setCategories] = useState<JobCategory[]>([]);
  const [filteredCompanies, setFilteredCompanies] = useState<Company[]>([]);
  const [companySearchTerm, setCompanySearchTerm] = useState('');
  const [showCompanyDropdown, setShowCompanyDropdown] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const companySearchRef = useRef<HTMLDivElement>(null);

  // AI Job Parser States
  const [showAIParser, setShowAIParser] = useState(false);
  const [rawJobDescription, setRawJobDescription] = useState('');
  const [isParsing, setIsParsing] = useState(false);

  // Skills Autocomplete States
  const [skillSuggestions, setSkillSuggestions] = useState<string[]>([]);
  const [preferredSkillSuggestions, setPreferredSkillSuggestions] = useState<string[]>([]);
  const [showSkillSuggestions, setShowSkillSuggestions] = useState(false);
  const [showPreferredSkillSuggestions, setShowPreferredSkillSuggestions] = useState(false);
  const skillInputRef = useRef<HTMLDivElement>(null);
  const preferredSkillInputRef = useRef<HTMLDivElement>(null);

  const { register, handleSubmit, formState: { errors }, watch, setValue, getValues } = useForm<JobFormData>({
    defaultValues: {
      location_type: 'onsite',
      job_type: 'full-time',
      is_fresher: false,
      currency: 'INR',
      required_skills: [],
      preferred_skills: [],
      benefits: [],
      is_remote_friendly: false,
      urgent: false,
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

  // Fetch companies and categories
  useEffect(() => {
    fetchCompanies();
    fetchCategories();
  }, []);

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

  const fetchCompanies = async () => {
    logger.debug('=== Starting fetchCompanies ===');
    try {
      if (!token) {
        logger.error('No admin token available');
        return;
      }
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      logger.debug('API_URL:', API_URL);
      logger.debug('Token exists:', !!token);

      const response = await fetch(`${API_URL}/companies`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      logger.debug('Response status:', response.status);
      logger.debug('Response ok:', response.ok);

      if (response.ok) {
        const data: any = await response.json();
        logger.debug('Companies API response in create page:', data);
        logger.debug('Data structure:', Object.keys(data));
        logger.debug('data.data:', data.data);
        logger.debug('data.data type:', typeof data.data);
        logger.debug('data.data keys:', data.data ? Object.keys(data.data) : 'undefined');

        // Handle different response structures
        let companiesData = [];
        if (data.data && data.data.data && Array.isArray(data.data.data)) {
          // Laravel paginated response: data.data.data
          companiesData = data.data.data;
          logger.debug('Case 1: Laravel paginated response (data.data.data)');
        } else if (data.data && Array.isArray(data.data)) {
          // Direct array in data.data
          companiesData = data.data;
          logger.debug('Case 2: data.data is array');
        } else if (Array.isArray(data)) {
          // Direct array response
          companiesData = data;
          logger.debug('Case 3: data is array');
        } else if (data.data && data.data.companies && Array.isArray(data.data.companies)) {
          // Companies nested in data.data.companies
          companiesData = data.data.companies;
          logger.debug('Case 4: data.data.companies is array');
        } else if (data.companies && Array.isArray(data.companies)) {
          // Companies nested in data.companies
          companiesData = data.companies;
          logger.debug('Case 5: data.companies is array');
        } else {
          logger.debug('No valid companies array found in response');
          logger.debug('Full data structure:', JSON.stringify(data, null, 2));
        }

        setCompanies(companiesData);
        setFilteredCompanies(companiesData);
        logger.debug('Companies loaded:', companiesData.length, 'companies');
        logger.debug('First few companies:', companiesData.slice(0, 3));
      } else {
        logger.error('Failed to fetch companies:', response.status);
        const errorText = await response.text();
        logger.error('Error response:', errorText);
        setCompanies([]);
        setFilteredCompanies([]);
      }
    } catch (error: any) {
      logger.error('Error fetching companies:', error);
      setCompanies([]);
      setFilteredCompanies([]);
    }
  };

  const fetchCategories = async () => {
    try {
      if (!token) {
        logger.error('No admin token available');
        return;
      }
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

  // Dynamic array management functions with comma-separated support
  const addSkill = () => {
    if (skillInput.trim()) {
      const currentSkills = getValues('required_skills') || [];

      // Check if input contains commas - split and add multiple skills
      const skills = skillInput.split(',').map(s => s.trim()).filter(s => s.length > 0);

      // Remove duplicates
      const uniqueSkills = skills.filter(skill => !currentSkills.includes(skill));

      setValue('required_skills', [...currentSkills, ...uniqueSkills]);
      setSkillInput('');
      setShowSkillSuggestions(false);
    }
  };

  const removeSkill = (index: number) => {
    const currentSkills = getValues('required_skills') || [];
    setValue('required_skills', currentSkills.filter((_, i) => i !== index));
  };

  const addPreferredSkill = () => {
    if (preferredSkillInput.trim()) {
      const currentSkills = getValues('preferred_skills') || [];

      // Check if input contains commas - split and add multiple skills
      const skills = preferredSkillInput.split(',').map(s => s.trim()).filter(s => s.length > 0);

      // Remove duplicates
      const uniqueSkills = skills.filter(skill => !currentSkills.includes(skill));

      setValue('preferred_skills', [...currentSkills, ...uniqueSkills]);
      setPreferredSkillInput('');
      setShowPreferredSkillSuggestions(false);
    }
  };

  const removePreferredSkill = (index: number) => {
    const currentSkills = getValues('preferred_skills') || [];
    setValue('preferred_skills', currentSkills.filter((_, i) => i !== index));
  };

  // Fetch skill suggestions from API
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

  // Handle skill suggestion selection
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

  // Parse job description with AI
  const parseJobWithAI = async () => {
    if (!rawJobDescription.trim()) {
      toast.error('Please paste a job description first');
      return;
    }

    if (rawJobDescription.length < 50) {
      toast.error('Job description is too short. Please provide a complete job posting.');
      return;
    }

    setIsParsing(true);

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      const response = await fetch(`${API_URL}/admin/jobs/parse-description`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ job_description: rawJobDescription })
      });

      if (response.ok) {
        const result = await response.json();
        const parsedData = result.data;

        // Auto-fill the form with parsed data
        if (parsedData.title) setValue('title', parsedData.title);
        if (parsedData.description) setValue('description', parsedData.description);
        if (parsedData.location) setValue('location', parsedData.location);
        if (parsedData.location_type) setValue('location_type', parsedData.location_type);
        if (parsedData.job_type) setValue('job_type', parsedData.job_type);
        if (parsedData.is_fresher !== undefined) setValue('is_fresher', parsedData.is_fresher);
        if (parsedData.experience_years) setValue('experience_years', parsedData.experience_years);
        if (parsedData.salary_min) setValue('salary_min', parsedData.salary_min);
        if (parsedData.salary_max) setValue('salary_max', parsedData.salary_max);
        if (parsedData.currency) setValue('currency', parsedData.currency);
        if (parsedData.required_skills && Array.isArray(parsedData.required_skills)) {
          setValue('required_skills', parsedData.required_skills);
        }
        if (parsedData.preferred_skills && Array.isArray(parsedData.preferred_skills)) {
          setValue('preferred_skills', parsedData.preferred_skills);
        }
        if (parsedData.benefits && Array.isArray(parsedData.benefits)) {
          setValue('benefits', parsedData.benefits);
        }

        // Auto-select job category based on title/description
        if (parsedData.title && categories.length > 0) {
          const titleLower = parsedData.title.toLowerCase();
          const descriptionLower = (parsedData.description || '').toLowerCase();

          // Category matching logic
          const categoryMatch = categories.find(cat => {
            const categoryName = cat.name.toLowerCase();
            const categorySlug = cat.slug?.toLowerCase() || '';

            // Check if category name appears in title or description
            return titleLower.includes(categoryName) ||
              titleLower.includes(categorySlug) ||
              descriptionLower.includes(categoryName) ||
              descriptionLower.includes(categorySlug);
          });

          if (categoryMatch) {
            setValue('job_category_id', categoryMatch.id);
          }
        }

        // Auto-set Job Post Date to today
        const today = new Date();
        const formattedDate = today.toISOString().split('T')[0]; // YYYY-MM-DD format
        setValue('posted_at', formattedDate);

        // Try to find and select company if company_name is provided
        if (parsedData.company_name && companies.length > 0) {
          const foundCompany = companies.find(c =>
            c.name.toLowerCase() === parsedData.company_name.toLowerCase()
          );
          if (foundCompany) {
            setSelectedCompany(foundCompany);
            setCompanySearchTerm(foundCompany.name);
            setValue('company_id', foundCompany.id);
          }
        }

        toast.success('Job description parsed successfully! Please review and adjust the details.');
        setShowAIParser(false);
        // DON'T clear rawJobDescription - keep it for reuse
        // setRawJobDescription('');
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to parse job description');
      }
    } catch (error: any) {
      logger.error('Error parsing job description:', error);
      toast.error(error.message || 'Failed to parse job description');
    } finally {
      setIsParsing(false);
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

  const updateQuestionRequired = (index: number, required: boolean) => {
    const currentQuestions = getValues('questions') || [];
    const updatedQuestions = currentQuestions.map((q, i) =>
      i === index ? { ...q, required } : q
    );
    setValue('questions', updatedQuestions);
  };

  const onSubmit = async (data: JobFormData) => {
    try {
      setIsSubmitting(true);

      if (!selectedCompany) {
        toast.error('Please select a company');
        return;
      }

      logger.debug('Admin Job Create - Form data before processing:', data);

      // Prepare job data for API
      const jobData = {
        title: data.title,
        description: data.description,
        benefits: Array.isArray(data.benefits) ? JSON.stringify(data.benefits) : '[]',
        location: data.location,
        location_type: data.location_type,
        job_type: data.job_type,
        experience_level: data.is_fresher ? 'fresher' : `${data.experience_years || 1} years`,
        salary_min: data.salary_min ? Number(data.salary_min) : undefined,
        salary_max: data.salary_max ? Number(data.salary_max) : undefined,
        currency: data.currency,
        required_skills: Array.isArray(data.required_skills) ? data.required_skills : [],
        preferred_skills: Array.isArray(data.preferred_skills) ? data.preferred_skills : [],
        posted_date: data.posted_date,
        application_deadline: data.application_deadline,
        is_remote_friendly: Boolean(data.is_remote_friendly),
        featured: Boolean(data.featured),
        urgent: Boolean(data.urgent),
        category_id: data.category_id ? Number(data.category_id) : undefined,
        status: data.status || 'active',
        company_id: selectedCompany.id,
        questions: data.questions?.map(q => ({
          question: q.question,
          required: Boolean(q.required)
        }))
      };

      logger.debug('Admin Job Create - Processed job data being sent to backend:', jobData);

      if (!token) {
        toast.error('Authentication required. Please login again.');
        router.push('/admin-auth/login');
        return;
      }

      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const response = await fetch(`${API_URL}/job-listings`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(jobData),
      });

      if (response.ok) {
        const result = await response.json();
        logger.debug('Admin Job Create - Backend response:', result);
        toast.success('Job created successfully!');
        router.push('/admin/jobs');
      } else {
        const errorData = await response.json();
        logger.error('Admin Job Create - Error response:', errorData);
        throw new Error(errorData.message || 'Failed to create job');
      }
    } catch (error: any) {
      logger.error('Error creating job:', error);

      let errorMessage = 'Failed to create job. Please try again.';

      if (error.message) {
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Watch form values for dynamic display
  const watchedSkills = watch('required_skills') || [];
  const watchedPreferredSkills = watch('preferred_skills') || [];
  const watchedBenefits = watch('benefits') || [];
  const watchedQuestions = watch('questions') || [];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center space-x-4 mb-4">
          <button
            onClick={() => router.push('/admin/jobs')}
            className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <FaArrowLeft className="mr-2 h-4 w-4" />
            Back
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Create New Job</h1>
            <p className="text-gray-600">Add a new job listing to the system</p>
          </div>
        </div>
      </div>

      {/* AI Job Parser Section */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-200 rounded-lg p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="bg-purple-100 p-2 rounded-lg">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">AI-Powered Job Parser</h3>
              <p className="text-sm text-gray-600">Copy and paste a job description from LinkedIn or any platform</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAIParser(!showAIParser)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            {showAIParser ? 'Hide Parser' : 'Open AI Parser'}
          </button>
        </div>

        {showAIParser && (
          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Paste Full Job Description
              </label>
              <textarea
                value={rawJobDescription}
                onChange={(e) => setRawJobDescription(e.target.value)}
                rows={8}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 font-mono text-sm"
                placeholder="Paste the complete job posting here (including title, description, requirements, salary, etc.)..."
              />
              <p className="mt-2 text-xs text-gray-500">
                💡 Tip: Copy the entire job posting from LinkedIn, Indeed, or any job board and paste it here. Our AI will extract and organize all the information automatically.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={parseJobWithAI}
                disabled={isParsing || !rawJobDescription.trim()}
                className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium"
              >
                {isParsing ? (
                  <>
                    <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Parsing with AI...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    Parse with AI
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setRawJobDescription('');
                  setShowAIParser(false);
                }}
                className="px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white shadow rounded-lg p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Job Title */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job Title *
              </label>
              <input
                {...register('title', { required: 'Job title is required' })}
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                placeholder="e.g. Senior Frontend Developer"
              />
              {errors.title && (
                <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
              )}
            </div>

            {/* Company Selection with Search */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company *
              </label>
              <div className="relative" ref={companySearchRef}>
                <div className="relative">
                  <input
                    type="text"
                    value={companySearchTerm}
                    onChange={(e) => {
                      setCompanySearchTerm(e.target.value);
                      setShowCompanyDropdown(true);
                    }}
                    onFocus={() => {
                      logger.debug('Company input focused. Companies length:', companies.length);
                      logger.debug('Filtered companies length:', filteredCompanies.length);
                      logger.debug('Current search term:', companySearchTerm);
                      setShowCompanyDropdown(true);
                      // If no search term, show all companies
                      if (companySearchTerm.trim() === '') {
                        logger.debug('Setting filtered companies to all companies');
                        setFilteredCompanies([...companies]);
                      }
                    }}
                    onClick={() => {
                      setShowCompanyDropdown(true);
                      if (companySearchTerm.trim() === '') {
                        setFilteredCompanies(companies);
                      }
                    }}
                    className="w-full px-3 py-2 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                    placeholder="Search for a company..."
                    required
                  />
                  <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                </div>

                {/* Company Dropdown */}
                {showCompanyDropdown && (
                  <div className="absolute z-10 mt-1 w-full bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    {companies.length === 0 ? (
                      <div className="px-4 py-2 text-sm text-gray-500">
                        Loading companies...
                      </div>
                    ) : filteredCompanies.length > 0 ? (
                      <>
                        <div className="px-4 py-1 text-xs text-gray-400 bg-gray-50 border-b">
                          {filteredCompanies.length} companies {companySearchTerm ? `matching "${companySearchTerm}"` : 'available'}
                        </div>
                        {filteredCompanies.map((company) => (
                          <button
                            key={company.id}
                            type="button"
                            onClick={() => handleCompanySelect(company)}
                            className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center space-x-3 border-b border-gray-100 last:border-b-0"
                          >
                            {company.logo_url ? (
                              <img
                                src={company.logo_url}
                                alt={company.name}
                                className="h-8 w-8 rounded-full object-cover"
                              />
                            ) : (
                              <div className="h-8 w-8 bg-gray-200 rounded-full flex items-center justify-center">
                                <span className="text-xs font-medium text-gray-600">
                                  {company.name.charAt(0).toUpperCase()}
                                </span>
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate">{company.name}</p>
                              <p className="text-xs text-gray-500">@{company.slug}</p>
                            </div>
                          </button>
                        ))}
                      </>
                    ) : (
                      <div className="px-4 py-2 text-sm text-gray-500">
                        {companySearchTerm ? `No companies found matching "${companySearchTerm}"` : 'No companies available'}
                      </div>
                    )}
                  </div>
                )}

                {/* Selected Company Display */}
                {selectedCompany && (
                  <div className="mt-2 flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                    {selectedCompany.logo_url ? (
                      <img
                        src={selectedCompany.logo_url}
                        alt={selectedCompany.name}
                        className="h-8 w-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="h-8 w-8 bg-gray-200 rounded-full flex items-center justify-center">
                        <span className="text-xs font-medium text-gray-600">
                          {selectedCompany.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">Selected: {selectedCompany.name}</p>
                      <p className="text-xs text-gray-500">@{selectedCompany.slug}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCompany(null);
                        setCompanySearchTerm('');
                        setValue('company_id', 0);
                      }}
                      className="text-red-600 hover:text-red-800"
                    >
                      <FiX className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Job Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job Type *
              </label>
              <select
                {...register('job_type', { required: 'Job type is required' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              >
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
            </div>

            {/* Location Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location Type *
              </label>
              <select
                {...register('location_type', { required: 'Location type is required' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              >
                <option value="onsite">On-site</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                placeholder="e.g. San Francisco, CA"
              />
              {errors.location && (
                <p className="mt-1 text-sm text-red-600">{errors.location.message}</p>
              )}
            </div>

            {/* Experience Level */}
            <div className="md:col-span-2">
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
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <select
                {...register('category_id')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Salary Range */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Salary Range
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <input
                  {...register('salary_min')}
                  type="number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  placeholder="Min salary"
                />
              </div>
              <div>
                <input
                  {...register('salary_max')}
                  type="number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  placeholder="Max salary"
                />
              </div>
              <div>
                <select
                  {...register('currency')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="CAD">CAD (C$)</option>
                  <option value="AUD">AUD (A$)</option>
                  <option value="SGD">SGD (S$)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Skills with Autocomplete */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Required Skills *
            </label>
            <p className="text-xs text-gray-500 mb-2">
              💡 Type to search or enter comma-separated skills (e.g., "JavaScript, React, Node.js")
            </p>
            <div className="relative" ref={skillInputRef}>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => {
                    const value = e.target.value;
                    logger.debug('Skill input changed:', value);
                    setSkillInput(value);

                    // Fetch suggestions immediately as user types
                    if (value.length >= 2) {
                      fetchSkillSuggestions(value, false);
                      setShowSkillSuggestions(true);
                    } else {
                      setShowSkillSuggestions(false);
                      setSkillSuggestions([]);
                    }
                  }}
                  onFocus={() => {
                    logger.debug('Skill input focused, current value:', skillInput);
                    if (skillInput.length >= 2) {
                      fetchSkillSuggestions(skillInput, false);
                      setShowSkillSuggestions(true);
                    }
                  }}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  placeholder="Type a skill or comma-separated skills..."
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 flex items-center gap-2"
                >
                  <FiPlusIcon className="w-4 h-4" />
                  Add
                </button>
              </div>

              {/* Debug info - remove after testing */}
              {process.env.NODE_ENV === 'development' && (
                <div className="text-xs text-gray-400 mb-1">
                  Debug: showSuggestions={String(showSkillSuggestions)}, suggestions={skillSuggestions.length}
                </div>
              )}

              {/* Autocomplete Dropdown */}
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

            {watchedSkills.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {watchedSkills.map((skill, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-teal-100 text-teal-800"
                  >
                    {skill}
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
          </div>

          {/* Preferred Skills with Autocomplete */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Preferred Skills (Nice to Have)
            </label>
            <p className="text-xs text-gray-500 mb-2">
              💡 Type to search or enter comma-separated skills
            </p>
            <div className="relative" ref={preferredSkillInputRef}>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={preferredSkillInput}
                  onChange={(e) => {
                    const value = e.target.value;
                    logger.debug('Preferred skill input changed:', value);
                    setPreferredSkillInput(value);

                    // Fetch suggestions immediately as user types
                    if (value.length >= 2) {
                      fetchSkillSuggestions(value, true);
                      setShowPreferredSkillSuggestions(true);
                    } else {
                      setShowPreferredSkillSuggestions(false);
                      setPreferredSkillSuggestions([]);
                    }
                  }}
                  onFocus={() => {
                    logger.debug('Preferred skill input focused, current value:', preferredSkillInput);
                    if (preferredSkillInput.length >= 2) {
                      fetchSkillSuggestions(preferredSkillInput, true);
                      setShowPreferredSkillSuggestions(true);
                    }
                  }}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Type a skill or comma-separated skills..."
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addPreferredSkill())}
                />
                <button
                  type="button"
                  onClick={addPreferredSkill}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                  <FiPlusIcon className="w-4 h-4" />
                  Add
                </button>
              </div>

              {/* Debug info - remove after testing */}
              {process.env.NODE_ENV === 'development' && (
                <div className="text-xs text-gray-400 mb-1">
                  Debug: showSuggestions={String(showPreferredSkillSuggestions)}, suggestions={preferredSkillSuggestions.length}
                </div>
              )}

              {/* Autocomplete Dropdown */}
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

            {watchedPreferredSkills.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {watchedPreferredSkills.map((skill, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
                  >
                    {skill}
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
          </div>

          {/* Description */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Job Description *
            </label>
            <textarea
              {...register('description', { required: 'Job description is required' })}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              placeholder="Describe the role, responsibilities, and what makes this opportunity exciting..."
            />
            {errors.description && (
              <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
            )}
          </div>

          {/* Benefits */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Benefits & Perks
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={benefitInput}
                onChange={(e) => setBenefitInput(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                placeholder="Add a benefit (e.g., Health insurance, Flexible working hours)"
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addBenefit())}
              />
              <button
                type="button"
                onClick={addBenefit}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <FiPlusIcon className="w-4 h-4" />
              </button>
            </div>
            {watchedBenefits.length > 0 && (
              <div className="space-y-2">
                {watchedBenefits.map((benefit, index) => (
                  <div key={index} className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
                    <span className="flex-1 text-sm">{benefit}</span>
                    <button
                      type="button"
                      onClick={() => removeBenefit(index)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Date Fields */}
          <div className="mt-6 grid grid-cols-2 gap-4">
            {/* Job Post Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Job Post Date
              </label>
              <input
                {...register('posted_date')}
                type="date"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
              />
              <p className="text-xs text-gray-500 mt-1">When should applications close?</p>
            </div>
          </div>

          {/* Job Status */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Job Status
            </label>
            <select
              {...register('status', { required: 'Status is required' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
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

          {/* Options */}
          <div className="mt-6 space-y-4">
            <div className="flex items-center">
              <input
                {...register('featured')}
                type="checkbox"
                className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
              />
              <label className="ml-2 block text-sm text-gray-700">
                Feature this job (additional cost may apply)
              </label>
            </div>
          </div>
        </div>

        {/* Submit Buttons */}
        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={() => router.push('/admin/jobs')}
            className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Creating...' : 'Create Job'}
          </button>
        </div>
      </form>
    </div>
  );
}
