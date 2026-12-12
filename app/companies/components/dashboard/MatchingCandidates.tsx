'use client';

import React, { useEffect, useState } from 'react';
import { logger } from '@/app/lib/logger';
import { companyService } from '@/app/services/companies/companyService';
import { FiUser, FiBriefcase, FiMapPin, FiEye, FiMail } from 'react-icons/fi';
import Link from 'next/link';
import { toast } from 'react-hot-toast';

interface MatchingCandidate {
  id: number;
  user_id: number;
  slug: string;
  name: string;
  user_name: string;
  email: string;
  about?: string;
  relevant_experience?: string;
  current_job_title?: string;
  current_company?: string;
  location?: string;
  profile_picture?: string;
  work_type_preference?: string;
  desired_salary?: string;
  notice_period?: string;
  willing_to_relocate?: string;
  profile_completed_percentage?: number;
  applications_count: number;
  skills_count: number;
  matched_skills_count?: number;
  match_score?: number;
  last_application_date?: string;
  days_since_last_application?: number;
}

interface MatchingCandidatesProps {
  companyId?: number | null;
  limit?: number;
}

export const MatchingCandidates: React.FC<MatchingCandidatesProps> = ({ 
  companyId, 
  limit = 10 
}) => {
  const [candidates, setCandidates] = useState<MatchingCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (companyId !== undefined) {
      loadMatchingCandidates();
    }
  }, [companyId, limit]);

  const loadMatchingCandidates = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await companyService.getMatchingCandidates(
        companyId || undefined, 
        limit
      ) as any;
      
      if (response.status === 'success') {
        setCandidates(response.data || []);
      } else {
        throw new Error(response.message || 'Failed to load matching candidates');
      }
    } catch (err: any) {
      logger.error('Error loading matching candidates:', err);
      setError(err.message || 'Failed to load matching candidates');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Matching Candidates</h3>
        </div>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Matching Candidates</h3>
        </div>
        <div className="text-center py-8">
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (candidates.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Matching Candidates</h3>
        </div>
        <div className="text-center py-12">
          <FiUser className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No matching candidates</h3>
          <p className="mt-1 text-sm text-gray-500">
            Post jobs to start seeing candidates matching your categories
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-medium text-gray-900">Matching Candidates</h3>
          <p className="text-sm text-gray-500 mt-1">
            Candidates matching your job categories
          </p>
        </div>
        <span className="text-sm font-medium text-teal-600">
          {candidates.length} found
        </span>
      </div>

      <div className="space-y-4">
        {candidates.map((candidate) => (
          <div
            key={candidate.id}
            className="border border-gray-200 rounded-lg p-4 hover:border-teal-300 hover:shadow-sm transition-all"
          >
            <div className="flex items-start space-x-4">
              {/* Avatar */}
              <div className="flex-shrink-0">
                {candidate.profile_picture ? (
                  <img
                    src={candidate.profile_picture}
                    alt={candidate.user_name || candidate.name}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center">
                    <FiUser className="w-6 h-6 text-teal-600" />
                  </div>
                )}
              </div>

              {/* Candidate Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <Link
                      href={`/user/candidate/${candidate.slug || candidate.id}`}
                      className="text-base font-medium text-gray-900 hover:text-teal-600 transition-colors"
                    >
                      {candidate.user_name || candidate.name}
                    </Link>
                    
                    {candidate.current_job_title && (
                      <div className="flex items-center text-sm text-gray-600 mt-1">
                        <FiBriefcase className="w-4 h-4 mr-1" />
                        <span>{candidate.current_job_title}</span>
                        {candidate.current_company && (
                          <span className="ml-1">at {candidate.current_company}</span>
                        )}
                      </div>
                    )}

                    {candidate.location && (
                      <div className="flex items-center text-sm text-gray-500 mt-1">
                        <FiMapPin className="w-4 h-4 mr-1" />
                        <span>{candidate.location}</span>
                      </div>
                    )}

                    {candidate.about && (
                      <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                        {candidate.about}
                      </p>
                    )}
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center space-x-4 mt-3 text-xs text-gray-500">
                  {candidate.relevant_experience && (
                    <span className="flex items-center">
                      <FiBriefcase className="w-3 h-3 mr-1" />
                      {candidate.relevant_experience}
                    </span>
                  )}
                  
                  {candidate.skills_count > 0 && (
                    <span>
                      {candidate.skills_count} skills
                    </span>
                  )}
                  
                  {candidate.matched_skills_count !== undefined && candidate.matched_skills_count > 0 && (
                    <span className="text-teal-600 font-medium">
                      {candidate.matched_skills_count} matched skills
                    </span>
                  )}
                  
                  {candidate.applications_count > 0 && (
                    <span className="text-gray-700">
                      {candidate.applications_count} application{candidate.applications_count > 1 ? 's' : ''}
                    </span>
                  )}

                  {candidate.match_score !== undefined && (
                    <span className="flex items-center bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full font-medium">
                      {candidate.match_score}% match
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 mt-3">
                  <Link
                    href={`/user/candidate/${candidate.id}`}
                    className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-teal-600 bg-teal-50 rounded-md hover:bg-teal-100 transition-colors"
                  >
                    View Profile
                  </Link>
                  
                  <a
                    href={`mailto:${candidate.email}`}
                    className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                  >
                    <FiMail className="w-3 h-3 mr-1" />
                    Contact
                  </a>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {candidates.length >= limit && (
        <div className="mt-4 text-center">
          <button
            onClick={() => toast.success('Full candidate search feature coming soon')}
            className="text-sm text-teal-600 hover:text-teal-700 font-medium"
          >
            View all matching candidates →
          </button>
        </div>
      )}
    </div>
  );
};

export default MatchingCandidates;
