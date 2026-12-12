'use client';

import React, { useState, useEffect } from 'react';
import { logger } from '@/app/lib/logger';
import Image, { ImageProps } from 'next/image';
import { imageCache, getImageUrlWithCache } from '@/app/utils/imageCache';
import { formatImageUrl } from '@/app/utils/url-helpers';

interface SafeImageProps extends Omit<ImageProps, 'onError'> {
  fallback?: string;
  showErrorLog?: boolean;
}

const SafeImage: React.FC<SafeImageProps> = ({ 
  src, 
  fallback = '/fallback-logo.svg',
  showErrorLog = false,
  ...props 
}) => {
  // Normalize the raw src (https upgrade for api.joblumin.com, absolute for
  // /storage/ paths) before it reaches next/image, so optimizer-rejected URLs
  // never happen in the first place.
  const normalizedSrc = React.useMemo(() => formatImageUrl(src as string | null | undefined), [src]);
  const [imgSrc, setImgSrc] = useState<string>(() => 
    getImageUrlWithCache(normalizedSrc, fallback)
  );
  const [hasError, setHasError] = useState(false);

  // Update src when prop changes
  useEffect(() => {
    const newSrc = getImageUrlWithCache(normalizedSrc, fallback);
    setImgSrc(newSrc);
    setHasError(false);
  }, [normalizedSrc, fallback]);

  const handleError = () => {
    const originalSrc = src as string;
    
    if (showErrorLog) {
      logger.error('🖼️ Image failed to load:', imgSrc);
    }
    
    // Mark this URL as failed in cache
    if (originalSrc && originalSrc !== fallback) {
      imageCache.markFailed(originalSrc);
    }
    
    if (!hasError && imgSrc !== fallback) {
      setHasError(true);
      setImgSrc(fallback);
    }
  };

  const handleLoad = () => {
    const originalSrc = src as string;
    
    if (showErrorLog) {
      logger.debug('🖼️ Image loaded successfully:', imgSrc);
    }
    
    // Mark this URL as successful in cache
    if (originalSrc && originalSrc !== fallback) {
      imageCache.markSuccess(originalSrc);
    }
    
    setHasError(false);
  };

  // If we have an error and even fallback failed, show a div placeholder
  if (hasError && imgSrc === fallback) {
    return (
      <div 
        className={`bg-gray-200 flex items-center justify-center text-gray-500 text-xs ${props.className || ''}`}
        style={{ width: props.width, height: props.height }}
      >
        No Image
      </div>
    );
  }

  return (
    <Image
      {...props}
      src={imgSrc}
      onError={handleError}
      onLoad={handleLoad}
      alt={props.alt || 'Image'}
    />
  );
};

export default SafeImage;
