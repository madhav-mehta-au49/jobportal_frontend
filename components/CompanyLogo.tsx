"use client";

import React, { useState } from 'react';
import { logger } from '@/app/lib/logger';
import DefaultAvatar from './DefaultAvatar';
import { formatImageUrl } from '@/app/utils/url-helpers';

interface CompanyLogoProps {
  logo_url?: string | null;
  company_name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showFallback?: boolean;
}

const CompanyLogo: React.FC<CompanyLogoProps> = ({
  logo_url,
  company_name,
  size = 'md',
  className = '',
  showFallback = true
}) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  // Size mappings for both image and fallback
  const sizeMap = {
    sm: { width: 20, height: 20, className: 'w-5 h-5' },
    md: { width: 40, height: 40, className: 'w-10 h-10' },
    lg: { width: 64, height: 64, className: 'w-16 h-16' },
    xl: { width: 80, height: 80, className: 'w-20 h-20' }
  };

  const sizeConfig = sizeMap[size];

  // If no logo URL or image failed to load, show fallback
  if (!logo_url || imageError) {
    if (!showFallback) {
      return null;
    }
    
    return (
      <DefaultAvatar 
        name={company_name} 
        type="company" 
        size={size}
        className={`${className} rounded-md`}
      />
    );
  }

  return (
    <div className={`${sizeConfig.className} ${className} relative overflow-hidden rounded-md bg-gray-100 flex items-center justify-center`}>
      {imageLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
          <div className="animate-pulse bg-gray-200 w-full h-full rounded-md"></div>
        </div>
      )}
      
      <img
        src={formatImageUrl(logo_url)}
        alt={`${company_name} logo`}
        width={sizeConfig.width}
        height={sizeConfig.height}
        className={`${sizeConfig.className} object-contain rounded-md ${imageLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-200`}
        onLoad={() => {
          setImageLoading(false);
        }}
        onError={() => {
          logger.debug(`❌ Company logo failed to load for ${company_name}:`, logo_url);
          setImageError(true);
          setImageLoading(false);
        }}
        referrerPolicy="no-referrer"
      />
      
      {/* Fallback that appears when image fails */}
      {imageError && showFallback && (
        <div className="absolute inset-0">
          <DefaultAvatar 
            name={company_name} 
            type="company" 
            size={size}
            className="rounded-md"
          />
        </div>
      )}
    </div>
  );
};

export default CompanyLogo;
