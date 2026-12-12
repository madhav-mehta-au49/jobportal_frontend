"use client";

import React, { useState } from 'react';
import { logger } from '@/app/lib/logger';
import DefaultAvatar from './DefaultAvatar';
import { formatImageUrl } from '@/app/utils/url-helpers';

interface CandidateProfileImageProps {
  profile_picture?: string | null;
  candidate_name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showFallback?: boolean;
  rounded?: boolean;
}

const CandidateProfileImage: React.FC<CandidateProfileImageProps> = ({
  profile_picture,
  candidate_name,
  size = 'md',
  className = '',
  showFallback = true,
  rounded = true
}) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  // Size mappings for both image and fallback
  const sizeMap = {
    sm: { width: 40, height: 40, className: 'w-10 h-10' },
    md: { width: 64, height: 64, className: 'w-16 h-16' },
    lg: { width: 80, height: 80, className: 'w-20 h-20' },
    xl: { width: 112, height: 112, className: 'w-28 h-28' }
  };

  const sizeConfig = sizeMap[size];
  const roundedClass = rounded ? 'rounded-full' : 'rounded-md';

  // If no profile picture or image failed to load, show fallback
  if (!profile_picture || imageError) {
    if (!showFallback) {
      return null;
    }
    
    return (
      <DefaultAvatar 
        name={candidate_name} 
        type="candidate" 
        size={size}
        className={`${className} ${roundedClass}`}
      />
    );
  }

  return (
    <div className={`${sizeConfig.className} ${className} relative overflow-hidden ${roundedClass} bg-gray-100 flex items-center justify-center`}>
      {imageLoading && (
        <div className={`absolute inset-0 flex items-center justify-center bg-gray-100 ${roundedClass}`}>
          <div className={`animate-pulse bg-gray-200 w-full h-full ${roundedClass}`}></div>
        </div>
      )}
      
      <img
        src={formatImageUrl(profile_picture)}
        alt={`${candidate_name}'s profile picture`}
        width={sizeConfig.width}
        height={sizeConfig.height}
        referrerPolicy="no-referrer"
        className={`${sizeConfig.className} object-cover ${roundedClass} ${imageLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-200`}
        onLoad={() => {
          logger.debug(`✅ Candidate profile image loaded for ${candidate_name}`);
          setImageLoading(false);
        }}
        onError={() => {
          logger.debug(`❌ Candidate profile image failed to load for ${candidate_name}:`, profile_picture);
          setImageError(true);
          setImageLoading(false);
        }}
      />
      
      {/* Fallback that appears when image fails */}
      {imageError && showFallback && (
        <div className="absolute inset-0">
          <DefaultAvatar 
            name={candidate_name} 
            type="candidate" 
            size={size}
            className={roundedClass}
          />
        </div>
      )}
    </div>
  );
};

export default CandidateProfileImage;
