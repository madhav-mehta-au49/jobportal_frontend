import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { UserIcon, CogIcon } from 'lucide-react';
import { formatImageUrl } from '../app/utils/url-helpers';
import { redirectToProfile } from '../app/utils/auth';
import DefaultAvatar from './DefaultAvatar';
import CandidateProfileImage from './CandidateProfileImage';

interface ProfileDropdownContentProps {
  candidateProfile: any;
  isLoadingProfile: boolean;
  onClose: () => void;
  onRefresh: () => void;
  getProfileCompletion: () => number;
}

export const ProfileDropdownContent: React.FC<ProfileDropdownContentProps> = ({
  candidateProfile,
  isLoadingProfile,
  onClose,
  onRefresh,
  getProfileCompletion
}) => {
  if (isLoadingProfile) {
    return (
      <div className="flex items-center px-4 py-2 text-sm text-gray-700">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500 mr-3"></div>
        Loading profile...
      </div>
    );
  }

  if (!candidateProfile) {
    return (
      <Link
        href="/user/candidate/create"
        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
        onClick={onClose}
      >
        <UserIcon className="mr-3 h-5 w-5 text-teal-500" />
        <div className="flex flex-col">
          <span>Create Profile</span>
          <span className="text-xs text-teal-600">Get started!</span>
        </div>
      </Link>
    );
  }

  const completionPercentage = getProfileCompletion();

  return (
    <div className="w-80 max-h-96 overflow-y-auto">
      {/* Profile Header */}
      <div className="px-4 py-3 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
        <Link
          href={`/user/candidate/${candidateProfile.slug || candidateProfile.id}`}
          className="flex items-center space-x-3 hover:bg-white hover:bg-opacity-50 rounded-lg p-2 transition-colors"
          onClick={onClose}
        >
          <div className="flex-shrink-0">
            <CandidateProfileImage
              profile_picture={candidateProfile.profile_picture}
              candidate_name={candidateProfile.name || 'Profile'}
              size="lg"
              className="w-12 h-12"
              showFallback={true}
              rounded={true}
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">
              {candidateProfile.name || 'Candidate'}
            </p>
            <p className="text-xs text-gray-600 truncate">
              {candidateProfile.email || 'No email'}
            </p>
            <div className="flex items-center space-x-2 mt-1">
              <div className="flex-1 bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${completionPercentage}%` }}
                />
              </div>
              <span className="text-xs font-medium text-gray-700">
                {completionPercentage}%
              </span>
            </div>
          </div>
        </Link>
      </div>

      {/* Action Buttons */}
      <div className="p-2">
        <Link
          href={`/user/candidate/${candidateProfile.slug || candidateProfile.id}`}
          className="flex items-center w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
          onClick={onClose}
        >
          <UserIcon className="mr-3 h-4 w-4 text-gray-500" />
          <span>View Full Profile</span>
        </Link>
        
        <Link
          href={`/user/candidate/${candidateProfile.slug || candidateProfile.id}/edit`}
          className="flex items-center w-full px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
          onClick={onClose}
        >
          <CogIcon className="mr-3 h-4 w-4 text-blue-500" />
          <span>Edit Profile</span>
        </Link>
      </div>
    </div>
  );
};
