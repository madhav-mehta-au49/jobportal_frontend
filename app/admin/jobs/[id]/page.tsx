'use client';

import { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter, useParams } from 'next/navigation';
import { 
  FaEdit, 
  FaArrowLeft, 
  FaMapMarkerAlt, 
  FaDollarSign, 
  FaClock, 
  FaBuilding,
  FaUsers,
  FaEye,
  FaCalendarAlt,
  FaStar,
  FaExclamationTriangle
} from 'react-icons/fa';
import { FiCheck } from 'react-icons/fi';
import { safeDateFormat } from '@/utils/dateUtils';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

interface Job {
  id: number;
  title: string;
  slug: string;
  description: string;
  skills: string[] | string;
  benefits: string[] | string;
  questions: string[] | string;
  employment_type: string;
  location: string;
  salary_min: number;
  salary_max: number;
  currency: string;
  experience_level: string;
  is_featured: boolean;
  is_urgent: boolean;
  is_remote: boolean;
  status: string;
  applications_count: number;
  views_count: number;
  deadline: string;
  expires_at: string;
  created_at: string;
  updated_at: string;
  company: {
    id: number;
    name: string;
    logo_url?: string;
    description?: string;
    industry?: string;
    size?: string;
    website?: string;
    headquarters?: string;
  };
  category?: {
    id: number;
    name: string;
  };
}

