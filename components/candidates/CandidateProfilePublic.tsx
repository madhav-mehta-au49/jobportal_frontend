// CandidateProfilePublic Component - Wrapper that splits public vs contact sections
'use client';

import React, { useState } from 'react';
import { PublicCandidate, PrivateCandidate } from '@/types/publicCandidate';
import { usePublicCandidateProfile } from '@/hooks/publicCandidate';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { UnlockStateBadge } from './UnlockStateBadge';
import CandidateUnlockModal from './CandidateUnlockModal';
import {
  Mail,
  Phone,
  Linkedin,
  Globe,
  MapPin,
  Briefcase,
  GraduationCap,
  Lock,
  FileText,
  Download,
  Calendar,
} from 'lucide-react';

interface CandidateProfilePublicProps {
  slug: string;
  walletBalance?: number;
}

export const CandidateProfilePublic: React.FC<CandidateProfilePublicProps> = ({
  slug,
  walletBalance,
}) => {
  const [isUnlockModalOpen, setIsUnlockModalOpen] = useState(false);
  
  const {
    candidate,
    isLoading,
    error,
    isContactUnlocked,
    refetch,
  } = usePublicCandidateProfile({ slug, authenticated: true });

  // Determine unlock state
  const getUnlockState = () => {
    if (isContactUnlocked) return 'unlocked';
    if (candidate?.unlock_info?.can_unlock === false) return 'insufficient-points';
    return 'locked';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading candidate profile...</p>
        </div>
      </div>
    );
  }

  if (error || !candidate) {
    return (
      <div className="flex items-center justify-center py-12">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <p className="text-center text-red-600">
              {error?.message || 'Failed to load candidate profile'}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const privateCandidate = candidate as PrivateCandidate;
  const hasPrivateData = isContactUnlocked && 'unlock_metadata' in candidate;

  return (
    <>
      <div className="space-y-6">
        {/* Header Section */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-3xl">
                  {candidate.first_name} {candidate.last_name}
                </CardTitle>
                {candidate.current_job_title && (
                  <p className="text-lg text-gray-600 mt-2">
                    {candidate.current_job_title}
                  </p>
                )}
                {candidate.current_company && (
                  <p className="text-sm text-gray-500">at {candidate.current_company}</p>
                )}
              </div>
              <UnlockStateBadge state={getUnlockState()} />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Basic Info */}
            <div className="flex flex-wrap gap-4">
              {candidate.location && (
                <div className="flex items-center text-sm text-gray-600">
                  <MapPin className="h-4 w-4 mr-2" />
                  {candidate.location}
                </div>
              )}
              {candidate.experience_type && (
                <div className="flex items-center text-sm text-gray-600">
                  <Briefcase className="h-4 w-4 mr-2" />
                  {candidate.experience_type}
                  {candidate.relevant_experience && ` (${candidate.relevant_experience})`}
                </div>
              )}
            </div>

            {/* Headline/About */}
            {candidate.headline && (
              <p className="text-gray-700 italic">{candidate.headline}</p>
            )}
            {candidate.about && (
              <p className="text-gray-700">{candidate.about}</p>
            )}
          </CardContent>
        </Card>

        {/* Contact Information Section */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Contact Information</CardTitle>
              {!isContactUnlocked && (
                <Button
                  onClick={() => setIsUnlockModalOpen(true)}
                  size="sm"
                >
                  <Lock className="h-4 w-4 mr-2" />
                  Unlock ({candidate.unlock_info?.cost || 0} pts)
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isContactUnlocked ? (
              <div className="space-y-3">
                {/* Full Contact Info */}
                <div className="flex items-center text-gray-900">
                  <Mail className="h-5 w-5 mr-3 text-gray-400" />
                  <a
                    href={`mailto:${privateCandidate.email}`}
                    className="hover:underline"
                  >
                    {privateCandidate.email}
                  </a>
                </div>
                {privateCandidate.phone && (
                  <div className="flex items-center text-gray-900">
                    <Phone className="h-5 w-5 mr-3 text-gray-400" />
                    <a
                      href={`tel:${privateCandidate.phone}`}
                      className="hover:underline"
                    >
                      {privateCandidate.phone}
                    </a>
                  </div>
                )}
                {candidate.linkedin_profile && (
                  <div className="flex items-center text-gray-900">
                    <Linkedin className="h-5 w-5 mr-3 text-gray-400" />
                    <a
                      href={candidate.linkedin_profile}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      LinkedIn Profile
                    </a>
                  </div>
                )}
                {candidate.website && (
                  <div className="flex items-center text-gray-900">
                    <Globe className="h-5 w-5 mr-3 text-gray-400" />
                    <a
                      href={candidate.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      {candidate.website}
                    </a>
                  </div>
                )}

                {/* Resume Download */}
                {hasPrivateData && privateCandidate.resume_url && (
                  <div className="pt-4 border-t">
                    <a
                      href={privateCandidate.resume_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                    >
                      <Button variant="outline" size="sm">
                        <Download className="h-4 w-4 mr-2" />
                        Download Resume
                        {privateCandidate.resume_filename && (
                          <span className="ml-2 text-xs text-gray-500">
                            ({privateCandidate.resume_filename})
                          </span>
                        )}
                      </Button>
                    </a>
                  </div>
                )}

                {/* Unlock Metadata */}
                {hasPrivateData && privateCandidate.unlock_metadata && (
                  <div className="mt-4 pt-4 border-t">
                    <p className="text-xs text-gray-500">
                      Unlocked on{' '}
                      {new Date(privateCandidate.unlock_metadata.unlocked_at).toLocaleDateString()}
                      {' '}• Cost: {privateCandidate.unlock_metadata.points_spent} points
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-gray-50 rounded-lg p-6 text-center">
                <Lock className="h-12 w-12 mx-auto text-gray-400 mb-3" />
                <p className="text-gray-600 mb-2">Contact information is locked</p>
                <p className="text-sm text-gray-500 mb-4">
                  Unlock to view email, phone, and download resume
                </p>
                <div className="space-y-2 text-sm text-gray-400">
                  <div className="flex items-center justify-center">
                    <Mail className="h-4 w-4 mr-2" />
                    {candidate.email}
                  </div>
                  {candidate.phone && (
                    <div className="flex items-center justify-center">
                      <Phone className="h-4 w-4 mr-2" />
                      {candidate.phone}
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Skills Section */}
        {candidate.skills && candidate.skills.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Skills</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {candidate.skills.map((skill) => (
                  <Badge key={skill.id} variant="secondary">
                    {skill.name}
                    {skill.pivot?.endorsements && skill.pivot.endorsements > 0 && (
                      <span className="ml-1 text-xs">({skill.pivot.endorsements})</span>
                    )}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Education Section */}
        {candidate.educations && candidate.educations.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Education</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {candidate.educations.map((education) => (
                  <div key={education.id} className="border-l-2 border-gray-200 pl-4">
                    <div className="flex items-start">
                      <GraduationCap className="h-5 w-5 mr-3 text-gray-400 mt-0.5" />
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">
                          {education.degree}
                        </h4>
                        <p className="text-sm text-gray-600">{education.institution}</p>
                        {education.description && (
                          <p className="text-sm text-gray-500 mt-1">
                            {education.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Experience Section */}
        {candidate.experiences && candidate.experiences.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Experience</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {candidate.experiences.map((experience) => (
                  <div key={experience.id} className="border-l-2 border-gray-200 pl-4">
                    <div className="flex items-start">
                      <Briefcase className="h-5 w-5 mr-3 text-gray-400 mt-0.5" />
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">
                          {experience.position}
                        </h4>
                        <p className="text-sm text-gray-600">{experience.company}</p>
                        <div className="flex items-center text-xs text-gray-500 mt-1">
                          <Calendar className="h-3 w-3 mr-1" />
                          {new Date(experience.start_date).toLocaleDateString()} -{' '}
                          {experience.is_current
                            ? 'Present'
                            : new Date(experience.end_date || '').toLocaleDateString()}
                        </div>
                        {experience.description && (
                          <p className="text-sm text-gray-700 mt-2">
                            {experience.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Job Preferences */}
        <Card>
          <CardHeader>
            <CardTitle>Job Preferences</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {candidate.desired_job_title && (
                <div>
                  <p className="text-sm text-gray-600">Desired Role</p>
                  <p className="font-medium">{candidate.desired_job_title}</p>
                </div>
              )}
              {candidate.desired_salary && (
                <div>
                  <p className="text-sm text-gray-600">Expected Salary</p>
                  <p className="font-medium">{candidate.desired_salary}</p>
                </div>
              )}
              {candidate.desired_location && (
                <div>
                  <p className="text-sm text-gray-600">Preferred Location</p>
                  <p className="font-medium">{candidate.desired_location}</p>
                </div>
              )}
              {candidate.work_type_preference && (
                <div>
                  <p className="text-sm text-gray-600">Work Type</p>
                  <p className="font-medium">{candidate.work_type_preference}</p>
                </div>
              )}
              {candidate.notice_period && (
                <div>
                  <p className="text-sm text-gray-600">Notice Period</p>
                  <p className="font-medium">{candidate.notice_period}</p>
                </div>
              )}
              {candidate.willing_to_relocate !== null && (
                <div>
                  <p className="text-sm text-gray-600">Willing to Relocate</p>
                  <p className="font-medium">
                    {candidate.willing_to_relocate ? 'Yes' : 'No'}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Unlock Modal */}
      <CandidateUnlockModal
        candidate={candidate}
        isOpen={isUnlockModalOpen}
        onClose={() => setIsUnlockModalOpen(false)}
        onSuccess={() => refetch()}
        walletBalance={walletBalance}
      />
    </>
  );
};

export default CandidateProfilePublic;
