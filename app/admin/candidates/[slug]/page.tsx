'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import { useRouter, useParams } from 'next/navigation';
import { 
  FaArrowLeft, 
  FaEdit, 
  FaTrash, 
  FaUser,
  FaBriefcase,
  FaGraduationCap,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
  FaLinkedin,
  FaGlobe,
  FaCertificate,
  FaStar,
  FaCalendarAlt,
  FaDollarSign
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';

interface Candidate {
  id: number;
  user_id: number;
  name: string;
  first_name?: string;
  last_name?: string;
  email: string;
  slug: string;
  phone?: string;
  location?: string;
  headline?: string;
  about?: string;
  current_job_title?: string;
  current_company?: string;
  current_salary?: string;
  desired_job_title?: string;
  desired_salary?: string;
  desired_location?: string;
  relevant_experience?: string;
  notice_period?: string;
  profile_picture?: string;
  cover_image?: string;
  resume_url?: string;
  resume_filename?: string;
  linkedin_profile?: string;
  website?: string;
  portfolio_url?: string;
  availability?: string;
  work_type_preference?: string;
  willing_to_relocate?: string | boolean;
  visibility?: string;
  profile_completed_percentage?: number;
  created_at: string;
  updated_at: string;
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
  experiences?: any[];
  educations?: any[];
  skills?: any[];
  certifications?: any[];
}

export default function CandidateDetailPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;
  
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch candidate details from API
  const fetchCandidateDetails = async () => {
    try {
      setLoading(true);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
      
      logger.debug('Fetching candidate details for slug:', slug);
      
      const response = await fetch(`${API_URL}/candidates/slug/${slug}`, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        credentials: 'include', // Include httpOnly cookies
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch candidate details: ${response.status}`);
      }

      const data: any = await response.json();
      logger.debug('Candidate details response:', data);
      
      // Handle different response formats
      let candidateData = null;
      if (data.data) {
        candidateData = data.data;
      } else if (data.candidate) {
        candidateData = data.candidate;
      } else {
        candidateData = data;
      }
      
      setCandidate(candidateData);
    } catch (error: any) {
      logger.error('Error fetching candidate details:', error);
      toast.error(`Failed to load candidate details: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (slug) {
      fetchCandidateDetails();
    }
  }, [slug]);

  // Delete candidate
  const handleDelete = async () => {
    if (!candidate || !confirm('Are you sure you want to delete this candidate?')) return;

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

      const response = await fetch(`${API_URL}/candidates/${candidate.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Include httpOnly cookies
      });

      if (!response.ok) {
        throw new Error('Failed to delete candidate');
      }

      toast.success('Candidate deleted successfully');
      router.push('/admin/candidates');
    } catch (error: any) {
      logger.error('Error deleting candidate:', error);
      toast.error('Failed to delete candidate');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="text-center py-12">
        <FaUser className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Candidate not found</h3>
        <p className="mt-1 text-sm text-gray-500">
          The candidate you&apos;re looking for doesn&apos;t exist or has been removed.
        </p>
        <button
          onClick={() => router.push('/admin/candidates')}
          className="mt-4 inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700"
        >
          <FaArrowLeft className="mr-2 h-4 w-4" />
          Back to Candidates
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => router.push('/admin/candidates')}
            className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <FaArrowLeft className="mr-2 h-4 w-4" />
            Back
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{candidate.name}</h1>
            <p className="text-gray-600">{candidate.headline || 'Candidate Profile'}</p>
          </div>
        </div>
        <div className="mt-4 sm:mt-0 flex space-x-3">
          <button
            onClick={() => router.push(`/admin/candidates/${candidate.slug}/edit`)}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
          >
            <FaEdit className="mr-2 h-4 w-4" />
            Edit
          </button>
          <button
            onClick={handleDelete}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700"
          >
            <FaTrash className="mr-2 h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      {/* Cover Image */}
      {candidate.cover_image && (
        <div className="relative h-48 bg-gray-200 rounded-lg overflow-hidden">
          <img
            src={candidate.cover_image}
            alt="Cover"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Profile Info */}
        <div className="lg:col-span-1 space-y-6">
          {/* Profile Card */}
          <div className="bg-white shadow rounded-lg p-6">
            <div className="text-center">
              <div className="relative inline-block">
                {candidate.profile_picture ? (
                  <img
                    className="h-24 w-24 rounded-full object-cover mx-auto"
                    src={candidate.profile_picture}
                    alt={candidate.name}
                  />
                ) : (
                  <div className="h-24 w-24 rounded-full bg-teal-100 flex items-center justify-center mx-auto">
                    <FaUser className="h-12 w-12 text-teal-600" />
                  </div>
                )}
              </div>
              <h3 className="mt-4 text-lg font-medium text-gray-900">{candidate.name}</h3>
              <p className="text-sm text-gray-500">{candidate.headline}</p>
              {candidate.profile_completed_percentage && (
                <div className="mt-3">
                  <div className="flex items-center justify-center">
                    <span className="text-sm text-gray-500 mr-2">Profile Complete</span>
                    <span className="text-sm font-medium text-teal-600">
                      {candidate.profile_completed_percentage}%
                    </span>
                  </div>
                  <div className="mt-1 bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-teal-600 h-2 rounded-full"
                      style={{ width: `${candidate.profile_completed_percentage}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>

            {/* Contact Information */}
            <div className="mt-6 space-y-3">
              <div className="flex items-center">
                <FaEnvelope className="h-4 w-4 text-gray-400 mr-3" />
                <span className="text-sm text-gray-900">{candidate.email}</span>
              </div>
              {candidate.phone && (
                <div className="flex items-center">
                  <FaPhone className="h-4 w-4 text-gray-400 mr-3" />
                  <span className="text-sm text-gray-900">{candidate.phone}</span>
                </div>
              )}
              {candidate.location && (
                <div className="flex items-center">
                  <FaMapMarkerAlt className="h-4 w-4 text-gray-400 mr-3" />
                  <span className="text-sm text-gray-900">{candidate.location}</span>
                </div>
              )}
              {candidate.linkedin_profile && (
                <div className="flex items-center">
                  <FaLinkedin className="h-4 w-4 text-gray-400 mr-3" />
                  <a
                    href={candidate.linkedin_profile}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline"
                  >
                    LinkedIn Profile
                  </a>
                </div>
              )}
              {candidate.website && (
                <div className="flex items-center">
                  <FaGlobe className="h-4 w-4 text-gray-400 mr-3" />
                  <a
                    href={candidate.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline"
                  >
                    Website
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Career Preferences */}
          <div className="bg-white shadow rounded-lg p-6">
            <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
              <FaBriefcase className="mr-2 h-5 w-5 text-teal-600" />
              Career Preferences
            </h4>
            <div className="space-y-4">
              {candidate.desired_job_title && (
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-2 h-2 bg-teal-500 rounded-full mt-2"></div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Desired Role</span>
                    <p className="text-sm text-gray-900 font-medium">{candidate.desired_job_title}</p>
                  </div>
                </div>
              )}
              {candidate.desired_salary && (
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Expected Salary</span>
                    <p className="text-sm text-gray-900 font-medium">{candidate.desired_salary}</p>
                  </div>
                </div>
              )}
              {candidate.desired_location && (
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Preferred Location</span>
                    <p className="text-sm text-gray-900 font-medium">{candidate.desired_location}</p>
                  </div>
                </div>
              )}
              {candidate.work_type_preference && (
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-2 h-2 bg-purple-500 rounded-full mt-2"></div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Work Type</span>
                    <p className="text-sm text-gray-900 font-medium capitalize">{candidate.work_type_preference}</p>
                  </div>
                </div>
              )}
              {candidate.notice_period && (
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-2 h-2 bg-orange-500 rounded-full mt-2"></div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Notice Period</span>
                    <p className="text-sm text-gray-900 font-medium">{candidate.notice_period}</p>
                  </div>
                </div>
              )}
              {candidate.willing_to_relocate !== undefined && candidate.willing_to_relocate !== null && (
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-2 h-2 bg-indigo-500 rounded-full mt-2"></div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Willing to Relocate</span>
                    <p className="text-sm text-gray-900 font-medium">
                      {typeof candidate.willing_to_relocate === 'boolean' 
                        ? (candidate.willing_to_relocate ? 'Yes' : 'No')
                        : candidate.willing_to_relocate}
                    </p>
                  </div>
                </div>
              )}
              {candidate.availability && (
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-2 h-2 bg-pink-500 rounded-full mt-2"></div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Availability</span>
                    <p className="text-sm text-gray-900 font-medium">{candidate.availability}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Detailed Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* About Section */}
          {candidate.about && (
            <div className="bg-white shadow rounded-lg p-6">
              <h4 className="text-lg font-medium text-gray-900 mb-4">About</h4>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{candidate.about}</p>
            </div>
          )}

          {/* Resume Section (no download button) */}
          {candidate.resume_filename && (
            <div className="bg-white shadow rounded-lg p-6">
              <h4 className="text-lg font-medium text-gray-900 mb-4">Resume</h4>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-700 font-medium">{candidate.resume_filename}</span>
                {/* Download button intentionally removed */}
              </div>
            </div>
          )}

          {/* Experience Information */}
          {(candidate.relevant_experience || candidate.current_job_title || candidate.current_company || candidate.current_salary || candidate.notice_period) && (
            <div className="bg-white shadow rounded-lg p-6">
              <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <FaBriefcase className="mr-2 h-5 w-5 text-blue-600" />
                Experience Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {candidate.relevant_experience && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <span className="text-sm font-medium text-gray-500">Total Experience</span>
                    <p className="text-sm text-gray-900 font-medium mt-1">{candidate.relevant_experience}</p>
                  </div>
                )}
                {candidate.current_job_title && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <span className="text-sm font-medium text-gray-500">Current Role</span>
                    <p className="text-sm text-gray-900 font-medium mt-1">{candidate.current_job_title}</p>
                  </div>
                )}
                {candidate.current_company && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <span className="text-sm font-medium text-gray-500">Current Company</span>
                    <p className="text-sm text-gray-900 font-medium mt-1">{candidate.current_company}</p>
                  </div>
                )}
                {candidate.current_salary && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <span className="text-sm font-medium text-gray-500">Current Salary</span>
                    <p className="text-sm text-gray-900 font-medium mt-1">{candidate.current_salary}</p>
                  </div>
                )}
                {candidate.notice_period && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <span className="text-sm font-medium text-gray-500">Notice Period</span>
                    <p className="text-sm text-gray-900 font-medium mt-1">{candidate.notice_period}</p>
                  </div>
                )}
                {candidate.willing_to_relocate !== undefined && candidate.willing_to_relocate !== null && (
                  <div className="bg-gray-50 rounded-lg p-4">
                    <span className="text-sm font-medium text-gray-500">Willing to Relocate</span>
                    <p className="text-sm text-gray-900 font-medium mt-1">
                      {typeof candidate.willing_to_relocate === 'boolean' 
                        ? (candidate.willing_to_relocate ? 'Yes' : 'No')
                        : candidate.willing_to_relocate}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Work Experience */}
          {candidate.experiences && candidate.experiences.length > 0 && (
            <div className="bg-white shadow rounded-lg p-6">
              <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <FaBriefcase className="mr-2 h-5 w-5" />
                Work Experience
              </h4>
              <div className="space-y-4">
                {candidate.experiences.map((experience: any, index: number) => (
                  <div key={index} className="border-l-4 border-teal-500 pl-4">
                    <h5 className="font-medium text-gray-900">{experience.job_title}</h5>
                    <p className="text-sm text-gray-600">{experience.company}</p>
                    <p className="text-xs text-gray-500">
                      {experience.start_date} - {experience.end_date || 'Present'}
                    </p>
                    {experience.description && (
                      <p className="text-sm text-gray-700 mt-2">{experience.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Education */}
          {candidate.educations && candidate.educations.length > 0 && (
            <div className="bg-white shadow rounded-lg p-6">
              <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <FaGraduationCap className="mr-2 h-5 w-5" />
                Education
              </h4>
              <div className="space-y-4">
                {candidate.educations.map((education: any, index: number) => (
                  <div key={index} className="border-l-4 border-blue-500 pl-4">
                    <h5 className="font-medium text-gray-900">{education.degree}</h5>
                    <p className="text-sm text-gray-600">{education.institution}</p>
                    <p className="text-xs text-gray-500">
                      {education.start_year} - {education.end_year || 'Present'}
                    </p>
                    {education.description && (
                      <p className="text-sm text-gray-700 mt-2">{education.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Skills */}
          {candidate.skills && candidate.skills.length > 0 && (
            <div className="bg-white shadow rounded-lg p-6">
              <h4 className="text-lg font-medium text-gray-900 mb-4">Skills</h4>
              <div className="flex flex-wrap gap-2">
                {candidate.skills.map((skill: any, index: number) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-teal-100 text-teal-800"
                  >
                    {skill.name || skill}
                    {skill.pivot?.endorsements && (
                      <span className="ml-1 flex items-center">
                        <FaStar className="h-3 w-3 text-yellow-400" />
                        <span className="ml-1">{skill.pivot.endorsements}</span>
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Certifications */}
          {candidate.certifications && candidate.certifications.length > 0 && (
            <div className="bg-white shadow rounded-lg p-6">
              <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <FaCertificate className="mr-2 h-5 w-5" />
                Certifications
              </h4>
              <div className="space-y-4">
                {candidate.certifications.map((certification: any, index: number) => (
                  <div key={index} className="border-l-4 border-green-500 pl-4">
                    <h5 className="font-medium text-gray-900">{certification.name}</h5>
                    <p className="text-sm text-gray-600">{certification.issuing_organization}</p>
                    {certification.issue_date && (
                      <p className="text-xs text-gray-500 flex items-center">
                        <FaCalendarAlt className="mr-1 h-3 w-3" />
                        Issued: {certification.issue_date}
                        {certification.expiry_date && ` | Expires: ${certification.expiry_date}`}
                      </p>
                    )}
                    {certification.credential_url && (
                      <a
                        href={certification.credential_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:underline"
                      >
                        View Credential
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