export default function JobDetailPage() {
  const router = useRouter();
  const params = useParams();
  const jobId = params.id as string;
  const { token } = useAdminAuth();
  
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobDetails();
  }, [jobId]);

  const fetchJobDetails = async () => {
    try {
      setLoading(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const response = await fetch(`${API_URL}/admin/jobs/${jobId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
        credentials: 'include', // Include httpOnly cookies
      });

      if (response.ok) {
        const result = await response.json() as any;
        const jobData = result.job || result.data || result;
        setJob(jobData);
      } else {
        logger.error('Failed to fetch job:', response.status);
        router.push('/admin/jobs');
      }
    } catch (error) {
      logger.error('Error fetching job:', error);
      router.push('/admin/jobs');
    } finally {
      setLoading(false);
    }
  };

  const formatSalary = (min: number, max: number, currency: string = 'USD') => {
    if (!min && !max) return 'Not specified';
    const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : currency;
    if (min && max) return `${symbol}${min.toLocaleString()} - ${symbol}${max.toLocaleString()}`;
    if (min) return `${symbol}${min.toLocaleString()}+`;
    return `Up to ${symbol}${max.toLocaleString()}`;
  };

  const getStatusBadge = (status: string) => {
    const statusColors = {
      'active': 'bg-green-100 text-green-800',
      'inactive': 'bg-gray-100 text-gray-800',
      'draft': 'bg-yellow-100 text-yellow-800',
      'expired': 'bg-red-100 text-red-800'
    };
    
    return statusColors[status?.toLowerCase() as keyof typeof statusColors] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Job not found</h2>
          <p className="text-gray-600 mt-2">The job you&apos;re looking for doesn&apos;t exist or has been removed.</p>
          <button
            onClick={() => router.push('/admin/jobs')}
            className="mt-4 px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700"
          >
            Back to Jobs
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push('/admin/jobs')}
            className="flex items-center px-3 py-2 text-gray-600 hover:text-gray-900"
          >
            <FaArrowLeft className="mr-2" />
            Back to Jobs
          </button>
        </div>
        <button
          onClick={() => router.push(`/admin/jobs/${job.id}/edit`)}
          className="flex items-center px-4 py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700"
        >
          <FaEdit className="mr-2 h-4 w-4" />
          Edit Job
        </button>
      </div>

      {/* Job Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-2">
              <h1 className="text-2xl font-bold text-gray-900">{job.title}</h1>
              {job.is_featured && (
                <FaStar className="h-5 w-5 text-yellow-500" title="Featured Job" />
              )}
              {job.is_urgent && (
                <FaExclamationTriangle className="h-5 w-5 text-red-500" title="Urgent Job" />
              )}
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(job.status)}`}>
                {job.status?.charAt(0).toUpperCase() + job.status?.slice(1)}
              </span>
            </div>
            
            <div className="flex items-center space-x-6 text-sm text-gray-500 mb-4">
              <div className="flex items-center">
                <FaBuilding className="mr-1" />
                {job.company?.name}
              </div>
              <div className="flex items-center">
                <FaMapMarkerAlt className="mr-1" />
                {job.location}
                {job.is_remote && <span className="ml-1">(Remote)</span>}
              </div>
              <div className="flex items-center">
                <FaDollarSign className="mr-1" />
                {formatSalary(job.salary_min, job.salary_max, job.currency)}
              </div>
              <div className="flex items-center">
                <FaClock className="mr-1" />
                {job.employment_type?.charAt(0).toUpperCase() + job.employment_type?.slice(1)}
              </div>
            </div>

            <div className="flex items-center space-x-6 text-sm text-gray-500">
              <div className="flex items-center">
                <FaUsers className="mr-1" />
                {job.applications_count} applications
              </div>
              <div className="flex items-center">
                <FaEye className="mr-1" />
                {job.views_count} views
              </div>
              <div className="flex items-center">
                <FaCalendarAlt className="mr-1" />
                Posted: {safeDateFormat(job.created_at)}
              </div>
              {job.deadline && (
                <div className="flex items-center">
                  <FaClock className="mr-1" />
                  Deadline: {safeDateFormat(job.deadline)}
                </div>
              )}
            </div>
          </div>

          {job.company?.logo_url && (
            <div className="flex-shrink-0 ml-6">
              <img
                src={job.company.logo_url}
                alt={job.company.name}
                className="h-16 w-16 rounded-lg object-cover"
              />
            </div>
          )}
        </div>
      </div>

      {/* Job Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Job Description</h2>
            <div className="prose max-w-none text-gray-700">
              {job.description?.split('\n').map((paragraph, index) => (
                <p key={index} className="mb-3">{paragraph}</p>
              ))}
            </div>
          </div>

          {/* Skills */}
          {job.skills && (Array.isArray(job.skills) ? job.skills.length > 0 : typeof job.skills === 'string' && job.skills.trim() !== '') && (
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Required Skills</h2>
              <div className="flex flex-wrap gap-2">
                {(() => {
                  let skills: string[] = [];
                  if (Array.isArray(job.skills)) {
                    skills = job.skills;
                  } else if (typeof job.skills === 'string') {
                    try {
                      // Try to parse as JSON first
                      const parsed = JSON.parse(job.skills);
                      if (Array.isArray(parsed)) {
                        skills = parsed;
                      } else {
                        skills = [job.skills];
                      }
                    } catch (e) {
                      // If JSON parsing fails, split by newlines or commas
                      skills = job.skills.split(/[,\n]/).map(s => s.trim()).filter((skill: string) => skill !== '');
                    }
                  }
                  
                  return skills.map((skill: string, index: number) => (
                    <span key={index} className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-700 border border-gray-200">
                      {skill}
                    </span>
                  ));
                })()}
              </div>
            </div>
          )}

          {/* Benefits */}
          {job.benefits && (Array.isArray(job.benefits) ? job.benefits.length > 0 : typeof job.benefits === 'string' && job.benefits.trim() !== '') && (
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Benefits</h2>
              <ul className="space-y-3">
                {(() => {
                  let benefits: string[] = [];
                  if (Array.isArray(job.benefits)) {
                    benefits = job.benefits;
                  } else if (typeof job.benefits === 'string') {
                    try {
                      // Try to parse as JSON first
                      const parsed = JSON.parse(job.benefits);
                      if (Array.isArray(parsed)) {
                        benefits = parsed;
                      } else {
                        benefits = [job.benefits];
                      }
                    } catch (e) {
                      // If JSON parsing fails, split by newlines
                      benefits = job.benefits.split('\n').filter((benefit: string) => benefit.trim() !== '');
                    }
                  }
                  
                  return benefits.map((benefit: string, index: number) => (
                    <li key={index} className="flex items-start">
                      <FiCheck className="text-gray-500 mt-1 mr-3 flex-shrink-0" />
                      <span className="text-gray-700">{benefit}</span>
                    </li>
                  ));
                })()}
              </ul>
            </div>
          )}

          {/* Screening Questions */}
          {job.questions && (Array.isArray(job.questions) ? job.questions.length > 0 : typeof job.questions === 'string' && job.questions.trim() !== '') && (
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Screening Questions</h2>
              <div className="space-y-4">
                {(() => {
                  let questions: string[] = [];
                  if (Array.isArray(job.questions)) {
                    questions = job.questions;
                  } else if (typeof job.questions === 'string') {
                    try {
                      // Try to parse as JSON first
                      const parsed = JSON.parse(job.questions);
                      if (Array.isArray(parsed)) {
                        questions = parsed;
                      } else {
                        questions = [job.questions];
                      }
                    } catch (e) {
                      // If JSON parsing fails, split by newlines
                      questions = job.questions.split('\n').filter((question: string) => question.trim() !== '');
                    }
                  }
                  
                  return questions.map((question: string, index: number) => (
                    <div key={index} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <div className="flex items-start">
                        <span className="inline-flex items-center justify-center w-6 h-6 bg-gray-200 text-gray-600 text-sm font-medium rounded-full mr-3 mt-0.5 flex-shrink-0">
                          {index + 1}
                        </span>
                        <p className="text-gray-800 font-medium">{question}</p>
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Job Info */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Job Information</h2>
            <div className="space-y-3">
              <div>
                <span className="text-sm font-medium text-gray-500">Experience Level</span>
                <p className="text-sm text-gray-900">{job.experience_level?.charAt(0).toUpperCase() + job.experience_level?.slice(1)}</p>
              </div>
              {job.category && (
                <div>
                  <span className="text-sm font-medium text-gray-500">Category</span>
                  <p className="text-sm text-gray-900">{job.category.name}</p>
                </div>
              )}
              <div>
                <span className="text-sm font-medium text-gray-500">Job ID</span>
                <p className="text-sm text-gray-900">#{job.id}</p>
              </div>
              {job.slug && (
                <div>
                  <span className="text-sm font-medium text-gray-500">Slug</span>
                  <p className="text-sm text-gray-900">{job.slug}</p>
                </div>
              )}
            </div>
          </div>

          {/* Company Info */}
          {job.company && (
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Company Information</h2>
              <div className="space-y-3">
                <div>
                  <span className="text-sm font-medium text-gray-500">Company Name</span>
                  <p className="text-sm text-gray-900">{job.company.name}</p>
                </div>
                {job.company.industry && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">Industry</span>
                    <p className="text-sm text-gray-900">{job.company.industry}</p>
                  </div>
                )}
                {job.company.size && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">Company Size</span>
                    <p className="text-sm text-gray-900">{job.company.size} employees</p>
                  </div>
                )}
                {job.company.headquarters && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">Headquarters</span>
                    <p className="text-sm text-gray-900">{job.company.headquarters}</p>
                  </div>
                )}
                {job.company.website && (
                  <div>
                    <span className="text-sm font-medium text-gray-500">Website</span>
                    <a href={job.company.website} target="_blank" rel="noopener noreferrer" className="text-sm text-teal-600 hover:text-teal-700">
                      {job.company.website}
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
